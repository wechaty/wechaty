/**
 * Captures pre-run PR review baselines and verifies that Claude submitted a fresh,
 * commit-pinned native GitHub review before allowing a review job to succeed.
 *
 * Used by `.github/workflows/claude.yml` for both automatic `review` runs and
 * interactive `@claude` PR review requests. Pure ESM with no third-party
 * dependencies so Node.js 26+ can run it directly and unit-test it offline.
 */

import { appendFileSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

const ACCEPTABLE_STATES = new Set(['APPROVED', 'CHANGES_REQUESTED', 'COMMENTED'])

/**
 * Determine whether an interactive GitHub event is a PR review request that
 * must satisfy native review verification.
 */
export function isInteractiveReviewRequest (eventName: string, eventPayload: Record<string, any>): boolean {
  const isPR = Boolean(eventPayload?.pull_request || eventPayload?.issue?.pull_request)
  if (!isPR) return false

  let body = ''
  if (eventName === 'issue_comment' || eventName === 'pull_request_review_comment') {
    body = eventPayload?.comment?.body ?? ''
  } else if (eventName === 'pull_request_review') {
    body = eventPayload?.review?.body ?? ''
  }

  return /\breview\b/i.test(body)
}

/**
 * Extract the pull request number from a GitHub Actions event payload.
 */
export function extractPrNumber (eventPayload: Record<string, any>): number | undefined {
  const raw = eventPayload?.pull_request?.number ?? (eventPayload?.issue?.pull_request ? eventPayload?.issue?.number : undefined)
  return typeof raw === 'number' && Number.isSafeInteger(raw) && raw > 0 ? raw : undefined
}

/**
 * Flatten paginated `gh api --paginate --slurp` output into a single array of
 * review objects, tolerating either a flat array or an array of pages.
 */
export function flattenReviews (parsed: unknown): Array<Record<string, any>> {
  if (!Array.isArray(parsed)) return []
  const reviews: Array<Record<string, any>> = []
  for (const item of parsed) {
    if (Array.isArray(item)) {
      for (const inner of item) {
        if (inner && typeof inner === 'object') reviews.push(inner)
      }
    } else if (item && typeof item === 'object') {
      reviews.push(item)
    }
  }
  return reviews
}

/**
 * Find the first newly submitted native review matching the expected bot,
 * reviewed commit SHA, acceptable state, and run freshness constraints.
 */
export function findMatchingReview (
  reviews: Array<Record<string, any>>,
  options: {
    expectedBot: string
    headSha: string
    startedAt: string
    startingReviewIds: Set<number>
  },
): Record<string, any> | undefined {
  const { expectedBot, headSha, startedAt, startingReviewIds } = options
  const expectedBotLower = expectedBot.toLowerCase()

  return reviews.find((review) => {
    const login = String(review?.user?.login ?? '').toLowerCase()
    const id = Number(review?.id)
    const commitId = String(review?.commit_id ?? '')
    const state = String(review?.state ?? '')
    const submittedAt = String(review?.submitted_at ?? '')

    if (login !== expectedBotLower) return false
    if (!Number.isSafeInteger(id) || startingReviewIds.has(id)) return false
    if (commitId !== headSha) return false
    if (!ACCEPTABLE_STATES.has(state)) return false
    if (!submittedAt || (startedAt && submittedAt < startedAt)) return false

    return true
  })
}

/**
 * Format actionable diagnostics when no matching native review is found.
 */
export function formatMissingReviewDiagnostics (
  reviews: Array<Record<string, any>>,
  options: {
    expectedBot: string
    headSha: string
    startedAt: string
    startingReviewIds: Set<number>
  },
): string {
  const { expectedBot, headSha, startedAt, startingReviewIds } = options
  const botReviews = reviews.filter(
    (r) => String(r?.user?.login ?? '').toLowerCase() === expectedBot.toLowerCase(),
  )
  const summary = botReviews.map((r) => ({
    id: r.id,
    state: r.state,
    commit_id: r.commit_id,
    submitted_at: r.submitted_at,
    in_starting_ids: startingReviewIds.has(Number(r.id)),
  }))

  return [
    `Expected a new native review by ${expectedBot} on commit ${headSha} submitted at or after ${startedAt}.`,
    `Total PR reviews inspected: ${reviews.length}; reviews by ${expectedBot}: ${botReviews.length}.`,
    `Bot reviews: ${JSON.stringify(summary)}`,
  ].join(' ')
}

function ghApiJson (endpoint: string, paginate = false): unknown {
  const args = ['api']
  if (paginate) args.push('--paginate', '--slurp')
  args.push(endpoint)
  const stdout = execFileSync('gh', args, { encoding: 'utf8', timeout: 20_000 })
  return JSON.parse(stdout)
}

function writeOutputs (outputs: Record<string, string>): void {
  const outputFile = process.env.GITHUB_OUTPUT
  if (!outputFile) return
  const lines = Object.entries(outputs).map(([k, v]) => `${k}=${v}\n`).join('')
  appendFileSync(outputFile, lines, 'utf8')
}

function runCapture (): void {
  const repo = process.env.GITHUB_REPOSITORY
  const eventName = process.env.GITHUB_EVENT_NAME ?? ''
  const eventPath = process.env.GITHUB_EVENT_PATH
  if (!repo || !eventPath) {
    throw new Error('GITHUB_REPOSITORY and GITHUB_EVENT_PATH are required for capture.')
  }

  const eventPayload = JSON.parse(readFileSync(eventPath, 'utf8'))
  const prNumber = extractPrNumber(eventPayload)
  const startedAt = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')

  if (!prNumber) {
    writeOutputs({
      started_at: startedAt,
      pr_number: '',
      head_sha: '',
      base_sha: '',
      starting_review_ids: '',
      is_review_request: 'false',
    })
    return
  }

  const isReviewRequest = eventName === 'pull_request'
    ? 'true'
    : String(isInteractiveReviewRequest(eventName, eventPayload))

  let headSha = String(eventPayload?.pull_request?.head?.sha ?? '')
  let baseSha = String(eventPayload?.pull_request?.base?.sha ?? '')
  if (!headSha || !baseSha) {
    const pr = ghApiJson(`repos/${repo}/pulls/${prNumber}`) as Record<string, any>
    headSha = String(pr?.head?.sha ?? '')
    baseSha = String(pr?.base?.sha ?? '')
  }

  const rawReviews = ghApiJson(`repos/${repo}/pulls/${prNumber}/reviews?per_page=100`, true)
  const reviews = flattenReviews(rawReviews)
  const startingIds = reviews
    .map((r) => Number(r?.id))
    .filter((id) => Number.isSafeInteger(id))
    .join(',')

  writeOutputs({
    started_at: startedAt,
    pr_number: String(prNumber),
    head_sha: headSha,
    base_sha: baseSha,
    starting_review_ids: startingIds,
    is_review_request: isReviewRequest,
  })
}

function runVerify (): void {
  const repo = process.env.GITHUB_REPOSITORY
  const prNumber = process.env.PR_NUMBER
  const headSha = process.env.HEAD_SHA ?? ''
  const startedAt = process.env.STARTED_AT ?? ''
  const expectedBot = process.env.EXPECTED_BOT || 'claude[bot]'
  const rawStartingIds = process.env.STARTING_REVIEW_IDS ?? ''

  if (!repo || !prNumber || !headSha) {
    throw new Error('GITHUB_REPOSITORY, PR_NUMBER, and HEAD_SHA are required for verify.')
  }

  const startingReviewIds = new Set(
    rawStartingIds
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isSafeInteger(n) && n > 0),
  )

  const rawReviews = ghApiJson(`repos/${repo}/pulls/${prNumber}/reviews?per_page=100`, true)
  const reviews = flattenReviews(rawReviews)
  const match = findMatchingReview(reviews, {
    expectedBot,
    headSha,
    startedAt,
    startingReviewIds,
  })

  if (!match) {
    const diagnostics = formatMissingReviewDiagnostics(reviews, {
      expectedBot,
      headSha,
      startedAt,
      startingReviewIds,
    })
    console.error(`::error::${diagnostics}`)
    process.exitCode = 1
    return
  }

  console.log(
    `Verified native review #${match.id} by ${match.user?.login} (${match.state}) on commit ${match.commit_id} at ${match.submitted_at}.`,
  )
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const command = process.argv[2]
  if (command === 'capture') {
    runCapture()
  } else if (command === 'verify') {
    runVerify()
  } else {
    console.error('Usage: claude-verify-review.ts <capture|verify>')
    process.exitCode = 2
  }
}
