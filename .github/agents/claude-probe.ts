/**
 * Disposable C1–C3 probe for the native Discussion event. The two jobs share
 * only a checked arithmetic result. Keep the App token inside publish().
 */
const title = 'Silicon C1–C3 verification'
const marker = 'Run Claude C1–C3'
const bot = 209825114 // claude[bot], as verified in authorize.ts

/** Recheck the original writer and the sole, unanswered top-level request before each job acts. */
export async function admit(github, context) {
  const { sender, discussion, comment } = context.payload
  const { owner, repo } = context.repo
  if (context.eventName !== 'discussion_comment' || context.payload.action !== 'created' ||
      owner !== 'wechaty' || repo !== 'wechaty' || context.ref !== 'refs/heads/main' ||
      sender.type !== 'User' || sender.login !== context.actor || sender.id !== comment.user.id ||
      !sender.id || !discussion.node_id || !comment.node_id || comment.body !== marker) {
    throw Error('Unexpected probe event')
  }
  const { data } = await github.rest.repos.getCollaboratorPermissionLevel({ owner, repo, username: sender.login })
  if (!['admin', 'maintain', 'write'].includes(data.permission)) throw Error('Writer required')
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
  return { discussion: live.id, parent: source.id }
}

// Only selected diagnostic fields, with credentials removed before truncation.
function diagnostic(fields, secret) {
  return fields.filter(value => typeof value === 'string').join(' ')
    .replaceAll(secret, '[redacted]').replace(/[\r\n]/g, ' ').slice(0, 320)
}

/** Unlike the bodyless eyes exchange, request only discussions:write.
 * Both the request body and the main-ref OIDC subject (no silicon environment)
 * can affect broker eligibility independently of the native event type.
 */
export async function publish(github, context, core, answer, request = fetch) {
  if (answer !== '56088') throw Error('C1 result missing')
  const { discussion, parent } = await admit(github, context)
  const oidc = await core.getIDToken('claude-code-github-action')
  const exchange = await request('https://api.anthropic.com/api/github/github-app-token-exchange', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(20000),
    headers: { Authorization: 'Bearer ' + oidc, 'Content-Type': 'application/json' },
    body: JSON.stringify({ permissions: { discussions: 'write' } }),
  })
  if (!exchange.ok) {
    const failure = await exchange.json().catch(() => null)
    const detail = diagnostic([failure?.error?.details?.error_code, failure?.error?.message ?? failure?.message], oidc)
    throw Error('Claude App exchange returned HTTP ' + exchange.status + ' ' + detail)
  }
  const result = await exchange.json()
  const token = result.token ?? result.app_token
  if (!token || typeof token !== 'string') throw Error('Missing App token')
  core.setSecret(token)
  const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', 'User-Agent': 'wechaty-claude-probe' }
  async function graphql(query, variables) {
    const response = await request('https://api.github.com/graphql', {
      method: 'POST', redirect: 'error', headers, signal: AbortSignal.timeout(20000),
      body: JSON.stringify({ query, variables }),
    })
    if (!response.ok) throw Error('GitHub returned HTTP ' + response.status)
    const json = await response.json()
    if (json.errors?.length || !json.data) {
      const detail = diagnostic((json.errors ?? []).flatMap(error => [error.type, error.message]), token)
      throw Error('GitHub GraphQL operation failed ' + detail)
    }
    return json.data
  }
  let failed = false
  try {
    const ack = await graphql(`mutation($parent:ID!) {
      addReaction(input:{subjectId:$parent,content:EYES}) { reaction { content user { databaseId } } }
    }`, { parent })
    const reaction = ack.addReaction?.reaction
    if (reaction?.content !== 'EYES' || reaction.user?.databaseId !== bot) throw Error('C2 identity unconfirmed')
    core.info('C2 verified the eyes reaction by claude[bot]')
    const body = 'By **Claude** · [Execution](https://github.com/wechaty/wechaty/actions/runs/' + context.runId +
      ')\n\nNative Claude Code returned **' + answer + '**.'
    core.info('C3 attempting one reply. On failure inspect the thread before retrying. A reply may already exist.')
    const created = await graphql(`mutation($discussion:ID!, $parent:ID!, $body:String!) {
      addDiscussionComment(input:{discussionId:$discussion,replyToId:$parent,body:$body}) { comment { id } }
    }`, { discussion, parent, body })
    const id = created.addDiscussionComment?.comment?.id
    if (!id) throw Error('C3 publication unconfirmed')
    core.info('C3 created comment ' + id + '. Verifying publication.')
    const { node } = await graphql(`query($id:ID!) {
      node(id:$id) { ... on DiscussionComment {
        id url body discussion { id } replyTo { id } author { ... on Bot { databaseId } }
      } }
    }`, { id })
    if (node?.id !== id || node.author?.databaseId !== bot || node.body !== body ||
        node.discussion?.id !== discussion || node.replyTo?.id !== parent || !node.url) {
      throw Error('C3 reply verification failed')
    }
    core.info('C3 verified Claude reply ' + node.url)
  } catch (error) {
    failed = true
    throw error
  } finally {
    try {
      const revoked = await request('https://api.github.com/installation/token', {
        method: 'DELETE', headers, redirect: 'error', signal: AbortSignal.timeout(15000),
      })
      if (!revoked.ok) throw Error('HTTP ' + revoked.status)
    } catch {
      if (!failed) throw Error('App token revocation failed')
      core.error('App token revocation also failed')
    }
  }
}
