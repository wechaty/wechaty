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
