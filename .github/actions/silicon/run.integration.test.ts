/** Exercise launcher process, credential handoff and cleanup through disposable executable tools. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

for (const failure of ['', 'agent', 'auth', 'quota', 'structured', 'timeout']) {
  test(`launcher ${failure || 'success'} preserves privacy and cleans temporary state`, { skip: process.platform === 'win32' && 'Bash launcher runs on Ubuntu' }, () => {
    const root = mkdtempSync(join(tmpdir(), 'silicon-test-'))
    const bin = join(root, 'bin'), temp = join(root, 'temp'), log = join(root, 'calls')
    mkdirSync(bin); mkdirSync(temp)
    const commands = {
      timeout: 'printf "timeout %s\\n" "$1" >> "$(dirname "$0")/../calls"; case "$1" in --kill-after=*) shift;; esac; shift; exec "$@"',
      gh: 'printf "gh\\n" >> "$(dirname "$0")/../calls"',
      agy: `root="$(dirname "$0")/.."
        test -z "\${GITHUB_ENV-}\${EXTRA_SECRET-}" || exit 13
        session="$HOME/.gemini/antigravity-cli/antigravity-oauth-token"
        test -f "$session" || exit 8
        ls -l "$session" | grep -q '^[-]rw-------' || exit 8
        jq -e '.token.refresh_token == "subscription-test-secret"' "$session" >/dev/null || exit 8
        test -z "\u0024{ANTIGRAVITY_AUTH_JSON+x}" || exit 9
        test -z "\u0024{APP_PRIVATE_KEY+x}" || exit 10
        test "$GH_TOKEN" = installation-test-token || exit 11
        test "$GITHUB_PERSONAL_ACCESS_TOKEN" = "$GH_TOKEN" || exit 12
        if [ "$1" = mcp ]; then exit 0; fi
        printf '%s\\n' "$@" > "$root/arguments"
        cat > "$root/prompt"
        # The CLI drops the end of long input, so the note must come first and name a complete copy.
        full="$(head -n 1 "$root/prompt" | grep -oE '/[^ ]+/prompt[.]md')" || exit 14
        tail -n +3 "$root/prompt" | cmp - "$full" || exit 15
        mkdir -p "$HOME/.gemini"; printf private > "$HOME/.gemini/private"
        echo '{"event":"step_update","step_update":{"step_type":"agent_response","text_delta":"Starting"}}'
        echo '{"event":"step_update","step_update":{"step_type":"thinking","text_delta":"sensitive-session-output"}}'
        echo '{"event":"step_update","step_update":{"step_type":"tool","state":"ERROR","tool_name":"run_command","tool_info":{"parameters":"sensitive-session-output"}}}'
        echo '{"event":"result","result":{"status":"SUCCESS","usage":"bad","denied_actions":true,"response":"Still visible"}}'
        echo '42'
        echo '{"event":"result","result":"malformed"}'
        printf '%s\\n' '{"event":"init","init":{"tools":["test"],"permission_mode":"always-proceed","secret":"sensitive-session-output"}}' '{"event":"result","result":{"status":"SUCCESS","duration_seconds":1,"num_turns":1,"denied_actions":[{"action":"sensitive-session-output"}],"response":"## Review\\n\\n- Done","extra":"sensitive-session-output"}}'
        case "$(cat "$root/failure")" in
          agent) echo '{"event":"message","text":"HTTP 429"}'; exit 7 ;;
          quota) echo 'HTTP 429 sensitive-session-output' >&2; exit 7 ;;
          structured) echo '{"event":"error","error":{"message":"HTTP 401 sensitive-session-output"}}'; exit 7 ;;
          timeout) exit 124 ;;
        esac`,
    }
    for (const [name, body] of Object.entries(commands)) writeFileSync(join(bin, name), '#!/bin/bash\n' + body + '\n', { mode: 0o755 })
    try {
      writeFileSync(join(root, 'failure'), failure)
      const policy = join(root, 'policy.md')
      // Linux caps one argument at 128 KiB, so an oversized prompt must arrive on stdin.
      writeFileSync(policy, 'Keep fixture evidence.\n' + 'x'.repeat(200_000))
      const result = spawnSync('bash', [fileURLToPath(new URL('./run.sh', import.meta.url))], {
        timeout: 20000, encoding: 'utf8', env: {
          PATH: `${bin}:/usr/bin:/bin`, USER: 'test', RUNNER_TEMP: temp,
          AGENTFS_POLICY_FILE: policy, ACTION_PATH: fileURLToPath(new URL('.', import.meta.url)), GITHUB_ENV: 'blocked',
          EXTRA_SECRET: 'blocked', APP_PRIVATE_KEY: 'blocked',
          GH_TOKEN: 'installation-test-token', GITHUB_PERSONAL_ACCESS_TOKEN: 'installation-test-token',
          ANTIGRAVITY_AUTH_JSON: failure === 'auth' ? '{}' : '{"token":{"refresh_token":"subscription-test-secret"},"auth_method":"test"}',
          AGENT_ROLE: 'AI Co-Founder', AGENT_NAME: 'Test agent', AGENT_MENTION: '@test', MODE: 'review', TARGET_URL: 'https://github.com/owner/repo/pull/1',
          REQUEST_URL: '', TASK: 'review $(false)', EXTRA_PROMPT: '', HEAD_SHA: 'head', BASE_SHA: 'base',
          MCP_IMAGE: 'ghcr.io/github/github-mcp-server:latest', GITHUB_REPOSITORY: 'owner/repo', GITHUB_RUN_ID: '123', GITHUB_RUN_ATTEMPT: '1', GITHUB_OUTPUT: join(root, 'outputs'),
          GITHUB_STEP_SUMMARY: join(root, 'summary'),
        },
      })
      assert.ifError(result.error)
      assert.equal(result.status, failure === 'timeout' ? 124 : failure === 'auth' ? 1 : failure ? 7 : 0)
      assert.deepEqual(readdirSync(temp), [])
      assert.doesNotMatch(result.stdout + result.stderr, /subscription-test-secret|sensitive-session-output|installation-test-token/)
      if (failure === 'auth') {
        assert.deepEqual(readdirSync(root).sort(), ['bin', 'failure', 'policy.md', 'temp'])
      } else {
        if (failure) {
          const hint = failure === 'structured' ? 'authentication' : failure === 'quota' ? 'usage-limit' : failure === 'timeout' ? 'timeout-or-kill' : 'unknown'
          assert.ok(result.stderr.includes('diagnostic hint: ' + hint))
        }
        assert.match(result.stdout, /Starting.*run_command.*ERROR[\s\S]*"denied_actions":1[\s\S]*## Review\n\n- Done/)
        assert.match(result.stdout, /Antigravity execution duration/)
        const args = readFileSync(join(root, 'arguments'), 'utf8')
        // A prompt flag would make the CLI ignore stdin.
        assert.equal(args, '--dangerously-skip-permissions\n--output-format\nstream-json\n')
        const prompt = readFileSync(join(root, 'prompt'), 'utf8')
        assert.ok(prompt.includes('x'.repeat(200_000)))
        assert.match(result.stdout, failure === 'agent' || failure === 'structured' ? /"native_events":8/ : /"native_events":7/)
        assert.match(result.stdout, /"result_events":3/)
        assert.match(result.stdout, /Still visible/)
        assert.match(result.stdout, /"tool_count":1/)
        assert.match(result.stdout, /"duration_seconds":1/)
        assert.match(prompt, /Keep fixture evidence\.[\s\S]*Identity:/)
        assert.match(prompt, /Role: AI Co-Founder/)
        assert.match(prompt, /Original HEAD: head/)
        assert.match(prompt, /https:\/\/github\.com\/owner\/repo\/actions\/runs\/123\/attempts\/1/)
        assert.match(prompt, /review \$\(false\)/)
        assert.match(readFileSync(log, 'utf8'), /timeout --kill-after=15s/)
      }
    } finally { rmSync(root, { recursive: true, force: true }) }
  })
}
