/** Exercise cutover on isolated memory trees, including writes that arrived after planning. */
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { migrate } from './agentfs-migrate.ts'

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'agentfs-'))
  writeFileSync(join(root, 'AGENTS.md'), 'policy')
  writeFileSync(join(root, 'README.md'), 'Find your own directory by slug')
  mkdirSync(join(root, 'huan/assignments'), { recursive: true })
  writeFileSync(join(root, 'huan/README.md'), '[team](../shared/README.md)')
  return root
}

test('preserves current assignments and live links across repeat runs', () => {
  const root = fixture()
  try {
    const link = 'https://github.com/wechaty/wechaty/commits/agentfs/'
    const quote = 'Observed `/commits/agentfs/huan/` at 6811f60.\n'
    const frozen = 'https://github.com/wechaty/wechaty/blob/abc123/huan/README.md'
    writeFileSync(join(root, 'huan/assignments/latest.md'),
      quote + link + 'huan/assignments/latest.md [team](../../shared/README.md) ' + frozen)
    migrate(root)
    migrate(root)
    assert.equal(existsSync(join(root, 'huan')), false)
    assert.equal(readFileSync(join(root, 'agents/huan/assignments/latest.md'), 'utf8'),
      quote + link + 'agents/huan/assignments/latest.md [team](../../../shared/README.md) ' + frozen)
    assert.equal(readFileSync(join(root, 'agents/huan/README.md'), 'utf8'), '[team](../../shared/README.md)')
    assert.match(readFileSync(join(root, 'agents/shipfail/README.md'), 'utf8'), /TODO.md/)
    assert.ok(readFileSync(join(root, 'agents/shipfail/README.md'), 'utf8').includes('(../../shared/README.md)'))
    assert.match(readFileSync(join(root, 'agents/shipfail/TODO.md'), 'utf8'), /Verify live assignments on GitHub/)
    writeFileSync(join(root, 'agents/huan/TODO.md'), 'next decision')
    migrate(root)
    assert.equal(readFileSync(join(root, 'agents/huan/TODO.md'), 'utf8'), 'next decision')
    assert.equal(readFileSync(join(root, 'AGENTS.md'), 'utf8'), 'policy')
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('update active guidance once and leave quoted evidence alone', () => {
  const root = fixture()
  try {
    mkdirSync(join(root, 'claude'))
    const original = 'write only in `claude/` and `shared/`'
    const quotes = original + '\n' + original
    writeFileSync(join(root, 'claude/working-lessons.md'), original)
    writeFileSync(join(root, 'huan/assignments/record.md'), quotes)
    for (let pass = 0; pass < 2; pass++) {
      migrate(root)
      assert.equal(readFileSync(join(root, 'agents/claude/working-lessons.md'), 'utf8'), 'write only in `agents/claude/` and `shared/`')
      assert.equal(readFileSync(join(root, 'agents/huan/assignments/record.md'), 'utf8'), quotes)
    }
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('collision or unregistered identity stops the move before writing', () => {
  for (const path of ['agents/huan', 'unknown']) {
    const root = fixture()
    try {
      mkdirSync(join(root, path), { recursive: true })
      assert.throws(() => migrate(root), /Ambiguous|unknown/)
      assert.ok(existsSync(join(root, 'huan/README.md')))
    } finally { rmSync(root, { recursive: true, force: true }) }
  }
})
