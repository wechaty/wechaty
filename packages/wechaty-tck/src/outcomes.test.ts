/**
 * Unit tests for the TCK outcome ledger (`./outcomes.ts`, RFC #3344 I2):
 * each skip records its category under the test's name, and the skip message
 * names that category.
 */

import assert from 'node:assert/strict'
import { test } from 'node:test'

import { notRun, skipOutcome, unsupported } from './outcomes.ts'

test('notRun() and unsupported() record the category under the test name and skip with it', () => {
  const skips: string[] = []
  const skip = (message?: string) => { skips.push(message ?? '') }

  notRun({ name: '[TEST-NOT-RUN-01] needs a peer', skip }, 'missing peer', 'findAccepter not configured')
  unsupported({ name: '[TEST-UNSUPPORTED-11] post', skip }, 'postPublish() is not supported')

  assert.deepEqual(skips, [
    'not run (missing peer): findAccepter not configured',
    'unsupported: postPublish() is not supported',
  ])
  assert.deepEqual(skipOutcome('[TEST-NOT-RUN-01] needs a peer'), {
    category: 'not run',
    cause: 'missing peer',
    detail: 'findAccepter not configured',
  })
  assert.deepEqual(skipOutcome('[TEST-UNSUPPORTED-11] post'), { category: 'unsupported', reason: 'postPublish() is not supported' })
  assert.equal(skipOutcome('[TEST-UNKNOWN] never skipped'), undefined)
})
