/** Guard operator exclusions and non-vacuous negative evidence before CLI integration. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import mock from '../presets/mock.ts'
import { execute, pilots } from './runner.ts'

const ids = pilots.flatMap(p => p.ids)

test('unknown IDs and missing registrations precede session creation', async () => {
  let starts = 0
  const cfg = { ...mock, async createSession () { starts++; return mock.createSession() } }
  await assert.rejects(execute({ ...cfg, skip: ['typo'] }, ids, pilots))
  assert.ok((await execute(cfg, ids, pilots.slice(1))).errors.length)
  const skipped = await execute({ ...cfg, skip: ids }, ids, pilots)
  assert.equal(skipped.results.filter(r => r.status === 'SKIPPED').length, ids.length)
  assert.equal(starts, 0)
})

test('a missing negative witness fails delivery and blocks both dependent observations', async () => {
  const run = await execute({
    ...mock, timeout: 150,
    async createSession () {
      const session = await mock.createSession()
      session.bot.puppet.friendshipAdd = async () => {}
      return session
    },
  }, ids, pilots, /^FRIEND/)
  assert.deepEqual(run.results.map(r => r.status), ['FAIL', 'NOT_RUN', 'NOT_RUN'])
})

test('explicit skip preserves successful siblings and filtering never creates extra rows', async () => {
  const run = await execute({ ...mock, skip: ['ROOM-JOIN-EVENT-01'] }, ids, pilots, /^ROOM/)
  assert.deepEqual(run.results.map(r => r.status), ['PASS', 'PASS', 'PASS', 'SKIPPED'])
})

test('cleanup does not claim a blocked case, global patterns match every ID', async () => {
  const run = await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    const close = s[Symbol.asyncDispose].bind(s)
    s[Symbol.asyncDispose] = async () => { await close(); throw new Error('private') }
    return s
  } }, ['a','b'], [{ ids: ['a','b'], async run () {} }], /./g)
  assert.deepEqual(run.results.map(r => r.status), ['NOT_RUN', 'NOT_RUN'])
  assert.deepEqual(run.errors, ['Session cleanup failed for a, b'])
})
