/**
 * By Codex for Huanᶜ. Translate one KDT completion into one installed CLI process.
 * Only trusted runner configuration selects the executable and subscription login.
 * A fresh profile isolates context. It is not an OS sandbox for hostile tests.
 */
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { Complete } from './kdt.ts'

export const agents = ['claude', 'muse', 'antigravity', 'codex'] as const
type Agent = typeof agents[number]

/** Validate runner-supplied login material once. Never inherit the runner's ambient credentials. */
function login (agent: Agent, credentials: NodeJS.ProcessEnv) {
  const key = {
    claude: 'CLAUDE_CODE_OAUTH_TOKEN', muse: 'MUSE_AUTH_JSON',
    antigravity: 'ANTIGRAVITY_AUTH_JSON', codex: 'CODEX_AUTH_JSON',
  }[agent]
  const value = credentials[key]?.trim()
  if (!value) throw new Error(`Missing ${key}`)
  if (agent === 'claude') return value
  try {
    const auth = JSON.parse(value)
    if (agent === 'muse' && /^https:\/\/api\.meta\.ai(:443)?(\/|$)/.test(auth.providers.meta.api_base_url)
      && !auth.providers.meta.api_key && !auth.api_key) return value
    if (agent === 'antigravity' && auth.token.refresh_token && auth.auth_method) return value
    if (agent === 'codex' && !auth.OPENAI_API_KEY && auth.tokens.access_token) return value
  } catch { /* Do not echo JSON parse errors containing credentials. */ }
  throw new Error(`Invalid subscription login in ${key}`)
}

/** Use the same single-turn arguments in the standalone smoke and the isolated adapter. */
export const claudeArgs = [
  '--print', '--safe-mode', '--tools', '', '--strict-mcp-config', '--disable-slash-commands',
  '--no-session-persistence', '--max-turns', '1', '--output-format', 'json',
] as const

/** Prepare a private profile. Keep prompts out of argv and credentials out of the workspace. */
function request (agent: Agent, model: string | undefined, root: string, auth: string, prompt: string) {
  const home = join(root, 'home')
  const cwd = join(root, 'work')
  mkdirSync(home)
  mkdirSync(cwd)
  const env: NodeJS.ProcessEnv = {
    HOME: home, PATH: process.env['PATH'], TMPDIR: root, LANG: 'C.UTF-8', CI: 'true',
  }
  const args = model ? ['--model', model] : []
  let input = prompt
  function save (path: string, content: string) {
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, content, { mode: 0o600 })
  }
  switch (agent) {
    case 'claude':
      env['CLAUDE_CODE_OAUTH_TOKEN'] = auth
      env['CLAUDE_CODE_DISABLE_AUTO_MEMORY'] = '1'
      env['CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC'] = '1'
      args.push(...claudeArgs)
      break
    case 'muse': {
      save(join(home, '.config/muse/auth.json'), auth)
      save(join(home, '.config/muse/settings.json'), JSON.stringify({
        schema_version: 1, contributor_mode_enabled: false,
        tools: { web_search: { mode: 'off' }, web_fetch: { enabled: false } },
        telemetry: { enabled: false }, tui: { feedback_enabled: false },
      }))
      const file = join(root, 'prompt.md')
      save(file, prompt)
      input = ''
      args.unshift('exec')
      args.push('--provider', 'meta', '--workspace', cwd, '--no-session-log', '--contributor-mode', 'off',
        '--disable-shell', '--disable-write', '--approval-mode', 'untrusted', '--approval-judge', 'off', '--sandbox-network', 'restricted',
        '--max-model-steps', '1', '--prompt-file', file)
      break
    }
    case 'antigravity': {
      save(join(home, '.gemini/antigravity-cli/antigravity-oauth-token'), auth)
      env['AGY_CLI_DISABLE_AUTO_UPDATE'] = 'true'
      // No desktop bus or implicit Secret Service session on a headless Linux runner.
      env['DBUS_SESSION_BUS_ADDRESS'] = 'unix:path=' + join(root, 'no-session-bus')
      // Policy action names and agent tool names are different namespaces. Cover all
      // tools (including edit_file and search_web) before execution, even new names.
      save(join(home, '.gemini/config/hooks.json'), JSON.stringify({
        kdt: { enabled: true, PreToolUse: [{ matcher: '.*', hooks: [
          { type: 'command', command: `printf '%s' '{"decision":"deny","reason":"KDT is recommendation only"}'` },
        ] }] },
      }))
      const deny = ['read_file', 'write_file', 'read_url', 'execute_url', 'download_url', 'command', 'mcp'].map(a => a + '(*)')
      // Stream mode reads a single stdin event. A nonempty --print prompt conflicts with it.
      args.push('--sandbox', '--disable-slash-commands', '--settings', JSON.stringify({ toolPermission: 'strict', permissions: { deny } }),
        '--input-format', 'stream-json', '--output-format', 'stream-json')
      input = JSON.stringify({ event: 'user', message: { content: prompt } }) + '\n'
      break
    }
    case 'codex':
      env['CODEX_HOME'] = join(home, '.codex')
      save(join(home, '.codex/auth.json'), auth)
      args.unshift('exec')
      args.push('--ephemeral', '--ignore-user-config', '--skip-git-repo-check', '--sandbox', 'read-only',
        '--disable', 'apps', '--disable', 'plugins', '--disable', 'shell_tool',
        '-c', 'project_doc_max_bytes=0', '-c', 'web_search="disabled"', '--json', '-')
  }
  return { executable: agent === 'antigravity' ? 'agy' : agent, args, env, cwd, input }
}

/** Claude can report server tools without a separate tool event. Check both
 * usage summaries before exposing a recommendation or a verdict to KDT. */
function cleanClaudeMetadata (reply: Record<string, unknown>): boolean {
  function record (value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
  }
  const { terminal_reason, safety_stops, usage, modelUsage } = reply
  for (const key of ['error', 'api_error', 'api_error_status', 'api_error_type']) {
    if (reply[key] != null) return false
  }
  for (const list of [reply['errors'], reply['permission_denials']]) {
    if (list !== undefined && (!Array.isArray(list) || list.length !== 0)) return false
  }
  if (terminal_reason !== undefined && terminal_reason !== 'completed') return false
  if (safety_stops !== undefined && safety_stops !== 0) return false
  if (usage !== undefined) {
    if (!record(usage)) return false
    const tools = usage['server_tool_use']
    if (tools !== undefined && (!record(tools) || Object.values(tools).some(count => count !== 0))) return false
  }
  if (modelUsage === undefined) return true
  if (!record(modelUsage)) return false
  return Object.values(modelUsage).every(model => record(model)
    && ['webSearchRequests', 'webFetchRequests'].every(key => model[key] === undefined || model[key] === 0))
}

/** Accept one successful turn. Diagnostics, failed turns and tool traces cannot become verdicts. */
function answer (agent: Agent, output: string, onClaudeModels?: (models: string[]) => void): string {
  if (agent === 'muse') return output.trim()
  const events = output.trim().split('\n').map(line => JSON.parse(line))
  const last = events.at(-1)
  let text: unknown
  if (agent === 'claude' && events.length === 1 && last.type === 'result' && last.subtype === 'success'
    && last.is_error === false && last.stop_reason === 'end_turn' && last.num_turns === 1
    && cleanClaudeMetadata(last)) text = last.result
  if (agent === 'antigravity' && last.event === 'result' && last.result.status === 'SUCCESS'
    && !last.result.error && last.result.num_turns === 1
    && events[0]?.event === 'init' && events[0].init?.permission_mode === 'strict'
    && events.slice(1, -1).every(e => e.event === 'step_update'
      && ['user_input', 'agent_response', 'checkpoint', 'system_message'].includes(e.step_update.step_type))) text = last.result.response
  if (agent === 'codex' && last.type === 'turn.completed'
    && events.every(e => ['thread.started', 'turn.started', 'turn.completed'].includes(e.type)
      || (['item.started', 'item.updated', 'item.completed'].includes(e.type) && ['reasoning', 'agent_message'].includes(e.item.type)))) {
    const replies = events.filter(e => e.type === 'item.completed' && e.item.type === 'agent_message')
    if (replies.length === 1 && events.filter(e => e.type === 'turn.completed').length === 1) text = replies[0].item.text
  }
  if (typeof text !== 'string' || !text.trim()) throw new Error('Incomplete agent result')
  if (agent === 'claude') onClaudeModels?.(Object.keys(last.modelUsage ?? {}))
  return text
}

/** Kill the POSIX process group on timeout or excess output, then wait for pipe closure. */
function execute (spec: ReturnType<typeof request>, signal: AbortSignal) {
  signal.throwIfAborted()
  const { executable, args, env, cwd, input } = spec
  return new Promise<string>((resolve, reject) => {
    const child = spawn(executable, args, { cwd, env, detached: true, stdio: ['pipe', 'pipe', 'ignore'] })
    let failed = false
    let size = 0
    const chunks: Buffer[] = []
    function killGroup () {
      if (child.pid) {
        try { process.kill(-child.pid, 'SIGKILL') } catch { /* Already exited. */ }
      }
    }
    function stop () {
      failed = true
      killGroup()
    }
    child.once('exit', killGroup)
    process.prependOnceListener('exit', killGroup)
    const timer = setTimeout(stop, 30_000)
    signal.addEventListener('abort', stop, { once: true })
    child.on('error', stop)
    child.stdin.on('error', stop)
    child.stdout.on('error', stop)
    child.stdout.on('data', (chunk: Buffer) => {
      size += chunk.length
      if (size > 1024 * 1024) stop()
      else chunks.push(chunk)
    })
    child.once('close', code => {
      process.off('exit', killGroup)
      clearTimeout(timer)
      signal.removeEventListener('abort', stop)
      if (failed || code !== 0 || !size) reject(new Error(`${executable} failed or returned no output`))
      else resolve(Buffer.concat(chunks).toString('utf8'))
    })
    child.stdin.end(input)
  })
}

/** Only enable a CLI here after standalone isolation and output qualification (RFC 3475 §3).
 * Nothing supplied by a test file, environment variable or command-line flag grants that evidence.
 */
export function agentCompletion (name: string, model?: string): Complete | { reason: string } {
  const agent = agents.find(a => a === name)
  if (!agent) throw new Error(`Choose --agent ${agents.join('|')}`)
  if (process.platform === 'win32') throw new Error('KDT requires a POSIX runner')
  if (model !== undefined && (!model.trim() || model.startsWith('-'))) throw new Error('Invalid --model')
  return { reason: `${agent}: live execution unverified (RFC 3475 §3). No credentials read or processes started.` }
}

/** Process boundary for controlled stand-ins and standalone Claude checks. Never read a real login implicitly.
 * Production selection belongs to agentCompletion, before any Git or agent process.
 */
export function processAdapter (
  agent: Agent, model: string, credentials: NodeJS.ProcessEnv, onClaudeModels?: (models: string[]) => void,
): Complete {
  const auth = login(agent, credentials)
  return async (prompt, signal) => {
    // Claude Code can expand @file before inference even with no tools. Check the
    // complete prompt here because a prior recommendation can reach the judge.
    if (agent === 'claude' && prompt.includes('@')) return undefined
    const root = mkdtempSync('/tmp/wechaty-kdt-')
    const cleanup = () => rmSync(root, { recursive: true, force: true })
    process.once('exit', cleanup)
    try {
      const output = await execute(request(agent, model, root, auth, prompt), signal)
      const result = answer(agent, output, onClaudeModels)
      if (!result.trim()) throw new Error('Empty reply')
      return result
    } finally {
      process.off('exit', cleanup)
      cleanup()
    }
  }
}
