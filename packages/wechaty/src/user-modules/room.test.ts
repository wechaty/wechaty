#!/usr/bin/env node
/**
 *   Wechaty Chatbot SDK - https://github.com/wechaty/wechaty
 *
 *   @copyright 2016 Huan LI (李卓桓) <https://github.com/huan>, and
 *                   Wechaty Contributors <https://github.com/wechaty>.
 *
 *   Licensed under the Apache License, Version 2.0 (the "License");
 *   you may not use this file except in compliance with the License.
 *   You may obtain a copy of the License at
 *
 *       http://www.apache.org/licenses/LICENSE-2.0
 *
 *   Unless required by applicable law or agreed to in writing, software
 *   distributed under the License is distributed on an "AS IS" BASIS,
 *   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 *   See the License for the specific language governing permissions and
 *   limitations under the License.
 *
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'

import { Code, GError } from 'gerror'

import * as PUPPET from 'wechaty-puppet'
import { PuppetMock }   from 'wechaty-puppet-mock'

import { Wechaty } from '../wechaty/mod.ts'
import type {
  RoomImpl,
  RoomProtectedProperty,
}                         from './room.ts'

test('findAll()', async t => {
  const EXPECTED_ROOM_ID      = 'test-id'
  const EXPECTED_ROOM_TOPIC   = 'test-topic'
  const EXPECTED_ROOM_ID_LIST = [ EXPECTED_ROOM_ID ]

  const puppet = new PuppetMock()
  const wechaty = new Wechaty({ puppet })
  let started = false
  t.after(async () => {
    if (started) {
      await wechaty.stop()
    }
  })

  started = true
  await wechaty.start()

  t.mock.method(puppet, 'roomSearch', async () => EXPECTED_ROOM_ID_LIST)
  // Room.ready() also loads the member list, which the 2.0 mock reads from its
  // Mocker; this room exists only in the stubbed payload.
  t.mock.method(puppet, 'roomMemberList', async () => [])
  t.mock.method(puppet, 'roomPayload', async () => {
    await new Promise(resolve => setImmediate(resolve))
    return {
      topic: EXPECTED_ROOM_TOPIC,
    } as PUPPET.payloads.Room
  })

  const roomList = await wechaty.Room.findAll()
  assert.equal(roomList.length, 1, 'should find 1 room')
  assert.equal(await roomList[0]!.topic(), EXPECTED_ROOM_TOPIC, 'should get topic from payload')

  await wechaty.stop()
  started = false
})

test('room.say() smoke testing', async t => {

  const callback = t.mock.fn()

  const puppet = new PuppetMock()
  const wechaty = new Wechaty({ puppet })

  const bot = puppet.mocker.createContact()
  puppet.mocker.login(bot)

  let started = false
  t.after(async () => {
    if (started) {
      await wechaty.stop()
    }
  })

  started = true
  await wechaty.start()

  const EXPECTED_ROOM_ID         = 'roomId'
  const EXPECTED_ROOM_TOPIC      = 'test-topic'
  const EXPECTED_CONTACT_1_ID    = 'contact1'
  const EXPECTED_CONTACT_1_ALIAS = 'little1'
  const EXPECTED_CONTACT_2_ID    = 'contact2'
  const EXPECTED_CONTACT_2_ALIAS = 'big2'
  const CONTACT_MAP: { [contactId: string]: string } = {}
  CONTACT_MAP[EXPECTED_CONTACT_1_ID] = EXPECTED_CONTACT_1_ALIAS
  CONTACT_MAP[EXPECTED_CONTACT_2_ID] = EXPECTED_CONTACT_2_ALIAS

  t.mock.method(puppet, 'roomMemberPayload', async (_roomId: string, contactId: string) => {
    await new Promise(resolve => setImmediate(resolve))
    return {
      id: contactId,
      roomAlias: CONTACT_MAP[contactId],
    } as PUPPET.payloads.RoomMember
  })
  t.mock.method(puppet, 'roomPayload', async () => {
    await new Promise(resolve => setImmediate(resolve))
    return {
      topic: EXPECTED_ROOM_TOPIC,
    } as PUPPET.payloads.Room
  })
  t.mock.method(puppet, 'roomMemberList', async () => [ EXPECTED_CONTACT_1_ID, EXPECTED_CONTACT_2_ID ])
  t.mock.method(puppet, 'contactPayload', async (contactId: string) => {
    await new Promise(resolve => setImmediate(resolve))
    return {
      id: contactId,
    } as PUPPET.payloads.Contact
  })
  t.mock.method(puppet, 'messageSendText', callback)

  const fakeIdSearcher = async (...args: any[]) => {
    await new Promise(setImmediate)
    return [ args[0].id ]
  }
  t.mock.method(puppet, 'contactSearch', fakeIdSearcher)
  t.mock.method(puppet, 'roomSearch', fakeIdSearcher)

  const room = await wechaty.Room.find({ id: EXPECTED_ROOM_ID })
  const contact1 = await wechaty.Contact.find({ id: EXPECTED_CONTACT_1_ID })
  const contact2 = await wechaty.Contact.find({ id: EXPECTED_CONTACT_2_ID })

  if (!room || !contact1 || !contact2) {
    throw new Error('find by id: not found')
  }
  // await contact1.sync()
  // await contact2.sync()
  // await room.sync()

  await t.test('say with Tagged Template', async () => {
    callback.mock.resetCalls()
    await room.say`To be ${contact1} or not to be ${contact2}`

    assert.deepStrictEqual(callback.mock.calls[0]?.arguments, [
      // { contactId: EXPECTED_CONTACT_1_ID, roomId: EXPECTED_ROOM_ID },
      EXPECTED_ROOM_ID,
      'To be @little1 or not to be @big2',
      [ EXPECTED_CONTACT_1_ID, EXPECTED_CONTACT_2_ID ],
    ], 'Tagged Template say should be matched')
  })

  await t.test('say with regular mention contact', async () => {
    callback.mock.resetCalls()
    await room.say('Yo', contact1)

    assert.deepStrictEqual(callback.mock.calls[0]?.arguments, [
      // { contactId: EXPECTED_CONTACT_1_ID, roomId: EXPECTED_ROOM_ID },
      EXPECTED_ROOM_ID,
      '@little1 Yo',
      [ EXPECTED_CONTACT_1_ID ],
    ], 'Single mention should work with old ways')
  })

  await t.test('say with multiple mention contact', async () => {
    callback.mock.resetCalls()
    await room.say('hey buddies, let\'s party', contact1, contact2)

    assert.deepStrictEqual(callback.mock.calls[0]?.arguments, [
      // { contactId: EXPECTED_CONTACT_1_ID, roomId: EXPECTED_ROOM_ID },
      EXPECTED_ROOM_ID,
      '@little1 @big2 hey buddies, let\'s party',
      [ EXPECTED_CONTACT_1_ID, EXPECTED_CONTACT_2_ID ],
    ], 'Multiple mention should work with new way')
  })

  await wechaty.stop()
  started = false
})

test('ProtectedProperties', async _t => {
  type NotExistInWechaty = Exclude<RoomProtectedProperty, keyof RoomImpl>
  type NotExistTest = NotExistInWechaty extends never ? true : false

  const noOneLeft: NotExistTest = true
  assert.ok(noOneLeft, 'should match Wechaty properties for every protected property')
})

test('Room refusals carry the code that tells the caller what to do', { timeout: 10_000 }, async t => {
  const wechaty = new Wechaty({ puppet: new PuppetMock() })
  await wechaty.start()
  t.after(() => wechaty.stop())

  const contact = (wechaty.Contact as any).load('contact-id')
  await assert.rejects(wechaty.Room.create([ contact ]), (e: unknown) => GError.hasCode(e, Code.InvalidArgument), 'create() with one contact')
  await assert.rejects((wechaty.Room as any).load('room-id').topic(), (e: unknown) => GError.hasCode(e, Code.FailedPrecondition), 'topic() before ready()')
})

test('Room.find() resolves undefined only for NOT_FOUND; ready() skips vanished members and rejects other failures', { timeout: 10_000 }, async t => {
  const puppet = new PuppetMock()
  const wechaty = new Wechaty({ puppet })
  const errors: unknown[] = []
  wechaty.addEventListener('error', ({ detail }) => { errors.push(detail) })
  await wechaty.start()
  t.after(() => wechaty.stop())

  const notFound = new GError('gone', { code: Code.NotFound })
  const unavailable = new GError('backend down', { code: Code.Unavailable })
  let members = [ 'member', 'gone' ]
  t.mock.method(puppet, 'roomPayload', async (id: string) => {
    if (id === 'unavailable') { throw unavailable }
    if (id === 'gone') { throw notFound }
    return { adminIdList: [], id, memberIdList: members, topic: id } as PUPPET.payloads.Room
  })
  t.mock.method(puppet, 'roomMemberList', async () => members)
  t.mock.method(puppet, 'contactPayload', async (id: string) => {
    if (id === 'gone') { throw notFound }
    if (id === 'unavailable') { throw unavailable }
    return { id, name: id, type: PUPPET.types.Contact.Individual } as PUPPET.payloads.Contact
  })

  assert.equal(await wechaty.Room.find({ id: 'gone' }), undefined, 'a missing room is undefined')
  await assert.rejects(wechaty.Room.find({ id: 'unavailable' }), (e: unknown) => GError.hasCode(e, Code.Unavailable), 'any other failure rejects')
  assert.ok(await wechaty.Room.find({ id: 'room' }), 'a member that left is skipped while the room loads')

  members = [ 'member', 'unavailable' ]
  await assert.rejects(wechaty.Room.find({ id: 'room-2' }), (e: unknown) => GError.hasCode(e, Code.Unavailable), 'a member that fails to load rejects the room')
  await assert.rejects(wechaty.Room.find({ id: 'room-2' }), (e: unknown) => GError.hasCode(e, Code.Unavailable), 'a failed ready() leaves the room not ready, so the next find() retries')
  members = [ 'member' ]
  assert.ok(await wechaty.Room.find({ id: 'room-2' }), 'the room loads once its members do')

  members = [ 'member' ]
  const search = t.mock.method(puppet, 'roomSearch', async () => [ 'room-3', 'gone' ])
  assert.deepEqual((await wechaty.Room.findAll()).map(r => r.id), [ 'room-3' ], 'a room that vanished after the search is skipped')
  search.mock.mockImplementation(async () => [ 'room-3', 'unavailable' ])
  await assert.rejects(wechaty.Room.findAll(), (e: unknown) => GError.hasCode(e, Code.Unavailable), 'a failed lookup rejects findAll()')
  search.mock.mockImplementation(async () => { throw unavailable })
  await assert.rejects(wechaty.Room.findAll(), (e: unknown) => GError.hasCode(e, Code.Unavailable), 'a failed search rejects findAll()')

  assert.deepEqual(errors, [], 'a lookup with a caller never also emits')
})

test('an older in-flight Room fetch never overwrites a newer payload', { timeout: 10_000 }, async t => {
  const puppet = new PuppetMock()
  const wechaty = new Wechaty({ puppet })
  await wechaty.start()
  t.after(() => wechaty.stop())

  // The first fetch is held until released and returns stale data; later ones return fresh data.
  let release: () => void = () => {}
  let fetches = 0
  const fetchFor = async <T> (stale: T, fresh: T): Promise<T> => {
    if (++fetches === 1) {
      await new Promise<void>(resolve => { release = resolve })
      return stale
    }
    return fresh
  }
  t.mock.method(puppet, 'roomPayload', async (id: string) => fetchFor(
    { adminIdList: [], id, memberIdList: [], topic: 'stale' } as PUPPET.payloads.Room,
    { adminIdList: [], id, memberIdList: [], topic: 'fresh' } as PUPPET.payloads.Room,
  ))
  t.mock.method(puppet, 'roomMemberList', async () => [])

  const room = (wechaty.Room as any).load('room-id')
  const slow = room.ready()
  await room.ready(true)
  release()
  await slow
  assert.equal(await room.topic(), 'fresh')
})

test('an awaited Room ready() leaves a payload even while a newer fetch is in flight', { timeout: 10_000 }, async t => {
  const puppet = new PuppetMock()
  const wechaty = new Wechaty({ puppet })
  await wechaty.start()
  t.after(() => wechaty.stop())

  // The first fetch answers at once; the second is held until released.
  let release: () => void = () => {}
  let fetches = 0
  t.mock.method(puppet, 'roomPayload', async (id: string) => {
    const topic = ++fetches === 1 ? 'first' : 'second'
    if (topic === 'second') {
      await new Promise<void>(resolve => { release = resolve })
    }
    return { adminIdList: [], id, memberIdList: [], topic } as PUPPET.payloads.Room
  })
  t.mock.method(puppet, 'roomMemberList', async () => [])

  const room = (wechaty.Room as any).load('room-id')
  const first = room.ready(true)
  const second = room.ready(true)
  await first
  assert.equal(room.isReady(), true, 'the awaited ready() published although a newer fetch is still running')
  assert.equal(await room.topic(), 'first')
  release()
  await second
  assert.equal(await room.topic(), 'second', 'the newer fetch publishes when it finishes')
})

test('Room.create(), readMark() and RoomInvitation.accept() reject with the puppet code and emit nothing', { timeout: 10_000 }, async t => {
  const puppet = new PuppetMock()
  const wechaty = new Wechaty({ puppet })
  const errors: unknown[] = []
  wechaty.addEventListener('error', ({ detail }) => { errors.push(detail) })
  await wechaty.start()
  t.after(() => wechaty.stop())

  const denied = async () => { throw new GError('denied', { code: Code.PermissionDenied }) }
  for (const method of [ 'roomCreate', 'conversationReadMark', 'roomInvitationAccept' ] as const) {
    t.mock.method(puppet, method, denied)
  }
  const isDenied = (e: unknown) => GError.hasCode(e, Code.PermissionDenied)
  const contacts = [ (wechaty.Contact as any).load('a'), (wechaty.Contact as any).load('b') ]
  await assert.rejects(wechaty.Room.create(contacts), isDenied, 'create()')
  await assert.rejects((wechaty.Room as any).load('room-id').readMark(true), isDenied, 'readMark(set)')
  await assert.rejects(wechaty.RoomInvitation.load('invitation-id').accept(), isDenied, 'RoomInvitation.accept()')
  assert.deepEqual(errors, [], 'the caller owns the failure (ERRORS.md rule 6)')
})

test('RoomInvitation.accept() resolves once the puppet accepts, even if the invitation payload is gone', { timeout: 10_000 }, async t => {
  const puppet = new PuppetMock()
  const wechaty = new Wechaty({ puppet })
  await wechaty.start()
  t.after(() => wechaty.stop())

  const accepted: string[] = []
  t.mock.method(puppet, 'roomInvitationAccept', async (id: string) => { accepted.push(id) })
  t.mock.method(puppet, 'roomInvitationPayload', async () => { throw new GError('gone', { code: Code.NotFound }) })
  await wechaty.RoomInvitation.load('invitation-id').accept()
  assert.deepEqual(accepted, [ 'invitation-id' ])
})

test('Room.topic(newTopic) rejects with the puppet\'s error, and a read after a successful set sees the new topic', { timeout: 10_000 }, async t => {
  const puppet = new PuppetMock()
  const wechaty = new Wechaty({ puppet })
  const errors: unknown[] = []
  wechaty.addEventListener('error', ({ detail }) => { errors.push(detail) })
  await wechaty.start()
  t.after(() => wechaty.stop())

  // The backend's topic. Mocking the raw payload keeps the Puppet's payload
  // cache in the path, so the read-back must invalidate it. `roomTopic` emits
  // no `room-topic` event here, so only `Room` itself can refresh the topic.
  let backendTopic = 'old'
  let backendDown = false
  t.mock.method(puppet, 'roomRawPayload', async (id: string) => {
    if (backendDown) { throw new GError('backend down', { code: Code.Unavailable }) }
    return { adminIdList: [], id, memberIdList: [], topic: backendTopic } as PUPPET.payloads.Room
  })
  t.mock.method(puppet, 'roomMemberList', async () => [])
  t.mock.method(puppet, 'roomTopic', async (_id: string, topic?: string): Promise<string | undefined> => {
    if (topic === undefined) { return backendTopic }
    if (topic === 'denied') { throw new GError('not the room owner', { code: Code.PermissionDenied }) }
    backendTopic = topic
    return undefined
  })

  const room = await wechaty.Room.find({ id: 'room-id' })
  assert.ok(room)

  await assert.rejects(room.topic('denied'), (e: unknown) => GError.hasCode(e, Code.PermissionDenied), 'a refused set rejects with the puppet\'s code')
  assert.equal(await room.topic(), 'old', 'a refused set leaves the topic unchanged')

  await room.topic('new')
  assert.equal(await room.topic(), 'new', 'the read after a successful set returns the new topic')

  assert.deepEqual(errors, [], 'a refused set rejects its caller and never also emits')

  // A set that took effect never rejects for a failed read-back: the read
  // rejects instead, with the read's code, and the next read retries. (The
  // read's dirty step also starts the bridge's background room refresh, which
  // has no caller and may report the outage on `error`, so `errors` is not
  // checked from here on.)
  backendDown = true
  await room.topic('newer')
  await assert.rejects(room.topic(), (e: unknown) => GError.hasCode(e, Code.Unavailable), 'the read-back failure belongs to the read')
  backendDown = false
  assert.equal(await room.topic(), 'newer', 'the next read catches up with the set')
})

test('alias refresh invalidates one member before reading it', { timeout: 10000 }, async t => {
  const puppet = new PuppetMock()
  const bot = new Wechaty({ puppet })
  t.after(() => bot.stop())
  await bot.start()
  t.mock.method(puppet, 'roomPayload', async () => ({ id: 'team', topic: 'Team' }))
  t.mock.method(puppet, 'roomMemberList', async () => [])
  t.mock.method(puppet, 'contactPayload', async () => ({ id: 'alice', name: 'Alice' }))
  const room = await bot.Room.find({ id: 'team' })
  const alice = await bot.Contact.find({ id: 'alice' })
  assert.ok(room && alice)

  const calls: string[] = []
  t.mock.method(puppet, 'roomMemberPayloadDirty', async (roomId: string, id: string) => {
    calls.push(`dirty ${roomId} ${id}`)
  })
  t.mock.method(puppet, 'roomMemberPayload', async () => {
    calls.push('read')
    return { roomAlias: 'Al' }
  })
  assert.equal(await room.alias(alice), 'Al')
  assert.equal(await room.alias(alice, { refresh: true }), 'Al')
  t.mock.method(puppet, 'roomMemberPayloadDirty', async () => { throw new Error('refresh failed') })
  await assert.rejects(room.alias(alice, { refresh: true }), /refresh failed/)
  assert.deepEqual(calls, [ 'read', 'dirty team alice', 'read' ])
})
