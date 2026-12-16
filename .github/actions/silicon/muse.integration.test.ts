/** Exercise the shared launcher with fake providers and no network or live credentials. */
import { spawnSync } from 'node:child_process'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const action = fileURLToPath(new URL('.', import.meta.url))
const plans = ['High', 'Power', 'Maximum']
for (const scenario of [...plans, 'success', 'invalid', 'inactive', 'wrong-host', 'missing', 'metered', 'exhausted', 'agent-error', 'postflight']) {
  test('Muse subscription launcher: ' + scenario, { skip: process.platform === 'win32' }, () => {
    const root = mkdtempSync(join(tmpdir(), 'muse-test-'))
    try {
      const temp = join(root, 'temp')
      mkdirSync(temp)
      const provider = {
        mechanism: 'oauth', obtained_via: 'device_code', subs_active: scenario !== 'inactive',
        api_base_url: scenario === 'wrong-host' ? 'https://example.org' : 'https://api.meta.ai',
        access_token: 'fake-oauth', api_key: 'fake-subscription',
      }
      const meter = JSON.stringify({ allowance: scenario === 'missing' ? null : {
        tier: scenario === 'metered' ? 'other' : 'Muse Code ' + (plans.includes(scenario) ? scenario : 'Everyday') + ' Usage',
        window: { usedPercent: scenario === 'exhausted' ? 100 : 4 }, weekly: { usedPercent: 1 },
      } })
      const commands = {
        gh: 'test "$GH_TOKEN" = fake-installation',
        muse: `set -eu
          cd "$(dirname "$0")"
          test -z "\${META_API_KEY-}\${MUSE_AUTH_JSON-}\${APP_PRIVATE_KEY-}\${GITHUB_ENV-}"
          test "$(stat -c %a "$HOME/.config/muse/auth.json")" = 600
          echo "$1" >> calls
          echo private-diagnostics >&2
          case "$1" in
            usage)
              test -z "\${GH_TOKEN-}"
              if [[ -e prompt && "${scenario}" = postflight ]]; then exit 7; fi
              echo '${meter}' ;;
            mcp)
              test "$GITHUB_PERSONAL_ACCESS_TOKEN" = fake-installation
              echo "$*" > mcp ;;
            exec)
              test "$GH_TOKEN" = fake-installation
              echo "$*" > args
              cp "\${!#}" prompt
              echo private-response
              if [[ "${scenario}" = agent-error ]]; then exit 9; fi ;;
            *) exit 2 ;;
          esac`,
      }
      for (const [name, body] of Object.entries(commands)) writeFileSync(join(root, name), '#!/bin/bash\n' + body, { mode: 0o700 })
      const result = spawnSync('bash', [join(action, 'run.sh')], {
        timeout: 20000, encoding: 'utf8', env: {
          PATH: root + ':' + process.env.PATH, ACTION_PATH: action, RUNNER_TEMP: temp, ENGINE: 'muse',
          META_API_KEY: 'fake-metered', GH_TOKEN: 'fake-installation', APP_PRIVATE_KEY: 'fake-private',
          MUSE_AUTH_JSON: scenario === 'invalid' ? '{invalid' : JSON.stringify({ providers: { meta: provider } }),
          GITHUB_ENV: 'blocked', GITHUB_REPOSITORY: 'wechaty/wechaty', GITHUB_RUN_ID: '42', GITHUB_STEP_SUMMARY: join(root, 'summary'),
          MCP_IMAGE: 'github-image', AGENT_NAME: 'ShipFail', AGENT_MENTION: '@shipfail', MODE: 'review',
          TARGET_URL: 'target', REQUEST_URL: '', TASK: 'inspect $(false)', EXTRA_PROMPT: '', HEAD_SHA: 'head', BASE_SHA: 'base',
        },
      })
      assert.ifError(result.error)
      assert.deepEqual(readdirSync(temp), [])
      assert.doesNotMatch(result.stdout + result.stderr, /fake-|private-diagnostics|private-response/)
      assert.equal(result.status, [...plans, 'success', 'postflight'].includes(scenario) ? 0 : 1, result.stdout + result.stderr)
      if (scenario === 'metered') assert.match(result.stdout, /Unrecognized Muse subscription tier/)
      if (scenario === 'invalid') assert.match(result.stderr, /subscription JSON syntax/)
      if (scenario === 'inactive') assert.match(result.stderr, /subscription device login/)
      if (scenario === 'wrong-host') assert.match(result.stderr, /subscription provider origin/)
      if (scenario === 'postflight') assert.match(result.stdout, /postflight .*exit 7[\s\S]*::warning::Muse postflight/)
      if (scenario === 'agent-error') assert.match(result.stderr, /execution.*exit 9/)
      const read = (file: string) => readFileSync(join(root, file), 'utf8')
      if (['invalid', 'inactive', 'wrong-host'].includes(scenario)) {
        assert.ok(!readdirSync(root).includes('calls'))
      } else if (['missing', 'metered', 'exhausted'].includes(scenario)) {
        assert.equal(read('calls'), 'usage\n')
      } else {
        assert.match(result.stdout, /Muse execution duration \(seconds\) \d+/)
        assert.match(result.stdout, scenario === 'agent-error' ? /Muse process exit 9/ : /Muse process exit 0/)
        assert.equal(read('calls'), 'usage\nmcp\nexec\n' + (scenario === 'agent-error' ? '' : 'usage\n'))
        assert.match(read('args'), /--provider meta --contributor-mode off --yolo .*--max-model-steps 100 --prompt-file/)
        assert.equal(read('mcp'), 'mcp add github --user -e GITHUB_PERSONAL_ACCESS_TOKEN=${GITHUB_PERSONAL_ACCESS_TOKEN} -- docker run -i --rm -e GITHUB_PERSONAL_ACCESS_TOKEN -e GITHUB_TOOLSETS=all -e GITHUB_INSIDERS=true github-image\n')
        assert.doesNotMatch(read('prompt'), /AI Co-Founder|COMMENT only/)
        assert.match(read('prompt'), /Identity: ShipFail\nMention: @shipfail\nRole: Specialist[\s\S]*inspect \$\(false\)/)
      }
    } finally { rmSync(root, { recursive: true, force: true }) }
  })
}
