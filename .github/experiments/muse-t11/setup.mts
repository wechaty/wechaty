// By Codex · OpenAI for RFC #3454. Run with Node 24+ and GitHub CLI.
// Feed the subscription login on stdin only. No login data goes into git.
import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { setTimeout as sleep } from 'node:timers/promises'

const workflow = readFileSync(new URL('./muse-t11.yml', import.meta.url))
if (createHash('sha256').update(workflow).digest('hex') !== 'd7f80838717cd3f28dfe1a6e2755c0abd24b19336658e1666e23cc3ac736a813') {
  throw Error('Unexpected workflow. Download both files from the reviewed revision.')
}
if (process.stdin.isTTY) throw Error('Redirect a Muse Code device-login JSON file on stdin.')
const auth = readFileSync(0)
function validLogin () {
  try {
    const p = JSON.parse(auth.toString()).providers.meta
    return p.subs_active === true && p.mechanism === 'oauth' && p.obtained_via === 'device_code'
  } catch { return false }
}
if (!validLogin()) throw Error('Expected a Muse Code subscription device login. No repository created.')

const env: NodeJS.ProcessEnv = { ...process.env, GH_HOST: 'github.com', GH_PROMPT_DISABLED: '1' }
delete env.GH_DEBUG
function gh (args: string[], input?: Buffer) {
  return execFileSync('gh', args, { env, input, encoding: 'utf8', timeout: 45000, stdio: ['pipe', 'pipe', 'inherit'] }).trim()
}
function api (path: string, ...args: string[]) {
  return JSON.parse(gh(['api', path, ...args]))
}
if (api('user').login !== 'huan') throw Error('Switch GitHub CLI to huan.')
const name = 'muse-t11-' + randomUUID().slice(0, 8)
const repo = 'huan/' + name
const created = api('user/repos', '-X', 'POST', '-f', 'name=' + name, '-F', 'private=true', '-F', 'auto_init=true')
if (created.full_name !== repo || !created.private) throw Error('Unexpected repository.')
console.log('Private test repository: https://github.com/' + repo)
const base = 'repos/' + repo
const file = 'muse-t11.yml'
const ref = created.default_branch
const pushed = api(base + '/contents/.github/workflows/' + file, '-X', 'PUT',
  '-f', 'message=ci: test Muse subscription portability', '-f', 'content=' + workflow.toString('base64'))
const sha = pushed.commit.sha
if (!/^[a-f0-9]{40}$/.test(sha)) throw Error('Missing workflow SHA.')
const actions = base + '/actions'
const workflows = actions + '/workflows'
const secret = 'MUSE_AUTH_JSON'
async function waitFor<T> (read: () => T | undefined) {
  for (let i = 0; i < 30; i++) {
    const value = read()
    if (value) return value
    await sleep(3000)
  }
  throw Error('Timed out waiting for GitHub Actions.')
}
await waitFor(() => api(workflows).workflows.some((w: {path: string}) => w.path === '.github/workflows/' + file))
if (!api(base).private || api(base + '/commits/' + encodeURIComponent(ref)).sha !== sha) {
  throw Error('Repository or default branch changed.')
}
let runId: number
console.log('Emergency cleanup: gh secret delete MUSE_AUTH_JSON -R ' + repo)
try {
  gh(['secret', 'set', secret, '-R', repo], auth)
  auth.fill(0)
  gh(['workflow', 'run', file, '-R', repo, '--ref', ref])
  // Repository secrets are captured when GitHub queues the run.
  runId = await waitFor(() => api(workflows + '/' + file + '/runs?event=workflow_dispatch&head_sha=' + sha).workflow_runs[0]?.id)
  console.log('https://github.com/' + repo + '/actions/runs/' + runId)
} finally {
  auth.fill(0)
  gh(['secret', 'delete', secret, '-R', repo])
  console.log('Removed the Actions secret.')
}
execFileSync('gh', ['run', 'watch', String(runId), '-R', repo, '--exit-status'], { env, stdio: 'inherit' })
if (api(actions + '/runs/' + runId).conclusion !== 'success') throw Error('Run did not succeed.')
console.log('Review the two usage readings and verify billing independently. Keep the private repo for review.')
