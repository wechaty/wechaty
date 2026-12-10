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
import { PuppetMock } from 'wechaty-puppet-mock'
import { Wechaty } from '../wechaty/mod.ts'

import {
  ContactImpl,
  type ContactProtectedProperty,
}                             from './contact.ts'

test('findAll()', async t => {
  const EXPECTED_NAME = 'TestingBot'

  const puppet = new PuppetMock()
  const wechaty = new Wechaty({ puppet })
  let started = false
  t.after(async () => {
    if (started) {
      await wechaty.stop()
    }
  })

  const mockContact = puppet.mocker.createContact({ name: EXPECTED_NAME })

  started = true
  await wechaty.start()
  await puppet.mocker.login(mockContact)

  const contactList = await wechaty.Contact.findAll()
  assert.equal(contactList.length, 1, 'should find 1 contact')
  assert.equal(contactList[0]!.name(), EXPECTED_NAME, 'should get name from payload')
  assert.deepStrictEqual(contactList[0]!.payload, mockContact.payload, 'should get payload from mockContact')

  await wechaty.stop()
  started = false
})

test('Should not be able to instanciate directly', async _t => {
  assert.throws(() => ContactImpl.load('xxx'), 'should throw when `Contact.load()`')

  assert.throws(() => ContactImpl.load('xxx'), 'should throw when `Contact.load()`')
})

test('Should not be able to instanciate through cloneClass without puppet', async _t => {
  assert.throws(() => ContactImpl.load('xxx'), 'should throw when `MyContact.load()` without puppet')

  assert.throws(() => ContactImpl.load('xxx'), 'should throw when `MyContact.load()` without puppet')

})

test('should throw when instanciate the global class', async _t => {
  assert.throws(() => ContactImpl.load('xxx'), 'should throw when we instanciate a global class')
})

test('ProtectedProperties', async _t => {
  type NotExistInWechaty = Exclude<ContactProtectedProperty, keyof ContactImpl>
  type NotExistTest = NotExistInWechaty extends never ? true : false

  const noOneLeft: NotExistTest = true
  assert.ok(noOneLeft, 'should match Wechaty properties for every protected property')
})

test('Contact.find() after logout emits no "not logged in" error', async t => {
  const puppet = new PuppetMock()
  const wechaty = new Wechaty({ puppet })
  t.after(() => wechaty.stop())
  const errors: unknown[] = []
  wechaty.addEventListener('error', ({ detail }) => { errors.push(detail) })

  const [ user, friend ] = puppet.mocker.createContacts(2) as [ typeof puppet.mocker.ContactMock.prototype, typeof puppet.mocker.ContactMock.prototype ]
  await wechaty.start()
  await puppet.mocker.login(user)
  await wechaty.logout()
  assert.equal(wechaty.isLoggedIn, false)

  // A dirty refresh can still look a contact up after logout (RFC #3315 A4).
  const contact = await wechaty.Contact.find({ id: friend.id })
  assert.ok(contact, 'the contact is still found')
  assert.deepEqual(errors.map(e => String((e as Error).message)), [])
})

test('Contact refusals carry the code that tells the caller what to do', { timeout: 10_000 }, async t => {
  const wechaty = new Wechaty({ puppet: new PuppetMock() })
  await wechaty.start()
  t.after(() => wechaty.stop())

  const contact = (wechaty.Contact as any).load('contact-id')
  await assert.rejects(contact.alias(), (e: unknown) => GError.hasCode(e, Code.FailedPrecondition), 'alias() before ready()')
})

test('Contact.find() resolves undefined only for NOT_FOUND, and findAll() skips only vanished contacts', { timeout: 10_000 }, async t => {
  const puppet = new PuppetMock()
  const wechaty = new Wechaty({ puppet })
  const errors: unknown[] = []
  wechaty.addEventListener('error', ({ detail }) => { errors.push(detail) })
  await wechaty.start()
  t.after(() => wechaty.stop())

  const notFound = new GError('gone', { code: Code.NotFound })
  const unavailable = new GError('backend down', { code: Code.Unavailable })
  t.mock.method(puppet, 'contactPayload', async (id: string) => {
    if (id === 'unavailable') { throw unavailable }
    if (id === 'gone') { throw notFound }
    return { id, name: id, type: PUPPET.types.Contact.Individual } as PUPPET.payloads.Contact
  })

  assert.equal(await wechaty.Contact.find({ id: 'gone' }), undefined, 'a missing contact is undefined')
  await assert.rejects(wechaty.Contact.find({ id: 'unavailable' }), (e: unknown) => GError.hasCode(e, Code.Unavailable), 'any other failure rejects')

  const search = t.mock.method(puppet, 'contactSearch', async () => [ 'kept', 'gone' ])
  assert.deepEqual((await wechaty.Contact.findAll()).map(c => c.id), [ 'kept' ], 'a contact that vanished after the search is skipped')
  search.mock.mockImplementation(async () => [ 'kept', 'unavailable' ])
  await assert.rejects(wechaty.Contact.findAll(), (e: unknown) => GError.hasCode(e, Code.Unavailable), 'a failed lookup rejects findAll()')
  search.mock.mockImplementation(async () => { throw unavailable })
  await assert.rejects(wechaty.Contact.findAll(), (e: unknown) => GError.hasCode(e, Code.Unavailable), 'a failed search rejects findAll()')

  assert.deepEqual(errors, [], 'a lookup with a caller never also emits')
})

test('ContactSelf.find() rejects real failures instead of resolving undefined', { timeout: 10_000 }, async t => {
  const puppet = new PuppetMock()
  const wechaty = new Wechaty({ puppet })
  await wechaty.start()
  t.after(() => wechaty.stop())

  const [ user, friend ] = puppet.mocker.createContacts(2) as [ typeof puppet.mocker.ContactMock.prototype, typeof puppet.mocker.ContactMock.prototype ]
  await puppet.mocker.login(user)

  t.mock.method(puppet, 'contactPayload', async () => { throw new GError('backend down', { code: Code.Unavailable }) })
  await assert.rejects(wechaty.ContactSelf.find({ id: friend.id }), (e: unknown) => GError.hasCode(e, Code.Unavailable))
})

test('ContactSelf.find() resolves undefined when the puppet logs out before the bot notices', { timeout: 10_000 }, async t => {
  const puppet = new PuppetMock()
  const wechaty = new Wechaty({ puppet })
  await wechaty.start()
  t.after(() => wechaty.stop())

  const [ user ] = puppet.mocker.createContacts(1) as [ typeof puppet.mocker.ContactMock.prototype ]
  await puppet.mocker.login(user)

  // The bot's login state lags the puppet's while the bridge handles `logout`.
  Object.defineProperty(wechaty, 'isLoggedIn', { configurable: true, get: () => true })
  t.after(() => { Reflect.deleteProperty(wechaty, 'isLoggedIn') })
  await puppet.logout()
  assert.equal(puppet.isLoggedIn, false)

  assert.equal(await wechaty.ContactSelf.find({ id: user.id }), undefined, 'no self once the puppet is logged out, and no FAILED_PRECONDITION')
})

test('an older in-flight Contact fetch never overwrites a newer payload', { timeout: 10_000 }, async t => {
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
  t.mock.method(puppet, 'contactPayload', async (id: string) => fetchFor(
    { id, name: 'stale', type: PUPPET.types.Contact.Individual } as PUPPET.payloads.Contact,
    { id, name: 'fresh', type: PUPPET.types.Contact.Individual } as PUPPET.payloads.Contact,
  ))

  const contact = (wechaty.Contact as any).load('contact-id')
  const slow = contact.ready()
  await contact.ready(true)
  release()
  await slow
  assert.equal(contact.name(), 'fresh')
})

test('Contact setters, tags() and readMark() reject with the puppet code and emit nothing', { timeout: 10_000 }, async t => {
  const puppet = new PuppetMock()
  const wechaty = new Wechaty({ puppet })
  const errors: unknown[] = []
  wechaty.addEventListener('error', ({ detail }) => { errors.push(detail) })
  await wechaty.start()
  t.after(() => wechaty.stop())

  const contact = (wechaty.Contact as any).load('contact-id')
  contact.payload = { id: 'contact-id', name: 'name', type: PUPPET.types.Contact.Individual }
  const denied = async () => { throw new GError('denied', { code: Code.PermissionDenied }) }
  for (const method of [ 'contactAlias', 'contactPhone', 'contactCorporationRemark', 'contactDescription', 'tagContactList', 'conversationReadMark' ] as const) {
    t.mock.method(puppet, method, denied)
  }
  const isDenied = (e: unknown) => GError.hasCode(e, Code.PermissionDenied)
  await assert.rejects(contact.alias('new'), isDenied, 'alias(set)')
  await assert.rejects(contact.phone([ '1' ]), isDenied, 'phone(set)')
  await assert.rejects(contact.corporation('corp'), isDenied, 'corporation(set)')
  await assert.rejects(contact.description('desc'), isDenied, 'description(set)')
  await assert.rejects(contact.tags(), isDenied, 'tags()')
  await assert.rejects(wechaty.Contact.tags(), isDenied, 'static tags()')
  await assert.rejects(contact.readMark(true), isDenied, 'readMark(set)')
  assert.deepEqual(errors, [], 'the caller owns the failure (ERRORS.md rule 6)')
})
