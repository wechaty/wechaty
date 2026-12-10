#!/usr/bin/env node
/**
 * Contract test for `lookupAll()`: bounded concurrency, id order, dropped
 * `undefined`, and a rejection that waits for every started lookup.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'

import { lookupAll } from './lookup-all.ts'

const tick = () => new Promise<void>(resolve => setTimeout(resolve, 1))

test('lookupAll() keeps id order, drops undefined and bounds concurrency', { timeout: 5_000 }, async () => {
  let running = 0
  let peak = 0
  const result = await lookupAll([ 'a', 'b', 'gone', 'c', 'd' ], async id => {
    peak = Math.max(peak, ++running)
    await tick()
    running--
    return id === 'gone' ? undefined : id.toUpperCase()
  }, 2)
  assert.deepEqual(result, [ 'A', 'B', 'C', 'D' ])
  assert.equal(peak, 2)
})

test('lookupAll() rejects with the first error only after started lookups settle, and starts no more', { timeout: 5_000 }, async () => {
  const started: string[] = []
  const settled: string[] = []
  const failure = new Error('first')
  await assert.rejects(lookupAll([ 'slow', 'fail', 'never' ], async id => {
    started.push(id)
    if (id === 'fail') {
      throw failure
    }
    await tick()
    await tick()
    settled.push(id)
    return id
  }, 2), failure)
  assert.deepEqual(started, [ 'slow', 'fail' ], 'no lookup starts after the failure')
  assert.deepEqual(settled, [ 'slow' ], 'the running lookup settled before the rejection')
})

test('lookupAll() resolves [] for no ids', { timeout: 5_000 }, async () => {
  assert.deepEqual(await lookupAll([], async () => 'x'), [])
})
