/** Exercise the disposable probe at the GitHub and Anthropic API boundaries without credentials. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { admit, compare } from './claude-probe.ts'

function fixture(manual = false) {
  const actor = { type: 'User', login: 'writer', id: 7 }
  const run = { actor, triggering_actor: { ...actor }, event: 'discussion_comment', conclusion: 'success',
    path: '.github/workflows/claude-probe-source.yml', run_attempt: 1, head_branch: 'main',
    head_sha: 'main-sha', head_repository: { full_name: 'wechaty/wechaty' }, display_title: 'DC_test' }
  const context = {
    eventName: manual ? 'workflow_dispatch' : 'workflow_run', actor: actor.login, sha: run.head_sha,
    ref: 'refs/heads/main', repo: { owner: 'wechaty', repo: 'wechaty' },
    payload: manual ? { sender: actor } : { action: 'completed', workflow_run: run },
  }
  const discussion = { title: 'Silicon relay verification', closed: false, locked: false,
    repository: { nameWithOwner: 'wechaty/wechaty' } }
  const node = { id: 'DC_test', body: 'Verify Claude relay', author: { databaseId: 7 },
    lastEditedAt: null, replyTo: null, discussion }
  const data = { permission: 'write' }
  const github = {
    rest: { repos: { getCollaboratorPermissionLevel: async () => ({ data }) } },
    graphql: async () => ({ node }),
  }
  return { github, context, actor, run, node, data, discussion }
}

test('only a writer acting on trusted main may start either probe', async () => {
  for (const manual of [true, false]) {
    for (const change of [
      f => { f.context.eventName = 'discussion_comment' },
      f => { f.context.actor = 'other' },
      f => { f.context.ref = 'refs/heads/other' },
      f => { f.actor.type = 'Bot' },
      f => { f.data.permission = 'read' },
    ]) {
      const f = fixture(manual)
      change(f)
      await assert.rejects(admit(f.github, f.context))
    }
  }
})

test('reject stale, unrelated or replayed upstream events and mismatched live sources', async () => {
  for (const change of [
    f => { f.run.path = 'other' },
    f => { f.run.triggering_actor.id++ },
    f => { f.run.head_repository.full_name = 'other/repo' },
    f => { f.run.head_branch = 'other' },
    f => { f.run.head_sha = 'stale' },
    f => { f.run.run_attempt++ },
    f => { f.run.conclusion = 'failure' },
    f => { f.run.event = 'pull_request' },
    f => { f.node.author.databaseId++ },
    f => { f.node.id = 'other' },
    f => { f.node.body = 'other' },
    f => { f.node.lastEditedAt = 'edited' },
    f => { f.node.replyTo = {} },
    f => { f.discussion.title = 'Community thread' },
    f => { f.discussion.repository.nameWithOwner = 'other/repo' },
    f => { f.discussion.locked = true },
    f => { f.discussion.closed = true },
  ]) {
    const f = fixture()
    change(f)
    await assert.rejects(admit(f.github, f.context))
  }
})

const core = {
  getIDToken: async audience => {
    assert.equal(audience, 'claude-code-github-action')
    return 'oidc'
  },
  setSecret() {}, info() {},
}

for (const manual of [true, false]) {
  test((manual ? 'manual' : 'relay') + ' requests workflow validation and Discussion grants then revokes', async () => {
    const { github, context } = fixture(manual)
    const calls = [], messages = []
    await compare(github, context, { ...core, info: line => messages.push(line) }, async (url, options) => {
      calls.push([options.method, url])
      assert.equal(options.redirect, 'error')
      if (options.method === 'POST') {
        assert.equal(options.headers.Authorization, 'Bearer oidc')
        assert.equal(options.headers['Content-Type'], 'application/json')
        assert.deepEqual(JSON.parse(options.body), { permissions: { contents: 'read', discussions: 'write' } })
        return Response.json({ app_token: 'app' })
      }
      assert.equal(options.headers.Authorization, 'Bearer app')
      return new Response(null, { status: 204 })
    })
    assert.deepEqual(calls, [
      ['POST', 'https://api.anthropic.com/api/github/github-app-token-exchange'],
      ['DELETE', 'https://api.github.com/installation/token'],
    ])
    assert.match(messages.join(' '), /issued: HTTP 200.*revoked: HTTP 204/)
  })
}

test('a rejected exchange reports bounded diagnostics and never retries', async () => {
  const { github, context } = fixture()
  let calls = 0
  await assert.rejects(compare(github, context, core, async () => {
    calls++
    return Response.json({ error: { details: { error_code: 'invalid_subject' }, message: 'Denied oidc' },
      extra: 'private' }, { status: 401 })
  }), /HTTP 401 invalid_subject Denied \[redacted\]$/)
  assert.equal(calls, 1)
})

test('revocation failure is distinct from exchange rejection', async () => {
  const { github, context } = fixture(true)
  await assert.rejects(compare(github, context, core, async (_, options) =>
    options.method === 'POST' ? Response.json({ token: 'app' }) : new Response(null, { status: 403 })),
  /issued but revocation failed/)
})

test('a cleanup timeout preserves the successful issuance result without retrying', async () => {
  const { github, context } = fixture(true)
  const methods = []
  await assert.rejects(compare(github, context, core, async (_, options) => {
    methods.push(options.method)
    if (options.method === 'POST') return Response.json({ token: 'app' })
    throw Error('timeout')
  }), /App token issued but revocation unconfirmed/)
  assert.deepEqual(methods, ['POST', 'DELETE'])
})
