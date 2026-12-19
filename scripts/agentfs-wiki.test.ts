/** Verify navigability at each independently publishable stage of a split. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { audit } from './agentfs-wiki.ts'

test('report cycles, shortest routes, missing links and unreachable documents separately', () => {
  const report = audit(new Map([
    ['README.md', '[topic](sub/index.md) [shortcut](a.md#detail) [outside](../other.md)'],
    ['sub/index.md', '[a](../a.md) [missing](unknown.md)'],
    ['a.md', '[back](README.md)\n```md\n[example](example.md)\n```'],
    ['hidden.md', '[self](hidden.md)'],
  ]))
  assert.deepEqual(report.broken, ['sub/index.md -> sub/unknown.md'])
  assert.deepEqual(report.orphaned, ['hidden.md'])
  assert.equal(report.distance.get('a.md'), 1)
  assert.deepEqual(audit(new Map()).broken, ['Missing README.md'])
})

test('a split can pause after any batch and preserve the existing answers', () => {
  const wiki = new Map<string, string>()
  const links: string[] = []
  for (let i = 0; i < 100; i++) {
    wiki.set(i + '.md', 'answer ' + i)
    links.push('[' + i + '](' + i + '.md)')
  }
  const groups: string[] = []
  for (let offset = 0; offset <= 100; offset += 10) {
    if (offset) {
      const name = 'group-' + offset + '.md'
      wiki.set(name, links.slice(offset - 10, offset).join('\n'))
      groups.push('[through ' + (offset - 1) + '](' + name + ')')
    }
    wiki.set('README.md', groups.concat(links.slice(offset)).join('\n'))
    const report = audit(wiki)
    assert.deepEqual(report.orphaned, [])
    assert.deepEqual(report.broken, [])
    assert.equal(report.distance.size, 101 + groups.length)
    assert.equal(report.distance.get('0.md'), offset ? 2 : 1)
    assert.equal(wiki.get('0.md'), 'answer 0')
  }
})

test('an image, incomplete label, escaped bracket or code span cannot rescue an orphan', () => {
  const wiki = new Map([['answer.md', 'evidence']])
  for (const text of ['![preview](answer.md)', 'answer](answer.md)', '\\[answer](answer.md)', '``[x](answer.md)``']) {
    wiki.set('README.md', text)
    assert.deepEqual(audit(wiki).orphaned, ['answer.md'], text)
  }
  wiki.set('README.md', '```inline``` [answer](answer.md)\n[miss](missing.md)')
  const report = audit(wiki)
  assert.equal(report.distance.get('answer.md'), 1)
  assert.deepEqual(report.broken, ['README.md -> missing.md'])
})

test('multiline code examples never establish a route or a broken link', () => {
  const wiki = new Map([['answer.md', 'evidence']])
  for (const tick of ['`', '``']) {
    wiki.set('README.md', [tick, '[example](answer.md)', '[missing](missing.md)', tick].join('\r\n'))
    const report = audit(wiki)
    assert.deepEqual(report.orphaned, ['answer.md'])
    assert.deepEqual(report.broken, [])
  }
  wiki.set('README.md', '`example\n[missing](missing.md)\n` [live](answer.md)')
  assert.equal(audit(wiki).distance.get('answer.md'), 1)
  for (const separator of ['\n\n', '\n~~~\ncode\n~~~\n']) {
    wiki.set('README.md', 'unmatched `' + separator + '[live](answer.md) `')
    assert.equal(audit(wiki).distance.get('answer.md'), 1)
  }
})
