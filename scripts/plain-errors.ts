#!/usr/bin/env node
/**
 * Ratchet for plain `new Error(` in package sources (wechaty/wechaty#3320).
 *
 * GError is the required error class of the ecosystem (wechaty/wechaty#3315):
 * a plain `Error` reaches callers and the wire as `Code.Unknown`. Converting
 * every one at once is not practical, so each workspace package has a
 * baseline count in `PLAIN_ERROR_BASELINES`, and the count may only go down.
 *
 *   node scripts/plain-errors.ts check    exit 1 and list the problems
 *   node scripts/plain-errors.ts update   write the current counts as baselines
 *
 * `scripts/plain-errors.test.ts` runs the check in `npm test` on Node and Deno.
 * A count above its baseline is a regression; a count below it must be locked
 * in with `update`, so a later change cannot spend the difference.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { loadWorkspaces, ROOT } from './lockstep.ts'

/** The baseline file, relative to the repository root. */
export const PLAIN_ERROR_BASELINES = '.github/plain-error-baselines.json'

/** A source line that is a comment, whose `new Error(` is not code. */
const COMMENT_LINE = /^\s*(\/\/|\/?\*)/

/**
 * The number of `new Error(` in `source`, ignoring lines that are comments.
 * It is a text count, not a parse: a string containing `new Error(` counts too.
 */
export function countPlainErrors (source: string): number {
  return source.split('\n')
    .filter(line => !COMMENT_LINE.test(line))
    .reduce((count, line) => count + (line.match(/\bnew Error\(/g)?.length ?? 0), 0)
}

/** The non-test `.ts` files under `dir`, recursively (missing `dir`: none). */
function sourceFiles (dir: string): string[] {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return []
  }
  return entries.flatMap(entry => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      return sourceFiles(path)
    }
    return entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts') ? [ path ] : []
  })
}

/** The `new Error(` count in each workspace package's `src/`, by package name. */
export function plainErrorCounts (root = ROOT): Record<string, number> {
  return Object.fromEntries(loadWorkspaces(root).map(({ dir, manifest }) => [
    manifest.name,
    sourceFiles(join(root, dir, 'src'))
      .reduce((count, file) => count + countPlainErrors(readFileSync(file, 'utf8')), 0),
  ]))
}

/**
 * Everything that breaks the ratchet, as readable messages (empty when none):
 * a package above its baseline, below it (lower the baseline), or without one.
 */
export function plainErrorProblems (
  counts: Record<string, number>,
  baselines: Record<string, number>,
): string[] {
  return Object.entries(counts).flatMap(([ name, count ]) => {
    const baseline = baselines[name]
    if (baseline === undefined) {
      return [ `${name} has no baseline in ${PLAIN_ERROR_BASELINES} (run: node scripts/plain-errors.ts update)` ]
    }
    if (count > baseline) {
      return [ `${name} has ${count} new Error(, more than its baseline ${baseline}: throw a GError with a code instead` ]
    }
    if (count < baseline) {
      return [ `${name} has ${count} new Error(, fewer than its baseline ${baseline}: lock it in with node scripts/plain-errors.ts update` ]
    }
    return []
  })
}

/** The baselines stored under `root`. */
export function loadBaselines (root = ROOT): Record<string, number> {
  return JSON.parse(readFileSync(join(root, PLAIN_ERROR_BASELINES), 'utf8'))
}

function main (args: string[]): number {
  switch (args[0]) {
    case 'check': {
      const problems = plainErrorProblems(plainErrorCounts(), loadBaselines())
      for (const problem of problems) {
        console.error(`plain-errors: ${problem}`)
      }
      return problems.length === 0 ? 0 : 1
    }
    case 'update':
      writeFileSync(join(ROOT, PLAIN_ERROR_BASELINES), JSON.stringify(plainErrorCounts(), null, 2) + '\n')
      return 0
    default:
      console.error('usage: node scripts/plain-errors.ts check | update')
      return 2
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exitCode = main(process.argv.slice(2))
}
