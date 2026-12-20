/** Exercise the disposable pilot offline, with and without the real wiki audit. */
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { dream } from '../../agents/dream.ts'

const { Code, GError }: typeof import('gerror') = await import('Deno' in globalThis ? 'npm:gerror@2.5.0' : 'gerror')
const guide = readFileSync(new URL('../../../docs/dreaming.md', import.meta.url), 'utf8')
const change = { 'wiki/README.md': '[Lesson](lesson.md)', 'wiki/lesson.md': 'A new synthesis.' }

// Expected number of generation calls before each failure and its RPC code.
const failures: Record<string, [number, import('gerror').Code]> = {
  missing: [0, Code.FailedPrecondition], retry: [0, Code.FailedPrecondition],
  catalog: [0, Code.Unauthenticated], escape: [1, Code.InvalidArgument],
  incomplete: [1, Code.FailedPrecondition],
  usage: [1, Code.FailedPrecondition], drift: [2, Code.FailedPrecondition],
  verbose: [2, Code.ResourceExhausted], throttled: [1, Code.ResourceExhausted],
  malformed: [1, Code.Aborted], badFlag: [1, Code.InvalidArgument], protected: [1, Code.InvalidArgument],
}

const replies: Record<string, object> = {
  edit: change, unchanged: {}, audit: { ...change, audit: true }, inspectOnly: { audit: true },
  broken: { 'wiki/README.md': '[Missing](missing.md)', audit: true },
  unavailable: { ...change, audit: true },
  escape: { '../outside.md': 'no' }, protected: { 'assignments/test.md': 'no' }, badFlag: { audit: 'false' },
}

for (const mode of ['edit', 'unchanged', 'audit', 'inspectOnly', 'broken', 'unavailable', ...Object.keys(failures)]) {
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
      const reply = replies[mode] ?? change
      let attempts = 0
      const unavailable = async (): Promise<never> => {
        attempts++
        throw new GError('private diagnostic', { code: Code.Unavailable })
      }
      const run = dream(key => env[key], root, guide, line => rows.push(line), async (url, options) => {
        if (String(url).endsWith('/models')) {
          if (mode === 'catalog') return new Response('provider details', { status: 401 })
          return Response.json({ models: [{ slug: 'mock', visibility: 'list' }] })
        }
        const i = calls.push(JSON.parse(String(options?.body)))
        const text = i === 1 ? '```json\n' + JSON.stringify(reply) + '\n```' :
          mode === 'verbose' ? 'x'.repeat(2401) : 'Uncertain.\n::error:: ##[warning]test'
        if (mode === 'throttled') return new Response('provider details', { status: 429 })
        if (mode === 'malformed') return new Response('data: provider details')
        if (mode === 'incomplete') return new Response('data: {"type":"response.incomplete"}')
        return new Response('data: ' + JSON.stringify({ type: 'response.completed', response: {
          model: mode === 'drift' && i === 2 ? 'other' : 'mock', status: 'completed',
          usage: { input_tokens: 90, output_tokens: 10, total_tokens: mode === 'usage' ? 99 : 100 },
          output: [{ type: 'message', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text }] }],
        } }))
      }, ['edit', 'unchanged', 'unavailable'].includes(mode) ? unavailable : undefined)
      if (!(mode in failures)) {
        await run
        assert.equal(calls.length, 2)
        for (const c of calls) {
          assert.deepEqual(c.tools, [])
          assert.equal(c.store, false)
          assert.match(c.instructions, /trusted policy/)
          assert.doesNotMatch(JSON.stringify(c), /fake-access|## Measure outcomes|## Wechaty pilot/)
          assert.match(JSON.parse(c.input[0].content).files['last.md'], /evidence$/)
        }
        assert.deepEqual(Object.keys(JSON.parse(calls[0].input[0].content)), ['files'])
        assert.match(calls[0].instructions, /### Know when to stop/)
        assert.match(calls[0].instructions, /"audit": true/)
        assert.match(calls[1].instructions, /maximum 2400 characters/)
        assert.equal(calls[1].input[1].role, 'assistant')
        assert.deepEqual(JSON.parse(calls[1].input[1].content), reply)
        const { changed, wiki } = JSON.parse(calls[1].input[2].content)
        assert.deepEqual(changed, Object.keys(reply).filter(p => p.endsWith('.md')))
        assert.equal(attempts, mode === 'unavailable' ? 1 : 0)
        if (mode === 'unavailable') assert.deepEqual(wiki, { unavailable: true })
        else if ('audit' in reply) {
          assert.deepEqual(wiki.before.navigation, { hops: null, bytes: null, choices: 0 })
          if (mode === 'broken') {
            assert.equal(wiki.after.broken, 1)
            assert.match(wiki.after.brokenExample, /missing\.md/)
            assert.equal(wiki.after.navigation, null)
          } else if (mode === 'inspectOnly') assert.deepEqual(wiki.after, wiki.before)
          else assert.equal(wiki.after.navigation.hops, 1)
        } else assert.equal(wiki, undefined)
        assert.equal(rows.length, 1)
        assert.match(rows[0], /self-assessment .*Uncertain/)
        assert.doesNotMatch(rows[0], /::|##\[|\n|new synthesis|evidence|private diagnostic/)
      } else {
        const [count, code] = failures[mode]
        await assert.rejects(run, (error: unknown) => {
          assert.ok(GError.isGError(error))
          assert.ok(GError.hasCode(error, code))
          assert.match(error.message, /^Inconclusive dream during [a-z ]+\. No automatic retry\.$/)
          if (mode === 'retry') assert.match(error.message, /during setup\./)
          if (mode === 'catalog') assert.match(error.message, /during catalog\./)
          assert.doesNotMatch(JSON.stringify(error), /provider details|fake-access/)
          return true
        })
        assert.equal(calls.length, count)
        assert.ok(!rows.some(s => s.includes('self-assessment')))
      }
      assert.equal(readFileSync(root + '/wiki/README.md', 'utf8'), 'Entry')
      assert.throws(() => readFileSync(root + '/wiki/lesson.md'))
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
}
