/**
 * By Codex for Huanᶜ. Check the installed Claude Code contract with a fixed prompt.
 * The PR check needs no login. A separately authorized OAuth check exercises one
 * real adapter turn. Neither check accepts a suite or enables live KDT judging.
 */
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { claudeArgs, processAdapter } from '../src/agent.ts'
import { installInterruptHandlers } from './kdt.ts'

const model = 'sonnet'
const prompt = 'Reply with exactly KDT_SMOKE_OK and nothing else.'

/** Require the pinned CLI to parse every flag and reach its missing-login response. */
function offline () {
  const home = mkdtempSync('/tmp/kdt-smoke-')
  try {
    const run = spawnSync('claude', ['--model', model, ...claudeArgs], {
      cwd: home, input: prompt, encoding: 'utf8', timeout: 30_000, killSignal: 'SIGKILL',
      env: {
        HOME: home, TMPDIR: home, PATH: process.env['PATH'], CI: 'true', LANG: 'C.UTF-8',
        CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1', CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1',
      },
    })
    if (run.status !== 1) throw new Error('Unexpected exit')
    const reply = JSON.parse(run.stdout)
    if (reply.type !== 'result' || reply.is_error !== true || reply.api_error !== 'no_credential'
      || reply.duration_api_ms !== 0) throw new Error('Expected missing login')
    console.log('Claude Code accepted KDT flags and reported no credentials.')
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
}

installInterruptHandlers()
try {
  if (process.argv.length === 2) offline()
  else if (process.argv.length === 3 && process.argv[2] === '--oauth') {
    const complete = processAdapter('claude', model, process.env)
    const reply = await complete(prompt, AbortSignal.timeout(30_000))
    if (reply?.trim() !== 'KDT_SMOKE_OK') throw new Error('Wrong reply')
    console.log('Claude Code returned the expected single-turn response.')
  } else throw new Error('Unexpected arguments')
} catch {
  // Never log vendor output, parse errors or credentials.
  console.error('Claude Code smoke failed. Check the CLI version, flags and selected login mode.')
  process.exitCode = 1
}
