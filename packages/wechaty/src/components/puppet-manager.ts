/**
 * Wechaty Chatbot SDK - https://github.com/wechaty/wechaty
 *
 * @copyright 2016 Huan LI (李卓桓) <https://github.com/huan>, and
 *                   Wechaty Contributors <https://github.com/wechaty>.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

/**
 * Puppet lifecycle, provider resolution, and event bridge manager for Wechaty bot instances.
 *
 * Why this module exists:
 * Encapsulates puppet resolution, memory multiplexing, per-start event bridging,
 * and start/stop/ready lifecycle coordination, replacing the legacy `puppetMixin`.
 *
 * Architectural boundaries:
 * Owned by `Wechaty`. Internal to `packages/wechaty/src/components/`.
 */
import { Code, GError } from 'gerror'
import type { LifecycleScope } from 'scopelet'
import * as PUPPET from 'wechaty-puppet'
import { log, WechatyEvent } from 'wechaty-puppet'

import { config } from '../config.ts'
import { NO_PUPPET_MESSAGE } from '../puppet-config.ts'
import type { ContactImpl, RoomImpl } from '../user-modules/mod.ts'
import { registerPuppetEventBridge } from './puppet-event-bridge.ts'
import type { WechatyOptions } from '../schemas/wechaty-options.ts'
import type { Wechaty } from '../wechaty/wechaty.ts'

const PUPPET_MEMORY_NAME = 'puppet'

export class PuppetManager {

  readonly #wechaty: Wechaty
  readonly #options: WechatyOptions
  readonly #setReady?: (state: 'active' | 'inactive') => void

  #puppet?: PUPPET.Puppet
  #memoryBound = false
  #initialized = false

  constructor (
    wechaty: Wechaty,
    options: WechatyOptions,
    setReady?: (state: 'active' | 'inactive') => void,
  ) {
    this.#wechaty = wechaty
    this.#options = options
    this.#setReady = setReady
    if (options.puppet && typeof options.puppet === 'object') {
      this.#puppet = options.puppet
    }
  }

  get hasPuppet (): boolean {
    return !!this.#puppet
  }

  get puppet (): PUPPET.Puppet {
    if (!this.#puppet) {
      throw new GError('NOPUPPET', { code: Code.FailedPrecondition })
    }
    return this.#puppet
  }

  get isInitialized (): boolean {
    return this.#initialized
  }

  async init (scope: LifecycleScope): Promise<void> {
    log.verbose('PuppetManager', 'init()')
    if (!this.#puppet) {
      const puppet = this.#options.puppet || config.systemPuppetName()
      if (!puppet) {
        throw new GError(NO_PUPPET_MESSAGE, { code: Code.InvalidArgument })
      }

      log.verbose('PuppetManager', 'init() instantiating puppet instance ...')
      const puppetInstance = await PUPPET.helpers.resolvePuppet({
        puppet,
        puppetOptions: 'puppetOptions' in this.#options
          ? this.#options.puppetOptions
          : undefined,
      })
      log.verbose('PuppetManager', 'init() instantiating puppet instance ... done')
      this.#puppet = puppetInstance
    }

    // Install before exposing the Puppet to synchronous startup callbacks.
    // LIFO cleanup runs after the child stops and emits its final logout.
    const controller = new AbortController()
    scope.defer(() => controller.abort())
    this.#bindEvents(controller.signal)
    if (this.#initialized) {
      return
    }

    if (!this.#memoryBound) {
      log.verbose('PuppetManager', 'init() setting memory ...')
      const puppetMemory = this.#wechaty.memory.multiplex(PUPPET_MEMORY_NAME)
      this.#puppet!.setMemory(puppetMemory)
      this.#memoryBound = true
      log.verbose('PuppetManager', 'init() setting memory ... done')
    }

    // Dispatch puppet event
    log.verbose('PuppetManager', 'init() emitting "puppet" event ...')
    this.#wechaty.dispatchEvent(new WechatyEvent('puppet', { detail: this.#puppet! }))
    log.verbose('PuppetManager', 'init() emitting "puppet" event ... done')

    this.#initialized = true
  }

  async start (): Promise<void> {
    log.verbose('PuppetManager', 'start()')
    await this.puppet.start()
  }

  async stop (): Promise<void> {
    log.verbose('PuppetManager', 'stop()')
    if (!this.#puppet) {
      log.verbose('PuppetManager', 'stop() skipped: no puppet instantiated.')
      return
    }
    await this.#puppet.stop()
  }

  #bindEvents (signal: AbortSignal): void {
    registerPuppetEventBridge(this.puppet, {
      contactFind: id => this.#wechaty.Contact.find({ id }),
      contactReady: async id => {
        const contact = await this.#wechaty.Contact.find({ id }) as unknown as undefined | ContactImpl
        await contact?.ready(true)
      },
      logoutContact: id => this.puppet.isLoggedIn && this.puppet.currentUserId === id
        ? this.#wechaty.currentUser
        : undefined,
      contactSelfFind: id => this.#wechaty.ContactSelf.find({ id }),
      friendshipLoad: id => this.#wechaty.Friendship.load(id),
      messageFind: id => this.#wechaty.Message.find({ id }),
      postFind: id => this.#wechaty.Post.find({ id }),
      roomFind: id => this.#wechaty.Room.find({ id }),
      roomInvitationLoad: id => this.#wechaty.RoomInvitation.load(id),
      roomReady: async id => {
        const room = await this.#wechaty.Room.find({ id }) as unknown as undefined | RoomImpl
        await room?.ready(true)
      },
      setReady: this.#setReady,
      dispatchEvent: this.#wechaty.dispatchEvent.bind(this.#wechaty),
      emitError: error => this.#wechaty.emitError(error),
    }, signal)
  }

}
