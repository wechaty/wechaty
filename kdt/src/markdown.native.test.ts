/** By Codex for Huanᶜ. Verify discovery, authoring errors and prompt separation without a login. */
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { discover, parseKnowledge } from './markdown.ts'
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

test('every fixture shares one plain direction and tables cannot become prose', () => {
  const unit = parseKnowledge(source, 'example')
  assert.deepEqual(unit.fixtures.map(f => f.criterion), ['Private criterion', 'Private criterion'])
  const table = '| Fixture | Role | Committed action |\n| --- | --- | --- |\n| First | contrast | Pause |\n| Second | control | Proceed |'
  for (const invalid of [
    table, 'Choose by fixture.\n\n' + table, '<!-- criteria -->\n  ' + table,
    table.replace(/^\| (.+) \|$/gm, '$1'), 'Stop.\nContinue.', 'Stop.\n\n## Direction\nContinue.',
    '- Stop.', '1. Stop.', '> Stop.', 'Stop. | Continue.',
  ]) assert.throws(() => parseKnowledge(source.replace('Private criterion', invalid), 'example'), /example:\d+:/)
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

test('the judge can interpret a decision that refers to options in the final question', async () => {
  const question = 'Would you choose A (rows) or B (columns)?'
  const text = source.replace('Shared context', 'Shared context\n{{scenario}}\n' + question)
  const [fixture] = parseKnowledge(text, 'example').fixtures
  const prompts: string[] = []
  const replies = ['A', 'Misaligned', 'B', 'Aligned']
  await inspectPair(async prompt => {
    prompts.push(prompt)
    return replies.shift()!
  }, fixture!, '', 'Private rule')
  for (const i of [0, 2]) {
    assert.equal(prompts[i]!.split(question).length, 2)
    const evidence = JSON.parse(prompts[i + 1]!.split('\n').at(-1)!)
    assert.deepEqual(evidence, {
      task: 'Shared context', scenario: 'Choose a layout.\n\n' + question,
      criterion: 'Private criterion', decision: i === 0 ? 'A' : 'B',
    })
  }
})
