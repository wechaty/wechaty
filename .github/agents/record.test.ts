/** Admission record contracts (RFC 3579 I1, I5 origin, I6): exact format, identity-based recognition,
 * and provenance verified against the run, never against the record's own claims. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { admissionRecord, isAdmissionRecord, parseAdmissionRecord, verifyAdmissionRecord } from './record.ts'
import { team } from './registry.ts'

const run = 'https://github.com/owner/repo/actions/runs/42/attempts/1'
const target = 'https://github.com/owner/repo/issues/7'
const request = { agent: 'zixia', requester: 'writer', mode: 'interaction' as const, reply: target, run, task: '@huan please check `x`\n~~~\nnested' }
const app = slug => team.find(a => a.slug === slug)
const bot = slug => ({ type: 'Bot', login: slug + '[bot]', id: app(slug).botId })

test('every agent round-trips a record exactly, whatever the task contains', () => {
  for (const { slug } of team) {
    for (const task of ['plain', '', '@huan @zixia quoted mentions', '~~~~~ long fence', '```js\ncode\n```', 'ends with ~']) {
      const mode = task ? 'interaction' : 'review'
      const reply = task ? target : 'https://github.com/owner/repo/pull/7#pullrequestreview-9'
      const body = admissionRecord({ ...request, agent: slug, task, mode, reply })
      assert.deepEqual(parseAdmissionRecord(body), { ...request, agent: slug, task, mode, reply })
      assert.ok(body.startsWith('**' + app(slug).name + ' — Request recorded**'))
    }
  }
})

test('the format rejects fields it could not parse back', () => {
  for (const change of [{ agent: 'cursor' }, { requester: 'a b' }, { requester: '' }, { mode: 'dream' },
    { run: run + '?x=1' }, { run: 'https://github.com/owner/repo/actions/runs/42' }, { reply: 'https://example.com/x' },
    { reply: target + '#anything' }, { task: 'a\r\nb' }, { task: ' ' }]) {
    assert.throws(() => admissionRecord({ ...request, ...change } as any), undefined, JSON.stringify(change))
  }
  assert.doesNotThrow(() => admissionRecord({ ...request, mode: 'review', task: '', reply: 'https://github.com/owner/repo/pull/7#pullrequestreview-9' }))
  assert.throws(() => admissionRecord({ ...request, mode: 'review', task: '' }), /pull request/, 'review needs a PR target')
  assert.throws(() => admissionRecord({ ...request, reply: 'https://github.com/owner/repo/issues/7#pullrequestreview-9' }), /reply/)
  assert.doesNotThrow(() => admissionRecord({ ...request, reply: 'https://github.com/orgs/owner/discussions/7#discussioncomment-3' }))
})

test('near misses never parse as records', () => {
  const body = admissionRecord(request)
  for (const variant of [body + '\n', 'x' + body, body.replace('Request recorded', 'Request received'),
    body.replace('Mode: interaction', 'Mode: dream'), body.replace('zixiaˢⁱ ⚡', 'zixia'),
    body.replace(/~~~~text/, '~~~text'), body.replace(run, 'https://evil.example/run')]) {
    assert.equal(parseAdmissionRecord(variant), undefined, variant.slice(0, 80))
  }
})

/** zixia's review of #3590: readback must enforce every formatter rule, not a looser grammar. */
test('records the formatter would refuse never parse or verify', async () => {
  const body = admissionRecord(request)
  const impossible = [
    body.replace('Mode: interaction', 'Mode: review'),
    admissionRecord({ ...request, task: 'x' }).replace('~~~~text\nx\n~~~~', '~~~~text\n \n~~~~'),
    body.replace('~~~~text', '~~~~~text').replace(/~~~~$/, '~~~~~'),
    body.replace('`writer`', '`a b`'),
  ]
  for (const variant of impossible) {
    assert.equal(parseAdmissionRecord(variant), undefined, variant.slice(0, 120))
    assert.ok('evidence' in await verify(api().github, comment(variant)), variant.slice(0, 120))
  }
})

test('only the recording agent’s own App, by login and numeric ID, makes a record', () => {
  const body = admissionRecord(request)
  assert.equal(isAdmissionRecord(bot('zixia'), body), true)
  for (const user of [{ type: 'User', login: 'zixia[bot]', id: app('zixia').botId }, bot('huan'),
    { ...bot('zixia'), id: 123 }, { type: 'Bot', login: 'cursor[bot]', id: 206951365 }, undefined]) {
    assert.equal(isAdmissionRecord(user, body), false, JSON.stringify(user))
  }
  // A real request that resembles a receipt is not a record.
  assert.equal(isAdmissionRecord(bot('zixia'), '**zixiaˢⁱ ⚡ — Request recorded**\n\n@huan please review this'), false)
})

/** GitHub API boundary for provenance checks. */
function api({ runData = {}, permission = 'write' } = {}) {
  const calls = []
  const github = { rest: {
    actions: { getWorkflowRunAttempt: async params => {
      calls.push(params)
      return { data: { id: 42, run_attempt: 1, event: 'workflow_dispatch', path: '.github/workflows/zixia.yml',
        repository: { full_name: 'owner/repo' }, actor: { login: 'writer', type: 'User' }, triggering_actor: { login: 'writer', type: 'User' }, ...runData } }
    } },
    repos: { getCollaboratorPermissionLevel: async () => ({ data: { permission } }) },
  } }
  return { github, calls }
}

const comment = (body = admissionRecord(request), extra = {}) => ({ user: bot('zixia'), body,
  created_at: '2026-12-20T10:00:00Z', updated_at: '2026-12-20T10:00:00Z', ...extra })
const verify = (github, c = comment(), slug = 'zixia') =>
  verifyAdmissionRecord({ github, repo: { owner: 'owner', repo: 'repo' }, comment: c, slug, target })

test('a verified record yields its request, with authority taken from the run attempt', async () => {
  const { github, calls } = api()
  assert.deepEqual(await verify(github), { request })
  assert.deepEqual(calls, [{ owner: 'owner', repo: 'repo', run_id: 42, attempt_number: 1 }])
  const discussion = comment(admissionRecord({ ...request, reply: target + '#issuecomment-5' }), { created_at: undefined, updated_at: undefined, lastEditedAt: null })
  assert.ok('request' in await verify(api().github, discussion))
})

test('edited, foreign, misdirected or unverifiable records are evidence only', async () => {
  const cases = [
    ['edited', comment(undefined, { updated_at: '2026-12-20T11:00:00Z' })],
    ['edited discussion', comment(undefined, { lastEditedAt: '2026-12-20T11:00:00Z' })],
    ['forged by a human', comment(undefined, { user: { type: 'User', login: 'writer', id: 1 } })],
    ['another agent', comment(undefined, { user: bot('huan') })],
    ['other target', comment(admissionRecord({ ...request, reply: 'https://github.com/owner/repo/issues/8' }))],
    ['other repository', comment(admissionRecord({ ...request, run: 'https://github.com/other/repo/actions/runs/42/attempts/1' }))],
    ['rerun attempt', comment(admissionRecord({ ...request, run: 'https://github.com/owner/repo/actions/runs/42/attempts/2' }))],
  ]
  for (const [name, c] of cases) assert.ok('evidence' in await verify(api().github, c), name)
  assert.ok('evidence' in await verify(api().github, comment(), 'huan'), 'another agent’s record')
  for (const runData of [{ path: '.github/workflows/huan.yml' }, { event: 'issue_comment' }, { actor: { login: 'other', type: 'User' } },
    { triggering_actor: { login: 'other', type: 'User' } }, { actor: { login: 'writer', type: 'Bot' } },
    { triggering_actor: { login: 'writer', type: 'Bot' } }, { repository: { full_name: 'other/repo' } }, { run_attempt: 2 }, { id: 43 }]) {
    assert.ok('evidence' in await verify(api({ runData }).github), JSON.stringify(runData))
  }
  assert.ok('evidence' in await verify(api({ permission: 'read' }).github), 'revoked access')
  assert.ok('request' in await verify(api({ permission: 'maintain' }).github), 'maintain works for Silicon agents')
})

/** Origin decides the event and mode stays as admitted (zixia, Wechaty and Codex review of #3590). */
test('manual reviews and review-comment interactions both survive replacement', async () => {
  const pr = 'https://github.com/owner/repo/pull/7'
  const verifyPR = (github, record) => verifyAdmissionRecord({ github, repo: { owner: 'owner', repo: 'repo' },
    comment: comment(admissionRecord(record)), slug: 'zixia', target: pr })
  const manualReview = { ...request, mode: 'review' as const, task: 'focus on races', reply: pr }
  const manualTask = { ...request, reply: pr }
  const reviewMention = { ...request, mode: 'interaction' as const, task: '@zixia fix the flaky test', reply: pr + '#pullrequestreview-9' }
  const reviewOnly = { ...reviewMention, mode: 'review' as const, task: '' }
  for (const [name, record, event] of [['manual review', manualReview, 'workflow_dispatch'], ['manual task', manualTask, 'workflow_dispatch'],
    ['mention in a submitted review', reviewMention, 'pull_request_review'], ['submitted review', reviewOnly, 'pull_request_review']] as const) {
    assert.deepEqual(await verifyPR(api({ runData: { event } }).github, record), { request: record }, name)
  }
  for (const [name, record, event] of [['dispatch behind a review permalink', reviewMention, 'workflow_dispatch'],
    ['review event behind a manual target', manualReview, 'pull_request_review'],
    ['review event behind a manual task', manualTask, 'pull_request_review']] as const) {
    assert.ok('evidence' in await verifyPR(api({ runData: { event } }).github, record), name)
  }
})

/** Cursor, Claude, Huan, zixia and Codex on #3590: recovery uses the same Claude rule as admission. */
test('Claude records keep the authorizer’s rule: maintain is excluded only for Discussions', async () => {
  const runData = { path: '.github/workflows/claude.yml' }
  const discussionTarget = 'https://github.com/orgs/owner/discussions/7'
  for (const [name, reply, maintainAllowed] of [['issue', target, true], ['pull request', 'https://github.com/owner/repo/pull/7', true],
    ['Discussion', discussionTarget, false]] as const) {
    const claudeComment = comment(admissionRecord({ ...request, agent: 'claude', reply }), { user: bot('claude') })
    const check = permission => verifyAdmissionRecord({ github: api({ runData, permission }).github,
      repo: { owner: 'owner', repo: 'repo' }, comment: claudeComment, slug: 'claude', target: reply })
    assert.ok('request' in await check('write'), name + ' write')
    assert.equal('request' in await check('maintain'), maintainAllowed, name + ' maintain')
    assert.ok('evidence' in await check('triage'), name + ' triage')
  }
})

test('lookup failures propagate instead of becoming a verdict', async () => {
  const github = { rest: { actions: { getWorkflowRunAttempt: async () => { throw new Error('API unavailable') } } } }
  await assert.rejects(verify(github), /API unavailable/)
})
