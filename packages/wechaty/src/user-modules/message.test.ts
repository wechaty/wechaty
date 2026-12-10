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

import * as PUPPET        from 'wechaty-puppet'
import { PuppetMock }     from 'wechaty-puppet-mock'
import { Wechaty } from '../wechaty/mod.ts'
import type {
  MessageImpl,
  MessageProtectedProperty,
}                           from './message.ts'

test('recalled()', async t => {

  const EXPECTED_RECALL_MESSAGE_ID = 'message-id-1'
  const EXPECTED_RECALLED_MESSAGE_ID = 'message-id-2'
  const EXPECTED_MESSAGE_TIMESTAMP = new Date().getTime()
  const EXPECTED_ROOM_TOPIC = 'topic'
  const EXPECTED_ROOM_ID = 'room-id'
  const EXPECTED_TALKER_CONTACT_ID = 'talker-contact-id'
  const EXPECTED_LISTENER_CONTACT_ID = 'listener-contact-id'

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

  t.mock.method(puppet, 'messagePayload', async (id: string) => {
    await new Promise(resolve => setImmediate(resolve))
    if (id === EXPECTED_RECALL_MESSAGE_ID) {
      return {
        id: EXPECTED_RECALL_MESSAGE_ID,
        talkerId: EXPECTED_TALKER_CONTACT_ID,
        text: EXPECTED_RECALLED_MESSAGE_ID,
        timestamp: EXPECTED_MESSAGE_TIMESTAMP,
        type: PUPPET.types.Message.Recalled,
      } as PUPPET.payloads.Message
    } else {
      return {
        id: EXPECTED_RECALLED_MESSAGE_ID,
        listenerId: EXPECTED_LISTENER_CONTACT_ID,
        roomId: EXPECTED_ROOM_ID,
        talkerId: EXPECTED_TALKER_CONTACT_ID,
        text: '',
        timestamp: EXPECTED_MESSAGE_TIMESTAMP,
        type: PUPPET.types.Message.Text,
      } as PUPPET.payloads.Message
    }
  })
  t.mock.method(puppet, 'roomPayload', async () => {
    await new Promise(resolve => setImmediate(resolve))
    return {
      topic: EXPECTED_ROOM_TOPIC,
    } as PUPPET.payloads.Room
  })

  t.mock.method(puppet, 'roomMemberList', async () => {
    await new Promise((resolve) => setImmediate(resolve))
    return [ EXPECTED_TALKER_CONTACT_ID, EXPECTED_LISTENER_CONTACT_ID ]
  })

  t.mock.method(puppet, 'contactPayload', async (id: string) => {
    await new Promise(setImmediate)
    return {
      id,
      name: id,
    } as PUPPET.payloads.Contact
  })

  const fakeIdSearcher = async (...args: any[]) => {
    await new Promise(setImmediate)
    return [ args[0].id ]
  }

  t.mock.method(puppet, 'messageSearch', fakeIdSearcher)
  t.mock.method(puppet, 'contactSearch', fakeIdSearcher)

  await puppet.login(EXPECTED_LISTENER_CONTACT_ID)

  const message = await wechaty.Message.find({ id: EXPECTED_RECALL_MESSAGE_ID })
  if (!message) {
    throw new Error('no message for id: ' + EXPECTED_RECALL_MESSAGE_ID)
  }
  const recalledMessage = await message.toRecalled()
  assert.ok(recalledMessage, 'recalled message should exist.')
  assert.equal(recalledMessage!.id, EXPECTED_RECALLED_MESSAGE_ID, 'Recalled message should have the right id.')
  assert.equal(recalledMessage!.talker().id, EXPECTED_TALKER_CONTACT_ID, 'Recalled message should have the right from contact id.')
  assert.equal(recalledMessage!.listener()!.id, EXPECTED_LISTENER_CONTACT_ID, 'Recalled message should have the right to contact id.')
  assert.equal(recalledMessage!.room()!.id, EXPECTED_ROOM_ID, 'Recalled message should have the right room id.')

  await wechaty.stop()
  started = false
})

test('ProtectedProperties', async _t => {
  type NotExistInWechaty = Exclude<MessageProtectedProperty, keyof MessageImpl>
  type NotExistTest = NotExistInWechaty extends never ? true : false

  const noOneLeft: NotExistTest = true
  assert.ok(noOneLeft, 'should match Wechaty properties for every protected property')
})

test('Message refusals carry the code that tells the caller what to do', { timeout: 10_000 }, async t => {
  const wechaty = new Wechaty({ puppet: new PuppetMock() })
  await wechaty.start()
  t.after(() => wechaty.stop())

  const message = (wechaty.Message as any).load('message-id')
  assert.throws(() => message.talker(), (e: unknown) => GError.hasCode(e, Code.FailedPrecondition), 'no payload before ready()')

  message.payload = {
    id        : 'message-id',
    talkerId  : 'talker-id',
    text      : 'hello',
    timestamp : Date.now(),
    type      : PUPPET.types.Message.Text,
  }
  assert.throws(() => message.toImage(), (e: unknown) => GError.hasCode(e, Code.InvalidArgument), 'toImage() on a text message')
  await assert.rejects(message.toFileBox(), (e: unknown) => GError.hasCode(e, Code.InvalidArgument), 'toFileBox() on a text message')
  await assert.rejects(message.toRecalled(), (e: unknown) => GError.hasCode(e, Code.InvalidArgument), 'toRecalled() on a text message')
})

test('Message.findAll() skips only vanished messages and rejects other failures', { timeout: 10_000 }, async t => {
  const puppet = new PuppetMock()
  const wechaty = new Wechaty({ puppet })
  const errors: unknown[] = []
  wechaty.addEventListener('error', ({ detail }) => { errors.push(detail) })
  await wechaty.start()
  t.after(() => wechaty.stop())

  const search = t.mock.method(puppet, 'messageSearch', async () => [ 'kept', 'gone' ])
  t.mock.method(puppet, 'messagePayload', async (id: string) => {
    if (id === 'gone') { throw new GError('gone', { code: Code.NotFound }) }
    if (id === 'unavailable') { throw new GError('backend down', { code: Code.Unavailable }) }
    return { id, talkerId: 'talker', text: id, timestamp: Date.now(), type: PUPPET.types.Message.Text } as PUPPET.payloads.Message
  })
  t.mock.method(puppet, 'contactPayload', async (id: string) => ({ id, name: id, type: PUPPET.types.Contact.Individual }) as PUPPET.payloads.Contact)

  assert.deepEqual((await wechaty.Message.findAll()).map(m => m.id), [ 'kept' ], 'a message that vanished after the search is skipped')
  search.mock.mockImplementation(async () => [ 'kept', 'unavailable' ])
  await assert.rejects(wechaty.Message.findAll(), (e: unknown) => GError.hasCode(e, Code.Unavailable), 'a failed lookup rejects findAll()')
  search.mock.mockImplementation(async () => { throw new GError('backend down', { code: Code.Unavailable }) })
  await assert.rejects(wechaty.Message.findAll(), (e: unknown) => GError.hasCode(e, Code.Unavailable), 'a failed search rejects findAll()')

  const failing = (wechaty.Message as any).load('talker-unavailable')
  t.mock.method(puppet, 'messagePayload', async (id: string) => ({ id, talkerId: 'unavailable', text: id, timestamp: Date.now(), type: PUPPET.types.Message.Text }) as PUPPET.payloads.Message)
  const contactPayload = t.mock.method(puppet, 'contactPayload', async () => { throw new GError('backend down', { code: Code.Unavailable }) })
  await assert.rejects(failing.ready(), (e: unknown) => GError.hasCode(e, Code.Unavailable), 'a talker that fails to load rejects ready()')
  assert.equal(failing.isReady(), false, 'a failed ready() leaves the message not ready, so the next ready() retries')
  contactPayload.mock.mockImplementation(async (id: string) => ({ id, name: id, type: PUPPET.types.Contact.Individual }) as PUPPET.payloads.Contact)
  await failing.ready()
  assert.equal(failing.isReady(), true, 'the message is ready once its talker loads')

  assert.deepEqual(errors, [], 'a lookup with a caller never also emits')
})

test('an older in-flight Message fetch never overwrites a newer payload', { timeout: 10_000 }, async t => {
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
  t.mock.method(puppet, 'messagePayload', async (id: string) => fetchFor(
    { id, talkerId: 'talker', text: 'stale', timestamp: 0, type: PUPPET.types.Message.Text } as PUPPET.payloads.Message,
    { id, talkerId: 'talker', text: 'fresh', timestamp: 0, type: PUPPET.types.Message.Text } as PUPPET.payloads.Message,
  ))
  t.mock.method(puppet, 'contactPayload', async (id: string) => ({ id, name: id, type: PUPPET.types.Contact.Individual }) as PUPPET.payloads.Contact)

  const message = (wechaty.Message as any).load('message-id')
  const slow = message.ready()
  await message.ready()
  release()
  await slow
  assert.equal(message.text(), 'fresh')
})

test('Message self() throws, and toRecalled() rejects, instead of emitting', { timeout: 10_000 }, async t => {
  const puppet = new PuppetMock()
  const wechaty = new Wechaty({ puppet })
  const errors: unknown[] = []
  wechaty.addEventListener('error', ({ detail }) => { errors.push(detail) })
  await wechaty.start()
  t.after(() => wechaty.stop())

  const unready = (wechaty.Message as any).load('unready')
  const isNotReady = (e: unknown) => GError.hasCode(e, Code.FailedPrecondition)
  assert.throws(() => unready.self(), isNotReady, 'self() before ready() is unknown, not false')

  const recall = (wechaty.Message as any).load('recall')
  recall.payload = { id: 'recall', talkerId: 'talker', text: 'original', timestamp: 0, type: PUPPET.types.Message.Recalled }
  t.mock.method(puppet, 'messageSearch', async () => { throw new GError('backend down', { code: Code.Unavailable }) })
  await assert.rejects(recall.toRecalled(), (e: unknown) => GError.hasCode(e, Code.Unavailable), 'toRecalled()')
  assert.deepEqual(errors, [], 'the caller owns the failure (ERRORS.md rule 6)')
})
