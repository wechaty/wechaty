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

import { Code, GError } from 'gerror'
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
    throw new GError('PuppetMock already has an active MockWorld attached', { code: Code.FailedPrecondition })
  }

  const { mocker } = puppet
  const botUser = ensureContactOnMocker(
    mocker,
    options.botUser ?? { id: 'bot-user', name: 'Bot User' },
  )

  activeWorlds.add(mocker)
  let disposed = false
  let disposePromise: Promise<void> | undefined
  let loginQueue: Promise<void> = Promise.resolve()
  const registeredBehaviors: WorldBehavior[] = []
  const worldAc = new AbortController()

  const assertActive = () => {
    if (disposed || worldAc.signal.aborted) {
      throw new GError('MockWorld has already been disposed', { code: Code.FailedPrecondition })
    }
  }

  /**
   * Why `loginReady()` cannot finish, called once the generation it started on
   * is gone. A failure must never read as a cancellation, which Wechaty does not
   * report, and `puppet.state` cannot tell them apart: a failed run drains in
   * `stopping` before `failed` is committed. So a stopping, stopped or failed
   * puppet is asked to admit a no-op operation, and its lifecycle's refusal
   * decides: `FAILED_PRECONDITION` while a failure drains or after it, otherwise
   * `CANCELLED`. A puppet that is starting or running again was restarted by its
   * owner: `CANCELLED`.
   */
  const interrupted = async (): Promise<GError> => {
    const message = 'PuppetMock stopped, restarted or failed during world.loginReady()'
    const { kind } = puppet.state
    if (kind === 'stopping' || kind === 'stopped' || kind === 'failed') {
      try {
        await puppet.operation(async () => undefined)
      } catch (error) {
        const refusal = GError.from(error)
        return new GError(message, { code: refusal.code, cause: refusal })
      }
    }
    return new GError(message, { code: Code.Cancelled })
  }

  /**
   * Executes one serialized login-and-readiness transition for `botUser`:
   * requires `puppet` to be `'running'` and `world` undisposed, drains any
   * external/in-flight `puppet.logout()`, logs out any different logged-in
   * contact, logs in `botUser`, dispatches `'ready'` if needed, and awaits
   * `puppet.ready({ signal: worldAc.signal })`.
   */
  const runLoginReady = async (): Promise<void> => {
    assertActive()
    const startState = puppet.state
    if (startState.kind !== 'running') {
      throw new GError(`PuppetMock must be started before calling world.loginReady() (current state: ${startState.kind})`, { code: Code.FailedPrecondition })
    }
    const generation = startState.generation

    await puppet.pendingLogout
    assertActive()
    if (puppet.state.kind !== 'running' || puppet.state.generation !== generation) {
      throw await interrupted()
    }

    mocker.start()
    if (puppet.isLoggedIn && puppet.currentUserId !== botUser.id) {
      await puppet.logout()
      assertActive()
      if (puppet.state.kind !== 'running' || puppet.state.generation !== generation) {
        throw await interrupted()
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
    await puppet.ready({ signal: worldAc.signal })
  }

  const world: MockWorld = {
    botUser,
    ensureContact: (contactOptions) => {
      assertActive()
      return ensureContactOnMocker(mocker, contactOptions)
    },
    ensureRoom: (roomOptions) => {
      assertActive()
      return ensureRoomOnMocker(mocker, roomOptions)
    },
    loginReady: (): Promise<void> => {
      if (disposed || worldAc.signal.aborted) {
        return Promise.reject(new GError('MockWorld has already been disposed', { code: Code.FailedPrecondition }))
      }
      const next = loginQueue.then(runLoginReady, runLoginReady)
      loginQueue = next.catch(() => undefined)
      return next
    },
    mocker,
    use (...behaviors: WorldBehavior[]) {
      assertActive()
      // Wrap each behavior per world so unuse() only stops this world's registrations.
      const owned = behaviors.map((b): WorldBehavior => (m) => b(m))
      mocker.use(...owned)
      registeredBehaviors.push(...owned)
      return this
    },
    [Symbol.asyncDispose]: (): Promise<void> => {
      if (disposePromise) return disposePromise
      disposePromise = (async () => {
        worldAc.abort()
        await loginQueue
        try {
          mocker.unuse(...registeredBehaviors)
        } finally {
          registeredBehaviors.length = 0
          disposed = true
          activeWorlds.delete(mocker)
        }
      })()
      return disposePromise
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
