/**
 * Disposable issuance check for the manual and relay routes in #3550/#3551.
 * Only verified writers on trusted main may run it. Any App token goes
 * directly to GitHub for revocation without being exported or used for work.
 */

/** Bind the unprivileged relay to its original actor and a fresh test comment.
 * Manual dispatch accepts no parameters and shares the same writer check.
 */
export async function admit(github, context) {
  const { owner, repo } = context.repo
  const { workflow_run: run, sender } = context.payload
  const manual = context.eventName === 'workflow_dispatch'
  const actor = manual ? sender : run?.actor
  if (owner !== 'wechaty' || repo !== 'wechaty' || context.ref !== 'refs/heads/main' ||
      !context.sha || !actor?.id || actor.type !== 'User' || actor.login !== context.actor) {
    throw Error('Unexpected repository, ref or actor')
  }
  if (!manual && (context.eventName !== 'workflow_run' || context.payload.action !== 'completed' ||
      run.path !== '.github/workflows/claude-probe-source.yml' || run.event !== 'discussion_comment' ||
      run.conclusion !== 'success' || run.run_attempt !== 1 || run.head_branch !== 'main' ||
      run.head_sha !== context.sha || run.head_repository?.full_name !== owner + '/' + repo ||
      run.triggering_actor?.id !== actor.id || run.triggering_actor.login !== actor.login ||
      !/^DC_[\w-]+$/.test(run.display_title ?? ''))) throw Error('Unexpected upstream run')
  const { data } = await github.rest.repos.getCollaboratorPermissionLevel({ owner, repo, username: actor.login })
  if (!['admin', 'maintain', 'write'].includes(data.permission)) throw Error('Writer required')
  if (manual) return
  const { node } = await github.graphql(`
    query($id:ID!) {
      node(id:$id) {
        ... on DiscussionComment {
          id body lastEditedAt replyTo { id } author { ... on User { databaseId } }
          discussion { title closed locked repository { nameWithOwner } }
        }
      }
    }`, { id: run.display_title })
  const thread = node?.discussion
  if (node?.id !== run.display_title || node.author?.databaseId !== actor.id ||
      node.body !== 'Verify Claude relay' || node.lastEditedAt !== null || node.replyTo !== null ||
      thread?.repository?.nameWithOwner !== owner + '/' + repo || thread.title !== 'Silicon relay verification' ||
      thread.closed !== false || thread.locked !== false) throw Error('Stale or mismatched relay source')
}

/**
 * Compare one real event using the exact acknowledgment grants. Anthropic
 * requires contents access for workflow validation (#3562). A failed DELETE
 * after issuance requires inspection before another run.
 */
export async function compare(github, context, core, request = fetch) {
  await admit(github, context)
  core.info('C2 ' + context.eventName + ' / ' + context.sha + ' / ' + context.actor)
  const oidc = await core.getIDToken('claude-code-github-action')
  const exchange = await request('https://api.anthropic.com/api/github/github-app-token-exchange', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(20000),
    headers: { Authorization: 'Bearer ' + oidc, 'Content-Type': 'application/json' },
    body: JSON.stringify({ permissions: { contents: 'read', discussions: 'write' } }),
  })
  if (!exchange.ok) {
    const failure = await exchange.json().catch(() => null)
    const detail = [failure?.error?.details?.error_code, failure?.error?.message ?? failure?.message]
      .filter(value => typeof value === 'string').join(' ')
      .replaceAll(oidc, '[redacted]').replace(/[\r\n]/g, ' ').slice(0, 320)
    throw Error('Claude App exchange returned HTTP ' + exchange.status + ' ' + detail)
  }
  const result = await exchange.json()
  const token = result.token ?? result.app_token
  if (!token || typeof token !== 'string') throw Error('Missing App token')
  core.setSecret(token)
  core.info('App token issued: HTTP ' + exchange.status)
  const revoked = await request('https://api.github.com/installation/token', {
    method: 'DELETE', redirect: 'error', signal: AbortSignal.timeout(15000),
    headers: { Authorization: 'Bearer ' + token, 'User-Agent': 'wechaty-claude-probe' },
  }).catch(() => { throw Error('App token issued but revocation unconfirmed after transport failure') })
  if (!revoked.ok) throw Error('App token issued but revocation failed: HTTP ' + revoked.status)
  core.info('App token revoked: HTTP ' + revoked.status + '. No resource access tested.')
}
