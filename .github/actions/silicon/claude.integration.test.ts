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

for (const variant of ['ok', 'chatie', 'missing', 'denied', 'incomplete', 'duplicate', 'empty']) {
  test('Claude CLI ' + variant, { skip: process.platform === 'win32' }, () => {
    const managed = variant === 'chatie'
    const scenario = managed ? 'ok' : variant
    const slug = managed ? 'chatie' : 'claude'
    const name = managed ? 'Chatieˢⁱ ⚡' : 'Claude'
    const email = (managed ? '59370523' : '209825114') + '+' + slug + '[bot]@users.noreply.github.com'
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
test "$(git config --global user.email)" = '${email}'
test "$GITHUB_PERSONAL_ACCESS_TOKEN" = private-app
test "$CLAUDE_CODE_DISABLE_BACKGROUND_TASKS" = 1
test -z "\${ACTIONS_ID_TOKEN_REQUEST_TOKEN:-}\${UNRELATED_SECRET:-}"
printf '%s\\n' "$@" > "$root/args"
while (( $# )); do
  if [[ "$1" == --mcp-config ]]; then cp "$2" "$root/config"; fi
  shift
done
cat > "$root/prompt"
echo 'stray private-warning'
echo '42'
case "$(cat "$root/scenario")" in
  denied) echo 'HTTP 401 private-error' >&2; exit 7 ;;
  duplicate) echo '{"type":"result"}'; echo '{"type":"result","subtype":"success","is_error":false}' ;;
  incomplete) echo '{"type":"result","subtype":"error","is_error":true,"result":"private-text rate limit HTTP 429"}' ;;
  empty) exit 0 ;;
  ok) echo '{"type":"assistant","parent_tool_use_id":null,"message":{"content":[{"type":"text","text":"Starting"},{"type":"thinking","thinking":"private-text"},{"type":"tool_use","name":"Bash","input":"private-text"}]}}'
      echo '{"type":"assistant","parent_tool_use_id":"tool-1","message":{"content":[{"type":"text","text":"private-text"}]}}'
      echo '{"type":"user","message":{"content":[{"type":"tool_result","content":"private-text","is_error":true}]}}'
      echo '{"type":"assistant","message":{"content":[{"type":"text","text":"Retrying"}]}}'
      echo '{"type":"result","subtype":"success","is_error":false,"result":"## Review\\n\\n::error::example\\n- Done"}' ;;
esac
`, { mode: 0o755 })
      writeFileSync(join(temp, 'silicon-task'), 'literal $(false)')
      const result = spawnSync('bash', [join(path, 'run.sh')], { timeout: 20000, encoding: 'utf8', env: {
        PATH: bin + ':/usr/bin:/bin', RUNNER_TEMP: temp, ACTION_PATH: path, AGENTFS_POLICY_FILE: policy,
        GITHUB_REPOSITORY: 'owner/repo', GITHUB_RUN_ID: '13', GITHUB_RUN_ATTEMPT: '1',
        GITHUB_STEP_SUMMARY: join(root, 'summary'), GH_TOKEN: 'private-app', ENGINE: 'claude',
        AGENT_NAME: managed ? 'Chatieˢⁱ ☀️' : 'Claude ☀️', REGISTERED_NAME: name, AGENT_SLUG: slug, AGENT_EMAIL: email, AGENT_MENTION: '@' + slug, AGENT_ROLE: 'Core Engineer', MCP_IMAGE: 'fixture',
        CLAUDE_CODE_OAUTH_TOKEN: scenario === 'missing' ? '' : 'private-subscription',
        UNRELATED_SECRET: 'blocked', ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'blocked', MODE: 'interaction',
        TARGET_URL: 'target', REQUEST_URL: 'request', REPLY_TO: 'DC_parent', HEAD_SHA: 'head', BASE_SHA: 'base',
        GITHUB_EVENT_NAME: 'workflow_dispatch',
      } })
      assert.ifError(result.error)
      assert.equal(result.status, scenario === 'ok' ? 0 : scenario === 'denied' ? 7 : 1, result.stderr)
      assert.deepEqual(readdirSync(temp), [])
      assert.doesNotMatch(result.stdout + result.stderr, /private-/)
      if (scenario === 'denied') assert.match(result.stderr, /authentication/)
      if (scenario === 'incomplete') assert.match(result.stderr, /diagnostic hint: unknown/)
      if (scenario !== 'ok') return
      assert.match(result.stdout, /^::stop-commands::([a-f0-9]+)\nStarting\n.*Bash.*\n.*"is_error":true.*\nRetrying\n## Review\n\n::error::example\n- Done[\s\S]*\n::\1::$/m)
      const args = readFileSync(join(root, 'args'), 'utf8')
      assert.match(args, /--verbose\n--output-format\nstream-json/)
      assert.match(args, /--append-system-prompt-file\n/)
      assert.ok(args.includes(policy))
      assert.match(args, /--strict-mcp-config/)
      assert.match(args, /--dangerously-skip-permissions/)
      assert.doesNotMatch(args, /private-|--model|--effort|literal/)
      const config = readFileSync(join(root, 'config'), 'utf8')
      assert.doesNotMatch(config, /private-/)
      assert.ok(JSON.parse(config).mcpServers.github.args.includes('GITHUB_PERSONAL_ACCESS_TOKEN'))
      const prompt = readFileSync(join(root, 'prompt'), 'utf8')
      for (const part of [managed ? 'Name: Chatieˢⁱ ☀️\n' : 'Name: Claude ☀️\n', 'Registered name: ' + name + '\n', 'Role: Core Engineer', 'Discussion replyToId: DC_parent',
        'literal $(false)', 'Original HEAD: head', 'actions/runs/13/attempts/1']) assert.ok(prompt.includes(part))
      assert.match(prompt, /^Trigger: workflow_dispatch$/m)
      assert.equal(prompt.includes('silicon-owner'), managed)
      assert.doesNotMatch(prompt, /private-/)
    } finally { rmSync(root, { recursive: true, force: true }) }
  })
}
