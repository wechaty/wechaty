/** Tests the shared failure notice contract without credentials or network access.
 * Runtime adapters own publication and authentication; this suite covers formatting and safe links. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { failureNotice, workflowRestrictionNotice } from './failure.ts'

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
test('failure notice rejects unsafe identity text', () => {
  assert.throws(() => failureNotice('@claude', 'execution', execution), /Invalid agent identity/)
})

test('workflow restriction notice attributes uncertainty to infrastructure', () => {
  const notice = workflowRestrictionNotice(execution)
  assert.ok(notice.includes('Review not confirmed'))
  assert.ok(notice.includes('Anthropic requires identical workflow definitions'))
  assert.ok(notice.includes(execution))
  assert.ok(notice.endsWith('GitHub Actions (infrastructure notification for Claude)'))
  assert.throws(() => workflowRestrictionNotice('not-a-url'), /Invalid execution link/)
})

test('workflow publisher is explicitly attributed', () => {
  assert.ok(failureNotice('Claude', 'execution', execution, 'workflow').endsWith('GitHub Actions (infrastructure notification for Claude)'))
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
})
