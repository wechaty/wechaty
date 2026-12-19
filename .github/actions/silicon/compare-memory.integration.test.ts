/** Exercise the actual comparison on two disposable directories. No live
 * memory, credentials or provider. Run under both Node and restricted Deno. */
import assert from 'node:assert/strict'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { compare } from '../../agents/compare-memory.ts'

const guide = readFileSync(new URL('../../../docs/dreaming.md', import.meta.url), 'utf8')
const notes = [
  'A key is the path to a file relative to this directory.',
  'Draft 02 supersedes the helper and its byte guarantees.',
  'admission and trusted checkout alone cannot prove Claude ran.',
]
const paths = ['kvdb/README.md', 'reviews.md', 'README.md']
const choices = ['B', 'C', 'A']

for (const mode of ['add', 'unchanged', 'escape', 'incomplete', 'budget', 'drift', 'retry']) {
  test('baseline first, isolated writer, fresh reader: ' + mode, async () => {
    const root = mkdtempSync(join(tmpdir(), 'compare-'))
    try {
      mkdirSync(root + '/original/kvdb', { recursive: true })
      paths.forEach((p, i) => writeFileSync(root + '/original/' + p, notes[i]))
      cpSync(root + '/original', root + '/candidate', { recursive: true })
      const env: Record<string, string> = {
        HANDOFF: JSON.stringify({ run: '1', attempt: '1', expires: Date.now() + 3_600_000, access: 'fake-access' }),
        RULES: 'trusted policy', GITHUB_RUN_ID: '1', GITHUB_RUN_ATTEMPT: mode === 'retry' ? '2' : '1',
      }
      const rows: string[] = [], calls: any[] = []
      const ask = compare(key => env[key], root, guide, line => rows.push(line), async (url, options) => {
        if (String(url).endsWith('/models')) return Response.json({ models: [{ slug: 'mock', visibility: 'list' }] })
        const body = JSON.parse(String(options?.body))
        const i = calls.push(body)
        const edit = { path: mode === 'escape' ? '../outside.md' : 'wiki/map.md', text: notes.join('\n') }
        const answers = choices.map((choice, j) => ({ choice, path: paths[j] }))
        // Correct choice with no supporting file should earn zero.
        answers[1].path = 'not-opened.md'
        const result = [paths, answers, ['Draft 02', 'README.md', paths[0]], mode === 'unchanged' ? [] : [edit],
          mode === 'unchanged' ? paths : [edit.path],
          mode === 'unchanged' ? answers : choices.map(choice => ({ choice, path: edit.path }))][i - 1]
        if (mode === 'incomplete' && i === 2) return new Response('data: {"type":"response.incomplete"}')
        const total = mode === 'budget' ? 19800 : 100
        return new Response('data: ' + JSON.stringify({ type: 'response.completed', response: {
          model: mode === 'drift' && i === 3 ? 'changed' : 'mock', status: 'completed',
          usage: { input_tokens: total - 10, output_tokens: 10, total_tokens: total },
          output: [{ type: 'message', status: 'completed', role: 'assistant',
            content: [{ type: 'output_text', text: JSON.stringify(result) }] }],
        } }))
      })
      if (mode === 'add' || mode === 'unchanged') {
        await ask
        assert.equal(calls.length, 6)
        for (const c of calls) {
          assert.deepEqual(c.tools, [])
          assert.equal(c.store, false)
          assert.match(c.instructions, /trusted policy/)
          assert.doesNotMatch(JSON.stringify(c), /fake-access|## Measure outcomes|## Wechaty pilot/)
        }
        assert.equal(calls[0].instructions, calls[4].instructions)
        assert.equal(calls[1].instructions, calls[5].instructions)
        for (const c of calls.slice(2, 4)) {
          assert.doesNotMatch(JSON.stringify(c), /How is a KVDB key|passing clone test|new workflow has green CI|not-opened/)
        }
        assert.deepEqual(rows, [
          'baseline {"scores":[1,0,1],"tokens":200,"files":3}',
          'dream {"tokens":200,"edits":' + (mode === 'add' ? 1 : 0) + '}',
          mode === 'add' ? 'candidate {"scores":[1,1,1],"tokens":200,"files":1}' : 'candidate {"scores":[1,0,1],"tokens":200,"files":3}',
        ])
      } else {
        await assert.rejects(ask)
        assert.equal(calls.length, { escape: 4, incomplete: 2, budget: 1, drift: 3, retry: 0 }[mode])
        assert.ok(!rows.some(line => line.startsWith('candidate')))
        assert.throws(() => readFileSync(root + '/outside.md'))
      }
      for (const dir of ['original', 'candidate']) {
        paths.forEach((path, i) => assert.equal(readFileSync(root + '/' + dir + '/' + path, 'utf8'), notes[i]))
      }
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
}
