/** Tests the shared failure notice contract without credentials or network access.
 * Runtime adapters own publication and authentication; this suite covers formatting and safe links. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { failureNotice } from './failure.ts'

const execution = 'https://github.com/wechaty/wechaty/actions/runs/123/attempts/1'
test('failure notice identifies the agent and links execution', () => {
  for (const identity of ['Claude', 'Silicon'] as const) {
    const notice = failureNotice(identity, execution)
    assert.ok(notice.includes(identity === 'Claude' ? 'Claude' : 'Huanˢⁱ ⚡'))
    assert.ok(notice.includes(execution))
    assert.ok(notice.includes('No automatic retry'))
  }
})
test('failure notice rejects noncanonical or sensitive links', () => {
  for (const url of ['https://example.com/run', execution + '?token=secret', execution + '#fragment', 'https://user:secret@github.com/wechaty/wechaty/actions/runs/123/attempts/1']) {
    assert.throws(() => failureNotice('Claude', url), /Invalid execution link/)
  }
})
