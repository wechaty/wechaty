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

import { setup } from './helpers.ts'
import { resetOutcomes } from './outcomes.ts'
import mockPreset from './presets/mock.ts'
import type { WechatyTCKAdapter, WechatyTCKSession } from './types.ts'
import { watchUnexpectedErrors } from './unexpected-errors.ts'

let activeConfig: WechatyTCKAdapter = mockPreset

/** Validate and snapshot the adapter profile before use. Probing runs excluded actions. */
export function setTCKConfig (adapter: WechatyTCKAdapter, probeExcluded = false): void {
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
 * is a setup step: its failure fails the test (RFC #3344 I2).
 */
export async function createTCKSession (
  options?: { autoLogin?: boolean },
): Promise<WechatyTCKSession> {
  const session = await setup('createSession', () => activeConfig.createSession(options))
  watchUnexpectedErrors(session.bot)
  return session
}
