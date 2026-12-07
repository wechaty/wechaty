/**
 * `MockWorld` and `createMockWorld`: generalized, `AsyncDisposable` IM
 * simulation world for `PuppetMock`.
 *
 * Why this module exists:
 * Provides a clean, domain-agnostic simulation world decoupled from `PuppetMock`
 * construction (`createMockWorld(puppet, options?)`) so `MockWorld` never exposes
 * `.puppet`, `PuppetMock` / `Wechaty` retains lifecycle ownership of `start()` / `stop()`,
 * and user-land / downstream suites (such as `wechaty-tck`) seed their own
 * contacts, rooms, and behaviors.
 *
 * Architectural boundaries:
 * Part of `wechaty-puppet-mock`. Uses only WinterTC Web Standards and internal
 * `Mocker` APIs so it runs identically in Node.js, Deno, and Chromium browsers.
 */

import * as PUPPET from 'wechaty-puppet'

import type { PuppetMock } from '../puppet-mock.ts'
import type { Mocker } from './mocker.ts'
import type { ContactMock, RoomMock } from './user/mod.ts'
import type { WorldBehavior } from './world-behavior.ts'

const activeWorlds = new WeakSet<Mocker>()

/**
 * Generalized simulation world attached to a `PuppetMock`'s `Mocker`.
 */
export interface MockWorld extends AsyncDisposable {
  mocker: Mocker
  botUser: ContactMock
  /** Idempotently loads or creates a `ContactMock` on `mocker` by `id`. */
  ensureContact: (options: Parameters<Mocker['createContact']>[0] & { id: string }) => ContactMock
  /** Idempotently loads or creates a `RoomMock` on `mocker` by `id`. */
  ensureRoom: (options: Parameters<Mocker['createRoom']>[0] & { id: string }) => RoomMock
  use: (...behaviors: WorldBehavior[]) => this
  /** Logs in `botUser` and emits `ready` on the backing puppet (idempotent if already logged in). */
  loginReady: () => Promise<void>
}

/**
 * Options for `createMockWorld`.
 */
export interface MockWorldOptions {
  /** Optional bot user seed (defaults to `{ id: 'bot-user', name: 'Bot User' }`). */
  botUser?: Parameters<Mocker['createContact']>[0] & { id: string }
  /** Initial `WorldBehavior`s attached to the world. */
  behaviors?: WorldBehavior[]
}

function ensureContactOnMocker (
  mocker: Mocker,
  options: Parameters<Mocker['createContact']>[0] & { id: string },
): ContactMock {
  return mocker.cacheContactPayload.has(options.id)
    ? mocker.ContactMock.load(options.id)
    : mocker.createContact(options)
}

function ensureRoomOnMocker (
  mocker: Mocker,
  options: Parameters<Mocker['createRoom']>[0] & { id: string },
): RoomMock {
  return mocker.cacheRoomPayload.has(options.id)
    ? mocker.RoomMock.load(options.id)
    : mocker.createRoom(options)
}

/**
 * Attaches a generalized `MockWorld` (`botUser`, `ensureContact`, `ensureRoom`,
 * `use`, `loginReady`, and `Symbol.asyncDispose`) to `puppet.mocker`.
 *
 * @param puppet - Backing `PuppetMock` instance.
 * @param options - Optional `MockWorldOptions`.
 */
export async function createMockWorld (
  puppet: PuppetMock,
  options: MockWorldOptions = {},
): Promise<MockWorld> {
  if (activeWorlds.has(puppet.mocker)) {
    throw new Error('PuppetMock already has an active MockWorld attached')
  }

  const { mocker } = puppet
  const botUser = ensureContactOnMocker(
    mocker,
    options.botUser ?? { id: 'bot-user', name: 'Bot User' },
  )

  activeWorlds.add(mocker)
  let disposed = false
  let loginQueue: Promise<void> = Promise.resolve()
  const registeredBehaviors: WorldBehavior[] = []
  const worldAc = new AbortController()

  /**
   * Executes one serialized login-and-readiness transition for `botUser`:
   * requires `puppet` to be `starting`/`running` and `world` undisposed, logs out
   * any different logged-in contact, logs in `botUser`, dispatches `'ready'` if
   * needed, and awaits `puppet.ready()`.
   */
  const runLoginReady = async (): Promise<void> => {
    if (disposed || worldAc.signal.aborted) {
      throw new Error('MockWorld has already been disposed')
    }
    const state = puppet.state.kind
    if (state !== 'starting' && state !== 'running') {
      throw new Error(`PuppetMock must be started before calling world.loginReady() (current state: ${state})`)
    }
    mocker.start()
    if (puppet.isLoggedIn && puppet.currentUserId !== botUser.id) {
      await puppet.logout()
      if (disposed || worldAc.signal.aborted) {
        throw new Error('MockWorld has already been disposed')
      }
    }
    let loggedInNow = false
    if (!puppet.isLoggedIn) {
      mocker.login(botUser)
      loggedInNow = true
    }
    if (loggedInNow || !puppet.isReady) {
      puppet.dispatchEvent(new PUPPET.WechatyEvent('ready', { detail: { data: 'ready' } }))
    }
    await puppet.ready()
  }

  const world: MockWorld = {
    botUser,
    ensureContact: (contactOptions) => ensureContactOnMocker(mocker, contactOptions),
    ensureRoom: (roomOptions) => ensureRoomOnMocker(mocker, roomOptions),
    loginReady: (): Promise<void> => {
      if (disposed || worldAc.signal.aborted) {
        return Promise.reject(new Error('MockWorld has already been disposed'))
      }
      const next = loginQueue.then(runLoginReady, runLoginReady)
      loginQueue = next.catch(() => undefined)
      return next
    },
    mocker,
    use (...behaviors: WorldBehavior[]) {
      if (disposed || worldAc.signal.aborted) {
        throw new Error('MockWorld has already been disposed')
      }
      // Wrap each behavior per world so unuse() only stops this world's registrations.
      const owned = behaviors.map((b): WorldBehavior => (m) => b(m))
      mocker.use(...owned)
      registeredBehaviors.push(...owned)
      return this
    },
    [Symbol.asyncDispose]: async (): Promise<void> => {
      if (disposed) return
      disposed = true
      worldAc.abort()
      activeWorlds.delete(mocker)
      mocker.unuse(...registeredBehaviors)
    },
  }

  try {
    if (options.behaviors?.length) {
      world.use(...options.behaviors)
    }
  } catch (err) {
    worldAc.abort()
    activeWorlds.delete(mocker)
    mocker.unuse(...registeredBehaviors)
    throw err
  }

  return world
}
