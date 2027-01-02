/**
 * Global TCK adapter registry (`setTCKConfig` / `getTCKConfig`) and the
 * session factory the suites use (`createTCKSession`).
 *
 * Why this module exists:
 * Allows flat `node:test` suite files (`src/suites/*.test.ts`) to resolve the
 * active `WechatyTCKAdapter` without wrapper boilerplate, defaulting to
 * `mockPreset` when run directly via `node --test`, `deno test`, or Chromium.
 *
 * The registered adapter is stored and returned unchanged: adapters are user
 * code (class instances with `#private` state, frozen objects), so the registry
 * never wraps or mutates them. Suites open sessions with `createTCKSession()`,
 * which also hands each session's bot to the unexpected-error ledger
 * (`./unexpected-errors.ts`, RFC #3315 C1).
 */

import { Code, GError } from 'gerror'

import { setup } from './helpers.ts'
import { resetOutcomes } from './outcomes.ts'
import mockPreset from './presets/mock.ts'
import type { WechatyTCKAdapter, WechatyTCKSession } from './types.ts'
import { watchUnexpectedErrors } from './unexpected-errors.ts'

let activeConfig: WechatyTCKAdapter = mockPreset
let running = false

/** Pin suite selection until the CLI stream ends. Adapter teardown may restore configuration. */
export function lockTCKConfig (): Disposable {
  if (running) throw new GError('A TCK run is already active', { code: Code.FailedPrecondition })
  running = true
  return { [Symbol.dispose]: () => { running = false } }
}

/** Validate and snapshot the adapter profile before use. Probing runs excluded actions. */
export function setTCKConfig (adapter: WechatyTCKAdapter, probeExcluded = false): void {
  if (running) throw new GError('Cannot replace the adapter during a TCK run', { code: Code.FailedPrecondition })
  resetOutcomes(adapter.unsupportedCapabilities, probeExcluded)
  activeConfig = adapter
}

/** Returns the active `WechatyTCKAdapter` (defaults to `PuppetMock`), exactly as registered. */
export function getTCKConfig (): WechatyTCKAdapter {
  return activeConfig
}

/**
 * Opens a session from the active adapter (`adapter.createSession(options)`,
 * called on the adapter itself) and starts watching its bot for unexpected
 * `error` events. Suites use this instead of calling `createSession()`
 * directly, so every session counts towards the verdict. Opening the session
 * and disposing it are harness steps. Both fail the case even during
 * exclusion probes. Bind the returned handle with await using.
 */
export async function createTCKSession (
  options?: { autoLogin?: boolean },
): Promise<AsyncDisposable & { session: WechatyTCKSession }> {
  const session = await setup('createSession', () => activeConfig.createSession(options))
  watchUnexpectedErrors(session.bot)
  // Preserve the original receiver (including private fields) and keep
  // disposal errors outside the unsupported-action classification.
  return {
    session,
    [Symbol.asyncDispose]: () => setup('session disposal', async () => session[Symbol.asyncDispose]()),
  }
}
