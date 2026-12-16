/** Verifies shared native reaction routing for Claude and Silicon adapters.
 * Pure event fixtures exercise the routing contract without credentials, network, or lifecycle state. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ownEyesId, reactionRoute } from './acknowledge.ts'

test('native reaction targets', () => {
  assert.equal(reactionRoute('issues', { issue: { number: 12 } }), '/issues/12/reactions')
  assert.equal(reactionRoute('issue_comment', { issue: { number: 12 }, comment: { id: 34 } }), '/issues/comments/34/reactions')
  assert.equal(reactionRoute('pull_request_review_comment', { comment: { id: 56 } }), '/pulls/comments/56/reactions')
  assert.equal(reactionRoute('pull_request', { pull_request: { number: 78 } }), '/issues/78/reactions')
  assert.equal(reactionRoute('pull_request_review', { review: { id: 90 } }), undefined)
  assert.equal(reactionRoute('workflow_dispatch', {}), undefined)
  assert.throws(() => reactionRoute('issues', { issue: { number: -1 } }))
  assert.throws(() => reactionRoute('issue_comment', {}), /Invalid reaction target/)
  for (const event of ['issues', 'issue_comment', 'pull_request_review_comment', 'pull_request']) {
    assert.throws(() => reactionRoute(event, null), /Invalid reaction target/)
    assert.throws(() => reactionRoute(event, undefined), /Invalid reaction target/)
  }
  assert.equal(reactionRoute('workflow_dispatch', null), undefined)
})

test('failure cleanup can only target the acknowledging App and exact eyes ID', () => {
  const eyes = { id: 12, content: 'eyes', user: { login: 'shipfail[bot]' } }
  assert.equal(ownEyesId(eyes, 'shipfail'), 12)
  assert.equal(ownEyesId(eyes, 'huan'), undefined)
  assert.equal(ownEyesId({ ...eyes, content: '+1' }, 'shipfail'), undefined)
  assert.equal(ownEyesId({ ...eyes, id: -1 }, 'shipfail'), undefined)
  assert.equal(ownEyesId({}, 'shipfail'), undefined)
})
