/** Verify paragliding-style thresholds and the independent execution verdict. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { report, render } from './report.ts'
import type { Result } from './runner.ts'
import type { Catalog } from './catalog.ts'

const catalog: Catalog = { a: [0,'start'], b: [1,'text'], c: [2,'media'], d: [3,'room'], e: [4,'tags'], f: [5,'post'] }
const rows: Result[] = Object.keys(catalog).map(id => ({ id, status: 'PASS' }))
const score = (r: Result[], grep?: string) => report('example', catalog, r, [], { count: 0, groups: [] }, grep)

test('first incomplete level caps grade, independent of later passes', () => {
  for (const status of ['FAIL', 'SKIPPED', 'NOT_RUN'] as const) {
    for (const i of rows.keys()) {
      const card = score(rows.map((r, j) => i === j ? { ...r, status } : r))
      assert.equal(card.grade, i)
      assert.equal(card.verdict, status === 'SKIPPED' ? 'PASS' : 'FAIL')
    }
  }
  assert.match(render(score(rows)), /Classification: Level 5/)
  assert.equal(score(rows, '.*').grade, null)
  assert.equal(score(rows.slice(1)).verdict, 'FAIL')
  assert.equal(score(rows.map(r => ({ ...r, status: 'SKIPPED' }))).verdict, 'FAIL')
  assert.equal(score([], 'typo').verdict, 'FAIL')
})

test('cleanup and bot errors preserve grade while malformed inventories never earn one', () => {
  const card = report('mock', catalog, rows, ['Session cleanup failed for a'], { count: 1, groups: [{ count: 1, message: 'private', code: 14, codeName: 'Unavailable' }] })
  assert.equal(card.grade, 5)
  assert.equal(card.verdict, 'FAIL')
  assert.match(render(card), /cleanup failed/)
  assert.match(render(card), /Unavailable/)
  assert.equal(JSON.stringify(card).includes('private'), false)
  for (const id of ['other', 'constructor', 'toString', 'a']) {
    assert.equal(score([...rows, { id, status: 'PASS' }]).verdict, 'FAIL')
  }
  assert.equal(score(rows.slice(0, 1), 'a|b').verdict, 'FAIL')
  assert.match(render(score(rows.slice(0, 1), 'a')), /filtered by --grep "a"/)
})

test('text and JSON preserve each input verdict even with equal totals or duplicate IDs', () => {
  for (const second of ['b', 'a']) {
    const input: Result[] = [{ id: second, status: 'FAIL' }, { id: 'a', status: 'PASS' }]
    const pairs = (items: Result[]) => items.map(({ id, status }) => [id, status]).sort()
    const expected = pairs(input)
    const card = score(input)
    const text = [...render(card).matchAll(/^(PASS|FAIL|NOT_RUN|SKIPPED) +\[([^\]]+)\]/gm)]
      .map(([, status, id]) => [id, status]).sort()
    assert.deepEqual(text, expected)
    assert.deepEqual(pairs(JSON.parse(JSON.stringify(card)).cases), expected)
  }
})
