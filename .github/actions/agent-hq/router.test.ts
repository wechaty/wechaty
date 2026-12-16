import assert from 'node:assert/strict'
import test from 'node:test'
import { route } from './router.ts'

const human = { type: 'User', login: 'alice' }
const bot = { type: 'Bot', login: 'huan[bot]' }
const repo = { owner: 'wechaty', repo: 'wechaty' }
const pr = { user: human, head: { repo: { full_name: 'wechaty/wechaty' } } }

function routes (eventName: string, payload: object) {
  const context = { eventName, repo, payload: { sender: human, ...payload }, actor: human.login }
  return [route(context, 'silicon'), route(context, 'claude')]
}

test('manual requests remain Silicon-only', () => {
  assert.deepEqual(routes('workflow_dispatch', {}), ['manual', ''])
})

for (const [event, field] of Object.entries({
  issues: 'issue', issue_comment: 'comment', pull_request_review: 'review', pull_request_review_comment: 'comment',
})) {
  test(event + ' routes exact human mentions only', () => {
    const send = (body: string, user = human) => routes(event, { [field]: { user, body } })
    assert.deepEqual(send('@huan @Claude'), ['interaction', 'interaction'])
    assert.deepEqual(send('@huan-else @claudex'), ['', ''])
    assert.deepEqual(send('@claude', bot), ['', ''])
    assert.deepEqual(send('@huan'), ['interaction', ''])
    assert.deepEqual(send('@claude'), ['', 'interaction'])
  })
}

test('automatic reviews exclude drafts, forks and self-triggers', () => {
  const review = (changes = {}, sender = human) => routes('pull_request', { pull_request: { ...pr, ...changes }, sender })
  assert.deepEqual(review(), ['review', 'review'])
  assert.deepEqual(review({ draft: true }), ['', ''])
  assert.deepEqual(review({ head: { repo: null } }), ['', ''])
  assert.deepEqual(review({ head: { repo: { full_name: 'fork/wechaty' } } }), ['', ''])
  assert.deepEqual(review({}, bot), ['', 'review'])
})
