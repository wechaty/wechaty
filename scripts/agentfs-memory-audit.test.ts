/** Verify navigability at each independently publishable stage of a split. */
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { cost, lint, run } from './agentfs-memory-audit.ts'

test('report cycles, shortest routes, missing links and unreachable documents separately', () => {
  const wikiScan = lint(new Map([
    ['README.md', '[topic](sub/index.md) [shortcut](a.md#detail) [outside](../other.md)'],
    ['sub/index.md', '[a](../a.md) [missing](unknown.md)'],
    ['a.md', '# Detail\n[back](README.md)\n```md\n[example](example.md)\n```'],
    ['hidden.md', '[self](hidden.md)'],
  ]))
  assert.deepEqual(wikiScan.report.broken, ['sub/index.md:1 -> unknown.md'])
  assert.deepEqual(wikiScan.report.orphaned, ['hidden.md'])
  assert.equal(wikiScan.reached.get('a.md')?.hops, 1)
  assert.deepEqual(lint(new Map()).report.broken, ['Missing README.md'])
})

/** Rebuild the same 100 answers with different menus. The mask changes only label meaning. */
function layout(width: number, mask = false, grouped = 100) {
  const files = new Map<string, string>()
  const answers: string[] = [], links: string[] = [], groups: string[] = []
  for (let i = 0; i < 100; i++) {
    const name = i + '.md'
    answers.push(name)
    files.set(name, 'answer ' + i)
    links.push('[' + i + '](' + name + ')')
    if (width && i < grouped && (i + 1) % width === 0) {
      const index = 'group-' + (i + 1) + '.md'
      const label = 'through ' + i
      groups.push('[' + (mask ? 'x'.repeat(label.length) : label) + '](' + index + ')')
      files.set(index, links.splice(0).join('\n'))
    }
  }
  files.set('README.md', groups.concat(links).join('\n'))
  return { files, answers }
}

test('a shorter route can require more reading for the same 100 answers', () => {
  for (const [width, hops, bytes, choices] of [
    [0, 1, 1179, 100],
    [25, 2, 403, 25],
    [20, 2, 369, 20],
    [10, 2, 378, 10],
    [5, 2, 576, 20],
  ] as const) {
    const { files, answers } = layout(width)
    assert.equal(answers.length, 100)
    assert.deepEqual(cost(lint(files), '', false, answers), { hops, bytes, choices })
  }
})

test('meaningless labels can score equally and a shortcut can cost other readers more', () => {
  const { files, answers } = layout(10)
  const original = lint(files)
  assert.deepEqual(original.reached.get('0.md'), { hops: 2, bytes: 358 })
  const baseline = cost(original, '', false, answers)
  const masked = layout(10, true).files
  assert.notEqual(masked.get('README.md'), files.get('README.md'))
  assert.deepEqual(cost(lint(masked), '', false, answers), baseline)

  const latest = new Map(files)
  latest.set('README.md', latest.get('README.md') + '\n[0](0.md)')
  const wiki = lint(latest)
  assert.deepEqual(wiki.reached.get('0.md'), { hops: 1, bytes: 269 })
  assert.deepEqual(cost(wiki, '', false, answers), { hops: 2, bytes: 388, choices: 11 })
})

test('request mix reverses the shortcut decision without changing the answer population', () => {
  const { files, answers } = layout(10)
  const before = lint(files)
  files.set('README.md', files.get('README.md') + '\n[0](0.md)')
  const after = lint(files)

  // The other 99 answers receive one request each. Vary only requests for 0.
  for (const [count, delta] of [[1, 9.01], [11, 0.1], [33, -14.75], [891, -79.1]] as const) {
    const requests = [...answers.slice(1), ...Array<string>(count).fill('0.md')]
    const a = cost(before, '', true, requests)
    const b = cost(after, '', true, requests)
    assert.ok('workload' in a && a.workload && 'workload' in b && b.workload)
    assert.equal(a.population, 100)
    assert.equal(b.population, 100)
    assert.equal(b.workload.count, 99 + count)
    assert.equal(a.bytes, 378)
    assert.equal(b.bytes, 388)
    assert.ok(Math.abs(b.workload.meanBytes - a.workload.meanBytes - delta) < 1e-10)
  }
})

test('flat and grouped menus can have identical uniform choice information', () => {
  for (const width of [0, 10]) {
    const { files, answers } = layout(width)
    const result = cost(lint(files), '', true, answers)
    assert.ok('routes' in result)
    assert.equal(result.routes.length, 100)
    for (const r of result.routes) assert.ok(Math.abs(r.bits - Math.log2(100)) < 1e-10)
  }
})

test('a shortcut rescues only one answer when a group index disappears', () => {
  const { files } = layout(10)
  files.delete('group-10.md')
  const broken = lint(files)
  assert.equal(broken.report.broken.length, 1)
  assert.deepEqual(broken.report.orphaned, Array.from({ length: 10 }, (_, i) => i + '.md'))
  files.set('README.md', files.get('README.md') + '\n[0](0.md)')
  const partial = lint(files)
  assert.equal(partial.report.orphaned.length, 9)
  assert.equal(partial.report.broken.length, 1)
  assert.throws(() => cost(partial), /lint/)
})

test('a split can pause after any batch and preserve the existing answers', () => {
  for (let offset = 0; offset <= 100; offset += 10) {
    const { files } = layout(10, false, offset)
    const wiki = lint(files)
    assert.deepEqual(wiki.report.orphaned, [])
    assert.deepEqual(wiki.report.broken, [])
    assert.equal(wiki.reached.size, 101 + offset / 10)
    assert.equal(wiki.reached.get('0.md')?.hops, offset ? 2 : 1)
    assert.equal(files.get('0.md'), 'answer 0')
  }
})

test('an image, incomplete label, escaped bracket or code span cannot rescue an orphan', () => {
  const wiki = new Map([['answer.md', 'evidence']])
  for (const text of ['![preview](answer.md)', 'answer](answer.md)', '\\[answer](answer.md)', '``[x](answer.md)``']) {
    wiki.set('README.md', text)
    assert.deepEqual(lint(wiki).report.orphaned, ['answer.md'], text)
  }
  wiki.set('README.md', '```inline``` [answer](answer.md)\n[miss](missing.md)')
  const wikiScan = lint(wiki)
  assert.equal(wikiScan.reached.get('answer.md')?.hops, 1)
  assert.deepEqual(wikiScan.report.broken, ['README.md:1 -> missing.md'])
})

test('multiline code examples never establish a route or a broken link', () => {
  const wiki = new Map([['answer.md', 'evidence']])
  for (const tick of ['`', '``']) {
    wiki.set('README.md', [tick, '[example](answer.md)', '[missing](missing.md)', tick].join('\r\n'))
    const wikiScan = lint(wiki)
    assert.deepEqual(wikiScan.report.orphaned, ['answer.md'])
    assert.deepEqual(wikiScan.report.broken, [])
  }
  wiki.set('README.md', '`example\n[missing](missing.md)\n` [live](answer.md)')
  assert.equal(lint(wiki).reached.get('answer.md')?.hops, 1)
  for (const separator of ['\n\n', '\n~~~\ncode\n~~~\n']) {
    wiki.set('README.md', 'unmatched `' + separator + '[live](answer.md) `')
    assert.equal(lint(wiki).reached.get('answer.md')?.hops, 1)
  }
})

test('wrapped links, references, duplicate headings, escaped paths and missing fragments', () => {
  const files = new Map([
    ['README.md', '[Two\nlines](a.md#hello-1) [a\nmiss](absent.md)\n\n[More][b]\n\n[b]: a%20b.md'],
    ['a.md', '# Hello\n\n# Hello\n\n[missing](#bad)'],
    ['a b.md', '[Other](https://example.org/a.md)\n\n[x](../other.md)'],
  ])
  const wiki = lint(files)
  assert.deepEqual(wiki.report.orphaned, [])
  assert.deepEqual(wiki.report.broken, ['README.md:1 -> absent.md', 'a.md:5 -> #bad'])
  assert.deepEqual(wiki.report.warnings, ['Outside wiki: a b.md:3 -> ../other.md'])
  assert.throws(() => cost(wiki), /lint/)
  assert.throws(() => cost(lint(new Map([['README.md', ''], ['alone.md', '']]))), /lint/)
})

test('count UTF-8 bytes on the cheaper equally short route through a sibling folder', () => {
  const root = '[long](a.md) [short](b.md)'
  const short = '[🐱](sub/c.md)'
  const wiki = lint(new Map([
    ['README.md', root],
    ['a.md', '[more expensive](sub/c.md)'],
    ['b.md', short],
    ['sub/c.md', '[next](d.md)'],
    ['sub/d.md', 'answer'],
  ]))
  assert.deepEqual(wiki.reached.get('sub/c.md'), { hops: 2, bytes: root.length + short.length + 2 })
  const bytes = root.length + short.length + 2 + '[next](d.md)'.length
  assert.deepEqual(cost(wiki, 'sub/'), { hops: 3, bytes, choices: 1 })
  assert.deepEqual(cost(wiki), { hops: 3, bytes, choices: 2 })
  assert.throws(() => cost(wiki, 'missing/'), /folder/)
  assert.throws(() => cost(wiki, '', false, ['gone.md']), /answer/)
})

test('select one page, section or list without charging twice for repeated choices', () => {
  const index = '# One\n\n- [A](a.md)\n- [A](a.md)\n\n## Two\n\n1. [B](b.md)\n\n# Three\n\n[C](c.md)'
  const wiki = lint(new Map([['README.md', index], ['a.md', 'a'], ['b.md', 'b'], ['c.md', 'c']]))
  assert.deepEqual(cost(wiki, 'README.md'), { hops: 1, bytes: index.length, choices: 3 })
  assert.equal(cost(wiki, 'README.md#one').choices, 2)
  assert.equal(cost(wiki, 'README.md:L3').choices, 1)
  assert.equal(cost(wiki, 'README.md:L8').choices, 1)
  assert.throws(() => cost(wiki, 'README.md#missing'), /scope/)
  assert.throws(() => cost(wiki, 'README.md:L4'), /scope/)
  assert.ok('reference' in cost(wiki, 'README.md#two', true))
})

test('P90 uses nearest rank and warnings leave valid articles measurable', () => {
  const index = Array.from({ length: 29 }, (_, i) => '[' + i + '](' + i + '.md)').join('\n')
  const files = new Map([['README.md', index]])
  for (let i = 0; i < 29; i++) files.set(i + '.md', '')
  files.set('0.md', '[more](tail.md)')
  files.set('tail.md', 'x'.repeat(17000))
  const wiki = lint(files)
  assert.deepEqual(cost(wiki), { hops: 1, bytes: index.length, choices: 29 })
  assert.equal(wiki.report.warnings.length, 3)
  assert.deepEqual(cost(lint(new Map([['README.md', '']]))), { hops: null, bytes: null, choices: 0 })
})

test('CLI reads a real wiki and reports findings separately from invalid input', t => {
  const dir = mkdtempSync(join(tmpdir(), 'wiki-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  mkdirSync(join(dir, 'topic'))
  writeFileSync(join(dir, 'topic', 'README.md'), 'hello')
  assert.equal(run(['lint', dir]).status, 1)
  writeFileSync(join(dir, 'README.md'), '[topic](topic/)')
  assert.equal(run(['lint', dir]).status, 0)
  assert.deepEqual(run(['cost', dir, 'topic/']).output, { hops: 1, bytes: 15, choices: 0 })
  const selected = run(['cost', dir, '--explain', '--answer=topic/README.md']).output
  assert.ok('routes' in selected)
  assert.equal(selected.population, 1)
  assert.throws(() => run(['cost', dir, '--answer=missing.md']), /answer/)
  assert.throws(() => run(['cost', dir, '--answer=']), /answer/)
  assert.throws(() => run(['cost', dir, '--explain', '--explain']), /Expected/)
  assert.throws(() => run(['lint', dir, '--answer=topic/README.md']), /Expected/)
  assert.throws(() => run(['lint', dir, 'bad']), /Expected/)
  assert.throws(() => run(['fix', dir]), /Expected/)
})

test('a list selector on a shared starting line keeps the outermost menu', () => {
  const index = '- - [A](a.md)\n- [B](b.md)'
  const wiki = lint(new Map([['README.md', index], ['a.md', 'a'], ['b.md', 'b']]))
  const result = cost(wiki, 'README.md:L1', true)
  assert.equal(result.choices, 2)
  assert.ok('routes' in result)
  assert.deepEqual(result.routes.map(({ file, hops, bytes }) => ({ file, hops, bytes })), [
    { file: 'a.md', hops: 1, bytes: index.length },
    { file: 'b.md', hops: 1, bytes: index.length },
  ])
})

test('an encoded absolute link cannot silently become a relative route', () => {
  const wiki = lint(new Map([['README.md', '[outside](%2Fother.md)'], ['other.md', 'answer']]))
  assert.deepEqual(wiki.report.warnings, ['Outside wiki: README.md:1 -> %2Fother.md'])
  assert.deepEqual(wiki.report.orphaned, ['other.md'])
})

test('GitHub omits breaks in setext anchors and numbers duplicates', () => {
  const files = new Map([
    ['README.md', '[first](topic.md#reviewstatus) [second](topic.md#reviewstatus-1)'],
    ['topic.md', 'Review\nstatus\n======\n\n[A](a.md)\n\nReview  \nstatus\n------\n\n[B](b.md)'],
    ['a.md', 'a'],
    ['b.md', 'b'],
  ])
  const wiki = lint(files)
  assert.deepEqual(wiki.report.broken, [])
  assert.equal(cost(wiki, 'topic.md#reviewstatus').choices, 2)
  assert.equal(cost(wiki, 'topic.md#reviewstatus-1').choices, 1)

  files.set('README.md', '[wrong](topic.md#review-status)')
  assert.deepEqual(lint(files).report.broken, ['README.md:1 -> topic.md#review-status'])
})

test('a longer path can cost less reading even with cycles and a repeated request', () => {
  const entry = '[a](a.md) [b](b.md)'
  const a = 'x'.repeat(80) + '[d](d.md)'
  const b = '[c](c.md)', c = '[d](d.md)'
  const wiki = lint(new Map([
    ['README.md', entry], ['a.md', a], ['b.md', b], ['c.md', c], ['d.md', '[loop](b.md)'],
  ]))
  const result = cost(wiki, '', true, ['b.md', 'd.md', 'd.md'])
  assert.ok('routes' in result)
  assert.equal(result.population, 2)
  assert.equal(result.available, 4)
  assert.deepEqual(result.workload, {
    count: 3, meanHops: 5 / 3, meanBytes: (3 * entry.length + 2 * a.length) / 3,
  })
  assert.deepEqual(result.routes[1], {
    file: 'd.md', requests: 2, hops: 2, bytes: entry.length + a.length,
    path: ['README.md', 'a.md', 'd.md'], bits: 1, minimumBytes: entry.length + b.length + c.length,
    incoming: 2, outgoing: 1, approaches: 1,
  })
  assert.deepEqual(result.distributions.hops, {
    count: 2, min: 1, mean: 1.5, standardDeviation: 0.5, p50: 1, p90: 2, p99: 2, max: 2,
  })
  assert.equal(result.distributions.choices?.count, 5)
  for (const method of Object.values(result.methods)) {
    assert.ok(method.meaning && method.limit && method.reference.startsWith('https://'))
  }
})

test('empty samples differ from a real zero-hop link back to the entrance', () => {
  const wiki = lint(new Map([['README.md', '[a](a.md)'], ['a.md', '[up](README.md)']]))
  const empty = cost(wiki, '', true, [])
  assert.ok('workload' in empty)
  assert.equal(empty.workload, null)
  assert.equal(empty.distributions.hops, null)
  assert.equal(empty.population, 0)
  assert.equal(empty.choices, 1)
  const up = cost(wiki, 'a.md', true)
  assert.ok('routes' in up)
  assert.equal(up.hops, 0)
  assert.equal(up.bytes, 0)
  assert.deepEqual(up.routes[0]?.path, ['README.md'])
})

test('count equally short approaches once per parent and follow the cheaper tie', () => {
  const wiki = lint(new Map([
    ['README.md', '[a](a.md) [b](b.md)'], ['a.md', '[x](d.md) [again](d.md)'],
    ['b.md', '[x](d.md)'], ['d.md', 'answer'],
  ]))
  const detail = cost(wiki, 'a.md', true)
  assert.ok('routes' in detail)
  assert.equal(detail.routes[0]?.approaches, 2)
  assert.equal(detail.routes[0]?.incoming, 2)
  assert.deepEqual(detail.routes[0]?.path, ['README.md', 'b.md', 'd.md'])
  assert.equal(detail.distributions.choices?.count, 1)
})

test('the widest menu breaks ties by path across inventory orders', () => {
  const files = new Map([['z.md', '[up](README.md)'], ['README.md', '[z](z.md)']])
  for (const input of [files, new Map([...files].reverse())]) {
    const detail = cost(lint(input), '', true)
    assert.ok('widest' in detail)
    assert.equal(detail.widest, 'README.md')
  }
})

test('scope paths may start with dashes and escape reserved option names', t => {
  const dir = mkdtempSync(join(tmpdir(), 'scope-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  writeFileSync(join(dir, 'README.md'), '[flags](--flags.md) [option](--percentile=99.md)')
  writeFileSync(join(dir, '--flags.md'), '[up](README.md)')
  writeFileSync(join(dir, '--percentile=99.md'), '# More\n\n[up](README.md)')
  const up = { hops: 0, bytes: 0, choices: 1 }
  for (const path of ['--flags.md', './--flags.md', './--percentile=99.md#more']) {
    assert.deepEqual(run(['cost', dir, path, '--percentile=90']).output, up)
  }
  assert.throws(() => run(['cost', dir, '--percentile=99.md']), /percentile/)
  assert.throws(() => run(['cost', dir, '--flags.md', './--flags.md']), /Expected/)
})

test('discover and vary the percentile without changing integrity, demand or the fixed summaries', t => {
  const help = run(['cost', '--help']).output
  assert.ok('parameters' in help)
  assert.equal(help.parameters.percentile.default, 90)
  assert.match(help.objective, /correctness/)
  const dir = mkdtempSync(join(tmpdir(), 'audit-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const root = '[a](a.md)', a = '[b](b.md)'
  writeFileSync(join(dir, 'README.md'), root)
  writeFileSync(join(dir, 'a.md'), a)
  assert.throws(() => run(['cost', dir, '--percentile=1']), /lint/)
  writeFileSync(join(dir, 'b.md'), 'answer')

  const args = ['cost', dir, '--answer=a.md', '--answer=b.md', '--answer=b.md']
  const prior = run([...args, '--explain']).output
  const median = run([...args, '--percentile=50', '--explain']).output
  assert.ok('routes' in prior && 'routes' in median)
  assert.equal(prior.percentile, 90)
  assert.equal(prior.hops, 2)
  assert.equal(median.percentile, 50)
  assert.equal(median.hops, 1)
  assert.equal(median.bytes, root.length)
  assert.equal(median.choices, prior.choices)
  assert.deepEqual(median.distributions, prior.distributions)
  assert.deepEqual(median.workload, prior.workload)
  assert.deepEqual(median.parameters, help.parameters)
  assert.deepEqual(run([...args, '--percentile=1']).output, { percentile: 1, hops: 1, bytes: root.length, choices: 1 })
  assert.deepEqual(run([...args, '--percentile=100']).output, { percentile: 100, hops: 2, bytes: root.length + a.length, choices: 1 })
  for (const value of ['', '0', '-1', '101', '2.5', '1e1', 'NaN']) {
    assert.throws(() => run([...args, '--percentile=' + value]), /percentile/)
  }
  assert.throws(() => run([...args, '--percentile=90', '--percentile=50']), /Expected/)
  assert.throws(() => run(['lint', dir, '--percentile=50']), /Expected/)
  const empty = lint(new Map([['README.md', '']]))
  assert.throws(() => cost(empty, '', false, undefined, Infinity), /percentile/)
  assert.deepEqual(cost(empty, '', false, undefined, 99), { percentile: 99, hops: null, bytes: null, choices: 0 })
})

test('a cheaper route can lose the exception a reader needs', () => {
  const entry = '[reviews](index.md)'
  const link = '[approval](answer.md)'
  const exception = 'An earlier approval may refer to another commit.'
  const files = new Map([
    ['README.md', entry], ['index.md', exception + '\n' + link], ['answer.md', 'Read the recorded verdict.'],
  ])
  const before = cost(lint(files), '', false, ['answer.md'])
  files.set('index.md', link)
  const after = cost(lint(files), '', false, ['answer.md'])
  assert.equal(before.hops, after.hops)
  assert.equal(before.choices, after.choices)
  assert.equal(before.bytes, entry.length + exception.length + 1 + link.length)
  assert.equal(after.bytes, entry.length + link.length)
  assert.ok(![...files.values()].some(text => text.includes(exception)))
})
