/** Native reaction routes shared by GitHub engineering agents. No authentication or lifecycle state. */
export function reactionRoute(eventName: string, payload: any): string | undefined {
  const target = eventName === 'issue_comment' ? ['issues/comments', payload.comment?.id]
    : eventName === 'pull_request_review_comment' ? ['pulls/comments', payload.comment?.id]
    : eventName === 'issues' ? ['issues', payload.issue?.number]
    : eventName === 'pull_request' ? ['issues', payload.pull_request?.number]
    : undefined
  if (!target) return
  const [path, id] = target
  if (!Number.isSafeInteger(id) || id <= 0) throw new Error('Invalid reaction target')
  return `/${path}/${id}/reactions`
}
