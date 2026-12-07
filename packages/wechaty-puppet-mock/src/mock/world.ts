/**
 * `MockWorld`, `createMockWorld`, and `createTCKMockWorld`: fluent,
 * `AsyncDisposable` IM simulation worlds for `PuppetMock`.
 *
 * Why this module exists:
 * Provides a clean, general-purpose simulation world decoupled from `PuppetMock`
 * construction (Option B: `createMockWorld(puppet, options?)`) so `MockWorld`
 * never exposes `.puppet` and `PuppetMock` / `Wechaty` retains lifecycle
 * ownership of `start()` / `stop()`.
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
 * Base simulation world attached to a `PuppetMock`'s `Mocker`.
 */
export interface MockWorld extends AsyncDisposable {
  mocker: Mocker
  botUser: ContactMock
  use: (...behaviors: WorldBehavior[]) => this
  /** Logs in `botUser` and emits `ready` on the backing puppet (idempotent if already logged in). */
  loginReady: () => Promise<void>
}

/**
 * General-purpose simulation world with `alice`, `bob`, and a shared `room`.
 */
export interface DefaultMockWorld extends MockWorld {
  alice: ContactMock
  bob: ContactMock
  room: RoomMock
}

/**
 * TCK-preset simulation world with the 5 canonical behavioral roles (`A, D, I, R, S`).
 */
export interface TCKMockWorld extends MockWorld {
  accepter: ContactMock
  decliner: ContactMock
  initiator: ContactMock
  initiatorRoom: RoomMock
  responder: ContactMock
  stranger: ContactMock
}

/**
 * Options for `createMockWorld` and `createTCKMockWorld`.
 */
export interface MockWorldOptions {
  /** Initial `WorldBehavior`s attached to the world. */
  behaviors?: WorldBehavior[]
}

/**
 * Attaches the shared `MockWorld` lifecycle contract (`activeWorlds` guard,
 * `loginReady()`, `use()`, and idempotent `Symbol.asyncDispose` stopping
 * `Mocker` behaviors without stopping `puppet`) to `puppet.mocker`.
 */
function attachWorldBase (
  puppet: PuppetMock,
  botUser: ContactMock,
  options: MockWorldOptions = {},
): MockWorld {
  const { mocker } = puppet
  if (activeWorlds.has(mocker)) {
    throw new Error('PuppetMock already has an active MockWorld attached')
  }
  activeWorlds.add(mocker)

  let disposed = false
  let readyEmitted = false
  const registeredBehaviors: WorldBehavior[] = []
  const worldAc = new AbortController()
  const resetReady = () => {
    readyEmitted = false
  }
  puppet.addEventListener('logout', resetReady, { signal: worldAc.signal })
  puppet.addEventListener('scan', resetReady, { signal: worldAc.signal })
  puppet.addEventListener('reset', resetReady, { signal: worldAc.signal })

  const world: MockWorld = {
    botUser,
    loginReady: async (): Promise<void> => {
      mocker.start()
      if (puppet.isLoggedIn && puppet.currentUserId !== botUser.id) {
        await puppet.logout()
      }
      if (!puppet.isLoggedIn) {
        mocker.login(botUser)
        readyEmitted = false
      }
      if (!readyEmitted) {
        readyEmitted = true
        puppet.dispatchEvent(new PUPPET.WechatyEvent('ready', { detail: { data: 'ready' } }))
      }
      await puppet.ready()
    },
    mocker,
    use (...behaviors: WorldBehavior[]) {
      registeredBehaviors.push(...behaviors)
      mocker.use(...behaviors)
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

function ensureContact (
  mocker: Mocker,
  options: Parameters<Mocker['createContact']>[0] & { id: string },
): ContactMock {
  return mocker.cacheContactPayload.has(options.id)
    ? mocker.ContactMock.load(options.id)
    : mocker.createContact(options)
}

function ensureRoom (
  mocker: Mocker,
  options: Parameters<Mocker['createRoom']>[0] & { id: string },
): RoomMock {
  return mocker.cacheRoomPayload.has(options.id)
    ? mocker.RoomMock.load(options.id)
    : mocker.createRoom(options)
}

/**
 * Attaches a general-purpose `DefaultMockWorld` (`botUser`, `alice`, `bob`, `room`)
 * to `puppet.mocker`. Contacts and rooms are seeded eagerly before `puppet.start()`.
 *
 * @param puppet - Backing `PuppetMock` instance.
 * @param options - Optional `MockWorldOptions`.
 */
export async function createMockWorld (
  puppet: PuppetMock,
  options: MockWorldOptions = {},
): Promise<DefaultMockWorld> {
  if (activeWorlds.has(puppet.mocker)) {
    throw new Error('PuppetMock already has an active MockWorld attached')
  }
  const botUser = ensureContact(puppet.mocker, { id: 'bot-user', name: 'Bot User' })
  const alice = ensureContact(puppet.mocker, {
    handle: 'alice_wx',
    id: 'alice',
    name: 'Alice',
    phone: ['+15550101'],
  })
  const bob = ensureContact(puppet.mocker, {
    handle: 'bob_wx',
    id: 'bob',
    name: 'Bob',
    phone: ['+15550102'],
  })
  const room = ensureRoom(puppet.mocker, {
    adminIdList: [botUser.id],
    id: 'room@chatroom',
    memberIdList: [botUser.id, alice.id],
    ownerId: botUser.id,
    topic: 'TCK General',
  })

  const base = attachWorldBase(puppet, botUser, options)
  const world: DefaultMockWorld = {
    ...base,
    alice,
    bob,
    room,
    use (...behaviors: WorldBehavior[]) {
      base.use(...behaviors)
      return world
    },
  }
  return world
}

/**
 * Attaches a `TCKMockWorld` with the 5 canonical TCK roles (`Anna`, `Dave`,
 * `Iris`, `Ryan`, `Sara`) and reactive TCK Peer Responder behaviors.
 *
 * @param puppet - Backing `PuppetMock` instance.
 * @param options - Optional `MockWorldOptions`.
 */
export async function createTCKMockWorld (
  puppet: PuppetMock,
  options: MockWorldOptions = {},
): Promise<TCKMockWorld> {
  if (activeWorlds.has(puppet.mocker)) {
    throw new Error('PuppetMock already has an active MockWorld attached')
  }
  const botUser = ensureContact(puppet.mocker, { id: 'bot-user', name: 'Bot User' })
  const accepter = ensureContact(puppet.mocker, {
    handle: 'anna_wx',
    id: 'anna',
    name: 'Anna',
    phone: ['+15550101'],
  })
  const decliner = ensureContact(puppet.mocker, {
    handle: 'dave_wx',
    id: 'dave',
    name: 'Dave',
    phone: ['+15550102'],
  })
  const initiator = ensureContact(puppet.mocker, {
    handle: 'iris_wx',
    id: 'iris',
    name: 'Iris',
    phone: ['+15550103'],
  })
  const responder = ensureContact(puppet.mocker, {
    handle: 'ryan_wx',
    id: 'ryan',
    name: 'Ryan',
    phone: ['+15550104'],
  })
  const stranger = ensureContact(puppet.mocker, {
    friend: false,
    handle: 'sara_wx',
    id: 'sara',
    name: 'Sara',
    phone: ['+15550199'],
  })
  const initiatorRoom = ensureRoom(puppet.mocker, {
    adminIdList: [initiator.id],
    id: 'iris-squad@chatroom',
    memberIdList: [initiator.id],
    ownerId: initiator.id,
    topic: 'Iris Squad',
  })

  /**
   * Registers TCK auto-reply (`tck:ding` -> `tck:dong`, `tck:squad-ping` ->
   * `tck:squad-pong`) and `room-invite` acceptance for `accepter`, returning a
   * cleanup callback that detaches all three listeners on world disposal.
   */
  const tckBehavior: WorldBehavior = () => {
    const onResponderMessage = (msg: Parameters<Parameters<ContactMock['on']>[1]>[0]) => {
      if (msg.talker().id !== botUser.id) return
      if (msg.text() === 'tck:ding') {
        responder.say('tck:dong').to(msg.room() ?? botUser)
      }
    }
    const onAccepterRoomInvite = async (detail: { accept: () => Promise<void> }) => {
      await detail.accept()
    }
    const onInitiatorMessage = (msg: Parameters<Parameters<ContactMock['on']>[1]>[0]) => {
      if (msg.talker().id !== botUser.id) return
      if (msg.text() === 'tck:inbound-dm') {
        initiator.say('tck:inbound-dm').to(botUser)
      }
    }

    responder.on('message', onResponderMessage)
    accepter.on('room-invite', onAccepterRoomInvite)
    initiator.on('message', onInitiatorMessage)

    return () => {
      responder.off('message', onResponderMessage)
      accepter.off('room-invite', onAccepterRoomInvite)
      initiator.off('message', onInitiatorMessage)
    }
  }

  const base = attachWorldBase(puppet, botUser, {
    behaviors: [tckBehavior, ...(options.behaviors ?? [])],
  })

  const world: TCKMockWorld = {
    ...base,
    accepter,
    decliner,
    initiator,
    initiatorRoom,
    responder,
    stranger,
    use (...behaviors: WorldBehavior[]) {
      base.use(...behaviors)
      return world
    },
  }
  return world
}
