/**
 * Public WinterTC-compatible entry point for `wechaty-tck`.
 *
 * Why this module exists:
 * Exports `WechatyTCKSession`, `WechatyTCKAdapter`, `setTCKConfig`,
 * `getTCKConfig`, `mockPreset`, and portable helpers for custom adapters
 * across Node.js, Deno, and browsers.
 */

export {
  getTCKConfig,
  setTCKConfig,
} from './context.ts'
export {
  skipIfUnsupported,
  UnsupportedError,
  waitForFriendshipConfirm,
  waitForMessage,
  withWatchdog,
} from './helpers.ts'
export {
  createSimulatedTCKAdapter,
  type SimulatedRuntimeSession,
  type SimulatedTCKAdapterOptions,
} from './mock-adapter.ts'
export {
  createTCKMockWorld,
  type TCKMockWorld,
} from './mock-world.ts'
export {
  default as mockConfig,
  default as mockPreset,
} from './presets/mock.ts'
export type {
  DirectMessageReceipt,
  WechatyTCKAdapter,
  WechatyTCKSession,
} from './types.ts'
