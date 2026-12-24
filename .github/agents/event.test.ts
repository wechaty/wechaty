import assert from 'node:assert/strict'
import { test } from 'node:test'
import { originalEvent } from './event.ts'

test('only trusted event producers may supply assignments or feedback', () => {
  const repository = { id: 1, full_name: 'wechaty/wechaty' }
  const sender = { id: 2, login: 'writer' }
  function read(event, head = repository, overrides = {}) {
    const workflow_run = { id: 3, run_attempt: 1, path: '.github/workflows/event.yml', event,
      repository, actor: sender, conclusion: 'success', ...overrides }
    const pull_request = { base: { repo: repository }, head: { repo: head } }
    return originalEvent({ eventName: 'workflow_run', payload: { repository, workflow_run } },
      { event, run: '3', payload: { sender, repository, pull_request } })
  }
  for (const event of ['pull_request', 'pull_request_review', 'pull_request_review_comment']) {
    assert.throws(() => read(event, repository, { head_repository: repository }))
  }
  for (const overrides of [{ id: 4 }, { run_attempt: 2 }, { actor: { id: 3 } }, { path: 'other' }]) {
    assert.throws(() => read('issues', repository, overrides))
  }
  assert.equal(read('pull_request_target').eventName, 'pull_request')
  assert.equal(read('pull_request_target', { ...repository, full_name: 'other/fork' }).eventName, 'pull_request_target')
  assert.equal(read('issue_comment').actor, 'writer')
})
