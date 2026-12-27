/** RFC 3725. Check a published review for overlapping owner requests. The original
 * event remains the sole source of authority for each explicit request. */
import assert from 'node:assert/strict'
import { ownerLabelId, wakesOwner } from './authorize.ts'

// lastEditedAt distinguishes actual text edits from unrelated updated_at changes.
// Bot logins differ between REST and GraphQL, so compare numeric account IDs.
const query = `query($id: ID!, $after: String) {
  node(id: $id) {
    ... on PullRequestReview {
      databaseId
      pullRequest { number repository { databaseId } }
      comments(first: 100, after: $after) {
        totalCount
        pageInfo { hasNextPage endCursor }
        nodes {
          databaseId body publishedAt lastEditedAt
          author { ... on User { databaseId } ... on Bot { databaseId } }
        }
      }
    }
  }
}`

/** Restart pagination on partial or inconsistent reads. A review without comments is valid. */
async function readComments(github, payload) {
  const { review, repository, pull_request: pr } = payload
  const items = new Map()
  let after
  do {
    const { node } = await github.graphql(query, { id: review.node_id, after })
    assert(node.databaseId === review.id && node.pullRequest.number === pr.number &&
      node.pullRequest.repository.databaseId === repository.id, 'Wrong review source')
    const { nodes, totalCount, pageInfo } = node.comments
    for (const item of nodes) {
      assert(item.publishedAt && Number.isSafeInteger(item.databaseId) && !items.has(item.databaseId))
      items.set(item.databaseId, item)
    }
    if (!pageInfo.hasNextPage) {
      assert.equal(items.size, totalCount)
      return [...items.values()]
    }
    assert(pageInfo.endCursor && pageInfo.endCursor !== after)
    after = pageInfo.endCursor
  } while (after)
}

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

/** Bind explicit requests to the submitter. Dismissals have a different actor
 * and can only resume ownership, never replay the dismissed review. */
export async function reviewBatch(github, payload, wait = delay) {
  const { action, review, sender, pull_request: pr } = payload
  if (!['submitted', 'dismissed'].includes(action) || !wakesOwner(sender) ||
      pr.state !== 'open' || pr.locked || !sender.id) return
  if (action === 'dismissed') return []
  if (review.user?.id !== sender.id || review.user.login !== sender.login ||
      review.user.type !== sender.type) return

  for (let attempt = 0; ; attempt++) {
    try {
      const items = await readComments(github, payload)
      if (!items.length && attempt === 0) {
        await wait(1000)
        continue
      }
      return items.filter(item => item.author?.databaseId === sender.id && item.lastEditedAt === null)
    } catch {
      if (attempt === 2) throw new Error('Cannot read complete review ' + review.id + ' on PR ' + pr.number)
      await wait(1000 * (attempt + 1))
    }
  }
}

/** An event label must identify the same sole active owner at admission and launch.
 * A PR's issue ID differs from its pull request ID. Compare PRs to PRs. */
export async function liveReviewTarget(github, context, slug) {
  const { pull_request: pr, repository, sender } = context.payload
  const label = 'silicon:' + slug
  const id = ownerLabelId(pr, label)
  if (!id || sender.login === slug + '[bot]') return
  const { data: live } = await github.rest.pulls.get({ ...context.repo, pull_number: pr.number })
  if (live.id !== pr.id || live.number !== pr.number || live.state !== 'open' || live.locked !== false ||
      live.head.repo?.id !== repository.id || live.base.repo?.id !== repository.id ||
      ownerLabelId(live, label) !== id) return
  return live
}
