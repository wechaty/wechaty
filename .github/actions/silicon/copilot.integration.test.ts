/** Exercise the shared launcher's GitHub Copilot CLI branch offline with a fake copilot binary. */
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
  'nonzero-result-exit-zero': ['private-response', 'unknown', 0],
  'session-error-exit-zero': ['private-response', 'unknown', 0],
  'missing-result': ['private-response', 'unknown', 0],
  timeout: ['private-response', 'timeout-or-kill', 124],
  auth: ['HTTP/1.1 401 private-response', 'authentication', 9],
  quota: ['HTTP/2 429 private-response', 'usage-limit', 9],
  access: ['HTTP/3 403 private-response', 'access', 9],
  network: ['connection reset private-response', 'transport', 9],
}

for (const scenario of ['success', 'no-usage', 'conflicting-usage', ...Object.keys(failures)]) {
  const failure = failures[scenario]
  const rawExit = failure ? failure[2] : 0
  const expectedExit = failure ? (rawExit === 0 ? 1 : rawExit) : 0
  test('Copilot CLI launcher: ' + scenario, { skip: process.platform === 'win32' }, () => {
    const root = mkdtempSync(join(tmpdir(), 'copilot-test-'))
    try {
      const temp = join(root, 'temp')
      mkdirSync(temp)
      const resultLine = scenario === 'missing-result'
        ? ''
        : scenario === 'nonzero-result-exit-zero'
          ? `echo '{"type":"result","exitCode":1,"usage":{"premiumRequests":0,"totalApiDurationMs":14,"sessionDurationMs":134}}'`
          : `echo '{"type":"result","exitCode":0,"usage":{"premiumRequests":0,"totalApiDurationMs":14,"sessionDurationMs":134}}'`
      const usage = (sourceSessionId, inputTokens = 100) => JSON.stringify({
        type: 'session.usage_record',
        data: { usage: {
          accounting: { sourceSessionId, sequence: 1 },
          inputTokens, cacheReadTokens: 60, cacheWriteTokens: 20, outputTokens: 7,
        } },
      })
      const repeated = usage('private-response', scenario === 'conflicting-usage' ? 101 : 100)
      const commands = {
        gh: 'test "$GH_TOKEN" = fake-installation',
        copilot: `set -eu
          cd "$(dirname "$0")"
          test "$COPILOT_GITHUB_TOKEN" = fake-copilot-token
          test "$GH_TOKEN" = fake-installation
          test "$GITHUB_PERSONAL_ACCESS_TOKEN" = fake-installation
          test -z "\${MUSE_AUTH_JSON-}\${ANTIGRAVITY_AUTH_JSON-}\${CLAUDE_CODE_OAUTH_TOKEN-}\${CURSOR_API_KEY-}\${APP_PRIVATE_KEY-}\${GITHUB_ENV-}"
          test "$(stat -c %a "$HOME/.copilot/mcp-config.json")" = 600
          test "$(stat -c %a "$HOME/.copilot/config.json")" = 600
          cp "$HOME/.copilot/mcp-config.json" mcp-config.json
          cp "$HOME/.copilot/config.json" config.json
          printf '%s\\n' "$@" > args
          cat > prompt
          if [[ "${scenario}" != no-usage ]]; then
            dir="$HOME/.copilot/session-state/test"
            mkdir -p "$dir"
            printf '%s\\n' '${usage('private-response')}' '${repeated}' '${usage('other')}' > "$dir/events.jsonl"
          fi
          echo private-diagnostics >&2
          echo '{"type":"assistant.message","data":{"content":"Working","outputTokens":7}}'
          echo '{"type":"tool.execution_start","data":{"toolCallId":"tc_1","toolName":"bash","args":"private-response"}}'
          echo '{"type":"tool.execution_complete","data":{"toolCallId":"tc_1","output":"private-response"}}'
          ${scenario === 'session-error-exit-zero' ? `echo '{"type":"session.error","data":{"message":"private-response"}}'` : ''}
          ${resultLine}
          if [[ "${Boolean(failure)}" = true ]]; then echo "${failure?.[0]}" >&2; exit ${rawExit}; fi`,
      }
      for (const [name, body] of Object.entries(commands)) {
        writeFileSync(join(root, name), '#!/bin/bash\n' + body, { mode: 0o700 })
      }
      const policy = join(root, 'policy.md')
      writeFileSync(policy, 'Keep fixture evidence.\n' + 'x'.repeat(200_000) + '\n')
      writeFileSync(join(temp, 'silicon-task'), 'inspect $(false)')
      const result = spawnSync('bash', [join(action, 'run.sh')], {
        timeout: 20000,
        encoding: 'utf8',
        env: {
          PATH: root + ':' + process.env.PATH,
          AGENTFS_POLICY_FILE: policy,
          ACTION_PATH: action,
          RUNNER_TEMP: temp,
          ENGINE: 'copilot',
          COPILOT_GITHUB_TOKEN: 'fake-copilot-token',
          GH_TOKEN: 'fake-installation',
          APP_PRIVATE_KEY: 'fake-private',
          MUSE_AUTH_JSON: 'fake-muse',
          ANTIGRAVITY_AUTH_JSON: 'fake-antigravity',
          CLAUDE_CODE_OAUTH_TOKEN: 'fake-claude',
          CURSOR_API_KEY: 'fake-cursor',
          GITHUB_ENV: 'blocked',
          GITHUB_REPOSITORY: 'wechaty/wechaty',
          GITHUB_RUN_ID: '42',
          GITHUB_STEP_SUMMARY: join(root, 'summary'),
          MCP_IMAGE: 'github-image',
          AGENT_ROLE: 'Hacker',
          AGENT_NAME: 'Chatie 🐙', REGISTERED_NAME: 'Chatie',
          AGENT_EMAIL: '59370523+chatie[bot]@users.noreply.github.com',
          AGENT_MENTION: '@chatie',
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
      const mcp = JSON.parse(readFileSync(join(root, 'mcp-config.json'), 'utf8'))
      assert.deepEqual(mcp, {
        mcpServers: {
          github: {
            type: 'stdio',
            command: 'docker',
            args: ['run', '-i', '--rm', '-e', 'GITHUB_PERSONAL_ACCESS_TOKEN', '-e', 'GITHUB_TOOLSETS=all', '-e', 'GITHUB_INSIDERS=true', 'github-image'],
            env: { GITHUB_PERSONAL_ACCESS_TOKEN: '${GH_TOKEN}' },
            tools: ['*'],
          },
        },
      })
      const config = JSON.parse(readFileSync(join(root, 'config.json'), 'utf8'))
      assert.deepEqual(config, { trustedFolders: [process.cwd()] })
      const args = readFileSync(join(root, 'args'), 'utf8')
      assert.equal(args, '--allow-all\n--no-ask-user\n--disable-builtin-mcps\n--output-format\njson\n-s\n')
      const prompt = readFileSync(join(root, 'prompt'), 'utf8')
      assert.match(prompt, /Name: Chatie 🐙\nMention: @chatie\nRole: Hacker[\s\S]*inspect \$\(false\)[\s\S]*events\.jsonl/)
      assert.match(result.stdout, /Working/)
      assert.match(result.stdout, /"type":"tool\.execution_start","tool":"bash","toolCallId":"tc_1"/)
      assert.match(result.stdout, /"type":"tool\.execution_complete","toolCallId":"tc_1"/)
      if (scenario === 'success') {
        assert.match(result.stdout, /"exitCode":0,"usage":\{"premiumRequests":0,"totalApiDurationMs":14,"sessionDurationMs":134\}/)
      }
      if (scenario === 'no-usage' || scenario === 'conflicting-usage') {
        assert.match(result.stdout, /Copilot token counts unavailable/)
        assert.doesNotMatch(result.stdout, /copilotRecordedCalls/)
      } else {
        assert.match(result.stdout, /"copilotRecordedCalls":2,"inputTokens":200,"outputTokens":14/)
      }
      assert.match(result.stdout, /Copilot execution duration \(seconds\) \d+/)
      assert.ok(result.stdout.includes('Copilot process exit ' + rawExit))
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
}
