/** Exercise the Codex launcher branch with a fake CLI: no network, no live login, no metered fallback. */
import { spawnSync } from 'node:child_process'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const action = fileURLToPath(new URL('.', import.meta.url))
const login = { access: 'fixture-bearer', expires: Date.now() + 3600000 }
const failures = {
  'agent-error': ['private-response', 'unknown', 9],
  timeout: ['private-response', 'timeout-or-kill', 124],
  reused: ['refresh_token_reused private-response', 'authentication', 1],
  // A 429 inside ordinary transcript text (an issue Codex read) must not become a usage-limit hint.
  transcript: ['', 'unknown', 1],
  quota: ['HTTP 429 private-response', 'usage-limit', 1],
}

for (const scenario of ['success', 'long-task', 'short', 'too-short', 'invalid', 'api-key', 'expired', 'legacy-run', 'legacy-attempt', ...Object.keys(failures)]) {
  const failure = failures[scenario]
  test('Codex subscription launcher: ' + scenario, { skip: process.platform === 'win32' }, () => {
    const root = mkdtempSync(join(tmpdir(), 'codex-test-'))
    try {
      const temp = join(root, 'temp')
      mkdirSync(temp)
      const commands = {
        gh: 'test "$GH_TOKEN" = fake-installation',
        codex: `set -eu
          cd "$(dirname "$0")"
          [[ "$(git var GIT_AUTHOR_IDENT)" == 'Wechatyˢⁱ 🌀 <1+fixture[bot]@users.noreply.github.com> '* ]]
          test -z "\${OPENAI_API_KEY-}\${CODEX_API_KEY-}\${CODEX_ACCESS_TOKEN-}\${CODEX_ACCESS_JSON-}\${MUSE_AUTH_JSON-}\${APP_PRIVATE_KEY-}\${GITHUB_ENV-}"
          test "$CODEX_SUBSCRIPTION_ACCESS_TOKEN" = fixture-bearer
          test "$GH_TOKEN" = fake-installation
          grep -A1 -Fx '[shell_environment_policy]' "$CODEX_HOME/config.toml" | grep -Fxq 'exclude = ["CODEX_SUBSCRIPTION_ACCESS_TOKEN"]'
          test ! -e "$CODEX_HOME/auth.json"
          grep -q 'env_key = "CODEX_SUBSCRIPTION_ACCESS_TOKEN"' "$CODEX_HOME/config.toml"
          grep -Fq 'developer_instructions = "Keep fixture evidence.\\n"' "$CODEX_HOME/config.toml"
          grep -q 'model_provider = "subscription"' "$CODEX_HOME/config.toml"
          if grep -Eq '^(model|(model|plan_mode)_reasoning_effort) *=' "$CODEX_HOME/config.toml"; then exit 1; fi
          grep -q 'apps = false' "$CODEX_HOME/config.toml"
          grep -q 'env_vars = \\["GITHUB_PERSONAL_ACCESS_TOKEN"\\]' "$CODEX_HOME/config.toml"
          test "$GITHUB_PERSONAL_ACCESS_TOKEN" = fake-installation
          echo "$*" > args
          cat > prompt
          echo '{"type":"thread.started","thread_id":"private-thread"}'
          echo '{"type":"item.completed","item":{"text":"private-response"}}'
          echo '{"type":"item.completed","item":{"text":"issue says HTTP 429 quota private-response"}}'
          echo '{"type":"item.completed","item":{"type":"agent_message","text":"Starting"}}'
          echo '{"type":"item.completed","item":{"type":"command_execution","command":"private-response","status":"failed","exit_code":1}}'
          echo '{"type":"item.completed","item":{"type":"reasoning","text":"private-response"}}'
          echo '{"type":"item.completed","item":{"type":"agent_message","text":"Retrying"}}'
          echo '{"type":"item.completed","item":{"type":"command_execution","aggregated_output":"private-response","status":"completed","exit_code":0}}'
          echo '{"type":"item.completed","item":{"type":"agent_message","text":"## Review\\n\\n- Done"}}'
          echo '{"type":"turn.completed","usage":{"input_tokens":10,"cached_input_tokens":4,"output_tokens":3}}'
          echo private-diagnostics >&2
          if [[ "${Boolean(failure)}" = true ]]; then echo "${failure?.[0]}" >&2; exit ${failure?.[2]}; fi`,
      }
      for (const [name, body] of Object.entries(commands)) writeFileSync(join(root, name), '#!/bin/bash\n' + body, { mode: 0o700 })
      writeFileSync(join(temp, 'silicon-task'), '界'.repeat(scenario === 'long-task' ? 45000 : 0) + 'inspect $(false)')
      const auth = scenario === 'invalid' ? '{invalid' : scenario === 'api-key'
        ? JSON.stringify({ auth_mode: 'apikey', OPENAI_API_KEY: 'sk-private' }) : JSON.stringify({ ...login,
          ...scenario === 'short' && { expires: Date.now() + 120000 },
          ...scenario === 'too-short' && { expires: Date.now() + 45000 },
          ...scenario === 'expired' && { expires: 1 },
          ...scenario === 'legacy-run' && { run: '42' },
          ...scenario === 'legacy-attempt' && { attempt: '1' },
        })
      const policy = join(root, 'policy.md')
      writeFileSync(policy, 'Keep fixture evidence.\n')
      const result = spawnSync('bash', [join(action, 'run.sh')], {
        timeout: 20000, encoding: 'utf8', env: {
          PATH: root + ':' + process.env.PATH, AGENTFS_POLICY_FILE: policy, ACTION_PATH: action, RUNNER_TEMP: temp, ENGINE: 'codex',
          OPENAI_API_KEY: 'fake-metered', CODEX_API_KEY: 'fake-metered', CODEX_ACCESS_TOKEN: 'fake-login', MUSE_AUTH_JSON: 'other-login',
          GH_TOKEN: 'fake-installation', APP_PRIVATE_KEY: 'fake-private', CODEX_ACCESS_JSON: auth, GITHUB_RUN_ATTEMPT: '1',
          GITHUB_ENV: 'blocked', GITHUB_REPOSITORY: 'wechaty/wechaty', GITHUB_RUN_ID: '42', GITHUB_STEP_SUMMARY: join(root, 'summary'),
          MCP_IMAGE: 'github-image', AGENT_ROLE: 'Core Engineer', AGENT_EMAIL: '1+fixture[bot]@users.noreply.github.com', AGENT_NAME: 'Wechatyˢⁱ 🌀', AGENT_MENTION: '@wechaty', MODE: 'interaction',
          GITHUB_EVENT_NAME: 'issue_comment', TARGET_URL: 'target', REQUEST_URL: '', HEAD_SHA: 'head', BASE_SHA: 'base',
        },
      })
      assert.ifError(result.error)
      const output = result.stdout + result.stderr
      assert.doesNotMatch(output, /fixture-bearer|rt-private|sk-private|private-response|private-diagnostics|private-thread|fake-installation/)
      assert.deepEqual(readdirSync(temp), [])
      if (!failure && !['success', 'long-task', 'short'].includes(scenario)) {
        assert.equal(result.status, 1)
        assert.match(output, /Invalid or expired/)
        return
      }
      assert.match(result.stdout, /Starting[\s\S]*"exit_code":1[\s\S]*Retrying[\s\S]*"exit_code":0[\s\S]*## Review\n\n- Done/)
      assert.match(result.stdout, /"turns_completed":1/)
      assert.match(result.stdout, /"input_tokens":10,"cached_input_tokens":4,"output_tokens":3/)
      const args = readFileSync(join(root, 'args'), 'utf8')
      assert.match(args, /^exec --dangerously-bypass-approvals-and-sandbox --json --color never -$/m)
      const prompt = readFileSync(join(root, 'prompt'), 'utf8')
      const timing = result.stdout.match(/(\d+)s token lifetime remaining, (\d+)s execution budget/)
      assert.ok(timing)
      const budget = Number(timing[2])
      assert.equal(budget, scenario === 'short' ? Number(timing[1]) - 30 : 2400)
      assert.ok(prompt.includes(`Execution budget: ${budget}s from launch.`))
      assert.match(prompt, /Finish and publish before .* UTC\./)
      assert.ok(prompt.includes('$AGENTFS_PATH/wiki/team-preferences.md'))
      assert.match(prompt, /Name: Wechatyˢⁱ 🌀\nMention:/)
      assert.doesNotMatch(prompt, /Registered name:/)
      assert.match(prompt, /Use Name as supplied for introductions, signatures, canonical credits and Git authorship/)
      assert.doesNotMatch(prompt, /Sign communications as Identity/)
      assert.doesNotMatch(prompt, /Discussion replyToId:/)
      assert.match(prompt, /Role: Core Engineer/)
      assert.match(prompt, /^Trigger: issue_comment$/m)
      if (scenario === 'long-task') assert.ok(prompt.includes('界'.repeat(45000)))
      assert.match(prompt, /inspect \$\(false\)/)
      if (failure) {
        assert.equal(result.status, failure[2])
        assert.match(result.stderr, new RegExp('diagnostic hint: ' + failure[1] + '$', 'm'))
      } else {
        assert.equal(result.status, 0)
        assert.match(readFileSync(join(root, 'summary'), 'utf8'), /Verify native GitHub publication/)
      }
    } finally { rmSync(root, { recursive: true, force: true }) }
  })
}
