/**
 * Exercise selection and ID accounting independently of node:test discovery,
 * including omissions a green subset or an unchanged count could conceal.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { inventoryErrors, testName } from './inventory.ts'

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
