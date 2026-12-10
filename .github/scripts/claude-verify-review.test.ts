/** Verify run attribution prevents overlapping Claude jobs from sharing review evidence. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { findMatchingReview } from './claude-verify-review.ts'

const url = 'https://github.com/wechaty/wechaty/actions/runs/123/attempts/1#review'
const options = { expectedBot: 'claude[bot]', expectedUrl: url, headSha: 'abc', startedAt: '2026-01-01T00:00:00Z', startingReviewIds: new Set<number>() }
const review = { id: 1, user: { login: 'claude[bot]' }, commit_id: 'abc', state: 'COMMENTED', submitted_at: '2026-01-01T00:00:01Z' }

test('accept visible execution link', () => {
  assert.ok(findMatchingReview([{ ...review, body: 'Reviewed during [this run]('+url+')' }], options))
})
test('reject missing or unrelated run, attempt, job and different URL suffix', () => {
  for (const body of ['', url.replace('123','124'), url.replace('/1#','/2#'), url.replace('#review','#interactive'), url+'-other']) {
    assert.equal(findMatchingReview([{ ...review, body }], options), undefined)
  }
})
test('url cannot override identity, SHA, freshness or baseline', () => {
  for (const candidate of [{...review,user:{login:'other'}},{...review,commit_id:'def'},{...review,submitted_at:'2025-01-01T00:00:00Z'},{...review,state:'PENDING'}]) {
    assert.equal(findMatchingReview([{...candidate,body:url}],options),undefined)
  }
  assert.equal(findMatchingReview([{...review,body:url}],{...options,startingReviewIds:new Set([1])}),undefined)
})
