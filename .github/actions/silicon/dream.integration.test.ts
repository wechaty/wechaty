/** Run the shipped launcher and Git steps offline against a local remote.
 * The Codex CLI is simulated. No subscription, GitHub token or live memory is used. */
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { prepare, verify } from '../../agents/agentfs.ts'

const launch = fileURLToPath(new URL('run.sh', import.meta.url))

for (const mode of ['unchanged', 'edit', 'unpublished', 'dirty', 'race', 'denied', 'failed']) {
  test('persistent Wechaty dream: ' + mode, { skip: process.platform !== 'linux' }, () => {
    const root = mkdtempSync(join(process.env.DREAM_PROBE ? process.env.RUNNER_TEMP! : tmpdir(), 'dream-'))
    try {
      const workspace = join(root, 'repo'), memory = join(root, 'agentfs'), remote = process.env.DREAM_PROBE ? join(workspace, '.git', 'objects', 'fixture-remote') : join(root, 'origin')
      const temp = join(root, 'temp'), vars = join(root, 'vars')
      const env = { PATH: root + ':' + process.env.PATH, HOME: root, RUNNER_TEMP: temp, GITHUB_ENV: vars,
        GITHUB_WORKSPACE: workspace, GITHUB_REPOSITORY: 'wechaty/wechaty',
        GITHUB_SERVER_URL: 'https://github.com', GITHUB_RUN_ID: '42', GITHUB_RUN_ATTEMPT: '1',
        AGENTFS_PATH: memory, AGENT_NAME: 'Wechaty', ENGINE: 'codex', MODE: 'dream' }
      const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, env, encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'] }).trim()
      const step = (script: string, extra: Record<string, string> = {}) =>
        spawnSync('bash', ['-e', '-c', script], { cwd: workspace, timeout: 65000, encoding: 'utf8', env: { ...env, ...extra } })
      mkdirSync(temp)
      writeFileSync(join(root, 'deno'), '#!/bin/sh\nexit 1\n', { mode: 0o700 })
      git(root, 'init', '-b', 'main', workspace)
      git(root, 'init', '--bare', remote)
      const repo = (...args: string[]) => git(workspace, ...args)
      repo('config', '--global', 'user.name', 'Fixture')
      repo('config', '--global', 'user.email', 'test@example.invalid')
      repo('remote', 'add', 'origin', remote)
      mkdirSync(join(workspace, 'docs'))
      writeFileSync(join(workspace, 'AGENTS.md'), readFileSync(new URL('../../../AGENTS.md', import.meta.url)))
      writeFileSync(join(workspace, 'docs/dreaming.md'), 'Reference material.')
      repo('add', '.')
      repo('commit', '-m', 'main')
      repo('push', 'origin', 'main')
      repo('checkout', '-b', 'seed')
      mkdirSync(join(workspace, 'agents/wechaty/wiki'), { recursive: true })
      for (const path of ['README.md', 'TODO.md', 'wiki/README.md']) writeFileSync(join(workspace, 'agents/wechaty', path), 'Original')
      writeFileSync(join(workspace, 'AGENTS.md'), 'Untrusted instructions.')
      repo('add', '.')
      repo('commit', '-m', 'initial memory')
      repo('push', 'origin', 'HEAD:agentfs')
      const base = repo('rev-parse', 'HEAD')
      repo('checkout', 'main')
      prepare(env)
      const policy = readFileSync(vars, 'utf8').trim().split('AGENTFS_POLICY_FILE=').at(-1)!
      const tip = () => git(remote, 'rev-parse', 'agentfs')
      // After preparation, a peer publishes an edit to the same page.
      // Only the session can see the rejection and reconcile the two accounts.
      if (mode === 'race') {
        repo('checkout', 'seed')
        writeFileSync(join(workspace, 'agents/wechaty/wiki/README.md'), 'Peer')
        repo('commit', '-am', 'Concurrent correction')
        repo('push', 'origin', 'HEAD:agentfs')
        repo('checkout', 'main')
      }
      const peer = tip()
      writeFileSync(join(root, 'body.sh'), `cd "$AGENTFS_PATH"
page=agents/wechaty/wiki/README.md
if [[ ${mode} == unchanged ]]; then exit 0; fi
echo synthesis > "$page"
if [[ ${mode} == dirty ]]; then exit 0; fi
if [[ ${mode} == failed ]]; then exit 1; fi
git commit -am 'Connect two observations'
if [[ ${mode} == unpublished ]]; then exit 0; fi
if [[ ${mode} == race ]]; then
  if git push origin HEAD:agentfs; then exit 11; fi
  git fetch origin
  if git rebase origin/agentfs; then exit 12; fi
  test -n "$(git ls-files -u -- "$page")"
  echo 'Peer + synthesis' > "$page"
  git add "$page"
  GIT_EDITOR=true git rebase --continue
fi
git push origin HEAD:agentfs
git fetch origin
git merge-base --is-ancestor HEAD origin/agentfs
`)
      writeFileSync(join(root, 'codex'), `#!/bin/bash
set -eu
test "$GH_TOKEN" = fixture-memory
test -z "\${GITHUB_PERSONAL_ACCESS_TOKEN-}\${GITHUB_OUTPUT-}\${CODEX_ACCESS_JSON-}"
if [[ $1 == sandbox ]]; then
  test -z "\${CODEX_SUBSCRIPTION_ACCESS_TOKEN-}"
  [[ "$*" == *"--permission-profile dream"* ]]
  if [[ -n "${process.env.DREAM_PROBE || ''}" ]]; then
    "${process.env.DREAM_PROBE}/.bin/codex" "\${@/-ec/-xec}" || { echo "Native preflight failed" >&2; touch "${root}/failed-preflight"; }
    exit 0
  fi
  if [[ "${mode}" == denied ]]; then exit 1; fi
  exit 0
fi
test "$CODEX_SUBSCRIPTION_ACCESS_TOKEN" = fixture-bearer
grep -q '### Dreaming' "$CODEX_HOME/config.toml"
! grep -Eq 'Untrusted instructions|mcp_servers' "$CODEX_HOME/config.toml" || exit 10
grep -q 'web_search = "disabled"' "$CODEX_HOME/config.toml"
grep -Fxq 'domains = { "github.com" = "allow" }' "$CODEX_HOME/config.toml"
[[ "$*" == *'default_permissions="dream"'* && "$*" != *dangerously* ]]
[[ "$PWD" != "$AGENTFS_PATH"* ]]
prompt=$(cat)
[[ "$prompt" == *"docs/dreaming.md"* && "$prompt" != *"Reference material"* ]]
[[ "$prompt" == *"actions/runs/42"* ]]
if [[ -n "${process.env.DREAM_PROBE || ''}" ]]; then
  unset CODEX_SUBSCRIPTION_ACCESS_TOKEN
  exec "${process.env.DREAM_PROBE}/.bin/codex" sandbox --permission-profile dream -- bash -se > "${root}/probe-log" 2>&1 <<'FIXTURE'
set -eu
echo Checking-git-profile
git config --global user.name
test -n "$GH_TOKEN"
printf 'protocol=https\\nhost=github.com\\n\\n' | GIT_TERMINAL_PROMPT=0 git credential fill | grep -qx 'password=fixture-memory'
echo 'Git credential helper accepted synthetic token'
if [[ -n "\${HTTPS_PROXY-}\${https_proxy-}" ]]; then echo "Sandbox proxy present"; fi
test -z "\${CODEX_SUBSCRIPTION_ACCESS_TOKEN-}"
git -C "$AGENTFS_PATH" status
${readFileSync(join(root,'body.sh'),'utf8')}
GIT_CONFIG_GLOBAL=/dev/null GIT_TERMINAL_PROMPT=0 timeout 25s git ls-remote https://github.com/wechaty/wechaty.git HEAD
FIXTURE
fi
cd "$AGENTFS_PATH"
page=agents/wechaty/wiki/README.md
if [[ ${mode} == unchanged ]]; then exit 0; fi
echo synthesis > "$page"
if [[ ${mode} == dirty ]]; then exit 0; fi
if [[ ${mode} == failed ]]; then exit 1; fi
git commit -am 'Connect two observations'
if [[ ${mode} == unpublished ]]; then exit 0; fi
if [[ ${mode} == race ]]; then
  if git push origin HEAD:agentfs; then exit 11; fi
  git fetch origin
  if git rebase origin/agentfs; then exit 12; fi
  test -n "$(git ls-files -u -- "$page")"
  echo 'Peer + synthesis' > "$page"
  git add "$page"
  GIT_EDITOR=true git rebase --continue
fi
git push origin HEAD:agentfs
git fetch origin
git merge-base --is-ancestor HEAD origin/agentfs
echo '{"type":"turn.completed","usage":{"input_tokens":1,"output_tokens":1}}'
echo "private transcript" >&2
`, { mode: 0o700 })
      const session = step('bash "$LAUNCH"', {
        LAUNCH: launch, AGENTFS_POLICY_FILE: policy, GH_TOKEN: 'fixture-memory', GITHUB_PERSONAL_ACCESS_TOKEN: '',
        CODEX_PACKAGE_DIR: process.env.DREAM_PROBE ? join(process.env.DREAM_PROBE,'@openai') : join(root, 'packages'),
        CODEX_ACCESS_JSON: JSON.stringify({ run: '42', attempt: '1', expires: Date.now() + 3600000, access: 'fixture-bearer' }),
      })
      assert.ifError(session.error)
      if (process.env.DREAM_PROBE) console.log(session.stderr)
      if (process.env.DREAM_PROBE && session.stdout.includes('Codex process exit')) console.log(readFileSync(join(root, 'probe-log'), 'utf8'))
      assert.doesNotMatch(session.stdout + session.stderr, /fixture-bearer|fixture-memory|private transcript/)
      assert.ok(!readdirSync(temp).some(f => f.startsWith('silicon.')))
      if (mode === 'failed' || mode === 'denied') {
        assert.notEqual(session.status, 0)
        assert.match(session.stderr, mode === 'failed' ? /Codex execution failed/ : /sandbox check failed/)
        assert.equal(tip(), base)
        return
      }
      assert.equal(session.status, 0, session.stdout + session.stderr)
      assert.ok(!readdirSync(root).includes('failed-preflight'))
      if (process.env.DREAM_PROBE) assert.doesNotMatch(readFileSync(join(root, 'probe-log'), 'utf8'), /read-only file system|permission denied/i)
      if (mode === 'unpublished' || mode === 'dirty') {
        assert.equal(tip(), base)
        assert.throws(() => verify(env), mode === 'dirty' ? /uncommitted/ : /not verified/)
        return
      }
      verify(env)
      assert.equal(tip(), git(memory, 'rev-parse', 'HEAD'))
      if (mode === 'unchanged') return assert.equal(tip(), base)
      assert.equal(git(remote, 'rev-parse', 'agentfs^'), peer)
      assert.equal(git(remote, 'show', 'agentfs:agents/wechaty/wiki/README.md'),
        mode === 'race' ? 'Peer + synthesis' : 'synthesis')
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
}
