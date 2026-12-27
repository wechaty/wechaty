/** Run the whole scenario inventory on the shared mock across supported runtimes.
 * Pin the level counts independently so deleting both catalog and registration fails. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { unexpectedErrorReport } from '../unexpected-errors.ts'
import mock from '../presets/mock.ts'
import { accounts } from './accounts.ts'
import { messages } from './messages.ts'
import { friends } from './friends.ts'
import { rooms } from './rooms.ts'
import { posts } from './posts.ts'
import { execute, pilots } from './runner.ts'
import { catalog } from './catalog.ts'
import { report } from './report.ts'

test('all mock behaviors have evidence and an independent level assignment', { timeout: 60000 }, async () => {
  const before = unexpectedErrorReport().count
  const run = await execute(mock, Object.keys(catalog), [...accounts,...pilots,...messages,...friends,...rooms,...posts])
  const card = report(mock.name, catalog, run.results, run.errors, { count: unexpectedErrorReport().count - before, groups: [] })
  assert.deepEqual(card.cases.filter(c => c.status !== 'PASS'), [])
  assert.deepEqual(card.levels.map(l => l.passed), [5,6,15,32,12,5])
  assert.equal(card.grade, 5)
  assert.equal(card.verdict, 'PASS')
})
