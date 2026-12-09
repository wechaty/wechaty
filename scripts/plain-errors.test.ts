/**
 * Tests for the plain `new Error(` ratchet in `scripts/plain-errors.ts`
 * (wechaty/wechaty#3320), on inputs and on this repository itself.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  countPlainErrors,
  loadBaselines,
  plainErrorCounts,
  plainErrorProblems,
} from './plain-errors.ts'

test('this repository has no more plain errors than its baselines, and the baselines are tight', () => {
  assert.deepEqual(plainErrorProblems(plainErrorCounts(), loadBaselines()), [])
})

test('countPlainErrors() counts code and skips comment lines', () => {
  assert.equal(countPlainErrors([
    "throw new Error('a')",
    "const e = cond ? new Error('b') : new Error('c')",
    "// throw new Error('commented')",
    " *   throw new Error('in a doc comment')",
    "throw new GError('coded', { code: Code.NotFound })",
    "throw new TypeError('not counted')",
  ].join('\n')), 3)
})

test('plainErrorProblems() reports regressions, slack and missing baselines', () => {
  assert.deepEqual(plainErrorProblems({ a: 2 }, { a: 2 }), [])
  assert.deepEqual(plainErrorProblems({ a: 3, b: 1, c: 0 }, { a: 2, b: 2 }), [
    'a has 3 new Error(, more than its baseline 2: throw a GError with a code instead',
    'b has 1 new Error(, fewer than its baseline 2: lock it in with node scripts/plain-errors.ts update',
    'c has no baseline in .github/plain-error-baselines.json (run: node scripts/plain-errors.ts update)',
  ])
})
