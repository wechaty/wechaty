/** Exercise review delivery through admission and recovery without publishing requests. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { admit } from './admit.ts'
import { liveReviewTarget } from './review.ts'
import { restore } from './turn.ts'
import { team } from './registry.ts'

const writer = { type: 'User', id: 12, login: 'writer' }
const label = { name: 'silicon:wechaty', id: 111 }
function fixture({ body = '', action = 'submitted', sender = writer, permission = 'write' } = {}) {
  const repository = { id: 2, full_name: 'org/repo' }
  const pr = { id: 5, number: 3, html_url: 'https://example.org/pull/3', labels: [label], state: 'open',
    locked: false, base: { repo: repository, sha: 'base' }, head: { repo: repository, sha: 'head' } }
  const live = structuredClone(pr)
  const review = { id: 99, state: 'commented', body, user: sender, html_url: pr.html_url + '#pullrequestreview-99' }
  const payload = { action, review, sender, repository, pull_request: pr }
  const context = { eventName: 'pull_request_review', runId: 10,
    actor: sender.login, payload }
  // The Actions toolkit exposes repo through a getter outside the enumerable payload.
  Object.defineProperty(context, 'repo', { get: () => ({ owner: 'org', repo: 'repo' }) })
  let reads = 0
  const github = {
    graphql: async () => { reads++; throw new Error('collector unavailable') },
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
  const f = fixture({ body: '@zixia original' })
  const rows = await admit({ github: f.github, context: f.context, core: { notice() {}, setFailed: assert.fail },
    env: { GITHUB_RUN_ATTEMPT: '1', GITHUB_TRIGGERING_ACTOR: writer.login } })
  assert.equal(f.reads(), 0)
  assert.deepEqual(rows.map(r => r.slug), ['zixia'])
  assert.equal(rows[0].review_id, undefined)
  assert.equal(restore(f.context, rows[0], undefined).task, '@zixia original')
})

test('empty summary wakes the Coordinator without a working comment collector', async () => {
  const f = fixture()
  const rows = await f.run()
  assert.equal(f.reads(), 0)
  assert.deepEqual(rows.map(r => [r.slug, r.queue]), [['wechaty', 'continuation']])
  assert.match(await f.task(rows[0]), /Resume.*99/)
  f.live.labels = []
  assert.equal(await f.task(rows[0]), undefined)
  f.live.labels = [label]
  f.live.state = 'closed'
  assert.equal(await f.task(rows[0]), undefined)
})

test('the sole label routes a review to its Coordinator independently of the PR submitter', async () => {
  const f = fixture()
  f.payload.pull_request.user = f.live.user = { type: 'User', id: 44, login: 'submitter' }
  for (const slug of ['wechaty', 'zixia']) {
    f.payload.pull_request.labels = f.live.labels = [{ id: 55, name: 'silicon:' + slug }]
    assert.deepEqual((await f.run()).map(row => row.slug), [slug])
  }
  f.payload.pull_request.labels = f.live.labels = []
  assert.deepEqual(await f.run(), [])
})

test('a writer request survives later closure, merge or Coordinator change without implicit reauthorization', async () => {
  const f = fixture({ body: '@wechaty original' })
  const rows = await f.run()
  assert.deepEqual(rows.map(r => [r.slug, r.queue]), [['wechaty', 'interaction']])
  assert.equal(rows[0].review_id, undefined)
  f.live.state = 'closed'
  f.live.locked = true
  f.live.labels = []
  assert.equal(await f.task(rows[0]), '@wechaty original')
})

test('inline Coordinator interaction and review continuation coexist in either delivery order', async () => {
  const f = fixture()
  const body = '@wechaty @zixia original'
  const inline = { ...f.context, repo: f.context.repo, eventName: 'pull_request_review_comment',
    payload: { ...f.payload, action: 'created', review: undefined,
      comment: { id: 101, body, html_url: f.live.html_url + '#discussion_r101', user: writer } } }
  const deliver = () => admit({ github: f.github, context: inline, batchReviews: true,
    core: { notice() {}, setFailed: assert.fail }, env: { GITHUB_RUN_ATTEMPT: '1', GITHUB_TRIGGERING_ACTOR: 'writer' } })
  for (const first of [true, false]) {
    const rows = first ? [...await deliver(), ...await f.run()] : [...await f.run(), ...await deliver()]
    assert.deepEqual(rows.map(r => r.slug + '/' + r.queue).sort(),
      ['wechaty/continuation', 'wechaty/interaction', 'zixia/interaction'])
    for (const row of rows) {
      if (row.queue === 'interaction') assert.equal(restore(inline, row, undefined).task, body)
      else assert.match(await f.task(row), /Leave explicit requests to interaction turns/)
    }
    assert.ok(!JSON.stringify(rows).includes('original'))
    assert.equal(f.reads(), 0)
  }
})

test('reader mentions are evidence only and explicit peer work remains independent', async () => {
  const reader = fixture({ body: '@wechaty @zixia', permission: 'read' })
  assert.deepEqual((await reader.run()).map(r => r.queue), ['continuation'])
  const other = fixture({ body: '@zixia please inspect' })
  assert.deepEqual((await other.run()).map(r => r.queue).sort(), ['continuation', 'interaction'])
  other.live.labels = []
  assert.deepEqual((await other.run()).map(r => r.slug), ['zixia'])
})

test('a missing collaborator cannot give orders or suppress the Coordinator wake', async () => {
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

test('reject self loops, unknown bots, ambiguous labels, Coordinator changes, locks and forks', async () => {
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

test('reject invalid review identity before admission and mismatched sources at launch', async () => {
  const f = fixture()
  const [row] = await f.run()
  f.payload.review.id++
  assert.throws(() => restore(f.context, row, undefined))
  f.payload.review.user = { ...writer, id: 555 }
  assert.deepEqual(await f.run(), [])
  f.payload.review.user = writer
  f.payload.review.id = 0
  assert.deepEqual(await f.run(), [])
})

test('rollback cannot launch queued review work without the Coordinator guard', async () => {
  const f = fixture()
  const [row] = await f.run()
  // Pre-3725 restore requires row.run === String(context.runId) before granting authority.
  const legacyAccepts = r => r.run === String(f.context.runId) && r.source_event === f.context.eventName
  assert.equal(legacyAccepts(row), false)
  assert.equal(row.review_run, String(f.context.runId))
  assert.throws(() => restore(f.context, { ...row, review_run: 'another' }, undefined))
  assert.throws(() => restore(f.context, { ...row, run: '10' }, undefined))
  const explicit = fixture({ body: '@wechaty direct' })
  assert.equal(legacyAccepts((await explicit.run())[0]), true)
})
