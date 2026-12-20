/**
 * Temporary C2 comparison. Authenticate one real writer event per job using
 * the provider's normal OIDC audience. Issued tokens are only ever revoked.
 */
const title = 'Silicon OIDC comparison'
const marker = 'Compare Claude OIDC'

/** Keep both event sources on trusted main and recheck the exact live request. */
export async function admit(github, context) {
  const { sender, discussion, comment, issue } = context.payload
  const { owner, repo } = context.repo
  const control = context.eventName === 'issue_comment'
  if ((!control && context.eventName !== 'discussion_comment') || context.payload.action !== 'created' ||
      owner !== 'wechaty' || repo !== 'wechaty' || context.ref !== 'refs/heads/main' ||
      sender.type !== 'User' || sender.login !== context.actor || sender.id !== comment.user.id ||
      !sender.id || !comment.node_id || comment.body !== marker ||
      (control ? issue?.number !== 3559 : !discussion?.node_id)) {
    throw Error('Unexpected probe event')
  }
  const { data } = await github.rest.repos.getCollaboratorPermissionLevel({ owner, repo, username: sender.login })
  if (!['admin', 'maintain', 'write'].includes(data.permission)) throw Error('Writer required')
  if (control) {
    const { data: live } = await github.rest.issues.getComment({ owner, repo, comment_id: comment.id })
    if (live.node_id !== comment.node_id || live.user?.id !== sender.id || live.body !== marker ||
        live.issue_url !== 'https://api.github.com/repos/wechaty/wechaty/issues/3559' ||
        !live.created_at || live.created_at !== live.updated_at) throw Error('Stale control request')
    return
  }
  const result = await github.graphql(`
    query($owner:String!, $repo:String!, $number:Int!) {
      repository(owner:$owner, name:$repo) {
        discussion(number:$number) {
          id title closed locked
          comments(first:1) {
            totalCount
            nodes { id body lastEditedAt author { ... on User { databaseId } } replies(first:1) { totalCount } }
          }
        }
      }
    }`, { owner, repo, number: discussion.number })
  const live = result.repository?.discussion
  const source = live?.comments.nodes[0]
  if (live?.id !== discussion.node_id || live.title !== title || live.closed !== false || live.locked !== false ||
      live.comments.totalCount !== 1 || source?.id !== comment.node_id || source.body !== marker ||
      source.lastEditedAt !== null || source.author?.databaseId !== sender.id || source.replies.totalCount !== 0) {
    throw Error('Expected a fresh, unedited request in the dedicated Discussion')
  }
}

/**
 * Compare a single authenticated request with #3559. The bodyless control
 * omits both JSON and its content type as in the official action. After
 * issuance, only attempt revocation. Fail distinctly if cleanup is uncertain.
 */
export async function compare(github, context, core, profile, request = fetch) {
  if (profile !== 'discussions' && profile !== 'bodyless') throw Error('Unknown comparison case')
  await admit(github, context)
  core.info('C2 ' + context.eventName + ' / ' + profile + ' / ' + context.sha + ' / ' + context.actor)
  const oidc = await core.getIDToken('claude-code-github-action')
  const explicit = profile === 'discussions'
  const exchange = await request('https://api.anthropic.com/api/github/github-app-token-exchange', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(20000),
    headers: { Authorization: 'Bearer ' + oidc, ...(explicit && { 'Content-Type': 'application/json' }) },
    ...(explicit && { body: JSON.stringify({ permissions: { discussions: 'write' } }) }),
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
