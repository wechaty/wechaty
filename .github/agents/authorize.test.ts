/** Public authorization contracts: no privileged execution without every required human grant. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { authorize, hasMention } from './authorize.ts'

/** Supply API boundary responses and observe only published authorization/context. */
function fixture(eventName = 'issue_comment', options = {}) {
  const output = {}, checked = []
  const pr = { html_url: 'target', state: 'open', draft: false, user: { login: 'author', type: 'User' },
    head: { sha: 'head', repo: { full_name: 'owner/repo' } }, base: { sha: 'base' }, ...options.pr }
  const user = { login: 'human', type: 'User' }
  const source = { user, body: '@huan review focus', html_url: 'request', ...options.source }
  const issue = { number: 1, html_url: 'target', ...(options.issueOnly ? {} : { pull_request: {} }) }
  const payload = { sender: user, ...(eventName === 'pull_request' ? { pull_request: { number: 1, ...pr } }
    : eventName === 'workflow_dispatch' ? {} : { issue, [eventName === 'issues' ? 'issue' : eventName === 'pull_request_review' ? 'review' : 'comment']: eventName === 'issues' ? { ...issue, ...source } : source }), ...options.payload }
  const api = async () => ({ data: pr })
  return { output, checked, pr, args: {
    context: { repo: { owner: 'owner', repo: 'repo' }, eventName, payload, actor: 'human' },
    env: { GITHUB_TRIGGERING_ACTOR: 'rerunner', GITHUB_RUN_ATTEMPT: '1', INPUT_NUMBER: '1', ...options.env },
    core: { setOutput: (k, v) => { output[k] = v }, notice: () => {} },
    github: { rest: {
      repos: { getCollaboratorPermissionLevel: async ({ username }) => {
        checked.push(username)
        if (options.apiError) throw new Error('API unavailable')
        return { data: { permission: options.denied === username ? 'read' : 'write' } }
      }, get: async () => ({ data: { default_branch: 'main' } }), getBranch: async () => ({ data: { commit: { sha: 'main' } } }) },
      issues: { get: async () => ({ data: issue }) }, pulls: { get: api },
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
test('fork PR requires explicit review dispatch', async () => {
  const f = fixture('issue_comment', { pr: { head: { sha: 'head', repo: { full_name: 'fork/repo' } } } })
  await assert.rejects(authorize(f.args), /Fork PRs require explicit review dispatch/)
  assert.deepEqual(f.output, {})

  const g = fixture('issue_comment', {
    pr: { head: { sha: 'head', repo: { full_name: 'fork/repo' } } },
    source: { body: '@huan fix this' },
  })
  await assert.rejects(authorize(g.args), /Fork PRs require explicit review dispatch/)
  assert.deepEqual(g.output, {})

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
    await assert.rejects(authorize(dInter.args), /Fork PRs require explicit review dispatch/)
    assert.deepEqual(dInter.output, {})
  }

  const deletedAuto = fixture('pull_request', { pr: { head: { sha: 'head', repo: null } } })
  await authorize(deletedAuto.args)
  assert.deepEqual(deletedAuto.output, {})

  const deletedManual = fixture('issue_comment', { pr: { head: { sha: 'head', repo: null } } })
  await assert.rejects(authorize(deletedManual.args), /PR head repository is unavailable/)
  assert.deepEqual(deletedManual.output, {})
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

// App installations are not human collaborators; automatic review grants are distinct from pilot grants.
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
  await assert.rejects(authorize(request.args), /explicit review dispatch/)
  const review = fixture('workflow_dispatch', { env: { ...shipfail, INPUT_MODE: 'review' }, pr: fork })
  await authorize(review.args)
  assert.equal(review.output.authorized, 'true')
  assert.deepEqual(review.checked, ['human', 'rerunner'])
})

for (const [self, peer] of [['huan', 'shipfail'], ['shipfail', 'huan']]) {
  test(self + ' can review peer PRs without accepting self reviews or bot commands', async () => {
    const env = { MENTION: '@' + self }
    const bot = { type: 'Bot', login: peer + '[bot]' }
    const own = { type: 'Bot', login: self + '[bot]' }
    for (const [author, sender, allowed] of [
      [bot, bot, true], [bot, { type: 'User', login: 'writer' }, true],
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
  huan: { type: 'Bot', login: 'huan[bot]', id: 360579530 },
  claude: { type: 'Bot', login: 'claude[bot]', id: 209825114 },
  shipfail: { type: 'Bot', login: 'shipfail[bot]', id: 360028649 },
}

function publication(id, user, body, hours = 0) {
  const time = new Date(Date.now() - hours * 3600000).toISOString()
  return { id, user, body, created_at: time, updated_at: time, html_url: 'https://github.com/owner/repo/issues/1#issuecomment-' + id }
}

const writer = { type: 'User', login: 'writer' }
function pilot(target, comments, options = {}) {
  const source = comments.at(-1)
  const sender = source.user
  const f = fixture('issue_comment', { issueOnly: true, source, payload: { action: 'created', sender },
    env: { MENTION: '@' + target, AGENT_PEER_ISSUE: '1', GITHUB_TRIGGERING_ACTOR: sender.login }, ...options })
  const { context, github } = f.args
  context.actor = sender.login
  context.payload.issue.state = 'open'
  github.rest.issues.listComments = async () => comments
  github.rest.issues.listCommentsForRepo = async () => comments
  github.paginate = async (method, args) => method(args)
  return f
}

for (const [name, sender] of Object.entries(bots)) {
  for (const target of Object.keys(bots)) {
    test('B01 ' + name + ' to ' + target, async () => {
      const f = pilot(target, [
        publication(1, writer, '@huan @shipfail @claude assess independently'),
        publication(2, sender, 'Please check, @' + target),
      ])
      await authorize(f.args)
      assert.equal(f.output.authorized, name === target ? undefined : 'true')
      assert.deepEqual(f.checked, name === target ? [] : ['writer'])
    })
  }
}

for (const order of [['claude', 'shipfail'], ['shipfail', 'claude']]) {
  test('B02 fresh Huan after each reply, first ' + order[0], async () => {
    const root = publication(1, writer, '@huan investigate')
    const history = [root, publication(2, bots.huan, '@claude @shipfail independent findings please')]
    for (const name of order) {
      const request = pilot(name, history.slice(0, 2))
      await authorize(request.args)
      assert.equal(request.output.authorized, 'true')
      const reply = publication(history.length + 1, bots[name], '@huan evidence from ' + name)
      history.push(reply)
      const fresh = pilot('huan', history)
      await authorize(fresh.args)
      assert.equal(fresh.output.authorized, 'true')
      assert.equal(fresh.output.mode, 'interaction')
      assert.equal(fresh.output.request_url, reply.html_url)
      assert.equal(fresh.output.task, 'Original assignment: ' + root.html_url + '\n' + reply.body)
      assert.deepEqual(fresh.checked, ['writer'])
    }
  })
}

function delegation(options = {}) {
  return pilot('claude', [publication(1, writer, '@huan investigate'),
    publication(3, bots.huan, '@claude assess')], options)
}

test('peer admission fails closed outside the assignment', async () => {
  for (const change of [
    a => { delete a.env.AGENT_PEER_ISSUE },
    a => { a.env.AGENT_PEER_ISSUE = '2' },
    a => { a.env.GITHUB_RUN_ATTEMPT = '2' },
    a => { a.env.GITHUB_TRIGGERING_ACTOR = 'other' },
    a => { a.context.actor = 'other' },
    a => { a.context.eventName = 'pull_request_review_comment' },
    a => { a.context.payload.issue.pull_request = {} },
    a => { a.context.payload.issue.state = 'closed' },
    a => { a.context.payload.sender = { ...bots.huan, id: 123 } },
    a => { a.context.payload.sender = { ...bots.huan, login: 'other[bot]' } },
    a => { a.context.payload.comment.user = bots.shipfail },
    a => { a.context.payload.comment.body = '@claude-other' },
    a => { a.context.payload.comment.body = '@claude changed' },
    a => { a.github.rest.issues.listCommentsForRepo = async () => [] },
    a => { a.github.rest.issues.listCommentsForRepo = async () => [
      a.context.payload.comment, { ...a.context.payload.comment, created_at: 'invalid' },
    ] },
  ]) {
    const f = delegation()
    change(f.args)
    await authorize(f.args)
    assert.deepEqual(f.output, {}, String(change))
  }
  const denied = delegation({ denied: 'writer' })
  await assert.rejects(authorize(denied.args), /write permission/)
  assert.deepEqual(denied.output, {})
})

test('no unsolicited continuation, duplicate direction, edited or expired grant', async () => {
  const root = publication(1, writer, '@huan investigate')
  const reply = publication(4, bots.claude, '@huan results')
  const ask = publication(2, bots.huan, '@claude help')
  for (const history of [
    [root, reply], [root, ask, publication(3, bots.claude, '@huan first'), reply],
    [{ ...root, updated_at: 'edited' }, ask, reply], [publication(1, writer, '@huan', 25), ask, reply],
    [root, ask, { ...reply, updated_at: 'edited' }],
  ]) {
    const f = pilot('huan', history)
    await authorize(f.args)
    assert.deepEqual(f.output, {})
  }
})

test('shared peer snapshot counts both recipients and excludes humans', async () => {
  for (const [hours, count, allowed] of [[0, 59, true], [0, 60, false], [2, 299, true], [2, 300, false], [25, 301, true]]) {
    const f = delegation()
    const comments = await f.args.github.rest.issues.listComments()
    const usage = Array.from({ length: count - 2 }, (_, i) => publication(10 + i, bots.claude, '@huan', hours))
    f.args.github.rest.issues.listCommentsForRepo = async () => [
      ...comments, ...usage, publication(5, bots.shipfail, '@huan @claude', hours),
    ]
    await authorize(f.args)
    assert.equal(f.output.authorized, allowed ? 'true' : undefined)
  }
})
