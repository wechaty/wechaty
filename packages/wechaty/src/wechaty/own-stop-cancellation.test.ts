/**
 * Unit tests for `isOwnStopCancellation()`: which failures `Wechaty.emitError()`
 * logs instead of emitting because a deliberate stop caused them
 * (wechaty/wechaty#3315 A4).
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { Code, GError } from 'gerror'
import {
  LifecycleSupersededError,
  LifecycleTimeoutError,
  LifecycleUnsafeStateError,
  type LifecycleState,
} from 'scopelet'

import { isOwnStopCancellation } from './own-stop-cancellation.ts'

const running  : LifecycleState = { kind: 'running',  generation: 1 }
const stopping : LifecycleState = { kind: 'stopping', generation: 1 }
const stopped  : LifecycleState = { kind: 'stopped',  generation: 1 }
const neverRun : LifecycleState = { kind: 'stopped',  generation: 0 }
const failed   : LifecycleState = { kind: 'failed', generation: 1, phase: 'run', error: new Error('crash'), cleanupComplete: true }

const refused    = () => new LifecycleUnsafeStateError("Cannot run operation: lifecycle is in state 'stopping', expected 'running'")
const superseded = () => new LifecycleSupersededError('the generation is retiring')

test('a refused or aborted operation during a requested stop is our own cancellation', () => {
  for (const state of [ stopping, stopped ]) {
    assert.equal(isOwnStopCancellation(refused(), [ state ]), true, `refused while ${state.kind}`)
    assert.equal(isOwnStopCancellation(superseded(), [ state ]), true, `superseded while ${state.kind}`)
  }
})

test('the bot or the puppet retiring is enough', () => {
  assert.equal(isOwnStopCancellation(refused(), [ running, stopping ]), true, 'the puppet stops under a running bot')
  assert.equal(isOwnStopCancellation(refused(), [ stopping, running ]), true, 'the bot stops before its puppet')
})

test('a lifecycle code wrapped as a cause still counts', () => {
  const wrapped = GError.from(refused())
  assert.equal(isOwnStopCancellation(wrapped, [ stopping ]), true, 'GError.from() keeps it as cause')
  const deeper = new Error('outer', { cause: new Error('middle', { cause: superseded() }) })
  assert.equal(isOwnStopCancellation(deeper, [ stopping ]), true)
})

test('the same rejection outside a requested stop is a real failure', () => {
  assert.equal(isOwnStopCancellation(refused(), [ running ]), false, 'while running')
  assert.equal(isOwnStopCancellation(refused(), [ neverRun ]), false, 'used before start()')
  assert.equal(isOwnStopCancellation(refused(), [ failed ]), false, 'after a crash')
  assert.equal(isOwnStopCancellation(refused(), []), false, 'no lifecycle to check')
})

test('a failed lifecycle wins over a sibling that is stopped after a run', () => {
  // A later start of the bot fails while the puppet is still stopped from the earlier run.
  assert.equal(isOwnStopCancellation(refused(), [ failed, stopped ]), false)
  assert.equal(isOwnStopCancellation(superseded(), [ stopping, failed ]), false)
})

test('other errors during a stop are still real failures', () => {
  const others: unknown[] = [
    new GError('no contact', { code: Code.NotFound }),
    new Error("Cannot run operation: lifecycle is in state 'stopping', expected 'running'"),
    new LifecycleTimeoutError('stop', 1_000),
    Object.assign(new Error('foreign'), { code: 5 }),
    'a string',
    undefined,
    null,
    42,
  ]
  for (const error of others) {
    assert.equal(isOwnStopCancellation(error, [ stopping ]), false, String((error as Error | undefined)?.message ?? error))
  }
})

test('a cyclic cause chain ends without a match', () => {
  const a: Error & { cause?: unknown } = new Error('a')
  const b = new Error('b', { cause: a })
  a.cause = b
  assert.equal(isOwnStopCancellation(a, [ stopping ]), false)
})
