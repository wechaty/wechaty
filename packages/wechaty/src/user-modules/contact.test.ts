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
