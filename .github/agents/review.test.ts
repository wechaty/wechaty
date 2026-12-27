/** Exercise review delivery through admission and recovery without publishing requests. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { admit } from './admit.ts'
import { reviewBatch, liveReviewTarget } from './review.ts'
import { restore } from './turn.ts'
import { team } from './registry.ts'

const writer = { type: 'User', id: 12, login: 'writer' }
const label = { name: 'silicon:wechaty', id: 111 }
const item = (databaseId, body = 'feedback') => ({
  databaseId, body, url: 'https://example.org/#discussion_r' + databaseId,
  author: { databaseId: writer.id }, lastEditedAt: null, publishedAt: '2026-05-01',
})

function fixture({ items = [item(1)], body = '', action = 'submitted', sender = writer, permission = 'write' } = {}) {
  const repository = { id: 2, full_name: 'org/repo' }
  const pr = { id: 5, number: 3, html_url: 'https://example.org/pull/3', labels: [label], state: 'open',
    locked: false, base: { repo: repository, sha: 'base' }, head: { repo: repository, sha: 'head' } }
  const live = structuredClone(pr)
  const review = { id: 99, state: 'commented', node_id: 'review', body, user: sender, html_url: pr.html_url + '#pullrequestreview-99' }
  const payload = { action, review, sender, repository, pull_request: pr }
  const context = { eventName: 'pull_request_review', runId: 10,
    actor: sender.login, payload }
  // The Actions toolkit exposes repo through a getter outside the enumerable payload.
  Object.defineProperty(context, 'repo', { get: () => ({ owner: 'org', repo: 'repo' }) })
  let reads = 0
  const github = {
    graphql: async (_, { id, after }) => {
      reads++
      assert.equal(id, review.node_id)
      const offset = Number(after ?? 0)
      return { node: { databaseId: 99, pullRequest: { number: 3, repository: { databaseId: 2 } },
        comments: { nodes: items.slice(offset, offset + 100), totalCount: items.length,
          pageInfo: { hasNextPage: offset + 100 < items.length, endCursor: String(offset + 100) } } } }
    },
    rest: {
      pulls: { get: async () => ({ data: live }) },
      issues: { get: async () => ({ data: { ...live, pull_request: {} } }) },
      repos: { getCollaboratorPermissionLevel: async () => ({ data: { permission } }) },
    },
  }
  const run = () => admit({ github, context, batchReviews: true, core: { notice() {}, setFailed: assert.fail },
    env: { GITHUB_RUN_ATTEMPT: '1', GITHUB_TRIGGERING_ACTOR: sender.login } })
  const task = async row => {
    const { task } = restore(context, row, undefined)
    if (row.review_id && !await liveReviewTarget(github, context, row.slug)) return
    return task
  }
  return { github, context, run, task, live, payload, reads: () => reads }
}

test('older merge-ref workflows without batching still restore the submitted body directly', async () => {
  const f = fixture({ body: '@zixia original', items: [item(1, '@huan handled by the old inline trigger')] })
  const rows = await admit({ github: f.github, context: f.context, core: { notice() {}, setFailed: assert.fail },
    env: { GITHUB_RUN_ATTEMPT: '1', GITHUB_TRIGGERING_ACTOR: writer.login } })
  assert.equal(f.reads(), 0)
  assert.deepEqual(rows.map(r => r.slug), ['zixia'])
  assert.equal(rows[0].review_id, undefined)
  assert.equal(restore(f.context, rows[0], undefined).task, '@zixia original')
})

test('ten items give one continuation without a mention, including empty-body reviews', async () => {
  const f = fixture({ items: Array.from({ length: 10 }, (_, i) => item(i + 1)) })
  const rows = await f.run()
  assert.equal(f.reads(), 1)
  assert.deepEqual(rows.map(r => [r.slug, r.queue]), [['wechaty', 'continuation']])
  assert.match(await f.task(rows[0]), /Resume.*99/)
  f.live.labels = []
  assert.equal(await f.task(rows[0]), undefined)
  f.live.labels = [label]
  f.live.state = 'closed'
  assert.equal(await f.task(rows[0]), undefined)
})

test('a writer request survives later closure, merge or ownership change without implicit reauthorization', async () => {
  const f = fixture({ body: '@wechaty original' })
  const rows = await f.run()
  assert.deepEqual(rows.map(r => [r.slug, r.queue]), [['wechaty', 'interaction']])
  assert.equal(rows[0].review_id, undefined)
  f.live.state = 'closed'
  f.live.locked = true
  f.live.labels = []
  assert.equal(await f.task(rows[0]), '@wechaty original')
})

test('page two owner mention uses only the original inline event, never an edited or deleted body', async () => {
  const items = Array.from({ length: 100 }, (_, i) => item(i + 1))
  const original = item(101, '@wechaty @zixia original')
  const f = fixture({ items: [...items, original] })
  const inline = { ...f.context, repo: f.context.repo, eventName: 'pull_request_review_comment',
    payload: { ...f.payload, action: 'created', review: undefined,
      comment: { id: 101, body: original.body, html_url: original.url, user: writer } } }
  const deliver = () => admit({ github: f.github, context: inline, batchReviews: true,
    core: { notice() {}, setFailed: assert.fail }, env: { GITHUB_RUN_ATTEMPT: '1', GITHUB_TRIGGERING_ACTOR: 'writer' } })
  assert.deepEqual(await f.run(), [])
  assert.equal(f.reads(), 2)
  for (const replacement of [[{ ...original, body: '@huan edited', lastEditedAt: 'later' }], []]) {
    const changed = fixture({ items: [...items, ...replacement] })
    assert.deepEqual((await changed.run()).map(r => r.queue), ['continuation'])
    const rows = await deliver()
    assert.deepEqual(rows.map(r => r.slug).sort(), ['wechaty', 'zixia'])
    assert.ok(rows.every(row => restore(inline, row, undefined).task === original.body))
    assert.ok(!JSON.stringify(rows).includes('original'))
  }
})

test('reader mentions are evidence only and explicit peer work remains independent', async () => {
  const reader = fixture({ body: '@wechaty @zixia', permission: 'read' })
  assert.deepEqual((await reader.run()).map(r => r.queue), ['continuation'])
  const inline = fixture({ items: [item(1, '@wechaty look')], permission: 'read' })
  assert.deepEqual((await inline.run()).map(r => r.queue), ['continuation'])
  const other = fixture({ body: '@zixia please inspect' })
  assert.deepEqual((await other.run()).map(r => r.queue).sort(), ['continuation', 'interaction'])
  other.live.labels = []
  assert.deepEqual((await other.run()).map(r => r.slug), ['zixia'])
})

test('a missing collaborator cannot give orders or suppress the owner wake', async () => {
  const f = fixture({ body: '@wechaty @zixia change the target' })
  f.github.rest.repos.getCollaboratorPermissionLevel = async () => {
    throw Object.assign(new Error('not found'), { status: 404 })
  }
  const rows = await f.run()
  assert.deepEqual(rows.map(r => [r.slug, r.queue]), [['wechaty', 'continuation']])
  assert.ok(!(await f.task(rows[0])).includes('change the target'))
})

test('dismissal uses the dismissing actor without replaying mentions', async () => {
  const f = fixture({ action: 'dismissed', body: '@zixia' })
  f.payload.review.user = { ...writer, id: 555 }
  const rows = await f.run()
  assert.equal(f.reads(), 0)
  assert.deepEqual(rows.map(r => r.slug), ['wechaty'])
  assert.match(await f.task(rows[0]), /dismissed/)
})

test('reject self loops, unknown bots, ambiguous labels, ownership changes, locks and forks', async () => {
  const bot = slug => ({ type: 'Bot', id: team.find(a => a.slug === slug).botId, login: slug + '[bot]' })
  assert.equal((await fixture({ sender: bot('zixia') }).run()).length, 1)
  for (const sender of [bot('wechaty'), { ...bot('zixia'), id: 9 }]) {
    assert.deepEqual(await fixture({ sender }).run(), [])
  }
  for (const change of [{ labels: [label, label] }, { labels: [{ ...label, id: 17 }] },
    { locked: true }, { state: 'closed' }, { head: { repo: { id: 555 } } }]) {
    const f = fixture()
    Object.assign(f.live, change)
    assert.deepEqual(await f.run(), [])
  }
  const fork = fixture()
  fork.payload.pull_request.head = { repo: { full_name: 'fork/repo', id: 77 } }
  assert.deepEqual(await fork.run(), [])
  assert.equal(fork.reads(), 0)
})

test('empty verdict retries once and incomplete or mismatched pages fail visibly', async () => {
  const f = fixture({ items: [] })
  const wait = async () => {}
  assert.deepEqual(await reviewBatch(f.github, f.payload, wait), [])
  assert.equal(f.reads(), 2)
  for (const mismatch of ['count', 'review']) {
    const github = { graphql: async (...args) => {
      const result = await f.github.graphql(...args)
      if (mismatch === 'count') result.node.comments.totalCount++
      else result.node.databaseId++
      return result
    } }
    await assert.rejects(reviewBatch(github, f.payload, wait), /review 99 on PR 3/)
  }
})
