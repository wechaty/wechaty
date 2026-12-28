/** RFC 3725. Validate the Coordinator independently of inline request delivery.
 * The Coordinator reads review threads as evidence during the turn. */
import { ownerLabelId, wakesOwner } from './authorize.ts'

/** An event label must identify the same sole active Coordinator at admission and launch.
 * A PR's issue ID differs from its pull request ID. Compare PRs to PRs. */
export async function liveReviewTarget(github, context, slug) {
  const { action, review, pull_request: pr, repository, sender } = context.payload
  if (!['submitted', 'dismissed'].includes(action) || !wakesOwner(sender) || !sender.id ||
      !Number.isSafeInteger(review?.id) || review.id <= 0 || !repository.id || !pr.number || !pr.id ||
      pr.head.repo?.id !== repository.id || pr.base.repo?.id !== repository.id ||
      pr.state !== 'open' || pr.locked) return
  // A dismissal belongs to the dismissing actor, not the original reviewer.
  if (action === 'submitted' && (review.user?.id !== sender.id ||
      review.user.login !== sender.login || review.user.type !== sender.type)) return
  const label = 'silicon:' + slug
  const id = ownerLabelId(pr, label)
  if (!id || sender.login === slug + '[bot]') return
  const { data: live } = await github.rest.pulls.get({ ...context.repo, pull_number: pr.number })
  if (live.id !== pr.id || live.number !== pr.number || live.state !== 'open' || live.locked !== false ||
      live.head.repo?.id !== repository.id || live.base.repo?.id !== repository.id ||
      ownerLabelId(live, label) !== id) return
  return live
}
