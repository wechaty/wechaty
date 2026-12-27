/** Negative controls exercise the real send and download surfaces separately. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import mock from '../presets/mock.ts'
import { execute } from './runner.ts'
import { messages, recognizable } from './messages.ts'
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

test('all messaging observations run on the mock and decoded quadrants allow color drift', async () => {
  const result = await execute(mock, messages.flatMap(s => s.ids), messages)
  assert.deepEqual(result.errors, [])
  assert.equal(result.results.filter(r => r.status === 'PASS').length, 16)
  await using session = await mock.createSession()
  const t = { session, cfg: mock, timeout: 200, signal: new AbortController().signal, selected: () => true, record: () => {} }
  session.sampleImage = async () => Uint8Array.of(215,10,5, 0,240,0, 5,10,240, 240,210,15)
  assert.equal(await recognizable(t, Uint8Array.of(1)), true)
  session.sampleImage = async () => new Uint8Array(12)
  assert.equal(await recognizable(t, Uint8Array.of(1)), false)
})

test('a stalled preview cannot hide a working original', async () => {
  const r = await execute({ ...mock, timeout: 150, async createSession () {
    const s = await mock.createSession()
    const image = s.bot.puppet.messageImage.bind(s.bot.puppet)
    let calls = 0
    s.bot.puppet.messageImage = async (...args) => ++calls === 1 ? new Promise(() => {}) : image(...args)
    return s
  } }, messages.flatMap(s => s.ids), messages, /^MSG-IMAGE/)
  assert.deepEqual(r.results.map(c => c.status), ['PASS','FAIL','PASS'])
})
