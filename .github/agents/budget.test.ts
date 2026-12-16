/** Public admission outcomes for native GitHub issue comments. No GitHub calls or model runs. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { admit } from './budget.ts'

const hour = 3_600_000
const day = 24 * hour
const now = Date.UTC(2026, 11, 16)
const limits = { hourly: 60, daily: 300 }
const question = { commentId: 101, originId: 100, originCreatedAt: now, createdAt: now, recipient: 'claude', attempt: '1' } as const
const reply = { ...question, commentId: 102, recipient: 'huan' } as const

/** Model an immutable read followed by a conditional replacement shared across runners. */
function memory(entries = []) {
  let head = 1
  return {
    async read() { return { revision: String(head), entries } },
    async replace(revision, next) {
      if (revision !== String(head)) return false
      entries = next
      head++
      return true
    },
  }
}

test('the question and reply spend separate admissions, with no reuse on replay or rerun', async () => {
  const ledger = memory()
  assert.equal(await admit(ledger, question, now, limits), true)
  assert.equal(await admit(ledger, question, now, limits), false)
  assert.equal(await admit(ledger, { ...reply, attempt: '2' }, now, limits), false)
  assert.equal(await admit(ledger, reply, now + 1, limits), true)
  assert.equal(await admit(ledger, reply, now + 2, limits), false)
  assert.equal(await admit(ledger, { ...question, commentId: 103, originId: 99 }, now + 2, { hourly: 2, daily: 10 }), false)
})

for (const [window, count, age] of [['hour', 59, 0], ['day', 299, 2 * hour]] as const) {
  test('competing recipients share the last slot for the rolling ' + window, async () => {
    const ledger = memory(Array.from({ length: count }, (_, i) => ({
      originId: i + 2000, commentId: i + 1000, recipient: 'claude', at: now - age,
    })))
    const results = await Promise.all([question, reply].map(r => admit(ledger, r, now, limits)))
    assert.equal(results.filter(Boolean).length, 1)
    assert.equal(await admit(ledger, { ...reply, originId: 99, commentId: 104 }, now, limits), false)
  })
}

test('distinct Claude comments cannot claim the same continuation twice', async () => {
  const ledger = memory()
  assert.equal(await admit(ledger, question, now, limits), true)
  const results = await Promise.all([reply, { ...reply, commentId: 103 }].map(r => admit(ledger, r, now, limits)))
  assert.equal(results.filter(Boolean).length, 1)
  assert.equal(await admit(ledger, { ...reply, commentId: 104 }, now, limits), false)
  assert.equal(await admit(ledger, { ...question, commentId: 105 }, now, limits), false)
  assert.equal(await admit(ledger, { ...question, originId: 99 }, now, limits), false)
  assert.equal(await admit(ledger, { ...question, originId: 99, commentId: 106 }, now, limits), true)
})

test('one winner for simultaneous duplicate deliveries even with spare capacity', async () => {
  const ledger = memory()
  const results = await Promise.all([question, question].map(r => admit(ledger, r, now, limits)))
  assert.equal(results.filter(Boolean).length, 1)
})

test('hold exact boundaries and reject old events even after pruning', async () => {
  const ledger = memory()
  const cap = { hourly: 1, daily: 2 }
  assert.equal(await admit(ledger, question, now, cap), true)
  assert.equal(await admit(ledger, reply, now + hour, cap), false)
  assert.equal(await admit(ledger, reply, now + hour + 1, cap), true)
  const next = { ...question, commentId: 103, originId: 99, originCreatedAt: now + day, createdAt: now + day }
  assert.equal(await admit(ledger, next, now + day, cap), false)
  assert.equal(await admit(ledger, next, now + day + 1, cap), true)
  assert.equal(await admit(ledger, question, now + day + 2, limits), false)
})

test('deny invalid inputs, future events and clock regression', async () => {
  for (const change of [{ commentId: 0 }, { originId: 0 }, { originId: 101 }, { originCreatedAt: now - day }, { recipient: 'other' }, { createdAt: now + 1 },
    { createdAt: now - day }, { createdAt: NaN }, { attempt: '2' }]) {
    assert.equal(await admit(memory(), { ...question, ...change }, now, limits), false)
  }
  for (const hourly of [0, -1, 1.5, NaN, Infinity]) {
    assert.equal(await admit(memory(), question, now, { hourly, daily: 300 }), false)
  }
  const ledger = memory()
  assert.equal(await admit(ledger, question, now + 1, limits), true)
  assert.equal(await admit(ledger, reply, now, limits), false)
})

test('missing or corrupt accounting and ambiguous storage never grant execution', async () => {
  const outage = async () => { throw new Error('unavailable') }
  for (const entries of [null, {}, [null], [{ at: now }], [{ ...question, at: NaN }]]) {
    assert.equal(await admit(memory(entries), question, now, limits), false)
  }
  assert.equal(await admit({ ...memory(), read: outage }, question, now, limits), false)
  const ledger = memory()
  const lost = { ...ledger, async replace(revision, entries) {
    await ledger.replace(revision, entries)
    return outage()
  } }
  assert.equal(await admit(lost, question, now, limits), false)
  assert.equal(await admit(ledger, question, now, limits), false)
  assert.equal(await admit(ledger, reply, now, { hourly: 1, daily: 1 }), false)
})
