/** Exercise the shared launcher's Cursor CLI branch offline with a fake agent binary. */
import { spawnSync } from 'node:child_process'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const action = fileURLToPath(new URL('.', import.meta.url))
const failures = {
  'agent-error': ['private-response', 'unknown', 9],
  'error-result-exit-zero': ['private-response', 'unknown', 0],
  'error-subtype-result': ['private-response', 'unknown', 0],
  'error-result-nonzero': ['HTTP/1.1 401 private-response', 'authentication', 9],
  'missing-result': ['private-response', 'unknown', 0],
  timeout: ['private-response', 'timeout-or-kill', 124],
  auth: ['HTTP/1.1 401 private-response', 'authentication', 9],
  quota: ['HTTP/2 429 private-response', 'usage-limit', 9],
  access: ['HTTP/3 403 private-response', 'access', 9],
  network: ['connection reset private-response', 'transport', 9],
}

for (const scenario of ['success', ...Object.keys(failures)]) {
  const failure = failures[scenario]
  const rawExit = failure ? failure[2] : 0
  const expectedExit = failure ? (rawExit === 0 ? 1 : rawExit) : 0
  test('Cursor API key launcher: ' + scenario, { skip: process.platform === 'win32' }, () => {
    const root = mkdtempSync(join(tmpdir(), 'cursor-test-'))
    try {
      const temp = join(root, 'temp')
      mkdirSync(temp)
      const isErrorResult = scenario === 'error-result-exit-zero' || scenario === 'error-result-nonzero'
      const isErrorSubtype = scenario === 'error-subtype-result'
      const isMissingResult = scenario === 'missing-result'
      const resultLine = isMissingResult
        ? ''
        : isErrorSubtype
          ? `echo '{"type":"result","subtype":"error","result":"private-response ${failure[0]}"}'`
          : isErrorResult
            ? `echo '{"type":"result","is_error":true,"result":"private-response ${failure[0]}"}'`
            : `echo '{"type":"result","result":"Done","usage":{"input_tokens":12,"output_tokens":4}}'`
      const commands = {
        gh: 'test "$GH_TOKEN" = fake-installation',
        agent: `set -eu
          cd "$(dirname "$0")"
          test "$CURSOR_API_KEY" = fake-cursor-key
          test -z "\${MUSE_AUTH_JSON-}\${ANTIGRAVITY_AUTH_JSON-}\${CLAUDE_CODE_OAUTH_TOKEN-}\${APP_PRIVATE_KEY-}\${GITHUB_ENV-}"
          test "$(stat -c %a "$HOME/.cursor/mcp.json")" = 600
          cp "$HOME/.cursor/mcp.json" mcp.json
          printf '%s\\n' "$@" > args
          cat > prompt
          echo private-diagnostics >&2
          echo '{"type":"assistant","message":{"content":[{"type":"text","text":"Working"}]}}'
          echo '{"type":"tool_call","subtype":"started","call_id":"call_1","tool_call":{"hookAdditionalContexts":[],"startedAtMs":123,"readToolCall":{"args":{"path":"private-response"}}}}'
          echo '{"type":"tool_call","subtype":"completed","call_id":"call_1","tool_call":{"hookAdditionalContexts":[],"readToolCall":{"result":{"success":"private-response"}}}}'
          echo '{"type":"tool_call","subtype":"started","call_id":"call_2","tool_call":{"function":{"name":"private-response","arguments":"private-response"}}}'
          echo '{"type":"tool_call","tool_call":{"shellToolCall":{"args":{"command":"private-response"}}}}'
          ${resultLine}
          if [[ "${Boolean(failure)}" = true ]]; then echo "${failure?.[0]}" >&2; exit ${rawExit}; fi`,
      }
      for (const [name, body] of Object.entries(commands)) {
        writeFileSync(join(root, name), '#!/bin/bash\n' + body, { mode: 0o700 })
      }
      const policy = join(root, 'policy.md')
      // Linux caps one argument at 128 KiB, so an oversized prompt must arrive on stdin.
      writeFileSync(policy, 'Keep fixture evidence.\n' + 'x'.repeat(200_000))
      writeFileSync(join(temp, 'silicon-task'), 'inspect $(false)')
      const result = spawnSync('bash', [join(action, 'run.sh')], {
        timeout: 20000,
        encoding: 'utf8',
        env: {
          PATH: root + ':' + process.env.PATH,
          AGENTFS_POLICY_FILE: policy,
          ACTION_PATH: action,
          RUNNER_TEMP: temp,
          ENGINE: 'cursor',
          CURSOR_API_KEY: 'fake-cursor-key',
          GH_TOKEN: 'fake-installation',
          APP_PRIVATE_KEY: 'fake-private',
          MUSE_AUTH_JSON: 'fake-muse',
          ANTIGRAVITY_AUTH_JSON: 'fake-antigravity',
          CLAUDE_CODE_OAUTH_TOKEN: 'fake-claude',
          GITHUB_ENV: 'blocked',
          GITHUB_REPOSITORY: 'wechaty/wechaty',
          GITHUB_RUN_ID: '42',
          GITHUB_STEP_SUMMARY: join(root, 'summary'),
          MCP_IMAGE: 'github-image',
          AGENT_ROLE: 'Investor',
          AGENT_NAME: 'PreAngelˢⁱ 🪐', REGISTERED_NAME: 'PreAngelˢⁱ ⚡',
          AGENT_EMAIL: '59471996+preangel[bot]@users.noreply.github.com',
          AGENT_MENTION: '@preangel',
          MODE: 'review',
          TARGET_URL: 'target',
          REQUEST_URL: '',
          HEAD_SHA: 'head',
          BASE_SHA: 'base',
        },
      })
      assert.ifError(result.error)
      assert.deepEqual(readdirSync(temp), [])
      assert.doesNotMatch(result.stdout + result.stderr, /fake-|private-diagnostics|private-response/)
      assert.equal(result.status, expectedExit, result.stdout + result.stderr)
      if (failure) {
        assert.ok(result.stderr.includes('execution failed (exit ' + expectedExit + ') diagnostic hint: ' + failure[1]))
      }
      const mcp = JSON.parse(readFileSync(join(root, 'mcp.json'), 'utf8'))
      assert.deepEqual(mcp, {
        mcpServers: {
          github: {
            command: 'docker',
            args: ['run', '-i', '--rm', '-e', 'GITHUB_PERSONAL_ACCESS_TOKEN', '-e', 'GITHUB_TOOLSETS=all', '-e', 'GITHUB_INSIDERS=true', 'github-image'],
            env: { GITHUB_PERSONAL_ACCESS_TOKEN: '${env:GITHUB_PERSONAL_ACCESS_TOKEN}' },
          },
        },
      })
      const args = readFileSync(join(root, 'args'), 'utf8')
      // Any extra argument would replace stdin as the prompt.
      assert.equal(args, '-p\n--trust\n--force\n--approve-mcps\n--output-format\nstream-json\n')
      const prompt = readFileSync(join(root, 'prompt'), 'utf8')
      assert.ok(prompt.includes('x'.repeat(200_000)))
      assert.match(prompt, /Name: PreAngelˢⁱ 🪐\nMention: @preangel\nRole: Investor[\s\S]*inspect \$\(false\)/)
      assert.match(result.stdout, /Working/)
      assert.match(result.stdout, /"type":"tool_call","subtype":"started","call_id":"call_1","tool":"readToolCall"/)
      assert.match(result.stdout, /"type":"tool_call","subtype":"completed","call_id":"call_1","tool":"readToolCall"/)
      assert.match(result.stdout, /"type":"tool_call","subtype":"started","call_id":"call_2","tool":"function"/)
      assert.match(result.stdout, /"type":"tool_call","tool":"shellToolCall"/)
      if (scenario === 'success') {
        assert.match(result.stdout, /Done/)
        assert.match(result.stdout, /"input_tokens":12,"output_tokens":4/)
      }
      assert.match(result.stdout, /Cursor execution duration \(seconds\) \d+/)
      assert.ok(result.stdout.includes('Cursor process exit ' + rawExit))
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
}
