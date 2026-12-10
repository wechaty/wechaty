/** Verify run attribution prevents overlapping Claude jobs from sharing review evidence. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { findMatchingReview } from './claude-verify-review.ts'

const marker = '<!-- claude-review-run:123:1:review -->'
const options = { expectedBot: 'claude[bot]', expectedMarker: marker, headSha: 'abc', startedAt: '2026-01-01T00:00:00Z', startingReviewIds: new Set<number>() }
const review = { id: 1, user: { login: 'claude[bot]' }, commit_id: 'abc', state: 'COMMENTED', submitted_at: '2026-01-01T00:00:01Z' }

test('accept exact standalone marker', () => {
  assert.ok(findMatchingReview([{ ...review, body: 'LGTM\n'+marker }], options))
})
test('reject missing or unrelated run, attempt, job and embedded marker', () => {
  for (const body of ['', marker.replace('123','124'), marker.replace(':1:',':2:'), marker.replace(':review',':interactive'), 'quoted '+marker]) {
    assert.equal(findMatchingReview([{ ...review, body }], options), undefined)
  }
})
test('marker cannot override identity, SHA, freshness or baseline', () => {
  for (const candidate of [{...review,user:{login:'other'}},{...review,commit_id:'def'},{...review,submitted_at:'2025-01-01T00:00:00Z'},{...review,state:'PENDING'}]) {
    assert.equal(findMatchingReview([{...candidate,body:marker}],options),undefined)
  }
  assert.equal(findMatchingReview([{...review,body:marker}],{...options,startingReviewIds:new Set([1])}),undefined)
})
