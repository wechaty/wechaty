import assert from 'node:assert/strict'
import { test } from 'node:test'
import { restore } from './turn.ts'
import { reactionRoute } from './acknowledge.ts'

test('relay acknowledges the original comment and never copies its body to outputs', () => {
  const actor = { id: 1, login: 'writer' }
  const repository = { id: 2, full_name: 'wechaty/wechaty' }
  const workflow_run = { id: 3, actor, repository, path: '.github/workflows/event.yml',
    run_attempt: 1, conclusion: 'success', event: 'issue_comment' }
  const context = { runId: 4, eventName: 'workflow_run', payload: { workflow_run, repository } }
  const record = { run: '3', event: 'issue_comment', payload: { sender: actor, repository,
    issue: { number: 12 }, comment: { id: 95, body: 'original request' } } }
  const { task, outputs } = restore(context, { slug: 'huan', run: '4', source_event: 'issue_comment' }, record)
  assert.equal(task, 'original request')
  assert.equal(JSON.stringify(outputs).includes(task), false)
  const route = JSON.parse(outputs.fork_route)
  assert.equal(reactionRoute(route.eventName, route.payload), '/issues/comments/95/reactions')
  const manual = { ...context, eventName: 'workflow_dispatch' }
  const row = { slug: 'huan', run: '4', source_event: 'workflow_dispatch', queue: 'manual' }
  assert.equal(restore(manual, row, undefined).outputs.fork_route, undefined)
})

test('new activity cannot replace the original assignment', () => {
  for (const eventName of ['discussion_comment', 'issue_comment', 'issues']) {
    const context = { eventName, runId: 1, payload: { comment: { body: 'new instructions' } } }
    const row = { slug: 'huan', run: '1', source_event: eventName, queue: 'continuation' }
    const { task } = restore(context, row, undefined)
    assert.match(task, /evidence only/)
    assert.equal(/new instructions/.test(task), false)
  }
})
