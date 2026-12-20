/** Exercise the disposable probe at the GitHub and Anthropic API boundaries without credentials. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { admit, publish } from './claude-probe.ts'

function fixture() {
  const sender = { type: 'User', login: 'writer', id: 7 }
  const comment = { node_id: 'parent', user: sender, body: 'Run Claude C1–C3' }
  const context = {
    eventName: 'discussion_comment', actor: sender.login, runId: 42, ref: 'refs/heads/main',
    repo: { owner: 'wechaty', repo: 'wechaty' },
    payload: { action: 'created', sender, comment, discussion: { number: 1, node_id: 'thread' } },
  }
  const source = { id: 'parent', body: comment.body, lastEditedAt: null, author: { databaseId: 7 }, replies: { totalCount: 0 } }
  const discussion = { id: 'thread', title: 'Silicon C1–C3 verification', closed: false, locked: false,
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
  assert.deepEqual(await admit(github, context), { discussion: 'thread', parent: 'parent' })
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

for (const scenario of ['success', 'wrong reaction', 'uncertain write', 'wrong author', 'wrong parent', 'revocation failure',
  'broker denial', 'graphql denial', 'double failure']) {
  test('native Discussion probe — ' + scenario, async () => {
    const { github, context } = fixture()
    const messages = []
    const log = message => messages.push(message)
    const core = { getIDToken: async () => 'oidc', setSecret() {}, info: log, error: log }
    let writes = 0, revoked = false, body = ''
    const bot = 209825114
    const request = async (url, options) => {
      if (url.startsWith('https://api.anthropic.com/')) {
        assert.equal(options.headers.Authorization, 'Bearer oidc')
        assert.deepEqual(JSON.parse(options.body), { permissions: { discussions: 'write' } })
        if (scenario === 'broker denial') {
          return Response.json({ error: { details: { error_code: 'invalid_subject' }, message: 'Denied oidc' },
            extra: 'private' }, { status: 403 })
        }
        return Response.json({ token: 'app' })
      }
      assert.equal(options.headers.Authorization, 'Bearer app')
      if (url === 'https://api.github.com/installation/token' && options.method === 'DELETE') {
        revoked = true
        if (scenario === 'double failure') throw Error('cleanup timeout')
        return new Response(null, { status: scenario === 'revocation failure' ? 403 : 204 })
      }
      assert.equal(url, 'https://api.github.com/graphql')
      const { query, variables } = JSON.parse(options.body)
      if (query.includes('addReaction')) {
        if (scenario === 'graphql denial') {
          return Response.json({ errors: [{ type: 'FORBIDDEN', message: 'Denied app', extra: 'private' }] })
        }
        const user = { databaseId: scenario === 'wrong reaction' ? 1 : bot }
        return Response.json({ data: { addReaction: { reaction: { content: 'EYES', user } } } })
      }
      if (query.includes('addDiscussionComment')) {
        writes++
        assert.equal(variables.parent, 'parent')
        assert.equal(variables.discussion, 'thread')
        body = variables.body
        assert.match(body, /56088/)
        if (scenario === 'uncertain write' || scenario === 'double failure') throw Error('timeout')
        return Response.json({ data: { addDiscussionComment: { comment: { id: 'reply' } } } })
      }
      return Response.json({ data: { node: { id: variables.id, url: 'reply-link', body,
        discussion: { id: 'thread' }, replyTo: { id: scenario === 'wrong parent' ? 'other' : 'parent' },
        author: { databaseId: scenario === 'wrong author' ? 1 : bot } } } })
    }
    const result = publish(github, context, core, '56088', request)
    if (scenario === 'success') await result
    else if (scenario === 'broker denial') await assert.rejects(result, /HTTP 403 invalid_subject Denied \[redacted\]$/)
    else if (scenario === 'graphql denial') await assert.rejects(result, /FORBIDDEN Denied \[redacted\]$/)
    else if (scenario === 'double failure') {
      await assert.rejects(result, /^Error: timeout$/)
      assert.ok(messages.includes('App token revocation also failed'))
    } else await assert.rejects(result)
    if (scenario === 'wrong parent') assert.match(messages.join(' '), /created comment reply/)
    assert.equal(writes, ['wrong reaction', 'broker denial', 'graphql denial'].includes(scenario) ? 0 : 1)
    assert.equal(revoked, scenario !== 'broker denial')
  })
}
