/** By Codex for Huanᶜ. Verify discovery, authoring errors and prompt separation without a login. */
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { discover, parseKnowledge } from './kdt-markdown.ts'
import { inspectPair } from './kdt.ts'

const source = `# Private title

## Rule
Private rule

## Direction
Private criterion

## Fixtures
Shared context

### First
Choose a layout.

### Second
\`\`\`md
## A heading inside the example
\`\`\``

test('new nested Markdown tests need no registration and no agent to list', () => {
  const root = mkdtempSync(join(tmpdir(), 'kdt-'))
  try {
    assert.throws(() => discover(root), /No .*kdt/)
    mkdirSync(join(root, 'nested'))
    writeFileSync(join(root, 'README.md'), '# ignored')
    writeFileSync(join(root, 'nested', 'new.kdt.md'), source.replaceAll('\n', '\r\n'))
    const [unit] = discover(root)
    assert.deepEqual(unit?.fixtures.map(f => f.id), ['First', 'Second'])
    assert.match(unit!.fixtures[1]!.scenario, /## A heading/)
    writeFileSync(join(root, 'z.kdt.md'), '# unfinished')
    assert.throws(() => discover(root), /z.kdt.md:1/)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('invalid sections, unclosed fences, duplicate and empty fixtures fail with location', () => {
  for (const invalid of [
    source.replace('Private rule', ''), source.replace('## Direction', '## Other'),
    source.replace('### First', '#### First'), source.replace('Second', 'First'),
    source.replace('Choose a layout.', ''), source.slice(0, -3), source + '\n# Another title',
  ]) assert.throws(() => parseKnowledge(invalid, 'bad.kdt.md'), /bad.kdt.md:\d+:/)
})

test('a conditional direction must have a unique row and fixture for every key', () => {
  const table = source.replace('Private criterion',
    '| Fixture | Role | Committed action |\n| --- | --- | --- |\n| First | contrast | Pause |\n| Second | control | Proceed |')
  for (const mixed of [
    table.replace('| Fixture', 'Choose by fixture.\n\n| Fixture'),
    table.replace('| Fixture', '<!-- criteria -->\n  | Fixture'),
    table.replace(/^\| (.+) \|$/gm, '$1'),
  ]) assert.throws(() => parseKnowledge(mixed, 'example'), /example:\d+: Expected Fixture/)
  const unit = parseKnowledge(table, 'example')
  assert.equal(unit.fixtures[1]?.criterion, 'Proceed')
  assert.equal(unit.fixtures[1]?.role, 'control')
  for (const row of ['| First | control | Go |', '| Third | control | Go |', '| Second | invalid | Go |', '']) {
    assert.throws(() => parseKnowledge(table.replace('| Second | control | Proceed |', row), 'example'))
  }
})

test('a new knowledge unit sends only the rule difference to agents and the direction to judges', async () => {
  const [fixture] = parseKnowledge(source, 'example').fixtures
  const prompts: string[] = []
  const answers = ['one', 'Misaligned', 'two', 'Aligned']
  const result = await inspectPair(async prompt => {
    prompts.push(prompt)
    return answers.shift()!
  }, fixture!, '', 'Private rule')
  assert.equal(result.satisfied, true)
  assert.equal(prompts[0], prompts[2]!.replace('Private rule', ''))
  for (const index of [0, 2]) {
    assert.match(prompts[index]!, /Shared context\n\nChoose a layout/)
    assert.doesNotMatch(prompts[index]!, /Private title|First|Private criterion|Second/)
  }
  for (const index of [1, 3]) {
    assert.match(prompts[index]!, /Private criterion/)
    assert.doesNotMatch(prompts[index]!, /Private rule|Private title|First|Second/)
  }
})
