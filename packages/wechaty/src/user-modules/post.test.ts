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
import PuppetMock from 'wechaty-puppet-mock'
import { FileBox } from 'file-box'

import { Wechaty } from '../wechaty/mod.ts'

test.skip('Post smoke testing', async t => {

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
  const bot = puppet.mocker.createContact({ name: 'Bot' })
  puppet.mocker.login(bot)

  const post = await wechaty.Post.builder()
    .add('Hello, world!')
    .add(FileBox.fromQRCode('qr'))
    .add(await wechaty.UrlLink.create('https://yahoo.com'))
    .build()

  await wechaty.say(post)

  await post.reply('Thanks for sharing!')
  await post.like(true)
  await post.tap(PUPPET.types.Tap.Like, false)

  const pagination = {
    pageSize: 10,
    pageToken: '',
  }

  for await (const sayable of post) {
    assert.ok(sayable, 'tbw')
  }

  for await (const descendantPost of post.descendants()) {
    assert.ok(descendantPost, 'tbw')
  }

  const [ descendantList, _nextPageToken2 ] = await wechaty.Post.findAll({}, pagination)
  assert.ok(descendantList, 'tbw')

  for await (const liker of post.taps({ type: PUPPET.types.Tap.Like })) {
    assert.ok(liker, 'tbw')
  }

  const [ tapList, _nextPageToken3 ] = await post.tapFind({ type: PUPPET.types.Tap.Like }, pagination)
  assert.ok(tapList, 'tbw')

  await wechaty.stop()
  started = false
})

test('Post.find() resolves undefined only for NOT_FOUND', { timeout: 10_000 }, async t => {
  const puppet = new PuppetMock()
  const wechaty = new Wechaty({ puppet })
  await wechaty.start()
  t.after(() => wechaty.stop())

  t.mock.method(puppet, 'postPayload', async (id: string) => {
    throw new GError(id, { code: id === 'gone' ? Code.NotFound : Code.Unavailable })
  })
  assert.equal(await wechaty.Post.find({ id: 'gone' }), undefined, 'a missing post is undefined')
  await assert.rejects(wechaty.Post.find({ id: 'unavailable' }), (e: unknown) => GError.hasCode(e, Code.Unavailable), 'any other failure rejects')
})

test('Post.findAll() skips only vanished posts and rejects other failures', { timeout: 10_000 }, async t => {
  const puppet = new PuppetMock()
  const wechaty = new Wechaty({ puppet })
  const errors: unknown[] = []
  wechaty.addEventListener('error', ({ detail }) => { errors.push(detail) })
  await wechaty.start()
  t.after(() => wechaty.stop())

  const search = t.mock.method(puppet, 'postSearch', async () => ({ response: [ 'kept', 'gone' ] }))
  t.mock.method(puppet, 'postPayload', async (id: string) => {
    if (id === 'gone') { throw new GError('gone', { code: Code.NotFound }) }
    if (id === 'unavailable') { throw new GError('backend down', { code: Code.Unavailable }) }
    return { contactId: 'author', counter: {}, id, sayableList: [], timestamp: Date.now() } as PUPPET.payloads.PostServer
  })

  const [ postList ] = await wechaty.Post.findAll({})
  assert.deepEqual(postList.map(p => p.id), [ 'kept' ], 'a post that vanished after the search is skipped')
  search.mock.mockImplementation(async () => ({ response: [ 'kept', 'unavailable' ] }))
  await assert.rejects(wechaty.Post.findAll({}), (e: unknown) => GError.hasCode(e, Code.Unavailable), 'a failed lookup rejects findAll()')
  search.mock.mockImplementation(async () => { throw new GError('backend down', { code: Code.Unavailable }) })
  await assert.rejects(wechaty.Post.findAll({}), (e: unknown) => GError.hasCode(e, Code.Unavailable), 'a failed search rejects findAll()')

  assert.deepEqual(errors, [], 'a lookup with a caller never also emits')
})

