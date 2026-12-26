/**
 * Exercise selection and ID accounting independently of node:test discovery,
 * including omissions a green subset or an unchanged count could conceal.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { types } from 'wechaty'

import { createProfile, inventoryErrors, testName } from './inventory.ts'

test('a duplicate cannot stand in for a missing ID even with a different title', () => {
  const first = testName('AUTH-01')
  assert.deepEqual(inventoryErrors([first, '[AUTH-01] another test'], /AUTH-0[12]/), [
    'Duplicate test ID: AUTH-01',
    'Missing test ID: AUTH-02',
  ])
})

test('filters select by suite, title, or full name without requiring unrelated IDs', () => {
  const post = testName('POST-01')
  for (const pattern of [/^Wechaty TCK: POST$/, /bot\.publish/, /^Wechaty TCK: POST \[POST-01\]/]) {
    assert.deepEqual(inventoryErrors([post], pattern), [])
    assert.deepEqual(inventoryErrors([], pattern), ['Missing test ID: POST-01'])
  }
  assert.deepEqual(inventoryErrors([], /no-such-case/), [])
})

test('unlisted or unlabelled cases cannot silently extend the selected profile', () => {
  assert.deepEqual(inventoryErrors(['[NEW-01] extra', 'unnamed'], /no-such-case/), [
    'Unexpected test: [NEW-01] extra',
    'Unexpected test: unnamed',
  ])
})

test('full is the default and even the smallest profile retains all core cases', () => {
  assert.equal(createProfile().name, 'full')
  const core = createProfile(types.optionalCapabilities)
  assert.equal(core.name, 'core')
  assert.equal(core.exclusions.size, 17)
  for (const id of ['CONTACT-02', 'MSG-ACT-01', 'MSG-ACT-02', 'MSG-TEXT-01'] as const) {
    assert.equal(core.exclusions.has(testName(id)), false)
  }
  for (const invalid of [['core'], ['unknown'], 'post', null]) {
    assert.throws(() => createProfile(invalid as never), /Core is required/)
  }
})

test('any excluded dependency, including setup, excludes a case', () => {
  for (const domain of ['post', 'tap'] as const) {
    assert.equal(createProfile([domain]).exclusions.get(testName('POST-01')), domain)
  }
  for (const domain of ['room', 'roomInvitation'] as const) {
    for (const id of ['ROOM-INV-01', 'ROOM-INV-02', 'ROOM-INV-03'] as const) {
      assert.equal(createProfile([domain]).exclusions.get(testName(id)), domain)
    }
  }
  assert.equal(createProfile(['room']).capabilities['roomInvitation'], false)
  assert.equal(createProfile(['post']).capabilities['tap'], false)
  assert.equal(createProfile(['tap']).capabilities['post'], false)
  assert.equal(createProfile(['tap']).name, createProfile(['post', 'tap']).name)
  assert.equal(createProfile(['roomInvitation']).exclusions.has(testName('ROOM-LIFE-01')), false)
})
