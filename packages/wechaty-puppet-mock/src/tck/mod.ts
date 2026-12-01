/**
 * Public entry point for `wechaty-puppet-mock/tck`.
 *
 * Exports the Puppet SPI TCK runner (`runPuppetTCK`) and the reusable
 * `createMockWorld` simulation harness.
 */

export {
  runPuppetTCK,
  type PuppetTCKAuthenticatedOptions,
  type PuppetTCKOptions,
} from 'wechaty-puppet/tck'
export {
  createMockWorld,
  createTCKMockWorld,
  type DefaultMockWorld,
  type MockWorld,
  type MockWorldOptions,
  type TCKMockWorld,
} from './harness/mock-world.ts'
