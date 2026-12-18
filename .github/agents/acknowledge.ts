/** Native reaction routes shared by GitHub engineering agents and their authentication adapters.
 * Returns undefined for unsupported events; throws for a missing or invalid supported target.
 * Validates routes and reaction ownership. Callers own authentication and transport. */
export function reactionRoute(eventName: string, payload: any): string | undefined {
  const target = eventName === 'issue_comment' ? ['issues/comments', payload?.comment?.id]
    : eventName === 'pull_request_review_comment' ? ['pulls/comments', payload?.comment?.id]
    : eventName === 'issues' ? ['issues', payload?.issue?.number]
    : (eventName === 'pull_request' || eventName === 'pull_request_target') ? ['issues', payload?.pull_request?.number]
    : undefined
  if (!target) return
  const [path, id] = target
  if (!Number.isSafeInteger(id) || id <= 0) throw new Error('Invalid reaction target')
  return `/${path}/${id}/reactions`
}

/** Only the App's own eyes on this request may be removed after a confirmed failure notice.
 * Missing, replaced or unrelated reactions leave the fallback with nothing to delete. */
export function ownEyesId(reaction: { id?: number, content?: string, user?: { login?: string } }, slug: string): number | undefined {
  const id = reaction?.id
  if (slug && reaction?.content === 'eyes' && reaction.user?.login === slug + '[bot]' &&
    typeof id === 'number' && Number.isSafeInteger(id) && id > 0) return id
}

type ReactionClient = { request(route: string, params: Record<string, unknown>): Promise<{ data: Parameters<typeof ownEyesId>[0] }> }
type ReactionContext = { eventName: string, payload: unknown, repo: { owner: string, repo: string } }

/** Acknowledge using the verified App token. Return only the App's own reaction ID. */
export async function acknowledge(github: ReactionClient, context: ReactionContext, slug: string) {
  const route = reactionRoute(context.eventName, context.payload)
  if (!route) return
  const { data } = await github.request('POST /repos/{owner}/{repo}' + route, { ...context.repo, content: 'eyes' })
  return ownEyesId(data, slug)
}

/** Called only after verified publication, with the issuing App's own reaction ID. */
export async function removeAcknowledgment(github: ReactionClient, context: ReactionContext, eyes: string) {
  const route = reactionRoute(context.eventName, context.payload)
  if (!route || !/^[1-9][0-9]*$/.test(eyes) || !Number.isSafeInteger(Number(eyes))) return
  try {
    await github.request('DELETE /repos/{owner}/{repo}' + route + '/{reaction_id}', {
      ...context.repo, reaction_id: Number(eyes),
    })
  } catch (error) {
    if ((error as { status?: number }).status !== 404) throw error
  }
}
