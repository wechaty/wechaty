#!/usr/bin/env -S node --import=tsx/esm
/**
 * Exercises the puppet event bridge with real PuppetMock event delivery and
 * stubbed entity dependencies, recording bot, error, and forwarding effects,
 * plus one end-to-end dirty-event regression through a real Wechaty.
 */
import * as PUPPET from 'wechaty-puppet'
import { PuppetMock, mock } from 'wechaty-puppet-mock'
import { Code as GErrorCode, GError } from 'gerror'
import assert from 'node:assert/strict'
import { test } from 'node:test'

import type {
  Contact,
  ContactSelf,
  Friendship,
  Message,
  RoomInvitation,
  Room,
}                                             from '../user-modules/mod.ts'
import { Wechaty } from '../wechaty/mod.ts'
import {
  registerPuppetEventBridge,
} from './puppet-event-bridge.ts'

type Dependencies = Parameters<typeof registerPuppetEventBridge>[1]

/**
 * Provides harmless entity defaults and records emitted events, errors, and
 * readiness changes; dependency overrides replace behavior but keep recording
 * callbacks unless those callbacks are explicitly overridden.
 */
function createBridgeTestContext (
  overrides: Partial<Dependencies> = {},
) {
  const trace: string[] = []
  const dispatchedList: CustomEvent[] = []
  const errorList: Error[] = []

  const dependencies: Dependencies = {
    contactFind: async () => undefined,
    contactReady: async () => {},
    logoutContact: () => undefined,
    contactSelfFind: async () => undefined,
    friendshipLoad: () => ({} as unknown as Friendship),
    messageFind: async () => undefined,
    postFind: async () => undefined,
    roomFind: async () => undefined,
    roomInvitationLoad: () => ({} as unknown as RoomInvitation),
    roomReady: async () => {},
    setReady: state => trace.push(`ready:${state}`),
    dispatchEvent: (event: Event) => {
      trace.push(`bot:${event.type}`)
      dispatchedList.push(event as CustomEvent)
      return true
    },
    emitError: error => errorList.push(error),
    ...overrides,
  }

  return {
    dependencies,
    dispatchedList,
    errorList,
    trace,
  }
}

async function flushEvents (): Promise<void> {
  await new Promise<void>(resolve => setImmediate(resolve))
}

test('registers every puppet event once and keeps reset unhandled', async () => {
  const puppet = new PuppetMock()
  const { dependencies } = createBridgeTestContext()
  const eventNameList = Object.keys(PUPPET.types.PUPPET_EVENT_DICT) as PUPPET.types.PuppetEventName[]
  const listenerCountList = eventNameList.map(event => puppet.listenerCount(event))

  registerPuppetEventBridge(puppet, dependencies)

  for (const [index, event] of eventNameList.entries()) {
    const expectedDelta = event === 'reset' ? 0 : 1
    assert.equal(
      puppet.listenerCount(event) - listenerCountList[index]!,
      expectedDelta,
      `should register ${event} intentionally`,
    )
  }
})

test('error event parses serialized GErrorJSON and forwards legacy error payloads', async () => {
  const puppet = new PuppetMock()
  const { dependencies, errorList } = createBridgeTestContext()

  registerPuppetEventBridge(puppet, dependencies)

  const serialized = JSON.stringify(new GError('upstream down', { code: GErrorCode.Unavailable }))
  puppet.emit('error', { gerror: serialized })
  puppet.emit('error', new Error('legacy error'))
  await flushEvents()

  assert.equal(errorList.length, 2)
  assert.equal((errorList[0] as GError).code, GErrorCode.Unavailable)
  assert.equal(errorList[0]?.message, 'upstream down')
  assert.equal((errorList[1] as GError).code, GErrorCode.Unknown)
  assert.equal(errorList[1]?.message, 'legacy error')
})

test('message event hydrates then forwards the same object in order', async () => {
  const puppet = new PuppetMock()
  const context = createBridgeTestContext()
  const room = {
    emit: (event: string) => context.trace.push(`room:${event}`),
  } as unknown as Room
  const message = {
    room: () => room,
    listener: () => undefined,
  } as unknown as Message
  context.dependencies.messageFind = async () => message

  registerPuppetEventBridge(puppet, context.dependencies)
  puppet.emit('message', { messageId: 'message-id' })
  await flushEvents()

  assert.deepEqual(context.trace, ['bot:message', 'room:message'], 'should emit to the bot before forwarding to the room')
  assert.deepEqual(context.dispatchedList[0]?.detail, message, 'should forward the hydrated message object')
})

test('message event forwards to a listener contact when it has no room', async () => {
  const puppet = new PuppetMock()
  const context = createBridgeTestContext()
  const listener = {
    emit: (event: string) => context.trace.push(`contact:${event}`),
  } as unknown as Contact
  const message = {
    room: () => undefined,
    listener: () => listener,
  } as unknown as Message
  context.dependencies.messageFind = async () => message

  registerPuppetEventBridge(puppet, context.dependencies)
  puppet.emit('message', { messageId: 'message-id' })
  await flushEvents()

  assert.deepEqual(context.trace, ['bot:message', 'contact:message'], 'should forward to the listener contact after the bot event')
  assert.deepEqual(context.dispatchedList[0]?.detail, message, 'should forward the same hydrated message object')
})

test('message hydration failures are forwarded as errors without emitting messages', async () => {
  const puppet = new PuppetMock()
  const context = createBridgeTestContext({
    messageFind: async id => {
      if (id === 'throws') {
        throw new Error('lookup failed')
      }
      return undefined
    },
  })

  registerPuppetEventBridge(puppet, context.dependencies)
  puppet.emit('message', { messageId: 'missing' })
  puppet.emit('message', { messageId: 'throws' })
  await flushEvents()

  assert.equal(context.errorList.length, 2, 'should forward missing and rejected hydration errors')
  assert.deepEqual(context.dispatchedList, [], 'should not emit messages when hydration fails')
})

test('login, friendship, and room-join handlers preserve their event forwarding', async () => {
  const puppet = new PuppetMock()
  const context = createBridgeTestContext()
  const contact = {
    emit: (event: string) => context.trace.push(`contact:${event}`),
  } as unknown as Contact
  const contactSelf = {} as ContactSelf
  const friendship = {
    ready: async () => {},
    contact: () => contact,
  } as unknown as Friendship
  const room = {
    sync: async () => {},
    emit: (event: string) => context.trace.push(`room:${event}`),
  } as unknown as Room
  context.dependencies.contactSelfFind = async () => contactSelf
  context.dependencies.friendshipLoad = () => friendship
  context.dependencies.roomFind = async () => room
  context.dependencies.contactFind = async () => contact

  registerPuppetEventBridge(puppet, context.dependencies)
  puppet.emit('login', { contactId: 'self-id' })
  puppet.emit('friendship', { friendshipId: 'friendship-id' })
  puppet.emit('room-join', {
    roomId: 'room-id',
    inviteeIdList: ['invitee-id'],
    inviterId: 'inviter-id',
    timestamp: 1,
  })
  await flushEvents()

  assert.ok(context.dispatchedList.some(({ type, detail }) => type === 'login' && detail && typeof detail === 'object'), 'should emit login contact')
  assert.ok(context.dispatchedList.some(({ type, detail }) => type === 'friendship' && typeof detail === 'object' && 'ready' in detail), 'should emit loaded friendship')
  assert.deepEqual(
    context.trace.filter(event => event === 'bot:friendship' || event === 'contact:friendship'),
    ['bot:friendship', 'contact:friendship'],
    'should emit friendship before contact forwarding',
  )
  assert.deepEqual(context.trace.filter(event => event === 'bot:room-join' || event === 'room:join'), ['bot:room-join', 'room:join'], 'should emit room-join before room forwarding')
})

test('dirty events refresh the right entity for every DirtyType', async () => {
  const puppet = new PuppetMock()
  const context = createBridgeTestContext({
    contactReady: async id => { context.trace.push(`contactReady:${id}`) },
    roomReady: async id => { context.trace.push(`roomReady:${id}`) },
  })
  registerPuppetEventBridge(puppet, context.dependencies)

  const Dirty = PUPPET.types.Dirty
  const routes: Array<[PUPPET.types.Dirty, string[]]> = [
    [ Dirty.Contact, [ 'contactReady:id-2' ] ],
    [ Dirty.Room, [ 'roomReady:id-3' ] ],
    // A RoomMember dirty event carries a room id, not a contact id.
    [ Dirty.RoomMember, [ 'roomReady:id-4' ] ],
    [ Dirty.Message, [] ],
    [ Dirty.Friendship, [] ],
    [ Dirty.Post, [] ],
  ]
  for (const [ payloadType, expected ] of routes) {
    context.trace.length = 0
    puppet.emit('dirty', { payloadType, payloadId: `id-${payloadType}` })
    await flushEvents()
    assert.deepEqual(context.trace, expected, `DirtyType ${payloadType} should route to ${JSON.stringify(expected)}`)
  }
  assert.deepEqual(context.errorList, [], 'no handled DirtyType should emit an error')

  // Every DirtyType is covered above, so a new one fails this test until routed.
  const covered = new Set<number>([ ...routes.map(([ type ]) => type), Dirty.Unspecified ])
  assert.deepEqual(
    Object.values(Dirty).filter(type => !covered.has(type)),
    [],
    'every DirtyType should have a routing assertion',
  )
})

test('dirty events with an unspecified or unknown type emit an InvalidArgument GError', async () => {
  const puppet = new PuppetMock()
  const context = createBridgeTestContext()
  registerPuppetEventBridge(puppet, context.dependencies)

  puppet.emit('dirty', { payloadType: PUPPET.types.Dirty.Unspecified, payloadId: 'x' })
  puppet.emit('dirty', { payloadType: 99 as PUPPET.types.Dirty, payloadId: 'y' })
  await flushEvents()

  assert.equal(context.errorList.length, 2)
  for (const error of context.errorList) {
    assert.ok(GError.isGError(error))
    assert.equal(error.code, GErrorCode.InvalidArgument)
  }
  assert.match(context.errorList[1]!.message, /unknown dirty payload type: 99/)
})

test('ready and scan events update readiness and emit in order', async () => {
  const puppet = new PuppetMock()
  const context = createBridgeTestContext()

  registerPuppetEventBridge(puppet, context.dependencies)
  puppet.emit('ready', { data: 'test' })
  puppet.emit('scan', {
    qrcode: 'qrcode',
    status: PUPPET.types.ScanStatus.Waiting,
    data: 'scan-data',
  })

  assert.deepEqual(context.trace, [
    'bot:ready',
    'ready:active',
    'ready:inactive',
    'bot:scan',
  ], 'should update readiness around corresponding bot events')
})

/*
 * End to end through a real Wechaty and PuppetMock, for wechaty/wechaty#3315
 * A1: room membership changes (create, add, remove, quit) and post taps must
 * not surface as bot `error` events.
 *
 * Before the fix the bridge treated a `RoomMember` dirty event (which carries
 * a room id) as a contact id, so every membership change failed a contact
 * lookup, and a `Post` dirty event (from `post.tap()`) hit the `default`
 * branch and threw `unknown payload type: 6`.
 */

/**
 * Lets dirty events dispatched on a timer reach the bridge's async handlers.
 *
 * This test asserts an absence, so it needs a quiet window: no event marks
 * "every dirty handler has finished". A slow runner can only make a late error
 * fall outside the window (a missed failure), never fail a correct bridge.
 */
const settle = () => new Promise<void>(resolve => setTimeout(resolve, 50))

test('room membership changes and post taps emit no bot error events', { timeout: 10_000 }, async t => {
  const mocker  = new mock.Mocker()
  const puppet  = new PuppetMock({ mocker })
  const wechaty = new Wechaty({ puppet })
  const errors: unknown[] = []
  wechaty.addEventListener('error', event => { errors.push(event.detail) })

  // Registered before start() so a start that fails partway is still stopped.
  t.after(() => wechaty.stop())
  await wechaty.start()

  const [ user, mike, jane, tom ] = mocker.createContacts(4) as [ mock.ContactMock, mock.ContactMock, mock.ContactMock, mock.ContactMock ]
  mocker.login(user)
  await settle()

  const [ mikeContact, janeContact, tomContact ] = await Promise.all(
    [ mike, jane, tom ].map(contact => wechaty.Contact.find({ id: contact.id })),
  )
  assert.ok(mikeContact && janeContact && tomContact, 'should find the mocker contacts')

  const room = await wechaty.Room.create([ mikeContact, janeContact ], 'dirty-events')
  await room.add(tomContact)
  await room.remove(tomContact)
  await room.quit()
  await settle()

  const post = await wechaty.Post.builder()
    .add('hello')
    .type(PUPPET.types.Post.Moment)
    .build()
  const published = await wechaty.publish(post)
  assert.ok(published, 'publish() should return the published post')
  await published.tap(PUPPET.types.Tap.Like, true)
  await published.tap(PUPPET.types.Tap.Like, false)
  await settle()

  assert.deepEqual(
    errors.map(error => String((error as Error)?.message ?? error)),
    [],
    'no bot error events should be emitted',
  )
})

test('retiring the bridge ignores an in-flight message lookup', async () => {
  const puppet = new PuppetMock()
  const controller = new AbortController()
  const context = createBridgeTestContext()
  registerPuppetEventBridge(puppet, context.dependencies, controller.signal)

  puppet.emit('message', { messageId: 'late' })
  controller.abort()
  await flushEvents()

  assert.deepEqual(context.dispatchedList, [])
  assert.deepEqual(context.errorList, [], 'a late miss must not report an error after disposal')
})

test('logout supersedes a pending login without suppressing the next session', async () => {
  const puppet = new PuppetMock()
  const contact = { id: 'self' } as ContactSelf
  const lookup = Promise.withResolvers<ContactSelf>()
  const context = createBridgeTestContext({
    contactSelfFind: () => lookup.promise,
    logoutContact: () => contact,
  })
  registerPuppetEventBridge(puppet, context.dependencies)

  puppet.emit('login', { contactId: contact.id })
  puppet.emit('logout', { contactId: contact.id, data: 'logout' })
  lookup.resolve(contact)
  await flushEvents()
  assert.deepEqual(context.dispatchedList.map(event => event.type), ['logout'])
  assert.deepEqual(context.errorList, [])

  puppet.emit('login', { contactId: contact.id })
  await flushEvents()
  assert.deepEqual(context.dispatchedList.map(event => event.type), ['logout', 'login'])
})
