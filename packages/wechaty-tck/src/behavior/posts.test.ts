/** Verify independent reaction setup and the safety boundary around unrelated posts. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execute } from './runner.ts'
import { posts } from './posts.ts'
import mock from '../presets/mock.ts'

const ids = posts.flatMap(s => s.ids)

test('unlike can run alone and unavailable publication leaves other checks intact', async () => {
  const result = await execute(mock, ids, posts, /^POST-UNLIKE$/)
  assert.deepEqual(result.results, [{ id: 'POST-UNLIKE', status: 'PASS' }])
  const other = await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    delete s.visiblePost
    return s
  } }, ids, posts)
  assert.deepEqual(other.results.map(r => r.status), ['NOT_RUN','PASS','PASS','PASS'])
})

test('wrong post lookup never causes a reaction', async () => {
  let writes = 0
  const result = await execute({ ...mock, async createSession () {
    const session = await mock.createSession()
    Object.assign(session.bot.Post, { find: async () => ({ id: 'other', tap: async () => { writes++ } }) })
    return session
  } }, ids, posts, /POST-READ|POST-LIKE/)
  assert.equal(writes, 0)
  assert.deepEqual(result.results.map(r => r.status), ['FAIL','NOT_RUN'])
})

test('a rejected like is reversed even if its visibility is delayed', async () => {
  const calls: boolean[] = []
  const result = await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    s.visibleLike = () => false
    Object.assign(s.bot.Post, { find: async ({ id }: { id: string }) => ({ id, tap: async (_type: number, status: boolean) => {
      calls.push(status)
      if (status) throw new Error('lost acknowledgement')
    } }) })
    return s
  } }, ids, posts, /POST-LIKE/)
  assert.deepEqual(calls, [true, false])
  assert.equal(result.results[0]?.status, 'FAIL')
})

test('post cleanup waits for a late write before reversing it', { timeout: 5000 }, async () => {
  const commits: boolean[] = []
  const scenario = posts[0]!
  const r = await execute({ ...mock, timeout: 120, negativeObservationMs: 10 }, ids, [{
    ids,
    async run (t) {
      t.session.visibleLike = () => commits.at(-1) ?? false
      Object.assign(t.session.bot.Post, { find: async ({ id }: { id: string }) => ({ id, tap: async (_type: number, status: boolean) => {
        if (status) await new Promise<void>(resolve => t.signal.addEventListener('abort', () => setTimeout(resolve, 5), { once: true }))
        commits.push(status)
      } }) })
      await scenario.run(t)
    },
  }], /^POST-LIKE$/)
  assert.deepEqual(commits, [true, false])
  assert.deepEqual(r.errors, [])
  assert.equal(r.results[0]?.status, 'FAIL')
})

test('publication-only selection never requests a fallback fixture', async () => {
  let requests = 0
  await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    delete s.visiblePost
    s.fixturePostId = () => { requests++; return 'unexpected' }
    return s
  } }, ids, posts, /^POST-01$/)
  assert.equal(requests, 0)
})
