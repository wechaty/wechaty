/** One scorecard drives text and JSON. Execution success and level are independent. */
import type { Catalog } from './catalog.ts'
import type { Result } from './runner.ts'
import type { UnexpectedErrorReport } from '../unexpected-errors.ts'

/** Classify complete inventories only. Never promote a missing level by vacuous truth. */
export function report (adapter: string, catalog: Catalog, results: Result[], errors: string[], unexpectedErrors: UnexpectedErrorReport, grep?: string) {
  const cases = results.map(row => ({ ...row, level: catalog[row.id]![0], title: catalog[row.id]![1] }))
  const passed = cases.filter(c => c.status === 'PASS').length
  const failed = cases.filter(c => c.status === 'FAIL').length
  const skipped = cases.filter(c => c.status === 'SKIPPED')
  const notRun = cases.filter(c => c.status === 'NOT_RUN')
  const levels = Array.from({ length: 6 }, (_, level) => {
    const rows = cases.filter(c => c.level === level)
    const count = rows.filter(c => c.status === 'PASS').length
    const total = rows.length
    const state = !total ? 'Unselected' : count === total ? 'Complete'
      : rows.every(c => c.status === 'SKIPPED') ? 'Skipped' : 'Partial'
    return { level, passed: count, total, state }
  })
  const ids = new Set(results.map(r => r.id))
  const valid = !errors.length && ids.size === cases.length
    && (grep !== undefined || Object.keys(catalog).every(id => ids.has(id)))
  const grade = grep !== undefined || !valid || levels.some(l => !l.total) ? null
    : levels.find(l => l.state !== 'Complete')?.level ?? 5
  const verdict = valid && passed > 0 && !failed && !unexpectedErrors.count && !notRun.length ? 'PASS' : 'FAIL'
  return { adapter, verdict, grade, levels, grep, cases, passed, failed, skipped, notRun, inventoryErrors: errors, unexpectedErrors }
}

/** Show selected denominators and distinguish an ungraded filter from Level 0. */
export function render (card: ReturnType<typeof report>) {
  return [
    'Wechaty TCK', 'Provider: ' + card.adapter, 'Verdict: ' + card.verdict,
    'Classification: ' + (card.grade === null ? 'Ungraded' : 'Level ' + card.grade),
    ...card.levels.map(({ level, passed, total, state }) => {
      const fill = total ? Math.floor(20 * passed / total) : 0
      return 'Level ' + level + '   ' + '█'.repeat(fill) + '░'.repeat(20 - fill) + '  ' + state + ' (' + passed + '/' + total + ')'
    }),
    ...card.cases.map(c => c.status.padEnd(10) + '[' + c.id + '] ' + c.title + (c.reason ? ' — ' + c.reason : '')),
    ...card.inventoryErrors,
    'Passed: ' + card.passed + ' | Failed: ' + card.failed + ' | Skipped: ' + card.skipped.length + ' | Not run: ' + card.notRun.length,
    'Unexpected bot errors: ' + card.unexpectedErrors.count,
  ].join('\n')
}
