/**
 * Ledger of unexpected bot `error` events during a TCK run (RFC #3315 C1,
 * report-only).
 *
 * Why this module exists:
 * A bot `error` event that no test asked for is a conformance signal even when
 * every assertion passes (background hydration, dirty refreshes, teardown
 * races). The ledger counts them so the CLI scorecard can report them. It does
 * not fail tests yet: C1's enforced step comes after the Wechaty API contract
 * (B-6) and lets tests declare expected errors by reason.
 *
 * What it owns:
 * - One `error` listener per bot (`watchUnexpectedErrors()`, idempotent), so a
 *   shared live bot reused across sessions is counted once per event.
 * - Capture windows (`expectingErrors()`): an error emitted while a test is
 *   capturing errors on that bot (`captureBotError()`) is the test's own
 *   result, not an unexpected one.
 * - A report grouped by GError code and message (`unexpectedErrorReport()`).
 *   It covers the whole process: the CLI reads it once, after every suite ran.
 *
 * Boundaries: portable (no `node:*`), so the suites keep running under
 * Node.js, Deno and Chromium. Bots are registered by `createTCKSession()` in
 * `./context.ts`; errors a bot emits before its adapter's `createSession()`
 * resolves are not seen, because the ledger only learns about a bot from the
 * session.
 */

import { Code } from 'gerror'
import type { Wechaty } from 'wechaty'

/** One group of identical unexpected errors. */
export interface UnexpectedErrorGroup {
  /** The GError code (`google.rpc.Code` number). */
  code: number
  /** The code's name, such as `Unknown`, or the number as text if it has none. */
  codeName: string
  message: string
  count: number
}

/** The unexpected bot errors seen so far, grouped by code and message. */
export interface UnexpectedErrorReport {
  /** Total unexpected `error` events across all groups. */
  count: number
  /** Groups in first-seen order. */
  groups: UnexpectedErrorGroup[]
}

const watchedBots = new WeakSet<Wechaty>()
/** Open capture windows per bot; errors on a bot with a window open are expected. */
const captureDepth = new WeakMap<Wechaty, number>()
const groups = new Map<string, UnexpectedErrorGroup>()

const codeNames = new Map<number, string>(
  Object.entries(Code).map(([ name, value ]) => [ value, name ]),
)

/** Reads `code` and `message` from an `error` event detail without trusting its shape. */
function describe (detail: unknown): { code: number, message: string } {
  const raw = detail as { code?: unknown, message?: unknown } | null | undefined
  const code = typeof raw?.code === 'number' ? raw.code : Code.Unknown
  const message = typeof raw?.message === 'string' ? raw.message : String(detail)
  return { code, message }
}

/**
 * Starts counting `bot`'s `error` events that no capture window covers.
 * Idempotent: watching the same bot again adds no second listener.
 */
export function watchUnexpectedErrors (bot: Wechaty): void {
  if (watchedBots.has(bot)) {
    return
  }
  watchedBots.add(bot)
  bot.addEventListener('error', ({ detail }) => {
    if ((captureDepth.get(bot) ?? 0) > 0) {
      return
    }
    const { code, message } = describe(detail)
    const key = `${code}\u0000${message}`
    const group = groups.get(key)
    if (group) {
      group.count++
    } else {
      groups.set(key, { code, codeName: codeNames.get(code) ?? String(code), count: 1, message })
    }
  })
}

/**
 * Runs `fn` with a capture window open on `bot`: `error` events it emits in
 * the meantime belong to the caller and are not counted as unexpected.
 * Windows nest, and the window closes when `fn` settles, also on rejection.
 *
 * Only errors emitted while `fn` is pending are covered: an error that the
 * captured call causes later (after `fn` settled) counts as unexpected. C1's
 * enforced step decides whether that needs a longer window.
 */
export async function expectingErrors<T> (bot: Wechaty, fn: () => Promise<T>): Promise<T> {
  captureDepth.set(bot, (captureDepth.get(bot) ?? 0) + 1)
  try {
    return await fn()
  } finally {
    captureDepth.set(bot, (captureDepth.get(bot) ?? 1) - 1)
  }
}

/** A snapshot of the unexpected errors seen so far; later events do not change it. */
export function unexpectedErrorReport (): UnexpectedErrorReport {
  const snapshot = [ ...groups.values() ].map(group => ({ ...group }))
  return {
    count: snapshot.reduce((total, group) => total + group.count, 0),
    groups: snapshot,
  }
}
