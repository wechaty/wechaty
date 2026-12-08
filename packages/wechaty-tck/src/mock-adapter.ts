/**
 * Shared adapter factory for `TCKMockWorld`-backed presets (`mock` and `service`).
 *
 * Why this module exists:
 * Centralizes TCK peer role lookups (`Anna`, `Dave`, `Iris`, `Ryan`, `Sara`),
 * reactive peer event handlers (`tck:squad-ping`, `tck:add-friend`), and
 * `withWatchdog`-bounded `session.act()` execution so simulated presets only
 * define how their `Wechaty` + `TCKMockWorld` instance is constructed and disposed.
 */

import { types, type Wechaty } from 'wechaty'

import { invokeAdapterPrompt, withWatchdog } from './helpers.ts'
import type { TCKMockWorld } from './mock-world.ts'
import type { WechatyTCKAdapter } from './types.ts'

/**
 * Runtime session handle returned by a simulated preset before `wechaty-tck`
 * attaches shared peer listeners, `act()`, and `[Symbol.asyncDispose]()`.
 */
export interface SimulatedRuntimeSession {
  bot: Wechaty
  dispose: () => Promise<void>
  world: TCKMockWorld
}

/**
 * Options for building a `WechatyTCKAdapter` from a simulated runtime factory.
 */
export interface SimulatedTCKAdapterOptions {
  createRuntimeSession: (options: { autoLogin: boolean }) => Promise<SimulatedRuntimeSession>
  name: string
  teardown?: () => Promise<void> | void
  timeoutSeconds: number
}

/**
 * Attaches reactive TCK peer handlers (`tck:squad-ping` -> `tck:squad-pong`
 * and `tck:add-friend` -> `Friendship.Confirm`) to `bot` under `signal`.
 */
function attachTCKPeerListeners (bot: Wechaty, world: TCKMockWorld, signal: AbortSignal): void {
  bot.addEventListener('message', ({ detail: msg }) => {
    if (msg.talker().id !== world.botUser.id) return
    const room = msg.room()
    if (room && msg.text() === 'tck:squad-ping') {
      const mockRoom = world.mocker.RoomMock.load(room.id)
      world.responder.say('tck:squad-pong').to(mockRoom)
      world.accepter.say('tck:squad-pong').to(mockRoom)
    }
  }, { signal })

  bot.addEventListener('friendship', ({ detail: f }) => {
    if (
      f.type() === types.Friendship.Verify
      && f.contact().id === world.stranger.id
      && f.hello() === 'tck:add-friend'
    ) {
      world.mocker.receiveFriendship(world.stranger, f.hello(), types.Friendship.Confirm)
    }
  }, { signal })
}

/**
 * Builds a complete `WechatyTCKAdapter` around a simulated `Wechaty` +
 * `TCKMockWorld` runtime factory, keeping presets free of duplicated peer
 * protocol and `act()` boilerplate.
 */
export function createSimulatedTCKAdapter (options: SimulatedTCKAdapterOptions): WechatyTCKAdapter {
  const adapter: WechatyTCKAdapter = {
    createSession: async ({ autoLogin = true } = {}) => {
      const runtime = await options.createRuntimeSession({ autoLogin })
      const ac = new AbortController()
      attachTCKPeerListeners(runtime.bot, runtime.world, ac.signal)

      return {
        act: ({ mock: mockFn, prompt, wait }) => withWatchdog(
          Promise.all([
            Promise.resolve().then(() => (
              mockFn ? mockFn(runtime.world) : invokeAdapterPrompt(adapter, prompt, runtime.bot)
            )),
            wait,
          ]).then(([, result]) => result),
          options.timeoutSeconds * 1000,
          `${options.name} act`,
        ),
        bot: runtime.bot,
        world: runtime.world,
        [Symbol.asyncDispose]: async () => {
          ac.abort()
          await runtime.dispose()
        },
      }
    },
    findAccepter:  async (bot) => (await bot.Contact.find({ name: 'Anna' }))!,
    findDecliner:  async (bot) => (await bot.Contact.find({ name: 'Dave' }))!,
    findInitiator: async (bot) => (await bot.Contact.find({ name: 'Iris' }))!,
    findResponder: async (bot) => (await bot.Contact.find({ name: 'Ryan' }))!,
    friendSearchTarget: { handle: 'sara_wx', name: 'Sara', phone: '+15550199' },
    name: options.name,
    negativeObservationMs: 200,
    ...(options.teardown ? { teardown: options.teardown } : {}),
    timeoutSeconds: options.timeoutSeconds,
  }
  return adapter
}
