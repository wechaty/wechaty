/** Guard operator exclusions and non-vacuous negative evidence before CLI integration. */
import { Code, GError } from 'gerror'
import { types } from 'wechaty'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { observe } from './pilot.ts'
import mock from '../presets/mock.ts'
import { execute, pilots } from './runner.ts'

const ids = pilots.flatMap(p => p.ids)

test('unknown IDs and missing registrations precede session creation', async () => {
  let starts = 0
  const cfg = { ...mock, async createSession () { starts++; return mock.createSession() } }
  await assert.rejects(execute({ ...cfg, skip: ['typo'] }, ids, pilots))
  assert.ok((await execute(cfg, ids, pilots.slice(1))).errors.length)
  let reads = 0
  const skip = Object.defineProperty([""], 0, { get: () => ++reads === 1 ? "ROOM-INV-01" : "typo" })
  const once = await execute({ ...cfg, skip }, ids, pilots, /^ROOM-INV-01$/)
  assert.equal(once.results[0]?.status, "SKIPPED")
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

test('duplicate observations and room cleanup cannot fail a blocked sibling', async () => {
  const duplicate = await execute(mock, ['A', 'B'], [{ ids: ['A', 'B'], async run (t) {
    t.record('A', 'PASS')
    t.record('A', 'PASS')
  } }])
  assert.deepEqual(duplicate.errors, ['Invalid observation for A'])
  assert.deepEqual(duplicate.results.map(r => r.status), ['PASS','NOT_RUN'])
  const room = await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    delete s.invitationReceived
    s.bot.puppet.roomQuit = async () => { throw new Error('quit') }
    return s
  } }, ids, pilots, /^ROOM/)
  assert.equal(room.errors.length, 1)
  assert.deepEqual(room.results.map(r => r.status), ['NOT_RUN','PASS','PASS','PASS'])
})

test('validated negative duration survives adapter changes and skipped observers stay idle', async () => {
  let reads = 0
  const cfg = { ...mock, negativeObservationMs: 100, async createSession () {
    const s = await mock.createSession()
    cfg.negativeObservationMs = 1
    s.textReceived = () => { reads++; return false }
    const w = s.world!
    w.decliner.on('friend-request', () => setTimeout(() => {
      w.mocker.receiveFriendship(w.decliner, 'oops', types.Friendship.Confirm)
    }, 40))
    return s
  } }
  const result = await execute(cfg, ids, pilots, /MSG-REPLY|FRIEND-04/)
  assert.equal(reads, 0)
  assert.deepEqual(result.results.map(r => r.status), ['PASS','FAIL'])
})

test('a stalled invite cleans up and blocks subsequent friendship checks', async () => {
  let quits = 0
  const cfg = { ...mock, timeout: 50, negativeObservationMs: 20, async createSession () {
    const s = await mock.createSession()
    s.bot.puppet.friendshipAdd = async () => { throw new Error('failed') }
    const quit = s.bot.puppet.roomQuit.bind(s.bot.puppet)
    s.bot.puppet.roomQuit = async id => { quits++; await quit(id) }
    return s
  }, inviteToRoom: () => new Promise<void>(() => {}) }
  const r = await execute(cfg, ids, pilots, /^FRIEND|^ROOM-INV/)
  assert.equal(quits, 1)
  assert.deepEqual(r.results.map(v => v.status), ['FAIL','NOT_RUN','NOT_RUN','NOT_RUN'])
})

test('filtered delivery failure blocks dependent negatives without losing the error', async () => {
  const result = await execute({ ...mock, skip: ['FRIEND-DELIVERY-04'], async createSession () {
    const s = await mock.createSession()
    s.bot.puppet.friendshipAdd = async () => { throw new Error('refused') }
    return s
  } }, ids, pilots, /^FRIEND/)
  assert.equal(result.errors.length, 1)
  assert.deepEqual(result.results.map(r => r.status), ['SKIPPED','NOT_RUN','NOT_RUN'])
})

test('timed out restoration blocks all later sessions', { timeout: 4000 }, async () => {
  let opened = 0
  const run = await execute({ ...mock, timeout: 50, async createSession () {
    opened++
    return mock.createSession()
  } }, ['x','y'], ['x','y'].map(id => ({ ids: [id], async run (t) {
    t.defer!(() => new Promise<void>(() => {}))
    t.record(id, 'PASS')
  } })))
  assert.equal(opened, 1)
  assert.equal(run.errors.length, 1)
  assert.deepEqual(run.results.map(row => row.status), ['PASS','NOT_RUN'])
})

test('a pending action prevents reuse of the bot after timeout', { timeout: 4000 }, async () => {
  let opened = 0
  const run = await execute({ ...mock, timeout: 50, negativeObservationMs: 10, async createSession () {
    opened++
    return mock.createSession()
  } }, ['x','y'], ['x','y'].map(id => ({ ids: [id], async run (t) {
    if (id === 'x') await new Promise<void>(() => {})
    t.record(id, 'PASS')
  } })))
  assert.equal(opened, 1)
  assert.deepEqual(run.results.map(row => row.status), ['FAIL','NOT_RUN'])
})

test('unavailable session blocks actions without blaming provider behavior', async () => {
  const r = await execute({ ...mock, async createSession () { throw new Error('private') } }, ids, pilots, /^MSG/)
  assert.deepEqual(r.results.map(x => x.status), ['NOT_RUN','NOT_RUN'])
  assert.equal(r.errors.length, 1)
})

test('a stalled observer prevents reuse even after its local deadline', async () => {
  const r = await execute({ ...mock, timeout: 80 }, ['x','y'], [
    { ids: ['x'], async run (t) { await observe(t, 'x', () => new Promise<boolean>(() => {})) } },
    { ids: ['y'], async run (t) { t.record('y', 'PASS') } },
  ])
  assert.deepEqual(r.results.map(x => x.status), ['FAIL','NOT_RUN'])
})

test('a rejected invitation fails delivery alone', async () => {
  const r = await execute({ ...mock, async inviteToRoom () { throw new Error('refused') } }, ids, pilots, /^ROOM/)
  assert.deepEqual(r.results.map(x => x.status), ['FAIL','NOT_RUN','NOT_RUN','NOT_RUN'])
})

test('a slow negative observation can settle after its deadline without blocking reuse', async () => {
  const run = await execute({ ...mock, timeout: 80 }, ['x','y'], [
    { ids: ['x'], async run (t) { await observe(t, 'x', async () => {
      await new Promise(resolve => setTimeout(resolve, 95))
      return true
    }) } },
    { ids: ['y'], async run (t) { t.record('y', 'PASS') } },
  ])
  assert.deepEqual(run.results.map(row => row.status), ['FAIL','PASS'])
})

test('failed prerequisite observer survives excluded delivery without leaking details', async () => {
  const r = await execute({ ...mock, skip: ['FRIEND-DELIVERY-04'], async createSession () {
    const s = await mock.createSession()
    s.observeFriendRequest = () => () => { throw new Error('private') }
    return s
  } }, ids, pilots, /^FRIEND/)
  assert.equal(r.errors.length, 1)
  assert.equal(JSON.stringify(r).includes('private'), false)
  assert.deepEqual(r.results.map(x => x.status), ['SKIPPED','NOT_RUN','NOT_RUN'])
})

test('provider rejection keeps its code at the deadline after a negative poll', async () => {
  const r = await execute({ ...mock, timeout: 120 }, ['x'], [{ ids: ['x'], async run (t) {
    const now = Date.now
    let time = now()
    let reads = 0
    try {
      Date.now = () => time
      await observe(t, 'x', () => {
        if (++reads === 1) return false
        time += t.timeout
        throw new GError('private', { code: Code.Unavailable })
      })
    } finally { Date.now = now }
  } }])
  assert.equal(r.results[0]?.reason, 'action failed (code 14)')
})

test('late negative prerequisite leaves excluded delivery blocked without a provider error', async () => {
  const cases = ['FRIEND-DELIVERY-04','FRIEND-04','FRIEND-STATE-04']
  const r = await execute({ ...mock, timeout: 120, skip: ['FRIEND-DELIVERY-04'] }, cases, [{
    ids: cases, async run (t) {
      await observe(t, 'FRIEND-DELIVERY-04', async () => {
        await new Promise(resolve => setTimeout(resolve, 150))
        return false
      })
    },
  }])
  assert.deepEqual(r.errors, [])
  assert.deepEqual(r.results.map(x => x.status), ['SKIPPED','NOT_RUN','NOT_RUN'])
})

test('hung session disposal stops the next scenario even with no deferred cleanup', { timeout: 25_000 }, async () => {
  let opened = 0
  let disposals = 0
  const run = await execute({ ...mock, timeout: 500, async createSession () {
    opened++
    const s = await mock.createSession()
    const close = s[Symbol.asyncDispose].bind(s)
    s[Symbol.asyncDispose] = async () => {
      await close()
      disposals++
      if (disposals === 1) await new Promise<void>(() => {})
    }
    return s
  } }, ['x', 'y'], ['x', 'y'].map(id => ({ ids: [id], async run (t) { t.record(id, 'PASS') } })))
  assert.equal(disposals, 1)
  assert.equal(opened, 1)
  assert.deepEqual(run.results.map(row => row.status), ['PASS', 'NOT_RUN'])
  assert.deepEqual(run.errors, ['Session cleanup failed for x'])
})
