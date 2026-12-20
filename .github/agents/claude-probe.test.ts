/** Exercise the disposable probe at the GitHub and Anthropic API boundaries without credentials. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { admit, compare } from './claude-probe.ts'

function fixture() {
  const sender = { type: 'User', login: 'writer', id: 7 }
  const comment = { node_id: 'parent', user: sender, body: 'Compare Claude OIDC' }
  const context = {
    eventName: 'discussion_comment', actor: sender.login, runId: 42, ref: 'refs/heads/main',
    repo: { owner: 'wechaty', repo: 'wechaty' },
    payload: { action: 'created', sender, comment, discussion: { number: 1, node_id: 'thread' } },
  }
  const source = { id: 'parent', body: comment.body, lastEditedAt: null, author: { databaseId: 7 }, replies: { totalCount: 0 } }
  const discussion = { id: 'thread', title: 'Silicon OIDC comparison', closed: false, locked: false,
    comments: { totalCount: 1, nodes: [source] } }
  const data = { permission: 'write' }
  const github = {
    rest: { repos: { getCollaboratorPermissionLevel: async () => ({ data }) } },
    graphql: async () => ({ repository: { discussion } }),
  }
  return { github, context, data, discussion, source }
}

test('only a live, sole, unedited writer request in the dedicated Discussion qualifies', async () => {
  const { github, context } = fixture()
  await admit(github, context)
  for (const change of [
    f => { f.data.permission = 'read' },
    f => { f.context.ref = 'refs/heads/other' },
    f => { f.context.actor = 'other' },
    f => { f.context.payload.sender.type = 'Bot' },
    f => { f.discussion.locked = true },
    f => { f.discussion.closed = true },
    f => { f.discussion.title = 'Community thread' },
    f => { f.discussion.comments.totalCount++ },
    f => { f.source.lastEditedAt = 'edited' },
    f => { f.source.author.databaseId++ },
    f => { f.source.replies.totalCount++ },
    f => { f.source.id = 'moved' },
    f => { f.source.body = 'another request' },
  ]) {
    const f = fixture()
    change(f)
    await assert.rejects(admit(f.github, f.context))
  }
})

function control() {
  const f = fixture()
  f.context.eventName = 'issue_comment'
  const payload = f.context.payload
  delete payload.discussion
  payload.issue = { number: 3559 }
  payload.comment.id = 10
  const live = { ...payload.comment, created_at: 'start', updated_at: 'start',
    issue_url: 'https://api.github.com/repos/wechaty/wechaty/issues/3559' }
  f.github.rest.issues = { getComment: async () => ({ data: live }) }
  return { ...f, live }
}

test('the control requires a current, unedited writer comment on #3559', async () => {
  const { github, context } = control()
  await admit(github, context)
  for (const change of [
    f => { f.context.payload.issue.number++ },
    f => { f.live.issue_url += '0' },
    f => { f.live.node_id = 'other' },
    f => { f.live.user = { id: 8 } },
    f => { f.live.updated_at = 'later' },
    f => { f.live.body = 'other' },
    f => { f.data.permission = 'read' },
  ]) {
    const f = control()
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

for (const make of [fixture, control]) {
  for (const profile of ['discussions', 'bodyless']) {
    test(make.name + ' / ' + profile + ' exchanges once and only revokes', async () => {
      const { github, context } = make()
      const calls = []
      await compare(github, context, core, profile, async (url, options) => {
        calls.push([options.method, url])
        assert.equal(options.redirect, 'error')
        if (options.method === 'POST') {
          assert.equal(options.headers.Authorization, 'Bearer oidc')
          if (profile === 'discussions') {
            assert.equal(options.headers['Content-Type'], 'application/json')
            assert.deepEqual(JSON.parse(options.body), { permissions: { discussions: 'write' } })
          } else {
            assert.equal(options.headers['Content-Type'], undefined)
            assert.equal(options.body, undefined)
          }
          return Response.json({ app_token: 'app' })
        }
        assert.equal(options.headers.Authorization, 'Bearer app')
        return new Response(null, { status: 204 })
      })
      assert.deepEqual(calls, [
        ['POST', 'https://api.anthropic.com/api/github/github-app-token-exchange'],
        ['DELETE', 'https://api.github.com/installation/token'],
      ])
    })
  }
}

test('a rejected exchange reports bounded diagnostics and never retries', async () => {
  const { github, context } = fixture()
  let calls = 0
  await assert.rejects(compare(github, context, core, 'discussions', async () => {
    calls++
    return Response.json({ error: { details: { error_code: 'invalid_subject' }, message: 'Denied oidc' },
      extra: 'private' }, { status: 401 })
  }), /HTTP 401 invalid_subject Denied \[redacted\]$/)
  assert.equal(calls, 1)
})

test('revocation failure is distinct from exchange rejection', async () => {
  const { github, context } = control()
  await assert.rejects(compare(github, context, core, 'bodyless', async (_, options) =>
    options.method === 'POST' ? Response.json({ token: 'app' }) : new Response(null, { status: 403 })),
  /issued but revocation failed/)
})

test('a cleanup timeout preserves the successful issuance result without retrying', async () => {
  const { github, context } = control()
  const methods = []
  await assert.rejects(compare(github, context, core, 'bodyless', async (_, options) => {
    methods.push(options.method)
    if (options.method === 'POST') return Response.json({ token: 'app' })
    throw Error('timeout')
  }), /App token issued but revocation unconfirmed/)
  assert.deepEqual(methods, ['POST', 'DELETE'])
})
