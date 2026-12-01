/**
 * Public entry point for `wechaty-puppet/tck`.
 *
 * Why this module exists:
 * Exposes the canonical Layer 1 Puppet SPI Technology Compatibility Kit
 * (`runPuppetTCK`) directly from `wechaty-puppet` so any puppet provider can
 * run offline/static and authenticated SPI conformance suites without depending
 * on `wechaty-puppet-mock` or `wechaty`.
 *
 * Architectural boundaries:
 * Imports only from `wechaty-puppet` internal sources (`../mods/mod.ts`).
 */

export {
  runPuppetTCK,
  type PuppetTCKAuthenticatedOptions,
  type PuppetTCKOptions,
} from './puppet-tck.ts'
