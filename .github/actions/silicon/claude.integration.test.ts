/** Exercise native Claude with disposable executables and the composite's real cleanup script. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { runInNewContext } from 'node:vm'
import { load } from 'js-yaml'

const path = fileURLToPath(new URL('.', import.meta.url))
const steps = load(readFileSync(join(path, 'action.yml'), 'utf8')).runs.steps

test('revoke the provider token after all agent and failure steps, including cancellation', async () => {
  const cleanup = steps.at(-1)
  assert.equal(cleanup.if, "always() && steps.claude-token.outputs.token != ''")
  assert.equal(cleanup.env.APP_TOKEN, '${{ steps.claude-token.outputs.token }}')
  const run = fetch => runInNewContext('(async () => {\n' + cleanup.with.script + '\n})()', {
    process: { env: { APP_TOKEN: 'fake' } }, fetch, AbortSignal, core: { info() {} },
  })
  await run(async (url, options) => {
    assert.equal(url, 'https://api.github.com/installation/token')
    assert.equal(options.headers.Authorization, 'Bearer fake')
    assert.equal(options.method, 'DELETE')
    assert.equal(options.redirect, 'error')
    return new Response(null, { status: 204 })
  })
  await assert.rejects(run(async () => new Response(null, { status: 403 })), /revocation failed/)
  await assert.rejects(run(async () => { throw Error('timeout') }), /revocation unconfirmed/)
})

test('failure notices use the same verified identity for credentials and attribution', () => {
  const notice = steps.find(step => step.env?.FAILURE_STAGE)
  const evaluate = (expression, outcome) => runInNewContext(expression.slice(3, -2).replaceAll('claude-token', 'external').replaceAll('app-token', 'local'), {
    github: { token: 'workflow' }, steps: {
      identity: { outcome, outputs: { slug: 'claude' } },
      local: { outputs: {} }, external: { outputs: outcome === 'skipped' ? {} : { token: 'app' } },
    },
  })
  for (const outcome of ['success', 'failure', 'skipped']) {
    assert.equal(evaluate(notice.with['github-token'], outcome), outcome === 'success' ? 'app' : 'workflow')
    assert.equal(evaluate(notice.env.APP_SLUG, outcome), outcome === 'success' ? 'claude' : 'github-actions')
  }
})

for (const scenario of ['ok', 'missing', 'denied', 'incomplete', 'empty', 'command', 'multiline', 'duplicate']) {
  test('Claude CLI ' + scenario, { skip: process.platform === 'win32' }, () => {
    const root = mkdtempSync(join(tmpdir(), 'silicon-claude-'))
    try {
      const bin = join(root, 'bin'), temp = join(root, 'tmp'), policy = join(root, 'policy.md')
      mkdirSync(bin); mkdirSync(temp)
      writeFileSync(policy, 'Policy fixture')
      writeFileSync(join(root, 'scenario'), scenario)
      writeFileSync(join(bin, 'gh'), '#!/bin/bash\n[[ -z ${CLAUDE_CODE_OAUTH_TOKEN:-} ]]\n', { mode: 0o755 })
      writeFileSync(join(bin, 'claude'), `#!/bin/bash
set -eu
root="$(dirname "$0")/.."
test "$CLAUDE_CODE_OAUTH_TOKEN" = private-subscription
test "$GH_TOKEN" = private-app
test "$GITHUB_PERSONAL_ACCESS_TOKEN" = private-app
test "$CLAUDE_CODE_DISABLE_BACKGROUND_TASKS" = 1
test -z "\${ACTIONS_ID_TOKEN_REQUEST_TOKEN:-}\${UNRELATED_SECRET:-}"
printf '%s\\n' "$@" > "$root/args"
while (( $# )); do
  if [[ "$1" == --mcp-config ]]; then cp "$2" "$root/config"; fi
  shift
done
cat > "$root/prompt"
case "$(cat "$root/scenario")" in
  denied) echo 'HTTP 401 private-error' >&2; exit 7 ;;
  incomplete) echo '{"type":"result","subtype":"error","is_error":true,"result":"private-text rate limit HTTP 429"}' ;;
  empty) exit 0 ;;
  command) echo '{"type":"result","subtype":"success","is_error":false,"result":"Public: ##[warning]private-text"}' ;;
  multiline) echo '{"type":"result","subtype":"success","is_error":false,"result":"Public: hello\\n::error::private-text"}' ;;
  duplicate) echo '{"type":"result"}'; echo '{"type":"result","subtype":"success","is_error":false}' ;;
  ok) echo '{"type":"assistant","message":"Public: private-text"}'
      echo '{"type":"result","subtype":"success","is_error":false,"num_turns":3,"result":"Public: Reviewed the change."}' ;;
esac
`, { mode: 0o755 })
      const result = spawnSync('bash', [join(path, 'run.sh')], { timeout: 20000, encoding: 'utf8', env: {
        PATH: bin + ':/usr/bin:/bin', RUNNER_TEMP: temp, ACTION_PATH: path, AGENTFS_POLICY_FILE: policy,
        GITHUB_REPOSITORY: 'owner/repo', GITHUB_RUN_ID: '13', GITHUB_RUN_ATTEMPT: '1',
        GITHUB_STEP_SUMMARY: join(root, 'summary'), GH_TOKEN: 'private-app', ENGINE: 'claude',
        AGENT_NAME: 'Claude', AGENT_MENTION: '@claude', AGENT_ROLE: 'Core Engineer', MCP_IMAGE: 'fixture',
        CLAUDE_CODE_OAUTH_TOKEN: scenario === 'missing' ? '' : 'private-subscription',
        UNRELATED_SECRET: 'blocked', ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'blocked', MODE: 'interaction',
        TARGET_URL: 'target', REQUEST_URL: 'request', REPLY_TO: 'DC_parent', HEAD_SHA: 'head', BASE_SHA: 'base',
        TASK: 'literal $(false)', EXTRA_PROMPT: '', GITHUB_EVENT_NAME: 'workflow_dispatch',
      } })
      assert.ifError(result.error)
      assert.equal(result.status, ['ok', 'command', 'multiline'].includes(scenario) ? 0 : scenario === 'denied' ? 7 : 1, result.stderr)
      assert.deepEqual(readdirSync(temp), [])
      assert.doesNotMatch(result.stdout + result.stderr, /private-/)
      if (scenario === 'denied') assert.match(result.stderr, /authentication/)
      if (scenario === 'incomplete') assert.match(result.stderr, /diagnostic hint: unknown/)
      assert.equal(result.stdout.includes('Public: '), scenario === 'ok')
      if (scenario !== 'ok') return
      assert.match(result.stdout, /^Public: Reviewed the change\.$/m)
      assert.match(result.stdout, /"num_turns":3/)
      const args = readFileSync(join(root, 'args'), 'utf8')
      assert.match(args, /--append-system-prompt-file\n/)
      assert.ok(args.includes(policy))
      assert.match(args, /--verbose\n--output-format\nstream-json/)
      assert.match(args, /--strict-mcp-config/)
      assert.match(args, /--dangerously-skip-permissions/)
      assert.doesNotMatch(args, /private-|--model|--effort|literal/)
      const config = readFileSync(join(root, 'config'), 'utf8')
      assert.doesNotMatch(config, /private-/)
      assert.ok(JSON.parse(config).mcpServers.github.args.includes('GITHUB_PERSONAL_ACCESS_TOKEN'))
      const prompt = readFileSync(join(root, 'prompt'), 'utf8')
      for (const part of ['Identity: Claude', 'Role: Core Engineer', 'Discussion replyToId: DC_parent',
        'literal $(false)', 'Original HEAD: head', 'actions/runs/13/attempts/1']) assert.ok(prompt.includes(part))
      assert.match(prompt, /^Trigger: workflow_dispatch$/m)
      assert.doesNotMatch(prompt, /silicon-owner|private-/)
    } finally { rmSync(root, { recursive: true, force: true }) }
  })
}
