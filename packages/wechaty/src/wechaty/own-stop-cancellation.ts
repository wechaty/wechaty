/**
 * Recognizes failures caused by a deliberate stop of the bot or its puppet,
 * so `Wechaty.emitError()` can log them instead of emitting them
 * (wechaty/wechaty#3315 A4, contract rule 6: our own cancellation is not an
 * error).
 *
 * Background work (event hydration, dirty refreshes) can still be running
 * when `stop()` begins. scopelet then refuses new operations with
 * `ERR_LIFECYCLE_UNSAFE_STATE` and aborts in-flight ones with
 * `ERR_LIFECYCLE_SUPERSEDED`. Those rejections are the expected result of the
 * stop, not faults worth an `error` event.
 *
 * Boundary: this matches on scopelet's stable error `code` strings and on
 * lifecycle state only, never on message text or classes. When scopelet
 * errors become GErrors with a reason (RFC #3315 B3, #3317), the code check
 * here becomes a reason check.
 */
import type { LifecycleState } from 'scopelet'

/** scopelet codes a retiring lifecycle rejects pending and new work with. */
const RETIREMENT_CODES: ReadonlySet<unknown> = new Set([
  'ERR_LIFECYCLE_UNSAFE_STATE',
  'ERR_LIFECYCLE_SUPERSEDED',
])

/** How far down a `cause` chain to look: wrappers such as `GError.from()` add one level each. */
const MAX_CAUSE_DEPTH = 8

/**
 * True when `state` is retiring or retired by request: `stopping`, or
 * `stopped` after at least one run. A never-started lifecycle
 * (`generation: 0`) and a `failed` one do not count, so "used before
 * `start()`" and crashes still surface.
 */
function isStoppedByRequest (state: LifecycleState): boolean {
  return state.kind === 'stopping'
    || (state.kind === 'stopped' && state.generation > 0)
}

/** True when `error` or any error in its `cause` chain carries a retirement code. */
function hasRetirementCode (error: unknown): boolean {
  let current: unknown = error
  for (let depth = 0; depth <= MAX_CAUSE_DEPTH && current !== null && typeof current === 'object'; depth++) {
    if (RETIREMENT_CODES.has((current as { code?: unknown }).code)) {
      return true
    }
    current = (current as { cause?: unknown }).cause
  }
  return false
}

/**
 * Whether `error` is a cancellation caused by a deliberate stop: it carries
 * a scopelet retirement code (directly or as a `cause`), at least one of
 * `states` (the bot's, the puppet's) is stopping or stopped after a run, and
 * none of them has failed.
 *
 * A `failed` state wins over a sibling's `stopped`: after a start/stop cycle
 * the puppet stays `stopped` (generation 1), so a later startup failure of the
 * bot would otherwise be hidden although nobody stopped that run.
 *
 * Limit: during a requested stop, a retirement-coded rejection from unrelated
 * misuse is suppressed as well. It is still logged at verbose level.
 *
 * Pure and total: it never throws, whatever `error` is.
 */
function isOwnStopCancellation (
  error  : unknown,
  states : readonly LifecycleState[],
): boolean {
  return !states.some(state => state.kind === 'failed')
    && states.some(isStoppedByRequest)
    && hasRetirementCode(error)
}

export { isOwnStopCancellation }
