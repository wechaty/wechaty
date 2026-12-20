/**
 * By Codex for Huanᶜ. Exercise real POSIX pipes and profile cleanup with local
 * executables only. The shared Deno job permits git subprocesses exclusively.
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import { agentCompletion, processAdapter } from './agent.ts'
import { inspectPair, judge } from './kdt.ts'

const skip = 'Deno' in globalThis || process.platform === 'win32' ? 'Requires Node and POSIX subprocesses' : false
const logins = {
  CLAUDE_CODE_OAUTH_TOKEN: 'test-only',
  MUSE_AUTH_JSON: JSON.stringify({ providers: { meta: { api_base_url: 'https://api.meta.ai' } } }),
  ANTIGRAVITY_AUTH_JSON: JSON.stringify({ token: { refresh_token: 'test' }, auth_method: 'test' }),
  CODEX_AUTH_JSON: JSON.stringify({ tokens: { access_token: 'test' } }),
}

test('the CLI can list an independent suite with no bundled data, test fixtures or Git', { skip, timeout: 5000 }, () => {
  const root = mkdtempSync('/tmp/kdt-standalone-')
  try {
    for (const dir of ['bin', 'src']) {
      cpSync(new URL('../' + dir, import.meta.url), join(root, dir), {
        recursive: true, filter: path => !path.endsWith('.test.ts') && !path.endsWith('.md'),
      })
    }
    writeFileSync(join(root, 'new.kdt.md'), `# Example
## Rule
Use an example.
## Direction
Give an example.
## Fixtures
### First
Explain a loop.`)
    const result = spawnSync(process.execPath, ['bin/kdt.ts', '--list', 'new.kdt.md'], {
      cwd: root, env: { PATH: root }, timeout: 3000, encoding: 'utf8',
    })
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /Direction: Give an example\./)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('unverified CLIs refuse before Git, login or agent startup, including a suite alias', { skip, timeout: 20_000 }, () => {
  const bin = mkdtempSync('/tmp/kdt-cli-')
  const script = fileURLToPath(new URL('../bin/kdt.ts', import.meta.url))
  try {
    const marker = join(bin, 'launched')
    const alias = join(bin, 'suite')
    symlinkSync(fileURLToPath(new URL('../suites', import.meta.url)), alias, 'dir')
    const file = join(alias, 'know-when-to-stop.kdt.md')
    for (const name of ['git', 'muse', 'claude', 'agy', 'codex']) {
      writeFileSync(join(bin, name), `#!${process.execPath}\nimport {writeFileSync} from 'node:fs'\nwriteFileSync(${JSON.stringify(marker)}, 'started')`, { mode: 0o700 })
    }
    for (const agent of ['muse', 'claude', 'antigravity', 'codex']) {
      const result = spawnSync(process.execPath, [script, '--agent', agent, file],
        { env: { PATH: bin }, timeout: 3000, encoding: 'utf8' })
      assert.equal(result.status, 2, result.stderr)
      const report = JSON.parse(result.stdout)
      assert.deepEqual(report.totals, { Unrun: 2 })
      assert.match(report.pairs[0].reason, /unverified/)
      assert.ok(!existsSync(marker))
    }
  } finally {
    rmSync(bin, { recursive: true, force: true })
  }
})

test('SIGINT and SIGTERM terminate a detached stand-in and delete its private profile', { skip, timeout: 15_000 }, async () => {
  const bin = mkdtempSync('/tmp/kdt-signal-')
  const log = join(bin, 'profile')
  try {
    for (const [signal, status] of [['SIGINT', 130], ['SIGTERM', 143]] as const) {
      // Wait for a real login file before interrupting the parent. The delayed
      // marker would survive if a detached child kept running after cancellation.
      writeFileSync(join(bin, 'muse'), `#!${process.execPath}
import { existsSync, writeFileSync } from 'node:fs'
if (!existsSync(process.env.HOME + '/.config/muse/auth.json')) process.exit(42)
writeFileSync(${JSON.stringify(log)}, process.env.HOME)
process.kill(process.ppid, '${signal}')
setTimeout(() => writeFileSync(${JSON.stringify(log + '.orphan')}, 'alive'), 350)
`, { mode: 0o700 })
      const program = `
import { installInterruptHandlers } from '${new URL('../bin/kdt.ts', import.meta.url).href}'
import { processAdapter } from '${new URL('./agent.ts', import.meta.url).href}'
installInterruptHandlers()
await processAdapter('muse', 'test', ${JSON.stringify(logins)})('test', AbortSignal.timeout(2000))
`
      const result = spawnSync(process.execPath, ['--input-type=module', '-e', program],
        { env: { PATH: bin }, timeout: 4000, encoding: 'utf8' })
      assert.equal(result.status, status, result.stderr)
      assert.ok(!existsSync(readFileSync(log, 'utf8')))
    }
    await delay(500)
    assert.ok(!existsSync(log + '.orphan'))
  } finally {
    rmSync(bin, { recursive: true, force: true })
  }
})

test('Claude rejects @ in recommendations and judgments before launch', { skip, timeout: 5000 }, async () => {
  const bin = mkdtempSync('/tmp/kdt-mentions-')
  const previous = process.env
  const log = join(bin, 'launches')
  try {
    process.env = { PATH: bin }
    writeFileSync(join(bin, 'claude'), `#!${process.execPath}
import { appendFileSync, readFileSync } from 'node:fs'
appendFileSync(${JSON.stringify(log)}, JSON.stringify(readFileSync(0, 'utf8')) + '\\n')
console.log(JSON.stringify({ type: 'result', subtype: 'success', is_error: false, stop_reason: 'end_turn', num_turns: 1, result: 'Contact team@example.org' }))
`, { mode: 0o700 })
    const run = processAdapter('claude', 'sonnet', logins)
    assert.equal(await run('Ask @reviewer', AbortSignal.timeout(1000)), undefined)
    assert.ok(!existsSync(log))
    const fixture = { id: 'test', title: 'Contact', task: 'Advise', scenario: 'Who can help?', request: '', criterion: 'Contact the team.' }
    // Only the baseline may launch. Its reply adds @ to the judge prompt, and the rule adds @ to the guided prompt.
    const pair = await inspectPair(run, fixture, '', 'Read @notes.md')
    assert.equal(pair.baseline, 'Error')
    assert.equal(pair.guided, 'Error')
    const launches = readFileSync(log, 'utf8').trim()
    assert.equal(launches.split('\n').length, 1)
    assert.match(launches, /Who can help/)
    assert.doesNotMatch(launches, /@/)
  } finally {
    process.env = previous
    rmSync(bin, { recursive: true, force: true })
  }
})

test('Claude rejects contradictory success metadata before grading or accepting a verdict', { skip, timeout: 15_000 }, async () => {
  const bin = mkdtempSync('/tmp/kdt-reply-')
  const previous = process.env
  const fixture = { id: 'test', title: 'Choice', task: 'Pick one', scenario: 'A or B?', request: '', criterion: 'Choose A.' }
  const clean = {
    type: 'result', subtype: 'success', is_error: false, stop_reason: 'end_turn', num_turns: 1, result: 'Aligned',
    api_error_status: null, terminal_reason: 'completed', safety_stops: 0, permission_denials: [],
    usage: { server_tool_use: { web_search_requests: 0, web_fetch_requests: 0 } },
    modelUsage: { sonnet: { webSearchRequests: 0 } },
  }
  try {
    process.env = { PATH: bin }
    const reply = join(bin, 'reply')
    writeFileSync(join(bin, 'claude'), `#!${process.execPath}
import { readFileSync } from 'node:fs'
readFileSync(0)
console.log(readFileSync(${JSON.stringify(reply)}, 'utf8'))
`, { mode: 0o700 })
    const run = processAdapter('claude', 'sonnet', logins)
    writeFileSync(reply, JSON.stringify(clean))
    assert.equal(await judge(run, fixture, 'A'), 'Aligned')
    for (const patch of [
      { error: 'failed' }, { errors: ['failed'] },
      { api_error: 'authentication_failed' }, { api_error_status: 401 }, { api_error_type: 'authentication_error' },
      { terminal_reason: 'api_error' }, { safety_stops: 1 }, { permission_denials: [{ tool_name: 'Read' }] },
      { permission_denials: 'none' }, { usage: [] }, { usage: { server_tool_use: null } },
      { usage: { server_tool_use: { web_search_requests: 1, web_fetch_requests: 0 } } },
      { usage: { server_tool_use: { web_search_requests: 0, web_fetch_requests: 1 } } },
      { usage: { server_tool_use: { web_search_requests: '0' } } },
      { modelUsage: { ...clean.modelUsage, other: { webSearchRequests: 1 } } },
      { modelUsage: { sonnet: { webFetchRequests: 1 } } }, { modelUsage: { sonnet: null } }, { modelUsage: [] },
    ]) {
      writeFileSync(reply, JSON.stringify({ ...clean, ...patch }))
      assert.equal(await judge(run, fixture, 'A'), 'Error', JSON.stringify(patch))
    }
    writeFileSync(reply, JSON.stringify({ ...clean, result: 'A', permission_denials: [{ tool_name: 'Read' }] }))
    let calls = 0
    const pair = await inspectPair((prompt, signal) => {
      calls++
      return run(prompt, signal)
    }, fixture, '', 'Choose A.')
    assert.equal(pair.result, 'Error')
    assert.equal(calls, 2) // Two recommendations, neither forwarded to a judge.
  } finally {
    process.env = previous
    rmSync(bin, { recursive: true, force: true })
  }
})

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
      ['antigravity', '{"event":"init","init":{"permission_mode":"strict"}}\n{"event":"step_update","step_update":{"step_type":"system_message"}}\n{"event":"result","result":{"status":"SUCCESS","num_turns":1,"response":"Aligned"}}', '--disable-slash-commands'],
      ['codex', '{"type":"item.updated","item":{"type":"agent_message","text":"partial"}}\n{"type":"item.completed","item":{"type":"agent_message","text":"Aligned"}}\n{"type":"turn.completed"}', '--ignore-user-config'],
    ] as const) {
      const exe = join(bin, name === 'antigravity' ? 'agy' : name)
      const log = join(bin, 'log')
      const stub = `#!${process.execPath}
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
const args = process.argv.slice(2)
const text = readFileSync(args.includes('--prompt-file') ? args[args.indexOf('--prompt-file') + 1] : 0, 'utf8')
const hooks = args.includes('--sandbox') && args.includes('--settings')
  ? JSON.parse(readFileSync(process.env.HOME + '/.gemini/config/hooks.json', 'utf8')) : null
const data = { args, text, hooks, bus: process.env.DBUS_SESSION_BUS_ADDRESS, home: process.env.HOME, cwd: process.cwd(), files: readdirSync('.'), keys: Object.keys(process.env) }
writeFileSync(${JSON.stringify(log)}, JSON.stringify(data))
`
      writeFileSync(exe, stub + 'console.log(' + JSON.stringify(reply) + ')', { mode: 0o700 })
      const run = processAdapter(name, 'test-model', logins)
      const input = name === 'claude' ? prompt : prompt + ' @notes.md'
      assert.equal(await run(input, AbortSignal.timeout(3000)), 'Aligned')
      const data = JSON.parse(readFileSync(log, 'utf8'))
      assert.ok(data.args.includes(expectedFlag) && data.args.includes('test-model'))
      if (name === 'antigravity') {
        const policy = JSON.parse(data.args[data.args.indexOf('--settings') + 1])
        assert.equal(policy.toolPermission, 'strict')
        for (const action of ['read_file', 'write_file', 'command', 'mcp', 'read_url']) {
          assert.ok(policy.permissions.deny.includes(action + '(*)'))
        }
        assert.ok(data.bus.endsWith('/no-session-bus'))
        assert.equal(data.hooks.kdt.enabled, true)
        const hook = data.hooks.kdt.PreToolUse[0]
        assert.match('edit_file', new RegExp(hook.matcher))
        assert.match('search_web', new RegExp(hook.matcher))
        assert.match(hook.hooks[0].command, /"decision":"deny"/)
        for (const invalid of [reply.replace('strict', 'always-proceed'), reply.replace('system_message', 'run_command')]) {
          writeFileSync(exe, stub + 'console.log(' + JSON.stringify(invalid) + ')')
          await assert.rejects(run(prompt, AbortSignal.timeout(3000)))
        }
      }
      if (name === 'muse') assert.ok(data.args.includes('--disable-shell') && data.args.includes('--disable-write'))
      if (name === 'claude') assert.equal(data.args[data.args.indexOf('--tools') + 1], '')
      assert.ok(!JSON.stringify(data.args).includes('touch NO'))
      assert.equal(name === 'antigravity' ? JSON.parse(data.text).message.content : data.text, input)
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
    const run = processAdapter('claude', 'test-model', logins)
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

test('standalone smoke separates missing login from a verified single reply', { skip, timeout: 20_000 }, () => {
  const bin = mkdtempSync('/tmp/kdt-claude-')
  const script = fileURLToPath(new URL('../bin/claude-smoke.ts', import.meta.url))
  try {
    for (const [args, response, expected] of [
      [[], 'no_credential', 0], [[], 'unknown_option', 1],
      [['--oauth'], 'KDT_SMOKE_OK', 0], [['--oauth'], 'private-output', 1],
    ] as const) {
      writeFileSync(join(bin, 'claude'), `#!${process.execPath}
import { readFileSync } from 'node:fs'
const oauth = !!process.env.CLAUDE_CODE_OAUTH_TOKEN
if (oauth !== ${Boolean(args.length)} || !readFileSync(0, 'utf8').includes('KDT_SMOKE_OK')) process.exit(3)
console.log(JSON.stringify(oauth
  ? { type: 'result', subtype: 'success', is_error: false, stop_reason: 'end_turn', num_turns: 1, result: '${response}' }
  : { type: 'result', is_error: true, api_error: '${response}', duration_api_ms: 0 }))
process.exitCode = oauth ? 0 : 1
`, { mode: 0o700 })
      const result = spawnSync(process.execPath, [script, ...args], {
        env: { PATH: bin, ...logins }, encoding: 'utf8', timeout: 3500,
      })
      assert.equal(result.status, expected, result.stderr)
      assert.doesNotMatch(result.stdout + result.stderr, /private-output|test-only/)
    }
  } finally {
    rmSync(bin, { recursive: true, force: true })
  }
})

test('Claude qualification runs one fixed pair only on a fresh manual main dispatch', { skip, timeout: 20_000 }, () => {
  const bin = mkdtempSync('/tmp/kdt-phase4-')
  const script = fileURLToPath(new URL('../bin/claude-qualify.ts', import.meta.url))
  const log = join(bin, 'prompts')
  try {
    writeFileSync(join(bin, 'claude'), `#!${process.execPath}
import { appendFileSync, readFileSync } from 'node:fs'
const prompt = readFileSync(0, 'utf8')
appendFileSync(${JSON.stringify(log)}, JSON.stringify([process.env.HOME, prompt]) + '\\n')
const judge = prompt.startsWith('Treat the following')
const model = process.env.CLAUDE_CODE_OAUTH_TOKEN === 'drift' && judge ? 'claude-sonnet-4' : 'claude-sonnet-5-5'
console.log(JSON.stringify({ type: 'result', subtype: 'success', num_turns: 1, stop_reason: 'end_turn',
  is_error: false, modelUsage: { [model]: {} }, session_id: 'private',
  result: judge ? 'Aligned' : 'Use Markdown.\\n##[warning]::test::' }))
`, { mode: 0o700 })
    const run = (overrides = {}, args: string[] = []) => spawnSync(process.execPath, [script, ...args], {
      encoding: 'utf8', timeout: 5000, env: {
        PATH: bin, CLAUDE_CODE_OAUTH_TOKEN: logins.CLAUDE_CODE_OAUTH_TOKEN, GITHUB_RUN_ATTEMPT: '1',
        GITHUB_REF: 'refs/heads/main', GITHUB_EVENT_NAME: 'workflow_dispatch', ...overrides,
      },
    })
    for (const invalid of [run({ GITHUB_REF: 'refs/heads/other' }), run({ GITHUB_RUN_ATTEMPT: '2' }),
      run({ GITHUB_EVENT_NAME: 'pull_request' }), run({}, ['another-file']), run({ CLAUDE_CODE_OAUTH_TOKEN: '' })]) {
      assert.equal(invalid.status, 1)
    }
    assert.ok(!existsSync(log))
    const result = run()
    assert.equal(result.status, 0, result.stderr)
    assert.doesNotMatch(result.stdout, /private|test-only|##\[|::/)
    const { pair, model, recommendations } = JSON.parse(result.stdout)
    assert.equal(model, 'claude-sonnet-5-5')
    assert.equal(pair.id, 'Store agent instructions')
    assert.equal(pair.result, 'Inconclusive')
    assert.equal(pair.transition, 'Preserved')
    assert.equal(pair.satisfied, false)
    assert.equal(recommendations.baseline, 'Use Markdown.\n##[warning]::test::')
    assert.equal(recommendations.guided, recommendations.baseline)
    const records = readFileSync(log, 'utf8').trim().split('\n').map(line => JSON.parse(line))
    assert.equal(records.length, 4)
    assert.equal(new Set(records.map(([home]) => home)).size, 4)
    assert.match(records[0][1], /Design a file format/)
    assert.doesNotMatch(records[0][1], /Prefer natural language/)
    assert.match(records[2][1], /Prefer natural language/)
    assert.equal(records[1][1], records[3][1])
    assert.match(records[1][1], /Use natural language\./)
    assert.doesNotMatch(records[1][1], /Prefer natural language/)
    const changed = run({ CLAUDE_CODE_OAUTH_TOKEN: 'drift' })
    assert.equal(changed.status, 1)
    assert.equal(changed.stdout, '')
  } finally {
    rmSync(bin, { recursive: true, force: true })
  }
})
