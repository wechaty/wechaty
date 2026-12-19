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
