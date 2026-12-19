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
  writeFileSync(join(root, 'README.md'), 'Find your own directory by slug\n[Shared knowledge](shared/README.md)')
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
      quote + link + 'agents/huan/assignments/latest.md [team](../../../wiki/README.md) ' + frozen)
    assert.equal(readFileSync(join(root, 'agents/huan/README.md'), 'utf8'), '[team](../../wiki/README.md)')
    assert.match(readFileSync(join(root, 'agents/shipfail/README.md'), 'utf8'), /TODO.md/)
    assert.ok(readFileSync(join(root, 'agents/shipfail/README.md'), 'utf8').includes('(../../wiki/README.md)'))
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
      assert.ok(readFileSync(join(root, 'README.md'), 'utf8').includes('[Shared knowledge](wiki/README.md)'))
      assert.equal(readFileSync(join(root, 'agents/claude/working-lessons.md'), 'utf8'), 'write only in `agents/claude/` and `wiki/`')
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

test('new homes need no dream file and a repeat migration preserves earlier owner notes', () => {
  const root = fixture()
  try {
    const old = '- [ ] Check the archived incident before changing the rule.'
    writeFileSync(join(root, 'huan/DREAMS.md'), old)
    for (let pass = 0; pass < 2; pass++) {
      migrate(root)
      const fresh = join(root, 'agents/shipfail')
      const index = readFileSync(join(fresh, 'README.md'), 'utf8')
      assert.ok(index.includes('(TODO.md)') && index.includes('(wiki/README.md)'))
      assert.ok(!index.includes('DREAMS.md'))
      assert.equal(existsSync(join(fresh, 'DREAMS.md')), false)
      assert.equal(readFileSync(join(root, 'agents/huan/DREAMS.md'), 'utf8'), old)
      assert.ok(!readFileSync(join(root, 'agents/huan/TODO.md'), 'utf8').includes(old))
    }
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('the old shared index and credit survive under one team entrance', () => {
  const root = fixture()
  try {
    mkdirSync(join(root, 'shared'))
    mkdirSync(join(root, 'wiki'))
    assert.throws(() => migrate(root), /Ambiguous team wiki/)
    rmSync(join(root, 'wiki'), { recursive: true })
    const credit = 'Originally by two engineers\n[Answer](answer.md)'
    writeFileSync(join(root, 'shared/README.md'), credit)
    writeFileSync(join(root, 'shared/answer.md'), 'evidence')
    migrate(root)
    migrate(root)
    assert.equal(readFileSync(join(root, 'wiki/README.md'), 'utf8'), credit)
    assert.equal(readFileSync(join(root, 'wiki/answer.md'), 'utf8'), 'evidence')
    assert.equal(existsSync(join(root, 'shared')), false)
    assert.match(readFileSync(join(root, 'agents/claude/wiki/README.md'), 'utf8'), /Team wiki/)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('seed team and personal KVDB directories and leave their files alone on reruns', () => {
  const root = fixture()
  try {
    migrate(root)
    const team = join(root, 'kvdb/README.md')
    const home = join(root, 'agents/huan/kvdb')
    assert.ok(existsSync(team))
    assert.ok(existsSync(join(home, 'README.md')))
    writeFileSync(team, 'Team data')
    const example = join(home, 'example.md')
    const link = '[Example](../../shared/README.md)'
    writeFileSync(example, link)
    migrate(root)
    assert.equal(readFileSync(team, 'utf8'), 'Team data')
    assert.equal(readFileSync(example, 'utf8'), link)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('a partially migrated personal index moves its team link', () => {
  const root = fixture()
  try {
    mkdirSync(join(root, 'agents'))
    mkdirSync(join(root, 'agents/zixia/wiki'), { recursive: true })
    const page = join(root, 'agents/zixia/wiki/README.md')
    writeFileSync(page, '[Team](../../../shared/README.md)')
    migrate(root)
    migrate(root)
    assert.equal(readFileSync(page, 'utf8'), '[Team](../../../wiki/README.md)')
  } finally { rmSync(root, { recursive: true, force: true }) }
})
