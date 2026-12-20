/** Run the shipped launcher and Git steps offline against a local remote.
 * The Codex CLI is simulated. No subscription, GitHub token or live memory is used. */
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { load } from 'js-yaml'
import { prepare, verify } from '../../agents/agentfs.ts'

const { steps } = load(readFileSync(new URL('./action.yml', import.meta.url), 'utf8')).runs
const launch = fileURLToPath(new URL('run.sh', import.meta.url))
const publish = steps.find(s => s.env?.COMMIT).run

for (const mode of ['edit', 'unchanged', 'denied', 'incomplete', 'blank', 'failed', 'assignment', 'outside', 'ignored', 'link', 'missing', 'race']) {
  test('persistent Wechaty dream: ' + mode, { skip: process.platform !== 'linux' }, () => {
    const root = mkdtempSync(join(tmpdir(), 'dream-'))
    try {
      const workspace = join(root, 'repo'), memory = join(root, 'agentfs'), remote = join(root, 'origin')
      const temp = join(root, 'temp'), output = join(root, 'output'), vars = join(root, 'vars')
      const env = { PATH: root + ':' + process.env.PATH, HOME: root, RUNNER_TEMP: temp, GITHUB_ENV: vars,
        GITHUB_OUTPUT: output, GITHUB_WORKSPACE: workspace, GITHUB_REPOSITORY: 'wechaty/wechaty',
        GITHUB_SERVER_URL: 'https://github.com', GITHUB_RUN_ID: '42', GITHUB_RUN_ATTEMPT: '1',
        AGENTFS_PATH: memory, AGENT_NAME: 'Wechaty', ENGINE: 'codex', MODE: 'dream' }
      const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, env, encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'] }).trim()
      const step = (script: string, extra: Record<string, string> = {}) =>
        spawnSync('bash', ['-e', '-c', script], { cwd: workspace, timeout: 15000, encoding: 'utf8', env: { ...env, ...extra } })
      mkdirSync(temp)
      writeFileSync(join(root, 'deno'), '#!/bin/sh\nexit 1\n', { mode: 0o700 })
      writeFileSync(output, '')
      git(root, 'init', '--bare', remote)
      git(root, 'init', '-b', 'main', workspace)
      const repo = (...args: string[]) => git(workspace, ...args)
      repo('config', 'user.name', 'Fixture')
      repo('config', 'user.email', 'test@example.invalid')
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
      mkdirSync(join(workspace, 'agents/wechaty/assignments'))
      writeFileSync(join(workspace, 'agents/wechaty/assignments/handoff.md'), 'In progress')
      writeFileSync(join(workspace, 'AGENTS.md'), 'Untrusted instructions.')
      writeFileSync(join(workspace, '.gitignore'), 'ignored.txt\n')
      repo('add', '.')
      repo('commit', '-m', 'initial memory')
      repo('push', 'origin', 'HEAD:agentfs')
      const base = repo('rev-parse', 'HEAD')
      repo('checkout', 'main')
      prepare(env)
      const policy = readFileSync(vars, 'utf8').trim().split('AGENTFS_POLICY_FILE=').at(-1)!
      const tip = () => git(remote, 'rev-parse', 'agentfs')
      writeFileSync(join(root, 'codex'), `#!/bin/bash
set -eu
test -z "\${GH_TOKEN-}\${GITHUB_PERSONAL_ACCESS_TOKEN-}\${GITHUB_OUTPUT-}\${CODEX_ACCESS_JSON-}"
if [[ $1 == sandbox ]]; then
  test -z "\${CODEX_SUBSCRIPTION_ACCESS_TOKEN-}"
  [[ "$*" == *"--permission-profile dream"* ]]
  if [[ "${mode}" == denied ]]; then exit 1; fi
  exit 0
fi
test "$CODEX_SUBSCRIPTION_ACCESS_TOKEN" = fixture-bearer
grep -q '### Dreaming' "$CODEX_HOME/config.toml"
! grep -Eq 'Untrusted instructions|mcp_servers' "$CODEX_HOME/config.toml" || exit 10
grep -q 'web_search = "disabled"' "$CODEX_HOME/config.toml"
grep -A1 -Fx '[permissions.dream.network]' "$CODEX_HOME/config.toml" | grep -Fxq 'enabled = false'
grep -Fxq "\\"$AGENTFS_PATH/agents/wechaty\\" = \\"write\\"" "$CODEX_HOME/config.toml"
[[ "$*" == *'default_permissions="dream"'* && "$*" != *dangerously* ]]
[[ "$PWD" != "$AGENTFS_PATH"* ]]
prompt=$(cat)
[[ "$prompt" == *"docs/dreaming.md"* && "$prompt" != *"Reference material"* ]]
[[ "$*" != *--output-schema* ]]
home="$AGENTFS_PATH/agents/wechaty"
case ${mode} in
  unchanged) exit 0 ;;
  outside) echo nope >> "$AGENTFS_PATH/AGENTS.md" ;;
  assignment) rm "$home/assignments/handoff.md" ;;
  missing) rm "$home/TODO.md" ;;
  ignored) echo scratch > "$home/ignored.txt" ;;
  link) ln -s ../../AGENTS.md "$home/link" ;;
esac
echo synthesis > "$home/wiki/lesson.md"
if [[ ${mode} == incomplete ]]; then exit 0; fi
echo 'Connect two observations' > COMMIT_EDITMSG
if [[ ${mode} == blank ]]; then echo '   ' > COMMIT_EDITMSG; fi
if [[ ${mode} == failed ]]; then exit 1; fi
echo '{"type":"turn.completed","usage":{"input_tokens":1,"output_tokens":1}}'
echo "private transcript" >&2
`, { mode: 0o700 })
      const session = step('bash "$LAUNCH"', {
        LAUNCH: launch, AGENTFS_POLICY_FILE: policy, GH_TOKEN: 'fake', GITHUB_PERSONAL_ACCESS_TOKEN: 'fake',
        CODEX_PACKAGE_DIR: join(root, 'packages'),
        CODEX_ACCESS_JSON: JSON.stringify({ run: '42', attempt: '1', expires: Date.now() + 3600000, access: 'fixture-bearer' }),
      })
      assert.ifError(session.error)
      assert.doesNotMatch(session.stdout + session.stderr, /fixture-bearer|private transcript/)
      assert.ok(!readdirSync(temp).some(f => f.startsWith('silicon.')))
      assert.equal(tip(), base)
      if (!['edit', 'unchanged', 'race'].includes(mode)) {
        assert.notEqual(session.status, 0)
        if (mode === 'denied') {
          assert.match(session.stderr, /Dream sandbox check failed/)
          assert.doesNotMatch(session.stdout, /Codex process exit/)
        } else assert.match(session.stdout, mode === 'failed' ? /Codex process exit 1/ : /Codex process exit 0/)
        assert.equal(readFileSync(output, 'utf8'), '')
        assert.equal(git(memory, 'rev-parse', 'HEAD'), base)
        return
      }
      assert.equal(session.status, 0, session.stdout + session.stderr)
      const commit = readFileSync(output, 'utf8').match(/^commit=([a-f0-9]+)$/m)?.[1]
      if (mode === 'unchanged') {
        assert.equal(commit, undefined)
        verify(env)
        return
      }
      assert.ok(commit)
      assert.equal(git(memory, 'show', '-s', '--format=%s', commit), 'Connect two observations')
      assert.equal(git(memory, 'diff', '--name-only', base, commit), 'agents/wechaty/wiki/lesson.md')
      assert.throws(() => verify(env), /not verified/)
      if (mode === 'race') {
        repo('checkout', 'seed')
        repo('commit', '--allow-empty', '-m', 'concurrent memory')
        repo('push', 'origin', 'HEAD:agentfs')
      }
      const pushed = step(publish, { COMMIT: commit, APP: 'wechaty' })
      if (mode === 'race') {
        assert.notEqual(pushed.status, 0)
        assert.equal(tip(), repo('rev-parse', 'HEAD'))
        return
      }
      assert.equal(pushed.status, 0, pushed.stderr)
      verify(env)
      assert.equal(tip(), commit)
      assert.equal(git(remote, 'show', 'agentfs:agents/wechaty/wiki/lesson.md'), 'synthesis')
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
}
