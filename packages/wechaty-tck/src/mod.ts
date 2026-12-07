/**
 * Public WinterTC-compatible entry point for `wechaty-tck`.
 *
 * Why this module exists:
 * Exports `WechatyTCKSession`, `WechatyTCKAdapter`, `setTCKConfig`,
 * `getTCKConfig`, `mockConfig`, and portable helpers for custom adapters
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
  createTCKMockWorld,
  type TCKMockWorld,
} from './mock-world.ts'
export { default as mockConfig } from './tck.mock.config.ts'
export type {
  WechatyTCKAdapter,
  WechatyTCKSession,
} from './types.ts'
