/** Exercise the Codex launcher branch with a fake CLI: no network, no live login, no metered fallback. */
import { spawnSync } from 'node:child_process'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const action = fileURLToPath(new URL('.', import.meta.url))
const login = JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: 'a.b.c', refresh_token: 'rt-private-old' } })
const failures = {
  'agent-error': ['private-response', 'unknown', 9],
  timeout: ['private-response', 'timeout-or-kill', 124],
  reused: ['refresh_token_reused private-response', 'authentication', 1],
  // A 429 inside ordinary transcript text (an issue Codex read) must not become a usage-limit hint.
  transcript: ['', 'unknown', 1],
  quota: ['HTTP 429 private-response', 'usage-limit', 1],
}

for (const scenario of ['success', 'invalid', 'api-key', ...Object.keys(failures)]) {
  const failure = failures[scenario]
  test('Codex subscription launcher: ' + scenario, { skip: process.platform === 'win32' }, () => {
    const root = mkdtempSync(join(tmpdir(), 'codex-test-'))
    try {
      const temp = join(root, 'temp')
      mkdirSync(temp)
      const codexHome = join(temp, 'silicon-codex')
      const commands = {
        gh: 'test "$GH_TOKEN" = fake-installation',
        codex: `set -eu
          cd "$(dirname "$0")"
          test -z "\${OPENAI_API_KEY-}\${CODEX_API_KEY-}\${CODEX_AUTH_JSON-}\${MUSE_AUTH_JSON-}\${APP_PRIVATE_KEY-}\${GITHUB_ENV-}"
          test "$CODEX_HOME" = "${codexHome}"
          test "$(stat -c %a "$CODEX_HOME")" = 700
          test "$(stat -c %a "$CODEX_HOME/auth.json")" = 600
          grep -q 'cli_auth_credentials_store = "file"' "$CODEX_HOME/config.toml"
          grep -q 'env_vars = \\["GITHUB_PERSONAL_ACCESS_TOKEN"\\]' "$CODEX_HOME/config.toml"
          test "$GITHUB_PERSONAL_ACCESS_TOKEN" = fake-installation
          echo "$*" > args
          cat > prompt
          # Simulate a refresh: Codex rewrites the login in place.
          printf '%s' '{"auth_mode":"chatgpt","tokens":{"refresh_token":"rt-private-new"}}' > "$CODEX_HOME/auth.json"
          echo '{"type":"thread.started","thread_id":"private-thread"}'
          echo '{"type":"item.completed","item":{"text":"private-response"}}'
          echo '{"type":"item.completed","item":{"text":"issue says HTTP 429 quota private-response"}}'
          echo '{"type":"turn.completed","usage":{"input_tokens":10,"cached_input_tokens":4,"output_tokens":3}}'
          echo private-diagnostics >&2
          if [[ "${Boolean(failure)}" = true ]]; then echo "${failure?.[0]}" >&2; exit ${failure?.[2]}; fi`,
      }
      for (const [name, body] of Object.entries(commands)) writeFileSync(join(root, name), '#!/bin/bash\n' + body, { mode: 0o700 })
      const auth = scenario === 'invalid' ? '{invalid' : scenario === 'api-key'
        ? JSON.stringify({ auth_mode: 'apikey', OPENAI_API_KEY: 'sk-private' }) : login
      const result = spawnSync('bash', [join(action, 'run.sh')], {
        timeout: 20000, encoding: 'utf8', env: {
          PATH: root + ':' + process.env.PATH, ACTION_PATH: action, RUNNER_TEMP: temp, ENGINE: 'codex',
          OPENAI_API_KEY: 'fake-metered', CODEX_API_KEY: 'fake-metered', MUSE_AUTH_JSON: 'other-login',
          GH_TOKEN: 'fake-installation', APP_PRIVATE_KEY: 'fake-private', CODEX_AUTH_JSON: auth, CODEX_HOME: codexHome,
          GITHUB_ENV: 'blocked', GITHUB_REPOSITORY: 'wechaty/wechaty', GITHUB_RUN_ID: '42', GITHUB_STEP_SUMMARY: join(root, 'summary'),
          MCP_IMAGE: 'github-image', AGENT_NAME: 'Wechatyˢⁱ ⚡', AGENT_MENTION: '@wechaty', MODE: 'interaction',
          TARGET_URL: 'target', REQUEST_URL: '', TASK: 'inspect $(false)', EXTRA_PROMPT: '', HEAD_SHA: 'head', BASE_SHA: 'base',
        },
      })
      assert.ifError(result.error)
      const output = result.stdout + result.stderr
      assert.doesNotMatch(output, /rt-private|sk-private|private-response|private-diagnostics|private-thread|fake-installation/)
      // The private prompt directory is gone; only CODEX_HOME remains for the write-back step.
      assert.deepEqual(readdirSync(temp), ['silicon-codex'])
      if (scenario === 'invalid' || scenario === 'api-key') {
        assert.equal(result.status, 1)
        assert.match(output, /must be ChatGPT-managed/)
        return
      }
      // A refresh survives the agent process, even when it fails.
      assert.match(readFileSync(join(codexHome, 'auth.json'), 'utf8'), /rt-private-new/)
      assert.equal(statSync(codexHome).mode & 0o777, 0o700)
      assert.match(result.stdout, /"turns_completed":1/)
      assert.match(result.stdout, /"input_tokens":10,"cached_input_tokens":4,"output_tokens":3/)
      const args = readFileSync(join(root, 'args'), 'utf8')
      assert.match(args, /^exec --dangerously-bypass-approvals-and-sandbox --ephemeral --json --color never -$/m)
      const prompt = readFileSync(join(root, 'prompt'), 'utf8')
      assert.match(prompt, /Identity: Wechatyˢⁱ ⚡/)
      assert.match(prompt, /Role: Specialist/)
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

test('Codex launcher refuses a pre-existing CODEX_HOME', { skip: process.platform === 'win32' }, () => {
  const root = mkdtempSync(join(tmpdir(), 'codex-test-'))
  try {
    const codexHome = join(root, 'silicon-codex')
    mkdirSync(codexHome)
    writeFileSync(join(codexHome, 'auth.json'), 'stale')
    const result = spawnSync('bash', [join(action, 'run.sh')], {
      timeout: 20000, encoding: 'utf8', env: {
        PATH: process.env.PATH, ACTION_PATH: action, RUNNER_TEMP: root, ENGINE: 'codex', CODEX_AUTH_JSON: login,
        CODEX_HOME: codexHome, AGENT_NAME: 'x', AGENT_MENTION: '@x', MODE: 'interaction', TARGET_URL: '', REQUEST_URL: '',
        TASK: '', EXTRA_PROMPT: '', HEAD_SHA: '', BASE_SHA: '',
      },
    })
    assert.notEqual(result.status, 0)
    assert.equal(readFileSync(join(codexHome, 'auth.json'), 'utf8'), 'stale')
  } finally { rmSync(root, { recursive: true, force: true }) }
})
