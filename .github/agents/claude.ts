/**
 * Anthropic owns the Claude GitHub App. Keep its GitHub Actions OIDC exchange
 * independent of the OAuth login used by the native CLI. The composite owns
 * cleanup after publication, including failed and cancelled runs.
 */

/** Issue one masked token after authorization, preserving the tested #3356 grants. */
export async function issueClaudeToken(core, request = fetch) {
  const oidc = await core.getIDToken('claude-code-github-action')
  const exchange = await request('https://api.anthropic.com/api/github/github-app-token-exchange', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(20000),
    headers: { Authorization: 'Bearer ' + oidc, 'Content-Type': 'application/json' },
    body: JSON.stringify({ permissions: {
      contents: 'write', issues: 'write', pull_requests: 'write',
      actions: 'read', checks: 'read', discussions: 'write', workflows: 'write',
    } }),
  })
  if (!exchange.ok) {
    const failure = await exchange.json().catch(() => null)
    const detail = [failure?.error?.details?.error_code, failure?.error?.message ?? failure?.message]
      .filter(value => typeof value === 'string').join(' ')
      .replaceAll(oidc, '[redacted]').replace(/[\r\n]/g, ' ').slice(0, 320)
    throw Error('Claude App exchange returned HTTP ' + exchange.status + ' ' + detail)
  }
  const result = await exchange.json().catch(() => null)
  const token = result?.token ?? result?.app_token
  if (!token || typeof token !== 'string') throw Error('App token issuance uncertain: missing token in exchange response')
  core.setSecret(token)
  core.setOutput('token', token)
}
