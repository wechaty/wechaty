/**
 * Global TCK adapter registry (`setTCKConfig` / `getTCKConfig`).
 *
 * Why this module exists:
 * Allows flat `node:test` suite files (`src/suites/*.test.ts`) to resolve the
 * active `WechatyTCKAdapter` without wrapper boilerplate, defaulting to
 * `mockPreset` when run directly via `node --test`, `deno test`, or Chromium.
 */

import mockPreset from './presets/mock.ts'
import type { WechatyTCKAdapter } from './types.ts'

let activeConfig: WechatyTCKAdapter = mockPreset

/** Sets the active `WechatyTCKAdapter` for subsequent TCK suites. */
export function setTCKConfig (adapter: WechatyTCKAdapter): void {
  activeConfig = adapter
}

/** Returns the active `WechatyTCKAdapter` (defaults to `PuppetMock`). */
export function getTCKConfig (): WechatyTCKAdapter {
  return activeConfig
}
