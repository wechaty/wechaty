/**
 * Browser-portable entry point for `wechaty-puppet-mock/tck`.
 *
 * Exports only Web-Standard / WinterTC-compatible helpers (`createMockWorld`)
 * with no `node:*` imports so Chromium and browser bundles resolve cleanly.
 */

export {
  createMockWorld,
  createTCKMockWorld,
  type DefaultMockWorld,
  type MockWorld,
  type MockWorldOptions,
  type TCKMockWorld,
} from './harness/mock-world.ts'
