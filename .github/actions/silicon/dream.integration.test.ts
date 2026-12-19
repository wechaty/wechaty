/** Run the real audit and dream offline. Only the subscription is simulated. */
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { dream } from '../../agents/dream.ts'

const guide = readFileSync(new URL('../../../docs/dreaming.md', import.meta.url), 'utf8')
const change = { 'wiki/README.md': '[Lesson](lesson.md)', 'wiki/lesson.md': 'A new synthesis.' }

for (const mode of ['edit', 'unchanged', 'missing', 'escape', 'incomplete', 'usage', 'drift', 'verbose', 'retry']) {
  test('one Wechaty dream: ' + mode, async () => {
    const root = mkdtempSync(join(tmpdir(), 'dream-'))
    try {
      // Match the pinned inventory, including a record beyond the former retrieval cap.
      mkdirSync(root + '/wiki')
      writeFileSync(root + '/wiki/README.md', 'Entry')
      for (let i = 1; i <= 29; i++) writeFileSync(root + '/' + i + '.md', 'x')
      if (mode !== 'missing') writeFileSync(root + '/last.md', 'x'.repeat(69_572 - 34 - 8) + 'evidence')
      const env: Record<string, string> = {
        HANDOFF: JSON.stringify({ run: '1', attempt: '1', expires: Date.now() + 3_600_000, access: 'fake-access' }),
        RULES: 'trusted policy', GITHUB_RUN_ID: '1', GITHUB_RUN_ATTEMPT: mode === 'retry' ? '2' : '1',
      }
      const rows: string[] = [], calls: any[] = []
      const run = dream(key => env[key], root, guide, line => rows.push(line), async (url, options) => {
        assert.match(rows[0], /^Baseline /)
        if (String(url).endsWith('/models')) return Response.json({ models: [{ slug: 'mock', visibility: 'list' }] })
        const i = calls.push(JSON.parse(String(options?.body)))
        const edits = mode === 'unchanged' ? {} : mode === 'escape' ? { '../outside.md': 'no' } : change
        const text = i === 1 ? '```json\n' + JSON.stringify(edits) + '\n```' :
          mode === 'verbose' ? 'x'.repeat(2401) : 'Uncertain.\n::error:: ##[warning]test'
        if (mode === 'incomplete') return new Response('data: {"type":"response.incomplete"}')
        return new Response('data: ' + JSON.stringify({ type: 'response.completed', response: {
          model: mode === 'drift' && i === 2 ? 'other' : 'mock', status: 'completed',
          usage: { input_tokens: 90, output_tokens: 10, total_tokens: mode === 'usage' ? 99 : 100 },
          output: [{ type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text }] }],
        } }))
      })
      if (mode === 'edit' || mode === 'unchanged') {
        await run
        assert.equal(calls.length, 2)
        for (const c of calls) {
          assert.deepEqual(c.tools, [])
          assert.equal(c.store, false)
          assert.match(c.instructions, /trusted policy/)
          assert.doesNotMatch(JSON.stringify(c), /fake-access|## Measure outcomes|## Wechaty pilot/)
          assert.match(JSON.parse(c.input[0].content).files['last.md'], /evidence$/)
        }
        const { baseline } = JSON.parse(calls[0].input[0].content)
        assert.deepEqual(baseline.wiki, { hops: null, bytes: null, choices: 0 })
        assert.match(calls[1].instructions, /maximum 2400 characters/)
        assert.equal(calls[1].input[1].role, 'assistant')
        assert.deepEqual(JSON.parse(calls[1].input[1].content), mode === 'edit' ? change : {})
        const { after, changed } = JSON.parse(calls[1].input[2].content)
        assert.equal(after.wiki.hops, mode === 'edit' ? 1 : null)
        assert.deepEqual(changed, mode === 'edit' ? Object.keys(change) : [])
        assert.match(rows[2], /self-assessment .*Uncertain/)
        assert.doesNotMatch(rows.join(''), /::|##\[|\n|new synthesis|evidence/)
      } else {
        await assert.rejects(run, /Inconclusive dream during/)
        assert.equal(calls.length, { missing: 0, escape: 1, incomplete: 1, usage: 1, drift: 2, verbose: 2, retry: 0 }[mode])
        assert.ok(!rows.some(s => s.includes('self-assessment')))
      }
      assert.equal(readFileSync(root + '/wiki/README.md', 'utf8'), 'Entry')
      assert.throws(() => readFileSync(root + '/wiki/lesson.md'))
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
}
