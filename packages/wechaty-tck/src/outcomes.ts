/**
 * Why a TCK test did not pass or fail: the outcome categories of RFC #3344 I2.
 *
 * Why this module exists:
 * `node:test` reports every `t.skip()` alike, so the CLI cannot tell a feature
 * the provider does not offer from a peer the adapter did not configure. Each
 * skip goes through this ledger instead, keyed by test name, and the CLI reads
 * the category back when it scores the run (`bin/wechaty-tck.ts`):
 *
 * - **unsupported:** the test requires a domain explicitly excluded
 *   before setup (RFC #3344 I3).
 * - **not run:** the test could not start for a named reason: an adapter
 *   option, a missing peer, or a harness constraint. It never makes a
 *   verdict green (I1).
 *
 * A skip that bypasses this ledger is unclassified, and the CLI fails it.
 * The ledger lives in module state because the CLI runs the suites in its own
 * process (`isolation: 'none'`), as the unexpected-error ledger does.
 */

import { createProfile } from './inventory.ts'

/** Why a test did not run. The set is closed: a new cause is a spec change. */
export type NotRunCause = 'adapter option' | 'missing peer' | 'no peer observer' | 'harness constraint'

/** The category of a test that skipped. */
export type SkipOutcome =
  | { category: 'unsupported'; reason: string }
  | { category: 'not run'; cause: NotRunCause; detail: string }

const skips = new Map<string, SkipOutcome>()

/** The same pre-run snapshot governs suite execution and the CLI verdict. */
export let profile = createProfile()

/** Validate before replacing the active profile or clearing prior outcomes. */
export function resetOutcomes (excluded: Parameters<typeof createProfile>[0], probeExcluded: boolean) {
  profile = createProfile(excluded)
  probing = probeExcluded
  skips.clear()
}

/** Only an explicit diagnostic run may attempt excluded actions. */
export let probing = false

/** The part of a `node:test` context this module needs. */
interface SkippableTest {
  name: string
  skip: (message?: string) => void
}

/**
 * Marks the test "not run" for `cause`, naming in `detail` what is missing
 * (for example `findAccepter not configured`), and skips it.
 */
export function notRun (t: SkippableTest, cause: NotRunCause, detail: string): void {
  skips.set(t.name, { category: 'not run', cause, detail })
  t.skip(`not run (${cause}): ${detail}`)
}

/** Marks the test "unsupported" with its declaration reason, and skips it. */
export function unsupported (t: SkippableTest, reason: string): void {
  skips.set(t.name, { category: 'unsupported', reason })
  t.skip(`unsupported: ${reason}`)
}

/** The category recorded for the skipped test `name`, or `undefined` if none was. */
export function skipOutcome (name: string): SkipOutcome | undefined {
  return skips.get(name)
}
