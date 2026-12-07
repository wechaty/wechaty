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
 * Re-exports the TCK runner and option types from `./puppet-tck.ts`, which
 * depends only on `node:test`, `node:assert/strict`, `file-box`, and
 * `../mods/mod.ts`.
 */

export {
  runPuppetTCK,
  type PuppetTCKAuthenticatedOptions,
  type PuppetTCKOptions,
} from './puppet-tck.ts'
