/**
 * Shared adapter factory for `TCKMockWorld`-backed presets (`mock` and `service`).
 *
 * Why this module exists:
 * Centralizes TCK peer role lookups (`Anna`, `Dave`, `Iris`, `Ryan`, `Sara`),
 * reactive peer event handlers (`tck:squad-ping`, `tck:add-friend`), the
 * outbound room-invitation trigger (`inviteToRoom`), and
 * `withWatchdog`-bounded `session.act()` execution so simulated presets only
 * define how their `Wechaty` + `TCKMockWorld` instance is constructed and disposed.
 */

import { FileBox } from 'file-box'
import { types, type Contact, type Room, type Wechaty } from 'wechaty'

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

  // Either the prompt or the peer receipt can arrive first.
  const inbox = new Set<string>()
  let expected: string | undefined
  const accept = () => {
    if (signal.aborted || !expected || !inbox.delete(expected)) return
    const hello = expected
    expected = undefined
    world.mocker.contactPayload(world.stranger.id).friend = true
    world.mocker.receiveFriendship(world.stranger, hello, types.Friendship.Confirm)
  }
  world.acceptRequest = hello => { expected = hello; accept() }
  world.stranger.addEventListener('friend-request', ({ detail }) => {
    if (detail.senderId !== world.botUser.id || detail.receiverId !== world.stranger.id) return
    inbox.add(detail.hello)
    accept()
  }, { signal })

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
      // A receipt or the adapter watchdog can settle act before its callback.
      const callbacks = new Set<Promise<unknown>>()
      let drainRequested = false
      function track<T> (callback: Promise<T>) {
        drainRequested = false
        callbacks.add(callback)
        const done = () => { callbacks.delete(callback) }
        void callback.then(done, done)
        return callback
      }
      attachTCKPeerListeners(runtime.bot, runtime.world, ac.signal)
      const texts = new Set<string>()
      const invitations = new Set<string>()
      const { responder, accepter, botUser, decliner } = runtime.world
      responder.addEventListener("message", ({ detail: msg }) => {
        if (msg.talker().id === botUser.id && !msg.room() && msg.listener()?.id === responder.id) texts.add(msg.text() ?? "")
      }, { signal: ac.signal })
      accepter.addEventListener("room-invite", ({ detail: { invitation } }) => {
        if (invitation.inviterId === botUser.id && invitation.receiverId === accepter.id) invitations.add(invitation.topic)
      }, { signal: ac.signal })

      decliner.addEventListener('room-invite', ({ detail: { invitation } }) => {
        if (invitation.inviterId === botUser.id && invitation.receiverId === decliner.id) invitations.add('decline:' + invitation.topic)
      }, { signal: ac.signal })
      const messages = new Map<string, readonly string[]>()
      const existing = runtime.world.ensureRoom({
        id: 'existing@chatroom', topic: 'Existing room', ownerId: botUser.id,
        memberIdList: [responder.id, accepter.id, botUser.id],
      })
      runtime.world.mocker.cacheRoomAnnounce.set(existing.id, 'Fixture notice')
      existing.addEventListener('message', ({ detail: m }) => {
        if (m.type() === types.Message.Text && m.talker().id === botUser.id && m.payload.roomId === existing.id && existing.payload.memberIdList.includes(responder.id)) {
          messages.set(m.text() ?? '', ('mentionIdList' in m.payload && m.payload.mentionIdList) || [])
        }
      }, { signal: ac.signal })
      return {
        roomMessage: (id, text, mention) => id === existing.id && [...messages].some(([body, ids]) =>
          (mention ? body.endsWith(text) && ids.includes(mention) : body === text)),
        structuredMention: (id, who) => {
          const m = runtime.world.mocker.cacheMessagePayload.get(id)
          return Boolean(m && 'mentionIdList' in m && m.mentionIdList?.includes(who))
        },
        peerTopic: id => runtime.world.mocker.cacheRoomPayload.get(id)?.topic,
        peerAnnouncement: id => runtime.world.mocker.cacheRoomAnnounce.get(id),
        fixturePostId: () => {
          const id = crypto.randomUUID()
          runtime.world.mocker.cachePostPayload.set(id, {
            id, type: types.Post.Moment, contactId: responder.id, sayableList: [],
            timestamp: Date.now(), counter: { children: 0, descendant: 0, taps: {} },
          })
          return id
        },
        visiblePost: text => {
          const { mocker } = runtime.world
          for (const [id, post] of mocker.cachePostPayload) {
            if (post.contactId === botUser.id && post.sayableList.some(mid => mocker.cacheMessagePayload.get(mid)?.text === text)) return id
          }
          return undefined
        },
        visibleLike: id => runtime.world.mocker.cacheTapPayload.get(id)?.[types.Tap.Like]?.contactId.includes(botUser.id) ?? false,
        act: ({ mock: mockFn, prompt, wait }) => withWatchdog(
          Promise.all([
            track(Promise.resolve().then(() => (
              mockFn ? mockFn(runtime.world) : invokeAdapterPrompt(adapter, prompt, runtime.bot)
            ))),
            wait,
          ]).then(([, result]) => result),
          options.timeoutSeconds * 1000,
          `${options.name} act`,
        ),
        bot: runtime.bot,
        accountHasTag: id => runtime.world.mocker.cacheTagContacts.has(id),
        textReceived: (id, text) => id === responder.id && texts.has(text),
        invitationReceived: (id, topic) => id === accepter.id ? invitations.has(topic) : id === decliner.id && invitations.has('decline:' + topic),
        invitedRoomId: id => {
          const invitation = runtime.world.mocker.cacheRoomInvitationPayload.get(id)
          const room = runtime.world.mocker.cacheRoomInvitationRoomId.get(id)
          return invitation?.receiverId === botUser.id && invitation.inviterId === runtime.world.initiator.id
            && room === runtime.world.initiatorRoom.id ? room : undefined
        },
        initialRoomMembers: id => runtime.world.mocker.cacheRoomPayload.get(id)?.memberIdList.slice(),
        peerInRoom: (room, id) => runtime.world.mocker.RoomMock.load(room).payload.memberIdList.includes(id),
        observeFriendRequest: (contactId, hello) => {
          const { botUser, decliner } = runtime.world
          let received = false
          if (contactId !== decliner.id && contactId !== runtime.world.stranger.id) return () => false
          const target = contactId === decliner.id ? decliner : runtime.world.stranger
          target.addEventListener('friend-request', ({ detail }) => {
            if (detail.senderId === botUser.id && detail.receiverId === contactId && detail.hello === hello) {
              received = true
            }
          }, { signal: ac.signal })
          return () => received
        },
        accepterMessages: signal => runtime.world.accepter.events('message', { signal }),
        inboundMediaName: id => runtime.world.mocker.cacheFileBoxPayload.get(id)?.name,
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
                download: file ? async () => FileBox.fromJSON(file).toBuffer() : undefined,
                link: mocker.cacheMessageUrlPayload.get(msg.id),
                location: mocker.cacheMessageLocationPayload.get(msg.id),
              }
            }
          })()
        },
        world: runtime.world,
        drainPrompts: async () => { drainRequested = true; await Promise.allSettled(callbacks) },
        [Symbol.asyncDispose]: async () => {
          ac.abort()
          try {
            // Direct callers lack the runner's separate cleanup deadline.
            if (!drainRequested && callbacks.size) {
              await withWatchdog(Promise.allSettled(callbacks), options.timeoutSeconds * 1000, 'prompt cleanup')
            }
          } finally {
            await runtime.dispose()
          }
        },
      }
    },
    findTestRoom: async bot => bot.Room.find({ id: 'existing@chatroom' }),
    expectedAlias: "TCK peer",
    expectedPhone: "+15550104",
    findAccepter:  async (bot) => (await bot.Contact.find({ name: 'Anna' }))!,
    findDecliner:  async (bot) => (await bot.Contact.find({ name: 'Dave' }))!,
    findInitiator: async (bot) => (await bot.Contact.find({ name: 'Iris' }))!,
    findResponder: async (bot) => (await bot.Contact.find({ id: 'ryan' }))!,
    friendSearchTarget: { id: 'sara', handle: 'sara_wx', name: 'Sara', phone: '+15550199' },
    inviteToRoom,
    name: options.name,
    negativeObservationMs: 200,
    ...(options.teardown ? { teardown: options.teardown } : {}),
    timeoutSeconds: options.timeoutSeconds,
  }
  return adapter
}
