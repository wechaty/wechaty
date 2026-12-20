/** Check the provider boundary without issuing real credentials or using repository secrets. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { issueClaudeToken } from './claude.ts'

test('issue the Claude App token with the production grants and mask before handoff', async () => {
  const seen = []
  const core = {
    getIDToken: async audience => {
      assert.equal(audience, 'claude-code-github-action')
      return 'oidc'
    },
    setSecret: token => seen.push(['masked', token]),
    setOutput: (key, value) => seen.push([key, value]),
  }
  await issueClaudeToken(core, async (url, options) => {
    assert.equal(url, 'https://api.anthropic.com/api/github/github-app-token-exchange')
    assert.equal(options.method, 'POST')
    assert.equal(options.redirect, 'error')
    assert.equal(options.headers.Authorization, 'Bearer oidc')
    assert.deepEqual(JSON.parse(options.body).permissions, {
      contents: 'write', pull_requests: 'write', issues: 'write', discussions: 'write',
      actions: 'read', checks: 'read', workflows: 'write',
    })
    return Response.json({ app_token: 'app' })
  })
  assert.deepEqual(seen, [['masked', 'app'], ['token', 'app']])
})

test('reject a denied or malformed exchange without retry or credential output', async () => {
  for (const denied of [true, false]) {
    let calls = 0
    await assert.rejects(issueClaudeToken({ getIDToken: async () => 'oidc' }, async () => {
      calls++
      return denied ? Response.json({ error: { details: { error_code: 'invalid_subject' },
        message: 'Denied oidc' }, extra: 'private' }, { status: 401 }) : Response.json({})
    }), denied ? /HTTP 401 invalid_subject Denied \[redacted\]$/ : /issuance uncertain/)
    assert.equal(calls, 1)
  }
})
