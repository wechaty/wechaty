/**
 * Global TCK adapter registry (`setTCKConfig` / `getTCKConfig`).
 *
 * Why this module exists:
 * Allows flat `node:test` suite files (`src/suites/*.test.ts`) to resolve the
 * active `WechatyTCKAdapter` without wrapper boilerplate, defaulting to
 * `mockPreset` when run directly via `node --test`, `deno test`, or Chromium.
 *
 * The registered adapter is wrapped so every session's bot is watched by the
 * unexpected-error ledger (`./unexpected-errors.ts`, RFC #3315 C1). The wrapper
 * inherits from the adapter and overrides only `createSession()`, so
 * class-based adapters keep their methods and `this`.
 */

import mockPreset from './presets/mock.ts'
import type { WechatyTCKAdapter } from './types.ts'
import { watchUnexpectedErrors } from './unexpected-errors.ts'

/** Returns `adapter` with `createSession()` also watching each session's bot for unexpected errors. */
function withUnexpectedErrorLedger (adapter: WechatyTCKAdapter): WechatyTCKAdapter {
  const wrapped: WechatyTCKAdapter = Object.create(adapter)
  wrapped.createSession = async (options) => {
    const session = await adapter.createSession(options)
    watchUnexpectedErrors(session.bot)
    return session
  }
  return wrapped
}

let activeConfig: WechatyTCKAdapter = withUnexpectedErrorLedger(mockPreset)

/** Sets the active `WechatyTCKAdapter` for subsequent TCK suites. */
export function setTCKConfig (adapter: WechatyTCKAdapter): void {
  activeConfig = withUnexpectedErrorLedger(adapter)
}

/**
 * Returns the active `WechatyTCKAdapter` (defaults to `PuppetMock`). It
 * inherits every property of the adapter passed to `setTCKConfig()`, with
 * `createSession()` wrapped to watch for unexpected bot errors.
 */
export function getTCKConfig (): WechatyTCKAdapter {
  return activeConfig
}
