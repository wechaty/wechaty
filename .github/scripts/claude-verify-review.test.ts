/**
 * Unit tests for `.github/scripts/claude-verify-review.ts`.
 * Covers positive verdicts, pagination, interactive review detection, and
 * negative cases (missing, stale, wrong bot, wrong commit, pending/dismissed).
 */

import assert from 'node:assert/strict'
import test from 'node:test'
import {
  extractPrNumber,
  findMatchingReview,
  flattenReviews,
  formatMissingReviewDiagnostics,
  isInteractiveReviewRequest,
} from './claude-verify-review.ts'

const HEAD_SHA = '596bb97c5087d1d78dd10bfb3879e71c9abba6be'
const STARTED_AT = '2026-12-10T10:00:00Z'

test('findMatchingReview accepts APPROVED, CHANGES_REQUESTED, and COMMENTED for claude[bot]', () => {
  for (const state of ['APPROVED', 'CHANGES_REQUESTED', 'COMMENTED']) {
    const reviews = [
      {
        id: 202,
        user: { login: 'claude[bot]' },
        commit_id: HEAD_SHA,
        state,
        submitted_at: '2026-12-10T10:01:00Z',
      },
    ]
    const match = findMatchingReview(reviews, {
      expectedBot: 'claude[bot]',
      headSha: HEAD_SHA,
      startedAt: STARTED_AT,
      startingReviewIds: new Set([101]),
    })
    assert.equal(match?.id, 202)
    assert.equal(match?.state, state)
  }
})

test('findMatchingReview rejects old, pending, dismissed, wrong-bot, and wrong-commit reviews', () => {
  const reviews = [
    // Old review present before run started
    {
      id: 101,
      user: { login: 'claude[bot]' },
      commit_id: HEAD_SHA,
      state: 'APPROVED',
      submitted_at: '2026-12-10T10:01:00Z',
    },
    // Timestamp before run started
    {
      id: 201,
      user: { login: 'claude[bot]' },
      commit_id: HEAD_SHA,
      state: 'APPROVED',
      submitted_at: '2026-12-10T09:59:59Z',
    },
    // Wrong identity
    {
      id: 202,
      user: { login: 'huan[bot]' },
      commit_id: HEAD_SHA,
      state: 'APPROVED',
      submitted_at: '2026-12-10T10:01:00Z',
    },
    // Wrong commit SHA (stale or moved HEAD)
    {
      id: 203,
      user: { login: 'claude[bot]' },
      commit_id: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      state: 'APPROVED',
      submitted_at: '2026-12-10T10:01:00Z',
    },
    // Unacceptable states
    {
      id: 204,
      user: { login: 'claude[bot]' },
      commit_id: HEAD_SHA,
      state: 'PENDING',
      submitted_at: '2026-12-10T10:01:00Z',
    },
    {
      id: 205,
      user: { login: 'claude[bot]' },
      commit_id: HEAD_SHA,
      state: 'DISMISSED',
      submitted_at: '2026-12-10T10:01:00Z',
    },
  ]

  const match = findMatchingReview(reviews, {
    expectedBot: 'claude[bot]',
    headSha: HEAD_SHA,
    startedAt: STARTED_AT,
    startingReviewIds: new Set([101]),
  })
  assert.equal(match, undefined)
})

test('flattenReviews handles paginated slurped arrays and flat arrays', () => {
  const paginated = [[{ id: 1 }, { id: 2 }], [{ id: 3 }]]
  assert.deepEqual(flattenReviews(paginated), [{ id: 1 }, { id: 2 }, { id: 3 }])
  assert.deepEqual(flattenReviews([{ id: 1 }]), [{ id: 1 }])
  assert.deepEqual(flattenReviews(null), [])
})

test('isInteractiveReviewRequest only triggers for PR review requests', () => {
  assert.equal(
    isInteractiveReviewRequest('issue_comment', {
      issue: { number: 3349, pull_request: { url: '...' } },
      comment: { body: '@claude please review this PR' },
    }),
    true,
  )
  assert.equal(
    isInteractiveReviewRequest('issue_comment', {
      issue: { number: 3349, pull_request: { url: '...' } },
      comment: { body: '@claude fix the lint error' },
    }),
    false,
  )
  assert.equal(
    isInteractiveReviewRequest('issue_comment', {
      issue: { number: 3350 },
      comment: { body: '@claude review this issue' },
    }),
    false,
  )
})

test('extractPrNumber handles PR and issue_comment PR payloads', () => {
  assert.equal(extractPrNumber({ pull_request: { number: 3349 } }), 3349)
  assert.equal(extractPrNumber({ issue: { number: 3349, pull_request: {} } }), 3349)
  assert.equal(extractPrNumber({ issue: { number: 3350 } }), undefined)
})

test('formatMissingReviewDiagnostics includes actionable context', () => {
  const msg = formatMissingReviewDiagnostics(
    [{ id: 101, user: { login: 'claude[bot]' }, state: 'COMMENTED', commit_id: 'old', submitted_at: '2026-12-10T09:00:00Z' }],
    {
      expectedBot: 'claude[bot]',
      headSha: HEAD_SHA,
      startedAt: STARTED_AT,
      startingReviewIds: new Set([101]),
    },
  )
  assert.match(msg, /claude\[bot\]/)
  assert.match(msg, new RegExp(HEAD_SHA))
  assert.match(msg, /"in_starting_ids":true/)
})
