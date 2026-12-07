/** Exercise launcher process, credential handoff and cleanup through disposable executable tools. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

for (const failure of ['', 'agent', 'auth', 'readiness', 'probe-cleanup']) {
  test(`launcher ${failure || 'success'} preserves privacy and cleans temporary state`, { skip: process.platform === 'win32' && 'Bash launcher runs on Ubuntu' }, () => {
    const root = mkdtempSync(join(tmpdir(), 'silicon-test-'))
    const bin = join(root, 'bin'), temp = join(root, 'temp'), log = join(root, 'calls')
    mkdirSync(bin); mkdirSync(temp)
    const commands = {
      timeout: 'printf "timeout %s\\n" "$1" >> "$CALLS"; case "$1" in --kill-after=*) shift;; esac; shift; exec "$@"',
      'dbus-launch': ':',
      'gnome-keyring-daemon': 'cat >/dev/null',
      'secret-tool': `cat >/dev/null
        if [ "$1" = clear ]; then
          if [ "$*" = 'clear service silicon-readiness' ] && [ "$FAILURE" = probe-cleanup ]; then exit 10; fi
          exit 0
        fi
        case "$*" in
          *silicon-readiness*)
            printf 'probe\\n' >> "$CALLS"
            if [ "$FAILURE" = readiness ]; then exit 9; fi
            if [ ! -f "$HOME/probed" ]; then touch "$HOME/probed"; exit 9; fi
            ;;
          *)
            printf 'credentials\\n' >> "$CALLS"
            if [ "$FAILURE" = auth ]; then exit 8; fi
            ;;
        esac`,
      sleep: ':',
      jq: 'cat >/dev/null',
      gh: 'printf "gh\\n" >> "$CALLS"',
      agy: `if [ "$1" = mcp ]; then exit 0; fi
        test -z "\u0024{ANTIGRAVITY_AUTH_JSON+x}" || exit 9
        test -z "\u0024{APP_PRIVATE_KEY+x}" || exit 10
        test "$GH_TOKEN" = installation-test-token || exit 11
        test "$GITHUB_PERSONAL_ACCESS_TOKEN" = "$GH_TOKEN" || exit 12
        printf '%s\\n' "$@" > "$ARGUMENTS"
        mkdir -p "$HOME/.gemini"; printf private > "$HOME/.gemini/private"
        printf sensitive-session-output
        if [ "$FAILURE" = agent ]; then exit 7; fi`,
    }
    for (const [name, body] of Object.entries(commands)) writeFileSync(join(bin, name), '#!/bin/bash\n' + body + '\n', { mode: 0o755 })
    try {
      const result = spawnSync('bash', [fileURLToPath(new URL('./run.sh', import.meta.url))], {
        timeout: 20000, encoding: 'utf8', env: {
          PATH: `${bin}:/usr/bin:/bin`, USER: 'test', RUNNER_TEMP: temp,
          ACTION_PATH: fileURLToPath(new URL('.', import.meta.url)), CALLS: log,
          ARGUMENTS: join(root, 'arguments'), FAILURE: failure,
          GH_TOKEN: 'installation-test-token', GITHUB_PERSONAL_ACCESS_TOKEN: 'installation-test-token',
          ANTIGRAVITY_AUTH_JSON: '{"token":{"refresh_token":"subscription-test-secret"},"auth_method":"test"}',
          AGENT_NAME: 'Test agent', MODE: 'review', TARGET_URL: 'https://github.com/owner/repo/pull/1',
          REQUEST_URL: '', TASK: 'review $(false)', EXTRA_PROMPT: '', HEAD_SHA: 'head', BASE_SHA: 'base',
          MCP_IMAGE: 'ghcr.io/github/github-mcp-server:latest', GITHUB_REPOSITORY: 'owner/repo', GITHUB_STEP_SUMMARY: join(root, 'summary'),
        },
      })
      assert.ifError(result.error)
      const expectedStatus = { '': 0, agent: 1, auth: 8, readiness: 1, 'probe-cleanup': 0 }
      assert.equal(result.status, expectedStatus[failure])
      if (failure === 'probe-cleanup') {
        assert.match(result.stdout, /::warning::Could not clear the keyring readiness probe/)
      }
      assert.deepEqual(readdirSync(temp), [])
      assert.doesNotMatch(result.stdout + result.stderr, /subscription-test-secret|sensitive-session-output|installation-test-token/)
      const calls = readFileSync(log, 'utf8')
      const attempts = calls.match(/^probe$/gm)?.length
      if (failure === 'readiness') {
        assert.equal(attempts, 8)
        assert.doesNotMatch(calls, /credentials/)
        assert.match(result.stdout, /Secret Service did not become ready/)
      } else {
        assert.equal(attempts, 2)
        assert.match(calls, /probe[\s\S]*probe[\s\S]*credentials/)
      }
      if (failure !== 'auth' && failure !== 'readiness') {
        const args = readFileSync(join(root, 'arguments'), 'utf8')
        assert.match(args, /--dangerously-skip-permissions/)
        assert.match(args, /Original HEAD: head/)
        assert.match(args, /review \$\(false\)/)
        assert.match(readFileSync(log, 'utf8'), /timeout --kill-after=15s/)
      }
    } finally { rmSync(root, { recursive: true, force: true }) }
  })
}
