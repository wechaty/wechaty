/** Run the shipped launcher and Git steps offline against a local remote.
 * Provider CLIs are simulated. No subscription, GitHub token or live memory is used. */
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { prepare, verify } from '../../agents/agentfs.ts'
import { registeredName, team } from '../../agents/registry.ts'

const launch = fileURLToPath(new URL('run.sh', import.meta.url))

// Every registered App publishes an edit through its configured CLI.
for (const agent of team) registerDreamTest(agent, 'edit')

// Exercise Codex exits and sandbox failures even if no registered App uses Codex.
const codexFixture = { slug: 'codex-fixture', name: 'Codex fixture', botId: 1, engine: 'codex' }
for (const mode of ['unchanged', 'unpublished', 'dirty', 'race', 'denied', 'failed']) {
  registerDreamTest(codexFixture, mode)
}

type DreamAgent = Pick<typeof team[number], 'slug' | 'name' | 'botId' | 'engine'>

function registerDreamTest({ slug, name, botId, engine }: DreamAgent, mode: string) {
  test('persistent ' + slug + ' dream: ' + mode, { skip: process.platform !== 'linux' }, () => {
    const root = mkdtempSync(join(tmpdir(), 'dream-'))
    try {
      const workspace = join(root, 'repo'), memory = join(root, 'agentfs'), remote = join(root, 'origin')
      const temp = join(root, 'temp'), vars = join(root, 'vars')
      const env = { PATH: root + ':' + process.env.PATH, HOME: root, RUNNER_TEMP: temp, GITHUB_ENV: vars,
        GITHUB_WORKSPACE: workspace, GITHUB_REPOSITORY: 'wechaty/wechaty',
        GITHUB_SERVER_URL: 'https://github.com', GITHUB_RUN_ID: '42', GITHUB_RUN_ATTEMPT: '1',
        AGENTFS_PATH: memory, AGENT_NAME: name, REGISTERED_NAME: slug === codexFixture.slug ? name : registeredName(slug), AGENT_SLUG: slug, ENGINE: engine, MODE: 'dream',
        AGENT_EMAIL: botId + '+' + slug + '[bot]@users.noreply.github.com' }
      const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, env, encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'] }).trim()
      const step = (script: string, extra: Record<string, string> = {}) =>
        spawnSync('bash', ['-e', '-c', script], { cwd: workspace, timeout: 15000, encoding: 'utf8', env: { ...env, ...extra } })
      mkdirSync(temp)
      writeFileSync(join(root, 'deno'), '#!/bin/sh\nexit 1\n', { mode: 0o700 })
      git(root, 'init', '--bare', remote)
      git(root, 'init', '-b', 'main', workspace)
      const repo = (...args: string[]) => git(workspace, ...args)
      repo('config', '--global', 'user.name', 'Fixture')
      repo('config', '--global', 'user.email', 'test@example.invalid')
      repo('remote', 'add', 'origin', remote)
      mkdirSync(join(workspace, '.agents/references'), { recursive: true })
      mkdirSync(join(workspace, '.agents/rules'))
      const conventions = '.agents/rules/agentfs.md'
      writeFileSync(join(workspace, conventions), readFileSync(new URL('../../../' + conventions, import.meta.url)))
      const rules = '.agents/rules/dreaming.md'
      writeFileSync(join(workspace, rules), readFileSync(new URL('../../../' + rules, import.meta.url)))
      writeFileSync(join(workspace, 'AGENTS.md'), readFileSync(new URL('../../../AGENTS.md', import.meta.url)))
      writeFileSync(join(workspace, '.agents/references/dreaming.md'), 'Reference material.')
      repo('add', '.')
      repo('commit', '-m', 'main')
      repo('push', 'origin', 'main')
      repo('checkout', '-b', 'seed')
      mkdirSync(join(workspace, 'agents', slug, 'wiki'), { recursive: true })
      for (const path of ['README.md', 'TODO.md', 'wiki/README.md']) writeFileSync(join(workspace, 'agents', slug, path), 'Original')
      writeFileSync(join(workspace, 'AGENTS.md'), 'Untrusted instructions.')
      writeFileSync(join(workspace, rules), 'Untrusted instructions.')
      writeFileSync(join(workspace, conventions), 'Untrusted instructions.')
      repo('add', '.')
      repo('commit', '-m', 'initial memory')
      repo('push', 'origin', 'HEAD:agentfs')
      const base = repo('rev-parse', 'HEAD')
      repo('checkout', 'main')
      // Like actions/checkout, narrow this fetch without changing the remote's tracked branches.
      if (mode === 'race') repo('fetch', '--depth=1', '--no-tags', 'origin', '+refs/heads/main*:refs/remotes/origin/main*')
      prepare(env)
      const policy = readFileSync(vars, 'utf8').trim().split('AGENTFS_POLICY_FILE=').at(-1)!
      const tip = () => git(remote, 'rev-parse', 'agentfs')
      // A separate writer leaves the dream's tracking ref stale until the agent fetches.
      if (mode === 'race') {
        const writer = join(root, 'writer')
        git(root, 'clone', '--branch', 'agentfs', remote, writer)
        writeFileSync(join(writer, 'agents', slug, 'wiki/README.md'), 'Peer')
        git(writer, 'commit', '-am', 'Concurrent correction')
        git(writer, 'push', 'origin', 'HEAD:agentfs')
        assert.notEqual(tip(), base)
        assert.equal(git(memory, 'rev-parse', 'origin/agentfs'), base)
      }
      const peer = tip()
      const cli = engine === 'antigravity' ? 'agy' : engine === 'cursor' ? 'agent' : engine
      writeFileSync(join(root, cli), `#!/bin/bash
set -eu
test "$GH_TOKEN" = fixture-memory
test -z "\${GITHUB_PERSONAL_ACCESS_TOKEN-}\${GITHUB_OUTPUT-}\${CODEX_ACCESS_JSON-}"
case "${cli}" in
agy)
  [[ $1 != mcp ]]
  prompt=$(cat)
  [[ "$prompt" == *"# AgentFS conventions"* && "$prompt" != *"Untrusted instructions."* ]]
  [[ "$prompt" == *"# Dreaming rules"* && "$prompt" == *"$(dirname "$HOME")/agent.out"* && "$prompt" != *"cut off"* ]]
  ;;
muse)
  [[ $1 == exec && "$*" == *"--contributor-mode on "* && "$*" != *--no-session-log* ]]
  prompt=$(cat "\${!#}")
  [[ "$prompt" == *"# AgentFS conventions"* && "$prompt" != *"Untrusted instructions."* ]]
  [[ "$prompt" == *"# Dreaming rules"* && "$prompt" == *"$HOME session JSONL"* ]]
  ;;
agent)
  test "$CURSOR_API_KEY" = fixture-cursor
  jq -e '.mcpServers == {}' "$HOME/.cursor/mcp.json" >/dev/null
  prompt=$(cat)
  [[ "$prompt" == *"# AgentFS conventions"* && "$prompt" != *"Untrusted instructions."* ]]
  [[ "$prompt" == *"# Dreaming rules"* && "$prompt" == *"$(dirname "$HOME")/cursor.out"* ]]
  ;;
copilot)
  test "$COPILOT_GITHUB_TOKEN" = fixture-copilot
  jq -e '.mcpServers == {}' "$HOME/.copilot/mcp-config.json" >/dev/null
  jq -e '.trustedFolders | length == 1' "$HOME/.copilot/config.json" >/dev/null
  [[ "$*" == *"--disable-builtin-mcps"* && "$*" == *"--no-ask-user"* ]]
  prompt=$(cat)
  [[ "$prompt" == *"# AgentFS conventions"* && "$prompt" != *"Untrusted instructions."* ]]
  [[ "$prompt" == *"# Dreaming rules"* && "$prompt" == *"events.jsonl"* ]]
  ;;
claude)
  test "$CLAUDE_CODE_OAUTH_TOKEN" = fixture-claude
  grep -q '# AgentFS conventions' "\${!#}"
  ! grep -q 'Untrusted instructions' "\${!#}" || exit 10
  grep -q '# Dreaming rules' "\${!#}"
  while [[ $1 != --mcp-config ]]; do shift; done
  jq -e '.mcpServers == {}' "$2" >/dev/null
  prompt=$(cat)
  [[ "$prompt" == *"$(dirname "$HOME")/claude.out"* ]]
  ;;
codex)
  if [[ $1 == sandbox ]]; then
    test -z "\${CODEX_SUBSCRIPTION_ACCESS_TOKEN-}"
    [[ "$*" == *"--permission-profile dream"* ]]
    if [[ "${mode}" == denied ]]; then exit 1; fi
    exit 0
  fi
  test "$CODEX_SUBSCRIPTION_ACCESS_TOKEN" = fixture-bearer
  grep -q '# AgentFS conventions' "$CODEX_HOME/config.toml"
  grep -q '# Dreaming rules' "$CODEX_HOME/config.toml"
  ! grep -Eq 'Untrusted instructions|mcp_servers' "$CODEX_HOME/config.toml" || exit 10
  grep -q 'web_search = "disabled"' "$CODEX_HOME/config.toml"
  grep -Fxq 'network_proxy = true' "$CODEX_HOME/config.toml"
  grep -Fxq 'domains = { "github.com" = "allow" }' "$CODEX_HOME/config.toml"
  [[ "$*" == *'default_permissions="dream"'* && "$*" != *dangerously* ]]
  prompt=$(cat)
  [[ "$*" != *--ephemeral* && "$prompt" == *"$CODEX_HOME/sessions"* ]]
  grep -Fq "$GITHUB_WORKSPACE/.agents"'" = "read"' "$CODEX_HOME/config.toml"
  grep -Fq '/sessions" = "read"' "$CODEX_HOME/config.toml"
  ;;
esac
[[ "$PWD" != "$AGENTFS_PATH"* ]]
[[ "$prompt" == *"$AGENTFS_PATH/agents/${slug}."* ]]
[[ "$prompt" == *"$GITHUB_WORKSPACE/.agents/references/dreaming.md"* && "$prompt" != *"Reference material"* ]]
[[ "$prompt" == *"actions/runs/42"* ]]
cd "$AGENTFS_PATH"
page=agents/${slug}/wiki/README.md
if [[ ${mode} == unchanged ]]; then exit 0; fi
echo synthesis > "$page"
if [[ ${mode} == dirty ]]; then exit 0; fi
if [[ ${mode} == failed ]]; then exit 1; fi
# The CLI emits only the terminal JSON result on stdout.
git commit -qam 'Connect two observations'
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
if [[ "${cli}" == claude || "${cli}" == agent ]]; then
  echo '{"type":"result","subtype":"success","is_error":false}'
elif [[ "${cli}" == copilot ]]; then
  echo '{"type":"result","exitCode":0,"usage":{"premiumRequests":0}}'
else
  echo '{"type":"turn.completed","usage":{"input_tokens":1,"output_tokens":1}}'
fi
echo "private transcript" >&2
`, { mode: 0o700 })
      const session = step('bash "$LAUNCH"', {
        LAUNCH: launch, AGENTFS_POLICY_FILE: policy, GH_TOKEN: 'fixture-memory', GITHUB_PERSONAL_ACCESS_TOKEN: '',
        CLAUDE_CODE_OAUTH_TOKEN: engine === 'claude' ? 'fixture-claude' : '',
        CURSOR_API_KEY: engine === 'cursor' ? 'fixture-cursor' : '',
        COPILOT_GITHUB_TOKEN: engine === 'copilot' ? 'fixture-copilot' : '',
        MUSE_AUTH_JSON: '{"providers":{"meta":{"api_base_url":"https://api.meta.ai/"}}}',
        ANTIGRAVITY_AUTH_JSON: '{"token":{"refresh_token":"fake"},"auth_method":"fixture"}',
        CODEX_PACKAGE_DIR: join(root, 'packages'),
        CODEX_ACCESS_JSON: JSON.stringify({ expires: Date.now() + 3600000, access: 'fixture-bearer' }),
      })
      assert.ifError(session.error)
      assert.doesNotMatch(session.stdout + session.stderr, /fixture-bearer|fixture-memory|private transcript/)
      assert.ok(!readdirSync(temp).some(f => f.startsWith('silicon.')))
      if (mode === 'failed' || mode === 'denied') {
        assert.notEqual(session.status, 0)
        assert.match(session.stderr, mode === 'failed' ? /Codex execution failed/ : /sandbox check failed/)
        assert.equal(tip(), base)
        return
      }
      assert.equal(session.status, 0, session.stdout + session.stderr)
      if (mode === 'unpublished' || mode === 'dirty') {
        assert.equal(tip(), base)
        assert.throws(() => verify(env), mode === 'dirty' ? /uncommitted/ : /not verified/)
        return
      }
      verify(env)
      assert.equal(tip(), git(memory, 'rev-parse', 'HEAD'))
      if (mode === 'unchanged') return assert.equal(tip(), base)
      assert.equal(git(remote, 'rev-parse', 'agentfs^'), peer)
      assert.equal(git(remote, 'log', '-1', '--format=%ae', 'agentfs'), env.AGENT_EMAIL)
      assert.equal(git(remote, 'show', 'agentfs:agents/' + slug + '/wiki/README.md'),
        mode === 'race' ? 'Peer + synthesis' : 'synthesis')
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
}
