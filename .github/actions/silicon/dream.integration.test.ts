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

const workflow = load(readFileSync(new URL('../../workflows/silicon-codex.yml', import.meta.url), 'utf8'))
const { steps } = workflow.jobs.dream
const launch = fileURLToPath(new URL('run.sh', import.meta.url))
const stage = steps.find(s => s.id === 'changes').run
const publish = steps.find(s => s.env?.GH_TOKEN).run

for (const mode of ['edit', 'unchanged', 'incomplete', 'empty', 'partial', 'outside', 'ignored', 'link', 'missing', 'mismatch', 'race']) {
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
      mkdirSync(join(root, 'deno-cache'))
      writeFileSync(join(root, 'deno'), '#!/bin/sh\nexit 1\n', { mode: 0o700 })
      writeFileSync(output, '')
      git(root, 'init', '--bare', remote)
      git(root, 'init', '-b', 'main', workspace)
      const repo = (...args: string[]) => git(workspace, ...args)
      repo('config', 'user.name', 'Fixture')
      repo('config', 'user.email', 'test@example.invalid')
      repo('remote', 'add', 'origin', remote)
      mkdirSync(join(workspace, 'docs'))
      writeFileSync(join(workspace, 'AGENTS.md'), '## AgentFS\nTrusted instructions.\n')
      writeFileSync(join(workspace, 'docs/dreaming.md'), 'Choose your evidence.\n## Measure outcomes\nHidden trial.\n')
      repo('add', '.')
      repo('commit', '-m', 'main')
      repo('push', 'origin', 'main')
      repo('checkout', '-b', 'seed')
      mkdirSync(join(workspace, 'agents/wechaty/wiki'), { recursive: true })
      for (const path of ['README.md', 'TODO.md', 'wiki/README.md']) writeFileSync(join(workspace, 'agents/wechaty', path), 'Original')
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
  if [[ -n "\${PROBE_CLI-}" ]]; then
    "$PROBE_CLI" "$@"
    # Check a second ancestor carrying a synthetic bearer and a second private marker.
    CODEX_SUBSCRIPTION_ACCESS_TOKEN=synthetic-marker sh -ec '
      unset CODEX_SUBSCRIPTION_ACCESS_TOKEN
      "$PROBE_CLI" sandbox --permission-profile dream -- sh -ec "$1" check "$$" "$CODEX_HOME" "$AGENTFS_PATH"
      :
    ' ancestor '
      test -z "\${CODEX_SUBSCRIPTION_ACCESS_TOKEN-}\${CODEX_ACCESS_JSON-}"
      test ! -r "/proc/$1/environ"
      test ! -r "$2/config.toml"
      touch "$3/agents/wechaty/probe"
      rm "$3/agents/wechaty/probe"
      if touch "$3/outside" 2>/dev/null; then exit 1; fi
    '
  fi
  exit 0
fi
test "$CODEX_SUBSCRIPTION_ACCESS_TOKEN" = fixture-bearer
grep -q 'Trusted instructions' "$CODEX_HOME/config.toml"
! grep -Eq 'Untrusted instructions|mcp_servers' "$CODEX_HOME/config.toml" || exit 10
grep -q 'web_search = "disabled"' "$CODEX_HOME/config.toml"
grep -A1 -Fx '[permissions.dream.network]' "$CODEX_HOME/config.toml" | grep -Fxq 'enabled = false'
grep -Fxq "\\"$AGENTFS_PATH/agents/wechaty\\" = \\"write\\"" "$CODEX_HOME/config.toml"
[[ "$*" == *'default_permissions="dream"'* && "$*" != *dangerously* ]]
[[ "$PWD" != "$AGENTFS_PATH"* ]]
prompt=$(cat)
[[ "$prompt" == *"Choose your evidence"* && "$prompt" != *"Hidden trial"* ]]
while [[ $1 != --output-last-message ]]; do shift; done
home="$AGENTFS_PATH/agents/wechaty"
decision=publish
case ${mode} in
  unchanged) decision=unchanged ;;
  outside) echo nope >> "$AGENTFS_PATH/AGENTS.md" ;;
  missing) rm "$home/TODO.md" ;;
  ignored) echo scratch > "$home/ignored.txt"; echo update >> "$home/README.md" ;;
  link) ln -s ../../AGENTS.md "$home/link" ;;
  *) echo synthesis > "$home/wiki/lesson.md" ;;
esac
case ${mode} in
  mismatch) decision=unchanged ;;
  incomplete) decision=incomplete ;;
  empty) echo '{"decision":"publish","reflection":"  "}' > "$2"; exit 0 ;;
  partial) exit 1 ;;
esac
echo '{"type":"turn.completed","usage":{"input_tokens":1,"output_tokens":1}}'
echo "private transcript" >&2
jq -n --arg decision "$decision" '{decision:$decision,reflection:"Checked. https://example.org at 01:24\\u202e\\n::error:: ##[warning]"}' > "$2"
jq -e --arg decision "$decision" '.decision == $decision and (.reflection | contains("\\n"))' "$2" >/dev/null
`, { mode: 0o700 })
      const session = step('bash "$LAUNCH"', {
        PROBE_CLI: process.env.PROBE_CLI ?? '', LAUNCH: launch, DENO_DIR: join(root, 'deno-cache'), AGENTFS_POLICY_FILE: policy, GH_TOKEN: 'fake', GITHUB_PERSONAL_ACCESS_TOKEN: 'fake',
        CODEX_PACKAGE_DIR: process.env.PROBE_PACKAGES ?? join(root, 'packages'),
        CODEX_ACCESS_JSON: JSON.stringify({ run: '42', attempt: '1', expires: Date.now() + 3600000, access: 'fixture-bearer' }),
      })
      assert.doesNotMatch(session.stdout + session.stderr, /fixture-bearer|private transcript|::error:: ##\[warning\]/)
      assert.ok(!readdirSync(temp).some(f => f.startsWith('silicon.')))
      if (['incomplete', 'empty', 'partial'].includes(mode)) {
        assert.equal(session.status, 1)
        assert.match(session.stdout, mode === 'partial' ? /Codex process exit 1/ : /Codex process exit 0/)
        assert.equal(readFileSync(output, 'utf8'), '')
        const reason = mode === 'partial' ? /execution failed/ : mode === 'empty' ? /Invalid dream reflection/ : /Incomplete dream/
        assert.match(session.stderr, reason)
        assert.equal(tip(), base)
        return
      }
      assert.equal(session.status, 0, session.stdout + session.stderr)
      assert.ok(session.stdout.includes('Wechaty reflection | Checked. https://example.org at 01:24'))
      assert.doesNotMatch(session.stdout, /::error::|##\[warning\]|\u202e/)
      const decision = readFileSync(output, 'utf8').trim().split('=')[1]
      const staged = step(stage, { BASE: base, DECISION: decision })
      assert.equal(tip(), base)
      if (['outside', 'ignored', 'link', 'missing', 'mismatch'].includes(mode)) {
        assert.notEqual(staged.status, 0)
        assert.equal(git(memory, 'rev-parse', 'HEAD'), base)
        return
      }
      assert.equal(staged.status, 0, staged.stderr)
      const commit = readFileSync(output, 'utf8').match(/^commit=([a-f0-9]+)$/m)?.[1]
      if (mode === 'unchanged') {
        assert.equal(commit, undefined)
        verify(env)
        return
      }
      assert.ok(commit)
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
