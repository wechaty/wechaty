/** Native subscription-only adapter. run.sh owns the temporary HOME and cleanup. */
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const env = process.env
const home = env.HOME!
const login = env.MUSE_AUTH_JSON
delete env.MUSE_AUTH_JSON

// Never inherit provider overrides, alternate key stores or runner command files.
const clean = { HOME: home, PATH: env.PATH, LANG: 'C.UTF-8', CI: 'true' }
const tools = {
  ...clean, GH_TOKEN: env.GH_TOKEN, GITHUB_PERSONAL_ACCESS_TOKEN: env.GH_TOKEN,
  AGENTFS_PATH: env.AGENTFS_PATH, GITHUB_WORKSPACE: env.GITHUB_WORKSPACE, GITHUB_REPOSITORY: env.GITHUB_REPOSITORY,
}

function stop (reason: string): never {
  console.error('::error::Muse stopped during ' + reason)
  process.exit(1)
}

// Keep untrusted stdout/stderr out of the Actions command stream.
function invoke (stage: string, args: string[], mode: 'setup' | 'meter' | 'agent' = 'setup') {
  const meter = mode === 'meter'
  const started = performance.now()
  const result = spawnSync('timeout', ['--kill-after=15s', mode === 'agent' ? '40m' : '45s', ...args], {
    env: meter ? clean : tools, encoding: 'utf8', stdio: ['ignore', meter ? 'pipe' : 'ignore', 'ignore'],
  })
  if (mode === 'agent') {
    console.log('Muse execution duration (seconds)', Math.round((performance.now() - started) / 1000))
    console.log('Muse process exit', result.status ?? 'unavailable')
  }
  if (result.status !== 0) {
    const detail = result.status !== null ? 'exit ' + result.status : result.signal ?? (result.error as NodeJS.ErrnoException | undefined)?.code ?? 'spawn failed'
    if (!meter) stop(stage + ' (' + detail + ')')
    console.log('Muse ' + stage + ' (' + detail + ')')
    return null
  }
  return result.stdout
}

// Only the named flat-rate plans at https://dev.meta.ai/docs/muse-code/subscriptions.
const tiers = new Set(['Everyday', 'High', 'Power', 'Maximum'].map(plan => 'Muse Code ' + plan + ' Usage'))

function allowance (stage: string) {
  const raw = invoke(stage, ['muse', 'usage', '--json'], 'meter')
  if (!raw) return null
  try {
    const a = JSON.parse(raw).allowance
    const readings = [a.window.usedPercent, a.weekly.usedPercent]
    if (!tiers.has(a.tier)) {
      console.log('Unrecognized Muse subscription tier')
      return null
    }
    if (!readings.every(n => Number.isFinite(n) && n >= 0 && n <= 100)) return null
    console.log('Muse subscription usage (five-hour, weekly)', ...readings)
    return readings
  } catch { return null }
}

let validation = 'subscription JSON syntax'
try {
  if (!login || !env.GH_TOKEN || !env.MCP_IMAGE) stop('required inputs')
  const config = JSON.parse(login)
  validation = 'subscription device login'
  const p = config.providers.meta
  if (p.mechanism !== 'oauth' || p.obtained_via !== 'device_code' || p.subs_active !== true) stop(validation)
  validation = 'subscription provider origin'
  if (new URL(p.api_base_url).origin !== 'https://api.meta.ai') stop(validation)
  if (![p.access_token, p.api_key].every(value => typeof value === 'string' && value.length > 0)) stop('subscription credential fields')
  validation = 'private credential file creation'
  const dir = join(home, '.config', 'muse')
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  writeFileSync(join(dir, 'auth.json'), login, { mode: 0o600, flag: 'wx' })
} catch { stop(validation) }

const before = allowance('subscription preflight')
if (!before) stop('subscription preflight')
if (before.some(n => n >= 100)) stop('quota check')
invoke('GitHub access check', ['gh', 'api', 'repos/' + env.GITHUB_REPOSITORY, '--jq', '.full_name'])
invoke('Git setup', ['gh', 'auth', 'setup-git'])
// Muse 1.5.0 writes env_vars for --env-var but ignores that field on load.
// Use a literal reference. Muse expands it only when starting the stdio child.
invoke('MCP setup', ['muse', 'mcp', 'add', 'github', '--user',
  '-e', 'GITHUB_PERSONAL_ACCESS_TOKEN=${GITHUB_PERSONAL_ACCESS_TOKEN}',
  '--', 'docker', 'run', '-i', '--rm', '-e', 'GITHUB_PERSONAL_ACCESS_TOKEN', '-e', 'GITHUB_TOOLSETS=all',
  '-e', 'GITHUB_INSIDERS=true', env.MCP_IMAGE!])
invoke('execution', ['muse', 'exec', '--provider', 'meta', '--contributor-mode', 'off',
  '--yolo', '--no-session-log', '--no-foreign-personal-context', '--max-model-steps', '100',
  '--prompt-file', process.argv[2]], 'agent')
// A completed invocation may already have published. Never report it as failed for a missing meter.
if (!allowance('subscription postflight')) {
  console.log('::warning::Muse postflight usage unavailable. Check billing separately. Do not retry the task for this warning.')
}
