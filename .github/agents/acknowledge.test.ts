/** Verifies shared native reaction routing for Claude and Silicon adapters.
 * Pure event fixtures exercise the routing contract without credentials, network, or lifecycle state. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { acknowledge, ownEyesId, reactionRoute, removeAcknowledgment } from './acknowledge.ts'

test('native reaction targets', () => {
  assert.equal(reactionRoute('issues', { issue: { number: 12 } }), '/issues/12/reactions')
  assert.equal(reactionRoute('issue_comment', { issue: { number: 12 }, comment: { id: 34 } }), '/issues/comments/34/reactions')
  assert.equal(reactionRoute('pull_request_review_comment', { comment: { id: 56 } }), '/pulls/comments/56/reactions')
  assert.equal(reactionRoute('pull_request', { pull_request: { number: 78 } }), '/issues/78/reactions')
  assert.equal(reactionRoute('pull_request_target', { pull_request: { number: 78 } }), '/issues/78/reactions')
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

test('early acknowledgment only hands off a reaction belonging to the running App', async () => {
  const repo = { owner: 'team', repo: 'project' }
  const context = { eventName: 'issue_comment', payload: { comment: { id: 34 } }, repo }
  let calls = 0
  const github = { async request(route: string, params: Record<string, unknown>) {
    calls++
    assert.equal(route, 'POST /repos/{owner}/{repo}/issues/comments/34/reactions')
    assert.deepEqual(params, { ...repo, content: 'eyes' })
    return { data: { id: 42, content: 'eyes', user: { login: 'wechaty[bot]' } } }
  } }
  assert.equal(await acknowledge(github, context, 'wechaty'), 42)
  assert.equal(await acknowledge(github, context, 'huan'), undefined)
  assert.equal(await acknowledge(github, { ...context, eventName: 'workflow_dispatch' }, 'wechaty'), undefined)
  assert.equal(calls, 2)
})

test('cleanup uses the original inline target and tolerates a removed reaction', async () => {
  const context = { eventName: 'pull_request_review_comment', payload: { comment: { id: 34 } }, repo: { owner: 'team', repo: 'project' } }
  let status = 404
  let calls = 0
  const github = { async request(route: string, params: Record<string, unknown>) {
    calls++
    assert.equal(route, 'DELETE /repos/{owner}/{repo}/pulls/comments/34/reactions/{reaction_id}')
    assert.deepEqual(params, { ...context.repo, reaction_id: 42 })
    throw Object.assign(new Error('cleanup failed'), { status })
  } }
  await removeAcknowledgment(github, context, '42')
  await removeAcknowledgment(github, context, '-1')
  assert.equal(calls, 1)
  status = 403
  await assert.rejects(removeAcknowledgment(github, context, '42'), /cleanup failed/)
})

test('Discussion reactions bind to the original GraphQL subject', async () => {
  for (const eventName of ['discussion', 'discussion_comment']) {
    const context = { eventName, repo: { owner: 'team', repo: 'project' },
      payload: { discussion: { node_id: 'D' }, comment: { node_id: 'C' } } }
    const subjectId = eventName === 'discussion' ? 'D' : 'C'
    const calls = []
    const github = {
      request: async () => { throw new Error('Unexpected REST request') },
      graphql: async (query, params) => {
        assert.deepEqual(params, { subjectId })
        calls.push(query)
        return { addReaction: { reaction: { content: 'EYES', user: { login: 'huan[bot]' } } } }
      },
    }
    assert.equal(await acknowledge(github, context, 'huan'), subjectId)
    await removeAcknowledgment(github, context, 'other')
    await removeAcknowledgment(github, context, subjectId)
    assert.equal(calls.length, 2)
    assert.match(calls[0], /addReaction/)
    assert.match(calls[1], /removeReaction/)
    assert.equal(await acknowledge(github, context, 'claude'), undefined)
  }
})
