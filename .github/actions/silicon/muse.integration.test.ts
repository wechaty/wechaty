/** Exercise the shared launcher with fake providers and no network or live credentials. */
import { spawnSync } from 'node:child_process'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const action = fileURLToPath(new URL('.', import.meta.url))
const failures = {
  'agent-error': ['private-response', 'unknown'],
  timeout: ['private-response', 'timeout-or-kill'],
  h1: ['HTTP/1.1 401 private-response', 'authentication'],
  h2: ['HTTP/2 429 private-response', 'usage-limit'],
  h3: ['HTTP/3 403 private-response', 'access'],
  server: ['HTTP/1.1 503 private-response', 'transport'],
  longer: ['HTTP/2 4290 private-response', 'unknown'],
  quota: ['HTTP 429 private-response', 'usage-limit'],
  auth: ['invalid_grant private-response', 'authentication'],
  access: ['HTTP 403 private-response', 'access'],
  network: ['connection reset private-response', 'transport'],
}
for (const scenario of ['success', 'invalid', 'wrong-host', 'mcp-error', ...Object.keys(failures)]) {
  const failure = failures[scenario]
  const failureExit = scenario === 'timeout' ? 124 : 9
  test('Muse subscription launcher: ' + scenario, { skip: process.platform === 'win32' }, () => {
    const root = mkdtempSync(join(tmpdir(), 'muse-test-'))
    try {
      const temp = join(root, 'temp')
      mkdirSync(temp)
      const provider = {
        api_base_url: scenario === 'wrong-host' ? 'https://api.meta.ai.example.org' : 'https://api.meta.ai/v1',
        opaque_login: 'fake-subscription',
      }
      const commands = {
        gh: 'test "$GH_TOKEN" = fake-installation',
        muse: `set -eu
          cd "$(dirname "$0")"
          test -z "\${META_API_KEY-}\${MUSE_AUTH_JSON-}\${APP_PRIVATE_KEY-}\${GITHUB_ENV-}"
          test "$(stat -c %a "$HOME/.config/muse/auth.json")" = 600
          echo "$1" >> calls
          echo private-diagnostics >&2
          case "$1" in
            mcp)
              test "$GITHUB_PERSONAL_ACCESS_TOKEN" = fake-installation
              echo "$*" > mcp
              if [[ "${scenario}" = mcp-error ]]; then exit 7; fi ;;
            exec)
              test "$GH_TOKEN" = fake-installation
              echo "$*" > args
              cp "\${!#}" prompt
              echo '{"payload_type":"turn.input.user","payload":{"prompt":"private-response"}}'
              echo '{"payload_type":"run.output.delta","payload":{"text":"Starting"}}'
              echo '{"payload_type":"tool.result","payload":{"text":"private-response"}}'
              echo '{"payload_type":"run.output.delta","payload":{"text":"## Review\\n"}}'
              echo '{"payload_type":"run.output.delta","payload":{"text":"\\n- Done"}}'
              echo '{"payload_type":"run.terminal.completed","payload":{"text":"Final answer"}}'
              echo '{"payload_type":"run.usage","payload":{"calls":2,"models":[{"input_tokens":17,"output_tokens":3,"internal_id":997,"text":"private-response","detail":{"input_tokens":999}},{"input_tokens":null,"output_tokens":998}]}}'
              if [[ "${Boolean(failure)}" = true ]]; then echo "${failure?.[0]}" >&2; exit ${failureExit}; fi ;;
            *) exit 2 ;;
          esac`,
      }
      for (const [name, body] of Object.entries(commands)) writeFileSync(join(root, name), '#!/bin/bash\n' + body, { mode: 0o700 })
      const policy = join(root, 'policy.md')
      writeFileSync(policy, 'Keep fixture evidence.\n')
      const result = spawnSync('bash', [join(action, 'run.sh')], {
        timeout: 20000, encoding: 'utf8', env: {
          PATH: root + ':' + process.env.PATH, AGENTFS_POLICY_FILE: policy, ACTION_PATH: action, RUNNER_TEMP: temp, ENGINE: 'muse',
          META_API_KEY: 'fake-metered', GH_TOKEN: 'fake-installation', APP_PRIVATE_KEY: 'fake-private',
          MUSE_AUTH_JSON: scenario === 'invalid' ? '{invalid' : JSON.stringify({ providers: { meta: provider } }),
          GITHUB_ENV: 'blocked', GITHUB_REPOSITORY: 'wechaty/wechaty', GITHUB_RUN_ID: '42', GITHUB_STEP_SUMMARY: join(root, 'summary'),
          MCP_IMAGE: 'github-image', AGENT_ROLE: 'Specialist', AGENT_NAME: 'ShipFailˢⁱ ⚡', AGENT_MENTION: '@shipfail', MODE: 'review',
          TARGET_URL: 'target', REPLY_TO: 'DC_parent', REQUEST_URL: '', TASK: 'inspect $(false)', EXTRA_PROMPT: '', HEAD_SHA: 'head', BASE_SHA: 'base',
        },
      })
      assert.ifError(result.error)
      assert.deepEqual(readdirSync(temp), [])
      assert.doesNotMatch(result.stdout + result.stderr, /fake-|private-diagnostics|private-response/)
      const exit = failure ? failureExit : ({ success: 0, 'mcp-error': 7 }[scenario] ?? 1)
      assert.equal(result.status, exit, result.stdout + result.stderr)
      if (failure) assert.ok(result.stderr.includes('execution failed (exit ' + failureExit + ') diagnostic hint: ' + failure[1]))
      const read = (file: string) => readFileSync(join(root, file), 'utf8')
      if (['invalid', 'wrong-host'].includes(scenario)) {
        assert.match(result.stderr, /provider origin/)
        assert.ok(!readdirSync(root).includes('calls'))
      } else if (scenario === 'mcp-error') {
        assert.match(result.stderr, /MCP setup.*exit 7/)
        assert.equal(read('calls'), 'mcp\n')
      } else {
        assert.match(result.stdout, /Starting.*tool\.result[\s\S]*## Review\n\n- Done\nFinal answer/)
        assert.doesNotMatch(read('args'), /--no-session-log/)
        assert.ok(result.stdout.includes('"calls":2,"models":[{"input_tokens":17,"output_tokens":3}]'))
        assert.match(read('args'), /--json/)
        assert.match(result.stdout, /Muse execution duration \(seconds\) \d+/)
        assert.ok(result.stdout.includes('Muse process exit ' + exit))
        assert.equal(read('calls'), 'mcp\nexec\n')
        assert.match(read('args'), /--provider meta --contributor-mode on --yolo .*--max-model-steps 100 --prompt-file/)
        assert.equal(read('mcp'), 'mcp add github --user -e GITHUB_PERSONAL_ACCESS_TOKEN=${GITHUB_PERSONAL_ACCESS_TOKEN} -- docker run -i --rm -e GITHUB_PERSONAL_ACCESS_TOKEN -e GITHUB_TOOLSETS=all -e GITHUB_INSIDERS=true github-image\n')
        assert.match(read('prompt'), /Muse Contributor mode is on\. Use only public project material/)
        assert.match(read('prompt'), /Discussion replyToId: DC_parent\n/)
        assert.doesNotMatch(read('prompt'), /AI Co-Founder|COMMENT only/)
        assert.match(read('prompt'), /Keep fixture evidence\.[\s\S]*Identity:/)
        assert.match(read('prompt'), /Identity: ShipFailˢⁱ ⚡\nMention: @shipfail\nRole: Specialist[\s\S]*inspect \$\(false\)/)
      }
    } finally { rmSync(root, { recursive: true, force: true }) }
  })
}
