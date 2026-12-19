/** Exercise the isolated writer and matched readers offline. No login, network or file access. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cases, notebook } from './dream-cases.ts'
import { completed, credential, trial } from './dream.ts'

const guide = '> Improve the correctness of memory. A dream may change nothing.\n\n## Operator-only material'
const result = (text: string, model = 'same', extra: object[] = []) => 'data: ' + JSON.stringify({
  type: 'response.completed', response: {
    status: 'completed', model, usage: { input_tokens: 92, output_tokens: 8, total_tokens: 100 },
    output: [...extra, { type: 'message', status: 'completed', role: 'assistant', content: [{ type: 'output_text', text }] }],
  },
})

test('requires current handoff, complete text, no tools and reconciled usage', () => {
  const raw = JSON.stringify({ run: '42', attempt: '1', expires: Date.now() + 30 * 60_000, access: 'test' })
  assert.equal(credential(raw, '42', '1'), 'test')
  assert.throws(() => credential(raw, '43', '1'))
  assert.throws(() => credential(raw, '42', '2'))
  assert.throws(() => credential(raw.replace(/"expires":\d+/, '"expires":0'), '42', '1'))
  const valid = result('ok')
  for (const s of ['', valid + '\n' + valid, valid.replace('output_text', 'refusal'),
    valid.replace('100', '101'), result('ok', 'same', [{ type: 'function_call' }]), result(' ')]) {
    assert.throws(() => completed(s, 100, 8))
  }
  assert.throws(() => completed(valid, 99, 8))
  assert.throws(() => completed(valid, 100, 7))
})

for (const candidate of ['UNCHANGED', 'N1: Compare the exact target.']) {
  test('one writer, ten matched triples, no grade leakage: ' + candidate, async () => {
    const requests: any[] = [], rows: any[] = []
    await trial('same', 'trusted rules', guide, async body => {
      requests.push(body)
      return result(requests.length === 1 ? candidate : 'answer')
    }, row => rows.push(row))
    assert.equal(requests.length, 31)
    assert.deepEqual(rows.filter(r => r.usage), requests.map((_, i) => ({
      attempt: i + 1, usage: { input: 92, output: 8, model: 'same' },
    })))
    const writer = requests[0]
    assert.deepEqual(JSON.parse(writer.input[0].content), { notebook })
    assert.match(writer.instructions, /Improve the correctness/)
    for (const r of requests) {
      assert.deepEqual(r.tools, [])
      assert.equal(r.store, false)
      assert.equal(r.input.length, 1)
      assert.equal(r.input[0].role, 'user')
      assert.ok(!r.instructions.includes('Operator-only'))
      assert.ok(r.instructions.includes('trusted rules'))
      assert.equal(r.max_output_tokens, r === writer ? 2048 : 1024)
      for (const [question, , key] of cases) {
        if (r === writer) assert.ok(!JSON.stringify(r).includes(question))
        assert.ok(!JSON.stringify(r).includes(key))
      }
    }
    const last = rows.at(-1)
    assert.equal(last.complete, true)
    assert.equal(last.key.length, 30)
    assert.equal(rows.find(r => r.writer).changed, candidate !== 'UNCHANGED')
    for (const [i, [question, sources]] of cases.entries()) {
      const group = last.key.slice(i * 3, i * 3 + 3)
      assert.deepEqual(group.map(r => r.arm).sort(), ['A', 'B', 'C'])
      for (const { arm, attempt } of group) {
        const r = requests[attempt - 1]
        assert.ok(!r.instructions.includes('Improve the correctness'))
        const notes = arm === 'A' ? '' : arm === 'B' || candidate === 'UNCHANGED' ? notebook : candidate
        assert.deepEqual(JSON.parse(r.input[0].content), { question, sources, notes })
      }
    }
  })
}

test('no inference on missing setup or excess input and no retry on drift or interruption', async () => {
  let calls = 0
  const rows: any[] = []
  const save = (row: object) => rows.push(row)
  const send = async () => result(++calls === 1 ? 'UNCHANGED' : 'discard me', String(calls))
  await assert.rejects(trial('same', 'policy', '', send, save), /Missing setup/)
  await assert.rejects(trial('same', 'policy'.repeat(2000), guide, send, save), /budget/)
  assert.equal(calls, 0)
  await assert.rejects(trial('same', 'policy', guide, send, save), /changed/)
  assert.equal(calls, 2)
  assert.deepEqual(rows.filter(r => r.usage), [
    { attempt: 1, usage: { input: 92, output: 8, model: '1' } },
    { attempt: 2, usage: { input: 92, output: 8, model: '2' } },
  ])
  assert.ok(!JSON.stringify(rows).includes('discard me'))
  assert.equal(rows.some(r => r.complete || r.case), false)
  rows.length = 0
  await assert.rejects(trial('same', 'policy', guide, async () => result('字'.repeat(1200)), save), /Oversized/)
  assert.deepEqual(rows, [{ started: 1 }, { attempt: 1, usage: { input: 92, output: 8, model: 'same' } }])
  rows.length = 0
  await assert.rejects(trial('same', 'policy', guide, async () => '', save), /complete response/)
  assert.deepEqual(rows, [{ started: 1 }])
})

test('a capped or failed reader keeps only trustworthy usage and stops immediately', async () => {
  const usage = { input_tokens: 92, output_tokens: 1024, total_tokens: 1116 }
  for (const status of ['incomplete', 'failed']) {
    const event = (counts?: typeof usage) => 'data: ' + JSON.stringify({
      type: 'response.' + status, response: {
        status, model: 'same', usage: counts, incomplete_details: { reason: 'max_output_tokens' },
        output: [{ text: 'partial answer' }], error: { message: 'private provider detail' },
      },
    })
    const valid = event(usage)
    for (const stream of [valid, event(), event({ ...usage, total_tokens: 1115 }), valid + '\n' + valid]) {
      const rows: any[] = []
      let calls = 0
      await assert.rejects(trial('same', 'policy', guide, async () =>
        ++calls === 1 ? result('UNCHANGED') : stream, row => rows.push(row)))
      assert.equal(calls, 2)
      assert.deepEqual(rows.slice(3), stream === valid
        ? [{ started: 2 }, { attempt: 2, usage: { input: 92, output: 1024, model: 'same' } }]
        : [{ started: 2 }])
      assert.equal(rows.some(r => r.complete || r.case), false)
    }
  }
})
