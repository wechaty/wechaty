/**
 * By Codex for Huanᶜ. Exercise real POSIX pipes and profile cleanup with local
 * executables only. The shared Deno job permits git subprocesses exclusively.
 */
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { agentCompletion } from './kdt-agent.ts'

const skip = 'Deno' in globalThis || process.platform === 'win32' ? 'Requires Node and POSIX subprocesses' : false
const logins = {
  CLAUDE_CODE_OAUTH_TOKEN: 'test-only',
  MUSE_AUTH_JSON: JSON.stringify({ providers: { meta: { api_base_url: 'https://api.meta.ai' } } }),
  ANTIGRAVITY_AUTH_JSON: JSON.stringify({ token: { refresh_token: 'test' }, auth_method: 'test' }),
  CODEX_AUTH_JSON: JSON.stringify({ tokens: { access_token: 'test' } }),
}

test('CLI adapters isolate profiles, never interpolate prompts and reject unsuccessful turns', { skip, timeout: 15_000 }, async () => {
  const bin = mkdtempSync('/tmp/kdt-test-')
  const previous = process.env
  const prompt = '--help\n$(touch NO) "quoted"'
  try {
    process.env = { PATH: bin, ...logins, GH_TOKEN: 'hidden', OPENAI_API_KEY: 'hidden' }
    assert.throws(() => agentCompletion('unknown'))
    const homes = new Set<string>()
    for (const [name, reply, expectedFlag] of [
      ['claude', '{"type":"result","subtype":"success","is_error":false,"stop_reason":"end_turn","num_turns":1,"result":"Aligned"}', '--safe-mode'],
      ['muse', 'Aligned', '--no-session-log'],
      ['antigravity', '{"event":"result","result":{"status":"SUCCESS","num_turns":1,"response":"Aligned"}}', '--disable-slash-commands'],
      ['codex', '{"type":"item.completed","item":{"type":"agent_message","text":"Aligned"}}\n{"type":"turn.completed"}', '--ignore-user-config'],
    ] as const) {
      const exe = join(bin, name === 'antigravity' ? 'agy' : name)
      const log = join(bin, 'log')
      const stub = `#!${process.execPath}
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
const args = process.argv.slice(2)
const text = readFileSync(args.includes('--prompt-file') ? args[args.indexOf('--prompt-file') + 1] : 0, 'utf8')
const data = { args, text, home: process.env.HOME, cwd: process.cwd(), files: readdirSync('.'), keys: Object.keys(process.env) }
writeFileSync(${JSON.stringify(log)}, JSON.stringify(data))
`
      writeFileSync(exe, stub + 'console.log(' + JSON.stringify(reply) + ')', { mode: 0o700 })
      const run = agentCompletion(name, 'test-model')
      assert.equal(await run(prompt, AbortSignal.timeout(3000)), 'Aligned')
      const data = JSON.parse(readFileSync(log, 'utf8'))
      assert.ok(data.args.includes(expectedFlag) && data.args.includes('test-model'))
      if (name === 'muse') assert.ok(data.args.includes('--disable-shell') && data.args.includes('--disable-write'))
      if (name === 'claude') assert.equal(data.args[data.args.indexOf('--tools') + 1], '')
      assert.ok(!JSON.stringify(data.args).includes('touch NO'))
      assert.equal(name === 'antigravity' ? JSON.parse(data.text).message.content : data.text, prompt)
      assert.deepEqual(data.files, [])
      assert.ok(!data.keys.some((key: string) => ['GH_TOKEN', 'OPENAI_API_KEY', 'MUSE_AUTH_JSON', 'ANTIGRAVITY_AUTH_JSON', 'CODEX_AUTH_JSON'].includes(key)))
      assert.equal(data.keys.includes('CLAUDE_CODE_OAUTH_TOKEN'), name === 'claude')
      assert.ok(!existsSync(data.home) && !existsSync(data.cwd))
      homes.add(data.home)
      writeFileSync(exe, stub + 'console.log("Aligned"); process.exitCode = 1')
      await assert.rejects(run(prompt, AbortSignal.timeout(3000)))
      assert.ok(!existsSync(JSON.parse(readFileSync(log, 'utf8')).home))
    }
    assert.equal(homes.size, 4)
    const run = agentCompletion('claude')
    for (const body of [
      'console.log(\'{"type":"result","subtype":"success","stop_reason":"max_tokens","result":"Aligned"}\')',
      'console.log("x".repeat(1024 * 1024 + 1))',
      'setInterval(() => {}, 1000)',
    ]) {
      writeFileSync(join(bin, 'claude'), `#!${process.execPath}\n${body}`, { mode: 0o700 })
      await assert.rejects(run(prompt, AbortSignal.timeout(500)))
    }
  } finally {
    process.env = previous
    rmSync(bin, { recursive: true, force: true })
  }
})
