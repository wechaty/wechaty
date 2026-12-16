/** Launch Muse with only the provisioned login. Muse owns subscription and quota decisions. run.sh owns the temporary HOME and cleanup. */
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const env = process.env
const home = env.HOME!
const login = env.MUSE_AUTH_JSON
delete env.MUSE_AUTH_JSON

// Never inherit provider overrides, alternate key stores or runner command files.
const tools = {
  HOME: home, PATH: env.PATH, LANG: 'C.UTF-8', CI: 'true',
  GH_TOKEN: env.GH_TOKEN, GITHUB_PERSONAL_ACCESS_TOKEN: env.GH_TOKEN,
  AGENTFS_PATH: env.AGENTFS_PATH, GITHUB_WORKSPACE: env.GITHUB_WORKSPACE, GITHUB_REPOSITORY: env.GITHUB_REPOSITORY,
}

function stop (reason: string, code = 1): never {
  console.error('::error::Muse stopped during ' + reason)
  process.exit(code)
}

// Keep untrusted stdout/stderr out of the Actions command stream.
function invoke (stage: string, args: string[], agent = false) {
  const started = performance.now()
  const result = spawnSync('timeout', ['--kill-after=15s', agent ? '40m' : '45s', ...args], {
    env: tools, stdio: 'ignore',
  })
  if (agent) {
    console.log('Muse execution duration (seconds)', Math.round((performance.now() - started) / 1000))
    console.log('Muse process exit', result.status ?? 'unavailable')
  }
  if (result.status !== 0) {
    const detail = result.status !== null ? 'exit ' + result.status : result.signal ?? (result.error as NodeJS.ErrnoException | undefined)?.code ?? 'spawn failed'
    stop(stage + ' (' + detail + ')', result.status ?? 1)
  }
}

if (!login || !env.GH_TOKEN || !env.MCP_IMAGE) stop('required inputs')
// Only inspect the destination. Leave credential formats and validity to the CLI.
try {
  const endpoint = new URL(JSON.parse(login).providers.meta.api_base_url)
  if (endpoint.origin !== 'https://api.meta.ai' || endpoint.username || endpoint.password) stop('provider origin')
} catch { stop('provider origin') }
try {
  const dir = join(home, '.config', 'muse')
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  writeFileSync(join(dir, 'auth.json'), login, { mode: 0o600, flag: 'wx' })
} catch { stop('private credential file creation') }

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
  '--prompt-file', process.argv[2]], true)
