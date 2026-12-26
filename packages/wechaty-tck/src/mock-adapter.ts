/**
 * Shared adapter factory for `TCKMockWorld`-backed presets (`mock` and `service`).
 *
 * Why this module exists:
 * Centralizes TCK peer role lookups (`Anna`, `Dave`, `Iris`, `Ryan`, `Sara`),
 * receiver-side observation of requests, invitations and messages, the
 * outbound room-invitation trigger (`inviteToRoom`), and
 * `withWatchdog`-bounded `session.act()` execution so simulated presets only
 * define how their `Wechaty` + `TCKMockWorld` instance is constructed and disposed.
 */

import { FileBox } from 'file-box'
import type { Contact, Room, Wechaty } from 'wechaty'

import { invokeAdapterPrompt, withWatchdog } from './helpers.ts'
import type { TCKMockWorld } from './mock-world.ts'
import type { WechatyTCKAdapter } from './types.ts'

/**
 * Runtime session handle returned by a simulated preset before `wechaty-tck`
 * attaches peer observers, `act()`, and `[Symbol.asyncDispose]()`.
 */
export interface SimulatedRuntimeSession {
  bot: Wechaty
  dispose: () => Promise<void>
  world: TCKMockWorld
}

/**
 * Options for building a `WechatyTCKAdapter` from a simulated runtime factory.
 */
export interface SimulatedTCKAdapterOptions extends Pick<WechatyTCKAdapter, 'scope' | 'unsupportedCapabilities' | 'negativeObservationMs'> {
  createRuntimeSession: (options: { autoLogin: boolean }) => Promise<SimulatedRuntimeSession>
  name: string
  teardown?: () => Promise<void> | void
  timeoutSeconds: number
}

/**
 * Sends `contact` an invitation to `room` from the bot, so the invitee decides
 * whether to join (`ROOM-INV-01..02`).
 *
 * Wechaty's public `Room.add()` has no invite-only mode, so this uses the
 * Puppet SPI's `roomAdd(roomId, contactId, inviteOnly = true)` on the room's
 * own bot. On the `service` preset the call crosses the gRPC wire and the
 * server-side `PuppetMock` delivers the invitation to the `TCKMockWorld`
 * contact, whose behavior (`Anna` accepts, `Dave` ignores) decides the outcome.
 * It must never fall back to a direct add: that would make the decliner join
 * and turn the suite's negative check into a false failure, or hide a puppet
 * that ignores `inviteOnly`.
 *
 * Resolves once the invitation is sent, not when it is accepted.
 */
async function inviteToRoom (room: Room, contact: Contact): Promise<void> {
  await room.wechaty.puppet.roomAdd(room.id, contact.id, true)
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
        observeFriendRequest: (contactId, hello) => {
          const { botUser, decliner } = runtime.world
          let received = false
          decliner.addEventListener('friend-request', ({ detail }) => {
            if (detail.senderId === botUser.id && detail.receiverId === contactId && detail.hello === hello) {
              received = true
            }
          }, { signal: ac.signal })
          return () => received
        },
        accepterInvitations: signal => runtime.world.accepter.events('room-invite', { signal }),
        declinerInvitations: signal => runtime.world.decliner.events('room-invite', { signal }),
        accepterMessages: signal => runtime.world.accepter.events('message', { signal }),
        responderRoomMessages: (roomId, signal) => {
          // PuppetMock dispatches to the room, not each member's direct inbox.
          const room = runtime.world.mocker.RoomMock.load(roomId)
          const messages = room.events('message', { signal })
          return (async function * () {
            for await (const msg of messages) {
              if (!room.payload.memberIdList.includes(runtime.world.responder.id)) continue
              const { payload } = msg
              if (payload.roomId) {
                yield {
                  id: msg.id, roomId: payload.roomId, talkerId: msg.talker().id,
                  mentionIdList: ('mentionIdList' in payload && payload.mentionIdList) || [], type: msg.type(),
                }
              }
            }
          })()
        },
        responderMessages: signal => {
          const { responder, mocker } = runtime.world
          // Subscribe eagerly. Decode the world's delivered record independently
          // of the sending SDK's file, URL and location accessors.
          const messages = responder.events('message', { signal })
          return (async function * () {
            for await (const msg of messages) {
              const file = mocker.cacheFileBoxPayload.get(msg.id)
              yield {
                id: msg.id,
                type: () => msg.type(),
                talker: () => msg.talker(),
                listener: () => msg.listener(),
                room: () => msg.room(),
                text: () => msg.text(),
                fileBytes: file && await FileBox.fromJSON(file).toBuffer(),
                link: mocker.cacheMessageUrlPayload.get(msg.id),
                location: mocker.cacheMessageLocationPayload.get(msg.id),
              }
            }
          })()
        },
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
    inviteToRoom,
    name: options.name,
    scope: options.scope,
    unsupportedCapabilities: options.unsupportedCapabilities,
    negativeObservationMs: options.negativeObservationMs ?? 200,
    ...(options.teardown ? { teardown: options.teardown } : {}),
    timeoutSeconds: options.timeoutSeconds,
  }
  return adapter
}
