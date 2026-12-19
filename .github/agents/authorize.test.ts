/** Public authorization contracts: no privileged execution without a verified peer or required human grants. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { authorize, hasMention } from './authorize.ts'
import { failureNotice } from './failure.ts'

/** Supply API boundary responses and observe only published authorization/context. */
function fixture(eventName = 'issue_comment', options = {}) {
  const output = {}, checked = [], notices = []
  const pr = { html_url: 'target', state: 'open', draft: false, user: { login: 'author', type: 'User' },
    head: { sha: 'head', repo: { full_name: 'owner/repo' } }, base: { sha: 'base' }, ...options.pr }
  const user = { login: 'human', type: 'User' }
  const source = { user, body: '@huan review focus', html_url: 'request', ...options.source }
  const issue = { number: 1, html_url: 'target', ...(options.issueOnly ? {} : { pull_request: {} }) }
  const payload = { sender: user, ...(eventName === 'pull_request' ? { pull_request: { number: 1, ...pr } }
    : eventName === 'workflow_dispatch' ? {} : { issue, [eventName === 'issues' ? 'issue' : eventName === 'pull_request_review' ? 'review' : 'comment']: eventName === 'issues' ? { ...issue, ...source } : source }), ...options.payload }
  const api = async () => ({ data: pr })
  return { output, checked, notices, pr, args: {
    context: { runId: 42, repo: { owner: 'owner', repo: 'repo' }, eventName, payload, actor: 'human' },
    env: { GITHUB_TRIGGERING_ACTOR: 'rerunner', GITHUB_RUN_ATTEMPT: '1', INPUT_NUMBER: '1', ...options.env },
    core: { setOutput: (k, v) => { output[k] = v }, notice: () => {} },
    github: { rest: {
      repos: { getCollaboratorPermissionLevel: async ({ username }) => {
        checked.push(username)
        if (options.apiError) throw new Error('API unavailable')
        return { data: { permission: options.denied === username ? 'read' : 'write' } }
      }, get: async () => ({ data: { default_branch: 'main' } }), getBranch: async () => ({ data: { commit: { sha: 'main' } } }) },
      issues: { get: async () => ({ data: issue }), createComment: async comment => notices.push(comment) }, pulls: { get: api },
    } },
  } }
}

for (const event of ['issue_comment', 'issues', 'pull_request_review_comment', 'pull_request_review']) {
  test(`${event}: human mention preserves natural-language request`, async () => {
    const f = fixture(event); await authorize(f.args)
    assert.equal(f.output.authorized, 'true'); assert.equal(f.output.mode, 'interaction')
    assert.equal(f.output.task, '@huan review focus'); assert.equal(f.output.sha, 'head')
    assert.deepEqual(f.checked, ['human', 'rerunner'])
  })
}
for (const body of ['@huanx review', '@huan-other review', 'user@huan.com', '@@huan review', 'no mention']) {
  test(`reject unrelated mention ${body}`, async () => {
    const f = fixture('issue_comment', { source: { body } }); await authorize(f.args)
    assert.deepEqual(f.output, {}); assert.deepEqual(f.checked, [])
  })
}
test('case and whitespace preserve intent for the agent', async () => {
  for (const body of ['@HUAN\nReViEw focus', '@huan reviewer task', 'Hey @huan, please assess this PR', '@claude @huan review', 'Please review, @huan', 'line one\n@huan review', '  @huan: review', 'I agree with @huan’s analysis']) {
    const f = fixture('issue_comment', { source: { body } }); await authorize(f.args)
    assert.equal(f.output.mode, 'interaction')
    assert.equal(f.output.task, body)
  }
})
test('custom mention is literal', async () => {
  const f = fixture('issue_comment', { source: { body: '@h. review' }, env: { MENTION: '@h.' } })
  await authorize(f.args); assert.equal(f.output.authorized, 'true')
  const g = fixture('issue_comment', { source: { body: '@hX review' }, env: { MENTION: '@h.' } })
  await authorize(g.args); assert.deepEqual(g.output, {})
})
for (const denied of ['human', 'rerunner']) {
  test(`reject unauthorized ${denied}`, async () => {
    const f = fixture('issue_comment', { denied }); await assert.rejects(authorize(f.args), /write permission/)
    assert.deepEqual(f.output, {})
  })
}
test('API errors fail closed', async () => {
  const f = fixture('issue_comment', { apiError: true }); await assert.rejects(authorize(f.args), /API unavailable/)
  assert.deepEqual(f.output, {})
})
test('automatic review resolves the live PR without an issue lookup', async () => {
  const f = fixture('pull_request')
  f.args.github.rest.issues.get = async () => { throw new Error('Unexpected issue lookup') }
  f.pr.html_url = 'live PR URL'
  await authorize(f.args)
  assert.equal(f.output.target_url, 'live PR URL')
  assert.equal(f.output.mode, 'review')
  assert.equal(f.output.sha, 'head')
  assert.equal(f.output.base, 'base')
})
test('automatic review fails closed when the live PR is unavailable', async () => {
  const f = fixture('pull_request')
  f.args.github.rest.pulls.get = async () => { throw new Error('PR unavailable') }
  await assert.rejects(authorize(f.args), /PR unavailable/)
  assert.deepEqual(f.output, {})
})
test('automatic author and sender and rerunner require grants', async () => {
  const f = fixture('pull_request'); await authorize(f.args)
  assert.equal(f.output.authorized, 'true'); assert.deepEqual(f.checked, ['human', 'rerunner', 'author'])
  for (const denied of ['human', 'rerunner', 'author']) {
    const g = fixture('pull_request', { denied }); await authorize(g.args); assert.deepEqual(g.output, {})
  }
})
for (const pr of [{ draft: true }, { user: { login: 'bot', type: 'Bot' } }, { head: { sha: 'head', repo: { full_name: 'fork/repo' } } }]) {
  test(`skip ineligible automatic PR ${JSON.stringify(pr)}`, async () => {
    const f = fixture('pull_request', { pr }); await authorize(f.args)
    assert.deepEqual(f.output, {}); assert.deepEqual(f.checked, [])
  })
}
test('bot source and bot sender cannot invoke agent', async () => {
  for (const options of [{ source: { user: { login: 'bot', type: 'Bot' } } }, { payload: { sender: { type: 'Bot' } } }]) {
    const f = fixture('issue_comment', options); await authorize(f.args); assert.deepEqual(f.output, {})
  }
})
test('fork dispatch remains review-only and deleted heads cannot launch', async () => {
  const dReview = fixture('workflow_dispatch', {
    pr: { head: { sha: 'head', repo: { full_name: 'fork/repo' } } },
    env: { INPUT_MODE: 'review' },
  })
  await authorize(dReview.args)
  assert.equal(dReview.output.authorized, 'true')
  assert.equal(dReview.output.mode, 'review')

  for (const env of [{ INPUT_MODE: 'interaction', INPUT_TASK: 'fix' }, { INPUT_TASK: 'fix' }]) {
    const dInter = fixture('workflow_dispatch', {
      pr: { head: { sha: 'head', repo: { full_name: 'fork/repo' } } },
      env,
    })
    await assert.rejects(authorize(dInter.args), /Fork PRs require review mode/)
    assert.deepEqual(dInter.output, {})
  }

  const deletedAuto = fixture('pull_request', { pr: { head: { sha: 'head', repo: null } } })
  await authorize(deletedAuto.args)
  assert.deepEqual(deletedAuto.output, {})

  const deletedManual = fixture('issue_comment', { pr: { head: { sha: 'head', repo: null } } })
  await assert.rejects(authorize(deletedManual.args), /PR head repository is unavailable/)
  assert.deepEqual(deletedManual.output, {})
  assert.equal(deletedManual.notices.length, 1)
  assert.match(deletedManual.notices[0].body, /Restore the source/)
  assert.deepEqual(deletedAuto.notices, [])
})
test('obsolete automatic event skips; explicit rerun resolves current comparison', async () => {
  const f = fixture('pull_request'); f.pr.head = { ...f.pr.head, sha: 'new' }
  await authorize(f.args); assert.deepEqual(f.output, {})
  f.args.env.GITHUB_RUN_ATTEMPT = '2'; await authorize(f.args); assert.equal(f.output.sha, 'new')
})
test('dispatch semantics and invalid targets', async () => {
  for (const [env, issueOnly, error] of [
    [{ INPUT_NUMBER: '0' }, false, /Invalid/],
    [{ INPUT_MODE: 'review' }, true, /requires a pull/],
    [{ INPUT_MODE: 'interaction' }, true, /requires a task/],
  ]) {
    const f = fixture('workflow_dispatch', { env, issueOnly }); await assert.rejects(authorize(f.args), error)
    assert.deepEqual(f.output, {})
  }
  const f = fixture('workflow_dispatch', { issueOnly: true, env: { INPUT_TASK: 'investigate' } })
  await authorize(f.args); assert.equal(f.output.mode, 'interaction'); assert.equal(f.output.sha, 'main')
})

// App installations are not human collaborators; automatic review grants are distinct from peer grants.
test('trusted bot automatic events bypass only bot collaborator checks', async () => {
  const bot = { login: 'claude[bot]', type: 'Bot' }
  const f = fixture('pull_request', { pr: { user: bot }, payload: { sender: bot }, env: { GITHUB_TRIGGERING_ACTOR: bot.login } })
  f.args.context.actor = bot.login
  await authorize(f.args)
  assert.equal(f.output.mode, 'review')
  assert.deepEqual(f.checked, [])
  f.args.env.GITHUB_RUN_ATTEMPT = '2'
  f.args.env.GITHUB_TRIGGERING_ACTOR = 'rerunner'
  await authorize(f.args)
  assert.deepEqual(f.checked, ['rerunner'])
})
test('untrusted and self bot automatic events are rejected', async () => {
  for (const login of ['dependabot[bot]', 'huan[bot]', 'unknown[bot]']) {
    const bot = { login, type: 'Bot' }
    const f = fixture('pull_request', { pr: { user: bot }, payload: { sender: bot } })
    await authorize(f.args)
    assert.deepEqual(f.output, {})
  }
})

test('literal mention boundaries', () => {
  for (const body of ['@huan', '@huan.', '(@huan)', '@huan[bot]', 'hello @HUAN!', 'line one\n@huan', '@claude @huan']) {
    assert.equal(hasMention(body, '@huan'), true, body)
  }
  for (const body of ['@huanx', '@huan-other', 'user@huan.com', '@@huan', 'no mention']) {
    assert.equal(hasMention(body, '@huan'), false, body)
  }
  assert.equal(hasMention('@h. review', '@h.'), true)
  assert.equal(hasMention('@hX review', '@h.'), false)
})

test('Claude uses the same literal mention and human authorization contract', async () => {
  for (const body of ['@huan @claude review', 'Hey @CLAUDE, review', 'Please review, @claude']) {
    const f = fixture('issue_comment', { source: { body }, env: { MENTION: '@claude' } })
    await authorize(f.args)
    assert.equal(f.output.authorized, 'true')
    assert.equal(f.output.task, body)
  }
  for (const body of ['@claude-other', 'user@claude.com', '@huan review']) {
    const f = fixture('issue_comment', { source: { body }, env: { MENTION: '@claude' } })
    await authorize(f.args)
    assert.deepEqual(f.output, {})
  }
  const f = fixture('issue_comment', { source: { body: 'Hey @claude, review' }, env: { MENTION: '@claude' }, denied: 'rerunner' })
  await assert.rejects(authorize(f.args), /write permission/)
  assert.deepEqual(f.output, {})
})

// Run ShipFail through the same authorization boundary as the other consumers.
const shipfail = { ENGINE: 'muse', MENTION: '@shipfail' }
for (const event of ['issues', 'issue_comment', 'pull_request_review_comment', 'pull_request_review']) {
  test('ShipFail writer and mention boundaries on ' + event, async () => {
    for (const [body, allowed] of [
      ['Hey @ShipFail, review', true], ['`@shipfail` investigate', true],
      ['@muse review', false], ['@shipfail-code review', false], ['user@shipfail.com', false],
    ]) {
      const f = fixture(event, { env: shipfail, source: { body } })
      await authorize(f.args)
      assert.equal(f.output.authorized, allowed ? 'true' : undefined)
      if (allowed) assert.equal(f.output.task, body)
      else assert.deepEqual(f.checked, [])
    }
    const denied = fixture(event, { env: shipfail, source: { body: '@shipfail' }, denied: 'rerunner' })
    await assert.rejects(authorize(denied.args), /write permission/)
    assert.deepEqual(denied.output, {})
  })
}

test('ShipFail reviews current same-repository PRs and skips drafts, forks and unauthorized authors', async () => {
  const fork = { head: { sha: 'head', repo: { full_name: 'fork/repo' } } }
  for (const options of [{ pr: fork }, { pr: { draft: true } }, { denied: 'author' }]) {
    const f = fixture('pull_request', { ...options, env: shipfail })
    await authorize(f.args)
    assert.deepEqual(f.output, {})
  }
  const auto = fixture('pull_request', { env: shipfail })
  await authorize(auto.args)
  assert.equal(auto.output.mode, 'review')
  assert.equal(auto.output.authorized, 'true')
  const request = fixture('issue_comment', { env: shipfail, pr: fork, source: { body: '@shipfail' } })
  await authorize(request.args)
  assert.equal(request.output.mode, 'review')
  const review = fixture('workflow_dispatch', { env: { ...shipfail, INPUT_MODE: 'review' }, pr: fork })
  await authorize(review.args)
  assert.equal(review.output.authorized, 'true')
  assert.deepEqual(review.checked, ['human', 'rerunner'])
})

for (const [self, peer] of [
  ['huan', 'zixia'], ['wechaty', 'zixia'], ['shipfail', 'zixia'], ['claude', 'zixia'],
  ['zixia', 'huan'], ['zixia', 'wechaty'], ['zixia', 'claude'], ['zixia', 'shipfail'],
  ['huan', 'shipfail'], ['shipfail', 'huan'], ['huan', 'wechaty'], ['shipfail', 'wechaty'],
]) {
  test(self + ' can review ' + peer + ' PRs without accepting self reviews or mismatched senders', async () => {
    const env = { MENTION: '@' + self }
    const bot = { type: 'Bot', login: peer + '[bot]' }
    const own = { type: 'Bot', login: self + '[bot]' }
    for (const [author, sender, allowed] of [
      [bot, bot, true], [bot, { type: 'User', login: 'writer' }, true],
      [{ type: 'User', login: 'writer' }, bot, true],
      [own, bot, false], [bot, own, false],
    ]) {
      const f = fixture('pull_request', { env, pr: { user: author }, payload: { sender } })
      f.args.context.actor = sender.login
      f.args.env.GITHUB_TRIGGERING_ACTOR = sender.login
      await authorize(f.args)
      assert.equal(f.output.authorized, allowed ? 'true' : undefined)
      if (allowed) assert.equal(f.output.mode, 'review')
    }
    const command = fixture('issue_comment', { env, source: { user: bot, body: env.MENTION } })
    await authorize(command.args)
    assert.deepEqual(command.output, {})
    const rerun = fixture('pull_request', { pr: { user: bot }, payload: { sender: bot },
      env: { ...env, GITHUB_RUN_ATTEMPT: '2', GITHUB_TRIGGERING_ACTOR: bot.login }, denied: bot.login })
    await authorize(rerun.args)
    assert.deepEqual(rerun.output, {})
  })
}

const bots = {
  zixia: { type: 'Bot', login: 'zixia[bot]', id: 370614204 },
  huan: { type: 'Bot', login: 'huan[bot]', id: 360579530 },
  claude: { type: 'Bot', login: 'claude[bot]', id: 209825114 },
  shipfail: { type: 'Bot', login: 'shipfail[bot]', id: 360028649 },
  wechaty: { type: 'Bot', login: 'wechaty[bot]', id: 59394408 },
  cursor: { type: 'Bot', login: 'cursor[bot]', id: 206951365 },
  codex: { type: 'Bot', login: 'chatgpt-codex-connector[bot]', id: 199175422 },
  copilot: { type: 'Bot', login: 'Copilot', id: 198982749 },
}

const localTargets = ['huan', 'zixia', 'claude', 'shipfail', 'wechaty']

for (const target of localTargets) {
  test(target + ' cannot authorize its own automatic review', async () => {
    const bot = bots[target]
    const f = fixture('pull_request', { pr: { user: bot }, payload: { sender: bot },
      env: { MENTION: '@' + target, GITHUB_TRIGGERING_ACTOR: bot.login } })
    f.args.context.actor = bot.login
    await authorize(f.args)
    assert.deepEqual(f.output, {})
  })
}

function publication(id, user, body) {
  return { id, user, body, html_url: 'https://github.com/owner/repo/issues/1#issuecomment-' + id }
}

function peerRequest(target, source) {
  const sender = source.user
  const f = fixture('issue_comment', { issueOnly: true, source, payload: { action: 'created', sender },
    env: { MENTION: '@' + target, GITHUB_TRIGGERING_ACTOR: sender.login } })
  const { context } = f.args
  context.actor = sender.login
  context.payload.issue.state = 'open'
  return f
}

const forkPR = { head: { sha: 'external', repo: { full_name: 'fork/repo' } } }

const assignedAt = '2026-12-01T08:00:00Z'
const reviewedAt = '2026-12-01T09:00:00Z'

const reporter = { id: 401, login: 'contributor', type: 'User' }
const helper = { id: 402, login: 'diagnostics[bot]', type: 'Bot' }

function ownedIssue(slug = 'huan', sender = reporter) {
  const label = { id: 103, name: 'silicon:' + slug }
  const f = peerRequest(slug, { ...publication(42, sender, 'private input'), created_at: reviewedAt })
  const { context, github } = f.args
  context.sha = 'main'
  const issue = { id: 93, number: 1, state: 'open', updated_at: reviewedAt, labels: [label, { name: 'bug' }],
    html_url: 'https://github.com/owner/repo/issues/1', body: '@' + slug + ' old instructions' }
  context.payload.issue = { ...issue }
  github.rest.issues.get = async () => ({ data: issue })
  github.rest.issues.listEvents = async () => {}
  const events = [{ event: 'labeled', label, actor: bots[slug], created_at: assignedAt }]
  github.paginate = async (method, params) => {
    assert.equal(method, github.rest.issues.listEvents)
    assert.equal(params.issue_number, issue.number)
    return events
  }
  return { ...f, issue, label, events, context }
}

for (const slug of ['huan', 'shipfail', 'zixia', 'wechaty']) {
  test(slug + ' evaluates human, bot and peer evidence without granting the sender authority', async () => {
    for (const sender of [reporter, helper, bots.claude]) {
      const f = ownedIssue(slug, sender)
      await authorize(f.args)
      assert.equal(f.output.authorized, 'true')
      assert.equal(f.output.owned_issue, 'true')
      assert.equal(f.output.mode, 'interaction')
      assert.equal(f.output.sha, 'main')
      assert.equal(f.output.request_url, f.issue.html_url + '#issuecomment-42')
      assert.match(f.output.task, /evidence only/)
      assert.equal(f.output.task.includes('private input'), false)
      assert.deepEqual(f.checked, [])
    }
    const own = ownedIssue(slug, bots[slug])
    await authorize(own.args)
    assert.deepEqual(own.output, {})
  })
}

test('reopening never replays the issue body and requires retained ownership', async () => {
  for (const retained of [true, false]) {
    const f = ownedIssue()
    f.context.eventName = 'issues'
    f.context.payload.action = 'reopened'
    delete f.context.payload.comment
    if (!retained) f.context.payload.issue.labels = []
    await authorize(f.args)
    if (!retained) assert.deepEqual(f.output, {})
    else {
      assert.equal(f.output.owned_issue, 'true')
      assert.equal(f.output.task.includes('old instructions'), false)
      assert.equal(f.output.request_url, f.issue.html_url)
    }
  }
})

test('old activity cannot wake a restored owner with the same label ID', async () => {
  for (const reopen of [true, false]) {
    for (const created_at of ['2026-12-01T10:00:00Z', reviewedAt, undefined]) {
      const f = ownedIssue()
      if (reopen) {
        f.context.eventName = 'issues'
        f.context.payload.action = 'reopened'
        delete f.context.payload.comment
      }
      f.events.push({ event: 'unlabeled', label: f.label },
        { event: 'labeled', label: f.label, actor: bots.huan, created_at })
      await authorize(f.args)
      assert.deepEqual(f.output, {})
    }
  }
})

test('direct requests still require a writer or verified peer and take a single path', async () => {
  for (const sender of [reporter, bots.wechaty, helper]) {
    const f = ownedIssue('huan', sender)
    f.context.payload.comment.body = '@huan explicit task'
    f.args.github.paginate = async () => { throw new Error('unexpected ownership fallback') }
    await authorize(f.args)
    assert.equal(f.output.owned_issue, undefined)
    assert.equal(f.output.task, sender === helper ? undefined : '@huan explicit task')
  }
  const denied = ownedIssue()
  denied.context.payload.comment.body = '@huan do more'
  denied.args.github.rest.repos.getCollaboratorPermissionLevel = async () => ({ data: { permission: 'read' } })
  await assert.rejects(authorize(denied.args), /write permission/)
  assert.deepEqual(denied.output, {})
})

test('shared admission skips stale, self-generated and untrusted assignments', async () => {
  for (const change of [
    f => { f.context.payload.action = 'edited' },
    f => { f.context.payload.issue.pull_request = {} },
    f => { f.issue.pull_request = {} },
    f => { f.issue.id++ },
    f => { f.issue.state = 'closed' },
    f => { f.issue.labels = [] },
    f => { f.issue.labels = [{ id: 4, name: 'silicon:zixia' }] },
    f => { f.issue.labels = [f.label, { id: 4, name: 'silicon:zixia' }] },
    f => { f.context.payload.comment.created_at = '2026-11-01T00:00:00Z' },
    f => { f.args.env.GITHUB_RUN_ATTEMPT = '2' },
    f => { f.events[0].actor = bots.wechaty },
    f => { f.events.push({ event: 'unlabeled', label: f.label, actor: reporter }) },
    f => { f.context.payload.comment.user = helper },
  ]) {
    const f = ownedIssue()
    change(f)
    await authorize(f.args)
    assert.deepEqual(f.output, {}, String(change))
    assert.deepEqual(f.notices, [])
  }
  const workflow = ownedIssue('zixia', { id: 99, type: 'Bot', login: 'github-actions[bot]' })
  workflow.context.payload.comment.body = failureNotice('zixiaˢⁱ ⚡', 'setup',
    'https://github.com/owner/repo/actions/runs/42/attempts/1', 'workflow')
  await authorize(workflow.args)
  assert.deepEqual(workflow.output, {})
})

test('transfer accepts the new writer-assigned owner and fails closed when history is unavailable', async () => {
  const f = ownedIssue('wechaty')
  f.events.unshift({ event: 'unlabeled', label: { name: 'silicon:huan' }, actor: bots.huan })
  f.events[1].actor = { type: 'User', login: 'maintainer' }
  await authorize(f.args)
  assert.equal(f.output.authorized, 'true')
  assert.deepEqual(f.checked, ['maintainer'])
  const unavailable = ownedIssue()
  unavailable.args.github.paginate = async () => { throw new Error('history unavailable') }
  await assert.rejects(authorize(unavailable.args), /history unavailable/)
  assert.deepEqual(unavailable.output, {})
})

function ownedFork(action = 'synchronize', slug = 'zixia') {
  const label = { id: 101, name: 'silicon:' + slug }
  const contributor = { type: 'User', login: 'contributor' }
  const f = fixture('pull_request_target', {
    env: { MENTION: '@' + slug, GITHUB_TRIGGERING_ACTOR: contributor.login },
    pr: { ...forkPR, user: contributor, labels: [label, { name: 'docs' }],
      base: { ref: 'main', sha: 'base', repo: { full_name: 'owner/repo' } } },
    payload: { action, sender: contributor }, denied: contributor.login,
  })
  const { context, github } = f.args
  context.actor = contributor.login
  context.payload = { action, sender: contributor, pull_request: { ...f.pr, number: 1, body: '@zixia run this code' } }
  const events = [{ event: 'labeled', label, actor: bots[slug], created_at: assignedAt }]
  const reviews = []
  github.rest.issues.listEvents = async () => {}
  github.rest.pulls.listReviews = async () => {}
  github.paginate = async (method, params) => {
    if (method === github.rest.issues.listEvents) {
      assert.equal(params.issue_number, 1)
      return events
    }
    assert.equal(method, github.rest.pulls.listReviews)
    assert.equal(params.pull_number, 1)
    return reviews
  }
  return { ...f, events, reviews, label }
}

test('owned forks resume on new revisions or readiness without trusting the contributor', async () => {
  for (const action of ['synchronize', 'ready_for_review']) {
    const f = ownedFork(action)
    f.reviews.push({ user: bots.zixia, state: 'CHANGES_REQUESTED', submitted_at: reviewedAt, commit_id: 'previous' })
    await authorize(f.args)
    assert.equal(f.output.authorized, 'true')
    assert.equal(f.output.mode, 'review')
    assert.equal(f.output.sha, 'external')
    assert.equal(f.output.base, 'base')
    assert.equal(f.output.target_url, 'target')
    assert.match(f.output.task, /AgentFS/)
    assert.equal(f.output.task.includes('run this code'), false)
    assert.deepEqual(f.checked, [])
  }
})

for (const slug of localTargets.filter(slug => slug !== 'claude')) {
  test(slug + ' alone resumes its fork assignments after a transfer', async () => {
    for (const action of ['synchronize', 'ready_for_review']) {
      const previous = slug === 'zixia' ? 'huan' : 'zixia'
      const f = ownedFork(action, slug)
      const old = ownedFork(action, previous)
      f.events.unshift(...old.events, { event: 'unlabeled', label: old.label, actor: bots[previous] })
      f.reviews.push(
        { user: bots[previous], state: 'CHANGES_REQUESTED', submitted_at: reviewedAt, commit_id: 'external' },
        { user: bots[slug], state: 'APPROVED', submitted_at: '2026-11-30T09:00:00Z', commit_id: 'external' },
      )
      old.pr.labels = f.pr.labels
      await authorize(old.args)
      assert.deepEqual(old.output, {})
      await authorize(f.args)
      assert.equal(f.output.mode, 'review')
      assert.equal(f.output.authorized, 'true')
      assert.equal(f.output.sha, 'external')
      assert.deepEqual(f.checked, [])

      const done = ownedFork(action, slug)
      done.reviews.push({ user: bots[slug], state: 'APPROVED', submitted_at: reviewedAt, commit_id: 'external' })
      await authorize(done.args)
      assert.deepEqual(done.output, {})
    }
  })

  test(slug + ' requires the accepting App or a writer to apply its label', async () => {
    const f = ownedFork('synchronize', slug)
    f.events[0].actor = bots[slug === 'huan' ? 'zixia' : 'huan']
    await authorize(f.args)
    assert.deepEqual(f.output, {})
    f.events[0].actor = { type: 'User', login: 'writer' }
    await authorize(f.args)
    assert.equal(f.output.mode, 'review')
    assert.deepEqual(f.checked, ['writer'])
  })
}

test('Claude and external peer labels cannot launch a Silicon continuation', async () => {
  for (const slug of ['claude', 'cursor', 'codex', 'copilot']) {
    const f = ownedFork('synchronize', slug)
    await authorize(f.args)
    assert.deepEqual(f.output, {})
  }
})

test('ambiguous verdict timing leaves the decision to the current owner', async () => {
  for (const [created_at, submitted_at] of [[assignedAt, assignedAt], [undefined, reviewedAt], [assignedAt, undefined]]) {
    const f = ownedFork()
    f.events[0].created_at = created_at
    f.reviews.push({ user: bots.zixia, state: 'APPROVED', submitted_at, commit_id: 'external' })
    await authorize(f.args)
    assert.equal(f.output.mode, 'review')
  }
})

test('a coordination reply on the current head leaves the decision to the owner', async () => {
  const f = ownedFork()
  f.reviews.push({ user: bots.zixia, state: 'COMMENTED', submitted_at: reviewedAt, commit_id: 'external' })
  await authorize(f.args)
  assert.equal(f.output.mode, 'review')
})

test('advancing the same base branch keeps the latest fork push eligible', async () => {
  const f = ownedFork()
  f.pr.base = { ...f.pr.base, sha: 'newer' }
  await authorize(f.args)
  assert.equal(f.output.authorized, 'true')
  assert.equal(f.output.base, 'newer')
})

test('a writer can assign ownership before the first review', async () => {
  const f = ownedFork()
  f.events[0].actor = { type: 'User', login: 'writer' }
  await authorize(f.args)
  assert.equal(f.output.authorized, 'true')
  assert.deepEqual(f.checked, ['writer'])
})

test('continuation rejects unowned, transferred, stale or ineligible fork events silently', async () => {
  for (const change of [
    f => { f.args.context.payload.action = 'opened' },
    f => { f.args.env.MENTION = '@wechaty' },
    f => { f.args.context.payload.pull_request.labels = [] },
    f => { f.pr.labels = [] },
    f => { f.pr.labels = [{ ...f.label, id: 102 }] },
    f => { f.pr.labels = [{ name: 'silicon:huan' }] },
    f => { f.pr.labels = [f.label, { name: 'silicon:huan' }] },
    f => { f.pr.state = 'closed' },
    f => { f.pr.draft = true },
    f => { f.pr.head = { ...f.pr.head, sha: 'newer' } },
    f => { f.pr.base = { ...f.pr.base, ref: 'release' } },
    f => { f.pr.base = { ...f.pr.base, repo: { full_name: 'other/repo' } } },
    f => { f.pr.head = { repo: null } },
    f => { f.args.context.payload.pull_request.head = { repo: { full_name: 'owner/repo' } } },
    f => { f.events.length = 0 },
    f => { f.events[0].actor = { ...bots.zixia, id: 1 } },
    f => { f.events.push({ event: 'unlabeled', label: f.label, actor: bots.zixia }) },
    f => { f.events.push({ event: 'labeled', label: f.label, actor: f.args.context.payload.sender }) },
    f => { f.reviews.push({ user: bots.zixia, state: 'CHANGES_REQUESTED', submitted_at: reviewedAt, commit_id: 'external' }) },
    f => { f.reviews.push({ user: bots.zixia, state: 'APPROVED', submitted_at: reviewedAt, commit_id: 'external' }) },
  ]) {
    const f = ownedFork()
    change(f)
    await authorize(f.args)
    assert.deepEqual(f.output, {}, String(change))
    assert.deepEqual(f.notices, [])
  }
})

test('ownership lookup errors fail closed', async () => {
  const f = ownedFork()
  f.args.github.paginate = async () => { throw new Error('timeline unavailable') }
  await assert.rejects(authorize(f.args), /timeline unavailable/)
  assert.deepEqual(f.output, {})
})

for (const target of localTargets) {
  test(target + ' accepts explicit fork mentions only as reviews and skips automatic forks', async () => {
    const env = { MENTION: '@' + target }
    const body = env.MENTION + ' take ownership, collaborate and fix this'
    const f = fixture('issue_comment', { env, source: { body }, pr: forkPR })
    await authorize(f.args)
    assert.equal(f.output.mode, 'review')
    assert.equal(f.output.task, body)
    assert.equal(f.output.sha, 'external')
    assert.deepEqual(f.notices, [])

    const automatic = fixture('pull_request', { env, pr: forkPR })
    await authorize(automatic.args)
    assert.deepEqual(automatic.output, {})
    assert.deepEqual(automatic.notices, [])
    const denied = fixture('issue_comment', { env, pr: forkPR, source: { body }, denied: 'human' })
    await assert.rejects(authorize(denied.args), /write permission/)
    assert.deepEqual(denied.output, {})
    assert.deepEqual(denied.notices, [])
  })

  test(target + ' accepts PR conversation reviews only from other local peers', async () => {
    for (const [name, sender] of Object.entries(bots)) {
      for (const external of [true, false]) {
        const f = peerRequest(target, publication(1, sender, '@' + target + ' critique this'))
        f.args.context.payload.issue.pull_request = {}
        if (external) f.pr.head = forkPR.head
        await authorize(f.args)
        if (localTargets.includes(name) && name !== target) assert.equal(f.output.mode, 'review')
        else assert.deepEqual(f.output, {})
        assert.deepEqual(f.notices, [])
      }
    }
  })
}

test('verified requests get actionable feedback without echoing input or API failures', async () => {
  const f = fixture('issue_comment', { source: { body: '@huan private task' } })
  f.args.github.rest.pulls.get = async () => { throw new Error('private response') }
  await assert.rejects(authorize(f.args), /private response/)
  assert.deepEqual(f.output, {})
  assert.equal(f.notices.length, 1)
  const notice = f.notices[0]
  assert.equal(notice.issue_number, 1)
  assert.match(notice.body, /retry.*actions\/runs\/42\/attempts\/1/)
  assert.equal(/private|@/.test(notice.body), false)

  const peer = peerRequest('huan', publication(1, bots.zixia, '@huan review'))
  peer.args.context.payload.issue.state = 'closed'
  await assert.rejects(authorize(peer.args), /open issue or PR/)
  assert.equal(peer.notices.length, 1)
  assert.deepEqual(peer.output, {})

  for (const event of ['pull_request_review', 'pull_request_review_comment']) {
    const inline = fixture(event, { pr: forkPR })
    await assert.rejects(authorize(inline.args), /top-level/)
    assert.deepEqual(inline.output, {})
    assert.match(inline.notices[0].body, /top-level/)
  }
})

for (const [name, sender] of Object.entries(bots)) {
  for (const target of Object.keys(bots)) {
    const expected = localTargets.includes(target) && name !== target ? 'true' : undefined
    test('B01 ' + name + ' to ' + target + ' without a human assignment', async () => {
      const f = peerRequest(target, publication(1, sender, 'Please check, @' + target))
      await authorize(f.args)
      assert.equal(f.output.authorized, expected)
      assert.deepEqual(f.checked, [])
    })
  }
}

for (const order of [['claude', 'shipfail'], ['shipfail', 'claude']]) {
  test('B02 fresh Huan after each reply and follow-up, first ' + order[0], async () => {
    for (const [index, name] of [...order, order[0]].entries()) {
      const reply = publication(index + 1, bots[name], '@huan evidence from ' + name)
      const fresh = peerRequest('huan', reply)
      await authorize(fresh.args)
      assert.equal(fresh.output.authorized, 'true')
      assert.equal(fresh.output.mode, 'interaction')
      assert.equal(fresh.output.request_url, reply.html_url)
      assert.equal(fresh.output.target_url, 'target')
      assert.equal(fresh.output.task, reply.body)
      assert.deepEqual(fresh.checked, [])
    }
  })
}

test('reject unverified peers, reruns and invalid events', async () => {
  for (const change of [
    a => { a.context.payload.action = 'edited' },
    a => { a.env.MENTION = '@other'; a.context.payload.comment.body = '@other' },
    a => { a.env.GITHUB_RUN_ATTEMPT = '2' },
    a => { a.env.GITHUB_TRIGGERING_ACTOR = 'other' },
    a => { a.context.actor = 'other' },
    a => { a.context.eventName = 'pull_request_review_comment' },
    a => { a.context.payload.issue = { ...a.context.payload.issue, pull_request: {} } },
    a => { a.context.payload.sender = { ...bots.huan, id: 123 } },
    a => { a.context.payload.sender = { ...bots.huan, login: 'other[bot]' } },
    a => { a.context.payload.sender = { ...bots.cursor, id: 123 }; a.context.payload.comment.user = { ...bots.cursor, id: 123 }; a.context.actor = 'cursor[bot]'; a.env.GITHUB_TRIGGERING_ACTOR = 'cursor[bot]' },
    a => { a.context.payload.sender = { ...bots.codex, login: 'codex[bot]' }; a.context.payload.comment.user = { ...bots.codex, login: 'codex[bot]' }; a.context.actor = 'codex[bot]'; a.env.GITHUB_TRIGGERING_ACTOR = 'codex[bot]' },
    a => { a.context.payload.sender = { ...bots.copilot, id: 175728472 }; a.context.payload.comment.user = { ...bots.copilot, id: 175728472 }; a.context.actor = 'Copilot'; a.env.GITHUB_TRIGGERING_ACTOR = 'Copilot' },
    a => { a.context.payload.comment.user = bots.shipfail },
    a => { a.context.payload.comment.body = '@claude-other' },
  ]) {
    const f = peerRequest('claude', publication(1, bots.huan, '@claude assess'))
    change(f.args)
    await authorize(f.args)
    assert.deepEqual(f.output, {}, String(change))
  }
})

test('User account codex cannot bypass collaborator check as peer bot', async () => {
  const userCodex = { type: 'User', login: 'codex', id: 267193182 }
  const f = fixture('issue_comment', {
    issueOnly: true,
    source: publication(1, userCodex, '@huan check'),
    payload: { action: 'created', sender: userCodex },
    env: { GITHUB_TRIGGERING_ACTOR: 'codex' },
    denied: 'codex',
  })
  f.args.context.actor = 'codex'
  await assert.rejects(authorize(f.args), /write permission/)
  assert.deepEqual(f.output, {})
})

test('Zixia peer authentication requires the bot user ID, not the App ID or a sibling Codex identity', async () => {
  for (const id of [6280153, bots.wechaty.id]) {
    const f = peerRequest('huan', publication(1, { ...bots.zixia, id }, '@huan check'))
    await authorize(f.args)
    assert.deepEqual(f.output, {})
  }
})
