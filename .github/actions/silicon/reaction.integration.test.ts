/** Exercise the workflow's reaction handoff through the GitHub CLI boundary. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'

test('sweep at start and end, delete the saved eyes ID directly while starting', {
  skip: process.platform === 'win32' && 'Bash action runs on Ubuntu',
}, () => {
  const dir = mkdtempSync(join(tmpdir(), 'silicon-reaction-'))
  const log = join(dir, 'calls')
  const output = join(dir, 'output')
  const endpoint = 'repos/owner/repo/issues/1/reactions'
  const script = fileURLToPath(new URL('./reaction.sh', import.meta.url))
  try {
    writeFileSync(join(dir, 'timeout'), '#!/bin/sh\nshift 2\nexec "$@"\n', { mode: 0o755 })
    writeFileSync(join(dir, 'gh'), `#!/bin/sh
echo "$*" >> "$CALLS"
case "$*" in
  *POST*) echo 42 ;;
  *--paginate*) echo '[{"id":10,"user":{"login":"bot"},"content":"confused"},{"id":11,"user":{"login":"someone"},"content":"eyes"}]' ;;
esac
`, { mode: 0o755 })
    const env = { ...process.env, PATH: dir + ':' + process.env.PATH, CALLS: log,
      GITHUB_OUTPUT: output, GITHUB_REPOSITORY: 'owner/repo', REACTION_TARGET: 'issues/1', APP_LOGIN: 'bot' }
    for (const status of ['eyes', 'rocket', 'hooray']) {
      writeFileSync(log, '')
      const eyes = status === 'rocket' ? readFileSync(output, 'utf8').trim().split('=')[1] : ''
      execFileSync('bash', [script, status], { env: { ...env, EYES_ID: eyes }, timeout: 5000 })
      const calls = readFileSync(log, 'utf8').trim().split('\n')
      assert.deepEqual(calls, [
        `api --method POST ${endpoint} -f content=${status} --jq .id`,
        ...(status === 'rocket' ? [`api --method DELETE ${endpoint}/42`] : [
          `api --paginate ${endpoint}?per_page=100`, `api --method DELETE ${endpoint}/10`,
        ]),
      ])
    }
    assert.equal(readFileSync(output, 'utf8'), 'eyes_id=42\n')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
