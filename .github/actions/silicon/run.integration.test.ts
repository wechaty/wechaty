/** Exercise launcher process, credential handoff and cleanup through disposable executable tools. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

for (const failure of ['', 'agent', 'auth']) {
  test(`launcher ${failure || 'success'} preserves privacy and cleans temporary state`, { skip: process.platform === 'win32' && 'Bash launcher runs on Ubuntu' }, () => {
    const root = mkdtempSync(join(tmpdir(), 'silicon-test-'))
    const bin = join(root, 'bin'), temp = join(root, 'temp'), log = join(root, 'calls')
    mkdirSync(bin); mkdirSync(temp)
    const commands = {
      timeout: 'printf "timeout %s\\n" "$1" >> "$CALLS"; case "$1" in --kill-after=*) shift;; esac; shift; exec "$@"',
      gh: 'printf "gh\\n" >> "$CALLS"',
      agy: `session="$HOME/.gemini/antigravity-cli/antigravity-oauth-token"
        test -f "$session" || exit 8
        ls -l "$session" | grep -q '^[-]rw-------' || exit 8
        jq -e '.token.refresh_token == "subscription-test-secret"' "$session" >/dev/null || exit 8
        test -z "\u0024{ANTIGRAVITY_AUTH_JSON+x}" || exit 9
        test -z "\u0024{APP_PRIVATE_KEY+x}" || exit 10
        test "$GH_TOKEN" = installation-test-token || exit 11
        test "$GITHUB_PERSONAL_ACCESS_TOKEN" = "$GH_TOKEN" || exit 12
        if [ "$1" = mcp ]; then exit 0; fi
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
          ANTIGRAVITY_AUTH_JSON: failure === 'auth' ? '{}' : '{"token":{"refresh_token":"subscription-test-secret"},"auth_method":"test"}',
          AGENT_NAME: 'Test agent', MODE: 'review', TARGET_URL: 'https://github.com/owner/repo/pull/1',
          REQUEST_URL: '', TASK: 'review $(false)', EXTRA_PROMPT: '', HEAD_SHA: 'head', BASE_SHA: 'base',
          MCP_IMAGE: 'ghcr.io/github/github-mcp-server:latest', GITHUB_REPOSITORY: 'owner/repo', GITHUB_OUTPUT: join(root, 'outputs'),
          APP_LOGIN: 'test[bot]', REACTION_TARGET: 'issues/1', GITHUB_STEP_SUMMARY: join(root, 'summary'),
        },
      })
      assert.ifError(result.error)
      assert.equal(result.status, failure ? 1 : 0)
      assert.deepEqual(readdirSync(temp), [])
      assert.doesNotMatch(result.stdout + result.stderr, /subscription-test-secret|sensitive-session-output|installation-test-token/)
      if (failure === 'auth') {
        assert.deepEqual(readdirSync(root).sort(), ['bin', 'temp'])
      } else {
        const args = readFileSync(join(root, 'arguments'), 'utf8')
        assert.match(args, /--dangerously-skip-permissions/)
        assert.match(args, /Original HEAD: head/)
        assert.match(args, /review \$\(false\)/)
        assert.match(readFileSync(log, 'utf8'), /timeout --kill-after=15s/)
      }
    } finally { rmSync(root, { recursive: true, force: true }) }
  })
}

for (const scenario of ['all-ok', 'partial-fail', 'all-fail']) {
  test(`launcher pre-fetches review context when NUMBER is set (${scenario})`, { skip: process.platform === 'win32' && 'Bash launcher runs on Ubuntu' }, () => {
    const root = mkdtempSync(join(tmpdir(), 'silicon-prefetch-test-'))
    const bin = join(root, 'bin'), temp = join(root, 'temp'), log = join(root, 'calls'), snapshot = join(root, 'snapshot.json')
    mkdirSync(bin); mkdirSync(temp)
    const commands = {
      timeout: 'case "$1" in --kill-after=*) shift;; esac; shift; exec "$@"',
      gh: `if [ "$1" = pr ] && [ "$2" = view ]; then
          printf "gh-pr-view %s\\n" "$*" >> "$CALLS"
          if [ "$SCENARIO" = all-fail ]; then printf "not found"; exit 1; fi
          printf '{"title":"T","state":"OPEN"}'
          exit 0
        fi
        if [ "$1" = api ] && [[ "$*" == *"compare/base...head"* ]]; then
          if [ "$SCENARIO" != all-ok ]; then printf '{"message":"diff too large"}'; exit 1; fi
          printf 'diff --git a/a.ts b/a.ts\\n'
          exit 0
        fi
        if [ "$1" = api ] && [[ "$*" == *"pulls/42/comments"* ]]; then
          if [ "$SCENARIO" = all-fail ]; then exit 1; fi
          printf '[[{"id":1}],[{"id":2}]]\\n'
          exit 0
        fi
        exit 0`,
      agy: `if [ "$1" = mcp ]; then exit 0; fi
        printf '%s\\n' "$@" > "$ARGUMENTS"
        ctx=$(ls -d "$RUNNER_TEMP"/silicon.*/context 2>/dev/null | head -n1 || true)
        if [ -n "$ctx" ]; then
          files=$(ls -1 "$ctx" | sort | tr '\\n' ',' | sed 's/,$//')
          comments=$(cat "$ctx/inline-comments.json" 2>/dev/null || true)
          printf '{"files":"%s","comments":%s}' "$files" "\${comments:-null}" > "$SNAPSHOT"
        fi`,
    }
    for (const [name, body] of Object.entries(commands)) writeFileSync(join(bin, name), '#!/bin/bash\n' + body + '\n', { mode: 0o755 })
    try {
      const result = spawnSync('bash', [fileURLToPath(new URL('./run.sh', import.meta.url))], {
        timeout: 20000, encoding: 'utf8', env: {
          PATH: `${bin}:/usr/bin:/bin`, USER: 'test', RUNNER_TEMP: temp,
          ACTION_PATH: fileURLToPath(new URL('.', import.meta.url)), CALLS: log,
          ARGUMENTS: join(root, 'arguments'), SNAPSHOT: snapshot, SCENARIO: scenario, NUMBER: '42',
          GH_TOKEN: 'installation-test-token', GITHUB_PERSONAL_ACCESS_TOKEN: 'installation-test-token',
          ANTIGRAVITY_AUTH_JSON: '{"token":{"refresh_token":"subscription-test-secret"},"auth_method":"test"}',
          AGENT_NAME: 'Test agent', MODE: 'review', TARGET_URL: 'https://github.com/owner/repo/pull/42',
          REQUEST_URL: '', TASK: '', EXTRA_PROMPT: '', HEAD_SHA: 'head', BASE_SHA: 'base',
          MCP_IMAGE: 'ghcr.io/github/github-mcp-server:latest', GITHUB_REPOSITORY: 'owner/repo', GITHUB_OUTPUT: join(root, 'outputs'),
          APP_LOGIN: 'test[bot]', REACTION_TARGET: 'issues/42', GITHUB_STEP_SUMMARY: join(root, 'summary'),
        },
      })
      assert.ifError(result.error)
      assert.equal(result.status, 0)
      assert.match(readFileSync(log, 'utf8'), /gh-pr-view .* -R owner\/repo/)
      const args = readFileSync(join(root, 'arguments'), 'utf8')
      const snap = JSON.parse(readFileSync(snapshot, 'utf8')) as { files: string; comments: unknown }
      if (scenario === 'all-ok') {
        assert.equal(snap.files, 'diff.patch,inline-comments.json,pr.json')
        assert.deepEqual(snap.comments, [{ id: 1 }, { id: 2 }])
        assert.match(args, /Pre-fetched review context: .* \(pr\.json diff\.patch inline-comments\.json\)/)
      } else if (scenario === 'partial-fail') {
        assert.equal(snap.files, 'inline-comments.json,pr.json')
        assert.deepEqual(snap.comments, [{ id: 1 }, { id: 2 }])
        assert.match(args, /Pre-fetched review context: .* \(pr\.json inline-comments\.json\)/)
        assert.doesNotMatch(args, /Pre-fetched review context: .*diff\.patch/)
      } else {
        assert.equal(snap.files, '')
        assert.doesNotMatch(args, /Pre-fetched review context:/)
      }
    } finally { rmSync(root, { recursive: true, force: true }) }
  })
}
