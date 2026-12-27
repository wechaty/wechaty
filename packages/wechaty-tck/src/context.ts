/**
 * Backwards-compatible adapter registry for direct consumers of the session
 * helper. The behavioral CLI passes its adapter directly to execute().
 */
import { setup } from './helpers.ts'
import mockPreset from './presets/mock.ts'
import type { WechatyTCKAdapter, WechatyTCKSession } from './types.ts'
import { watchUnexpectedErrors } from './unexpected-errors.ts'

let activeConfig: WechatyTCKAdapter = mockPreset

/** Sets the active `WechatyTCKAdapter` for subsequent TCK suites. */
export function setTCKConfig (adapter: WechatyTCKAdapter): void {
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
