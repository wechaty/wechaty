/** Negative controls exercise the real send and download surfaces separately. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import mock from '../presets/mock.ts'
import { execute } from './runner.ts'
import { messages } from './messages.ts'
import { FileBox } from 'file-box'

test('media corruption, lost forwards and silent recalls fail their own observation', async () => {
  const cfg = { ...mock, timeout: 250, async createSession () {
    const session = await mock.createSession()
    const p = session.bot.puppet
    p.messageFile = async () => FileBox.fromBase64(btoa('corrupt'), 'tck-doc.txt')
    p.messageForward = async () => {}
    p.messageRecall = async () => true
    return session
  } }
  const result = await execute(cfg, messages.flatMap(s => s.ids), messages, /MSG-FILE|MSG-ACT/)
  assert.deepEqual(result.results.map(r => [r.id, r.status]), [
    ['MSG-FILE-IN', 'PASS'], ['MSG-FILE-READ', 'FAIL'], ['MSG-ACT-01', 'FAIL'], ['MSG-ACT-02', 'FAIL'],
  ])
})
