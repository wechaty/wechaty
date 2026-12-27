/** Tests the shared failure notice contract without credentials or network access.
 * Covers formatting, safe links and native publication routes. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { team } from './registry.ts'
import { failureLabel, failureNotice, failureTarget, publishFailure } from './failure.ts'

const execution = 'https://github.com/wechaty/wechaty/actions/runs/123/attempts/1'
test('failure notice identifies the configured agent, stage and status', () => {
  for (const [identity, stage, heading] of [
    ['Claude', 'execution', '**Claude — Execution failed ⚠️**'],
    ['Huanˢⁱ ⚡', 'setup', '**Huanˢⁱ ⚡ — Execution failed ⚠️**'],
    ['ShipFailˢⁱ ⚡', 'persistence', '**ShipFailˢⁱ ⚡ — Execution failed ⚠️**'],
  ] as const) {
    const notice = failureNotice(identity, stage, execution)
    assert.ok(notice.startsWith(heading))
    assert.ok(notice.includes(execution))
    assert.ok(notice.includes('Status: Incomplete'))
    assert.ok(notice.includes('Failure stage: ' + stage))
    assert.ok(notice.includes('No automatic retry'))
  }
})
test('failure notice rejects noncanonical or sensitive links', () => {
  for (const url of ['', 'not-a-url', 'https://example.com/run', execution + '?token=secret', execution + '#fragment', execution + '?', execution + '#', execution.replace('/wechaty/wechaty/', '/a/../wechaty/wechaty/'), 'https://user:secret@github.com/wechaty/wechaty/actions/runs/123/attempts/1']) {
    assert.throws(() => failureNotice('Claude', 'execution', url), { name: 'Error', message: 'Invalid execution link' })
  }
})
test('setup before identity verification uses admission fields and keeps workflow attribution', () => {
  const env = { AGENT_NAME: 'Claude', AGENT_IDENTITY: 'Claude', ENGINE_EMOJI: '☀️' }
  const body = failureNotice(failureLabel(env), 'setup', execution, 'workflow')
  assert.ok(body.endsWith('GitHub Actions (infrastructure notification for Claude ☀️)'))
  assert.equal(failureLabel({ AGENT_NAME: 'Claude' }), 'Claude')
  assert.equal(failureLabel({ AGENT_IDENTITY: 'Agent' }), 'Agent ⚡')
})

test('both publishers accept every registered engine display name', () => {
  for (const { identity, engineEmoji } of team) {
    const label = failureLabel({ AGENT_IDENTITY: identity, ENGINE_EMOJI: engineEmoji })
    assert.ok(failureNotice(label, 'setup', execution, 'workflow').endsWith('notification for ' + label + ')'))
    for (const stage of ['setup', 'execution', 'persistence'] as const) {
      const body = failureNotice(label, stage, execution)
      assert.ok(body.endsWith('— ' + label))
      assert.ok(body.includes('Failure stage: ' + stage))
      assert.ok(body.includes(execution))
    }
  }
  assert.ok(failureNotice('Agent ☀️', 'execution', execution).includes('Agent ☀️'))
})

test('failure notice rejects unsafe identity text', () => {
  for (const name of ['@team 🌀', 'Bad\nName 💎', 'Bad 🌀 extra', 'Bad [link] 🪐', 'a'.repeat(80) + ' 🐙']) {
    assert.throws(() => failureNotice(name, 'setup', execution), /Invalid agent identity/)
  }
  assert.throws(() => failureNotice('@claude', 'execution', execution), /Invalid agent identity/)
})

test('workflow publisher is explicitly attributed', () => {
  assert.ok(failureNotice('Claude', 'execution', execution, 'workflow').endsWith('GitHub Actions (infrastructure notification for Claude)'))
  assert.ok(failureNotice('Agent 🌊', 'execution', execution).endsWith('— Agent 🌊'))
  assert.ok(failureNotice('Claude', 'execution', execution).endsWith('— Claude'))
})

test('persistence failure is explicitly identified', () => {
  const notice = failureNotice('Claude', 'persistence', execution, 'workflow')
  assert.ok(notice.includes('Failure stage: persistence'))
  assert.ok(notice.includes('Status: Incomplete'))
  assert.ok(notice.includes(execution))
})

test('failure notice rejects invalid stage or publisher at runtime', () => {
  assert.throws(() => failureNotice('Claude', 'unknown' as never, execution), /Invalid failure stage/)
  assert.throws(() => failureNotice('Claude', 'execution', execution, 'other' as never), /Invalid failure publisher/)
  assert.throws(() => failureNotice('Claude', 'execution', execution, 'agent', 'raw-secret' as never), /Invalid diagnostic hint/)
})

test('failure notice includes only allowlisted diagnostic hints', () => {
  for (const hint of ['timeout-or-kill', 'usage-limit', 'authentication', 'access', 'transport', 'unknown'] as const) {
    const notice = failureNotice('Wechatyˢⁱ ⚡', 'execution', execution, 'agent', hint)
    assert.ok(notice.includes(`Failure stage: execution. Diagnostic hint: ${hint}. No automatic retry`))
  }
})

test('Discussion failures stay in the source thread and verify the returned author', async () => {
  const context = { eventName: 'discussion_comment', payload: {
    discussion: { number: 7, node_id: 'D' }, comment: { node_id: 'C' },
  } }
  let type = 'Bot'
  const github = { graphql: async (query, variables) => {
    if (variables.id) return { node: { id: 'C', replyTo: { id: 'parent' }, discussion: { id: 'D' } } }
    assert.match(query, /addDiscussionComment/)
    assert.deepEqual(variables.input, { discussionId: 'D', body: 'notice', replyToId: 'parent' })
    return { addDiscussionComment: { comment: { body: 'notice', author: { __typename: type, login: 'huan' } } } }
  } }
  assert.equal(await publishFailure(github, context, 7, 'notice', 'huan[bot]'), true)
  assert.equal(await publishFailure(github, context, 7, 'notice', 'wechaty[bot]'), false)
  type = 'User'
  assert.equal(await publishFailure(github, context, 7, 'notice', 'huan[bot]'), false)
  assert.equal(await publishFailure(github, context, 8, 'notice', 'huan[bot]'), false)
})

test('issue failures retain the REST route', async () => {
  const github = { rest: { issues: { createComment: async params => {
    assert.equal(params.issue_number, 7)
    return { data: { body: params.body, user: { login: 'huan[bot]' } } }
  } } } }
  assert.equal(await publishFailure(github, { eventName: 'issue_comment' }, 7, 'notice', 'huan[bot]'), true)
})

test('the action accepts repository and organization Discussion links only for its event target', () => {
  const context = { repo: { owner: 'wechaty', repo: 'wechaty' }, eventName: 'discussion_comment',
    payload: { discussion: { number: 2840 } } }
  const org = 'https://github.com/orgs/wechaty/discussions/2840'
  const repo = 'https://github.com/wechaty/wechaty'
  assert.equal(failureTarget(context, org), 2840)
  assert.equal(failureTarget(context, repo + '/discussions/2840'), 2840)
  for (const url of [org + '1', org.replace('wechaty', 'other'), repo + '/issues/2840', org.replace('github.com', 'example.org')]) {
    assert.throws(() => failureTarget(context, url), /Invalid failure target/)
  }
  context.eventName = 'issue_comment'
  assert.throws(() => failureTarget(context, org), /Invalid failure target/)
  assert.equal(failureTarget(context, repo + '/issues/7'), 7)
  assert.equal(failureTarget(context, repo + '/pull/8'), 8)
})
