/** Formats credential-safe infrastructure failure notices for engineering agents.
 * Runtime adapters provide authenticated clients for publication. */

const DIAGNOSTIC_HINTS = ['timeout-or-kill', 'usage-limit', 'authentication', 'access', 'transport', 'unknown'] as const
export type DiagnosticHint = typeof DIAGNOSTIC_HINTS[number]

/** Use the assigned engine even before token setup. Older assignments carry only the App name. */
export function failureLabel({ AGENT_IDENTITY, ENGINE_EMOJI, AGENT_NAME }: Record<string, string | undefined>) {
  return AGENT_IDENTITY ? AGENT_IDENTITY + ' ' + (ENGINE_EMOJI || '⚡') : AGENT_NAME || ''
}

/**
 * Formats GitHub Markdown for a trusted configured agent display name and failed stage.
 * Requires a canonical HTTPS GitHub Actions run-attempt URL without credentials, query or fragment.
 * @throws Error('Invalid execution link') for any invalid or noncanonical execution URL.
 * @throws Error('Invalid agent identity') for an unsafe display name.
 * @throws Error('Invalid failure stage') for an unsupported stage.
 * @throws Error('Invalid failure publisher') for an unsupported publisher.
 * @throws Error('Invalid diagnostic hint') for an unsupported diagnostic hint.
 */
export function failureNotice(identity: string, stage: 'setup' | 'execution' | 'persistence', execution: string, publisher: 'agent' | 'workflow' = 'agent', hint?: DiagnosticHint): string {
  if (!URL.canParse(execution)) throw new Error('Invalid execution link')
  const url = new URL(execution)
  if (url.origin !== 'https://github.com' || !/^\/[\w.-]+\/[\w.-]+\/actions\/runs\/\d+\/attempts\/\d+$/.test(url.pathname) || execution !== url.origin + url.pathname) {
    throw new Error('Invalid execution link')
  }
  // Strip one recognized emoji suffix before applying the original safe-name grammar.
  const base = identity.replace(/ \p{RGI_Emoji}$/v, '')
  if ([...identity].length > 80 || !/^[\p{L}\p{N} ⚡🧠_-]{1,80}$/u.test(base)) throw new Error('Invalid agent identity')
  if (stage !== 'setup' && stage !== 'execution' && stage !== 'persistence') throw new Error('Invalid failure stage')
  if (publisher !== 'agent' && publisher !== 'workflow') throw new Error('Invalid failure publisher')
  if (hint !== undefined && !(DIAGNOSTIC_HINTS as readonly string[]).includes(hint)) throw new Error('Invalid diagnostic hint')
  const detail = hint ? ` Diagnostic hint: ${hint}.` : ''
  return `**${identity} — Execution failed ⚠️**\n\nStatus: Incomplete (task completion is not confirmed).\n\nFailure stage: ${stage}.${detail} No automatic retry was attempted.\n\n[Execution logs](${url.href})\n\n— ${publisher === 'workflow' ? 'GitHub Actions (infrastructure notification for ' + identity + ')' : identity}`
}

/** Organization Discussions use the source repository's API but an /orgs/ permalink. */
export function failureTarget(context, url: string): number {
  const { owner, repo } = context.repo
  const root = 'https://github.com/' + owner + '/' + repo
  if (context.eventName === 'discussion' || context.eventName === 'discussion_comment') {
    const number = context.payload.discussion?.number
    const path = '/discussions/' + number
    if (Number.isSafeInteger(number) && number > 0 &&
        (url === root + path || url === 'https://github.com/orgs/' + owner + path)) return number
  } else if (url.startsWith(root + '/')) {
    const match = /^(?:issues|pull)\/([1-9]\d*)$/.exec(url.slice(root.length + 1))
    if (match && Number.isSafeInteger(Number(match[1]))) return Number(match[1])
  }
  throw new Error('Invalid failure target')
}

/** Verify the returned author and body before removing the agent's acknowledgment. */
export async function publishFailure(github, context, number: number, body: string, login: string) {
  if (context.eventName === 'discussion' || context.eventName === 'discussion_comment') {
    const { discussion, comment } = context.payload
    if (discussion.number !== number || !discussion.node_id) return false
    let replyToId
    if (comment) {
      const { node } = await github.graphql(`
        query($id: ID!) {
          node(id: $id) { ... on DiscussionComment { id replyTo { id } discussion { id } } }
        }`, { id: comment.node_id })
      if (node?.discussion?.id !== discussion.node_id) return false
      replyToId = node.replyTo?.id ?? node.id
    }
    const result = await github.graphql(`
      mutation($input: AddDiscussionCommentInput!) {
        addDiscussionComment(input: $input) { comment { body author { __typename login } } }
      }`, { input: { discussionId: discussion.node_id, body, replyToId } })
    const published = result.addDiscussionComment.comment
    return published?.body === body && published.author?.__typename === 'Bot' &&
      published.author.login?.replace(/\[bot\]$/, '') === login.replace(/\[bot\]$/, '')
  }
  const { data } = await github.rest.issues.createComment({ ...context.repo, issue_number: number, body })
  return data.body === body && data.user?.login === login
}
