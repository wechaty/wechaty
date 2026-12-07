#!/usr/bin/env node
/**
 * `npx wechaty-tck` CLI runner & Compatibility Scorecard.
 *
 * Why this module exists:
 * Loads a `WechatyTCKAdapter` via `--config <path>` (defaulting to
 * `PuppetMock`), executes `src/suites/*.test.ts` via `node:test`'s
 * `run({ files, isolation: 'none' })`, prints the Passed/Failed/Skipped/Ratio
 * Scorecard, and calls `adapter.teardown?.()` in `finally`.
 */

import fs from 'node:fs/promises'
import path from 'node:path'
import { run } from 'node:test'
import { spec } from 'node:test/reporters'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { setTCKConfig } from '../src/context.ts'
import { withWatchdog } from '../src/helpers.ts'
import mockPreset from '../src/presets/mock.ts'
import type { WechatyTCKAdapter } from '../src/types.ts'

type TCKPresetName = 'mock' | 'service'

interface CliArgs {
  configPath?: string
  grep?: string
  jsonOut?: string
  preset?: TCKPresetName
}

/**
 * Parses CLI flags (`--preset <mock|service>`, `--config <path>`,
 * `--grep <regex>`, `--json <path>`), throwing on missing values, unknown
 * presets, conflicting `--preset` + `--config`, or invalid `--grep` regexes.
 */
function parseArgs (argv: string[]): CliArgs {
  const args: CliArgs = {}
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--preset' || arg === '--config' || arg === '--grep' || arg === '--json') {
      const value = argv[++i]
      if (!value) {
        throw new Error(`${arg} requires a value`)
      }
      if (arg === '--preset') {
        if (value !== 'mock' && value !== 'service') {
          throw new Error(`Invalid --preset "${value}". Expected "mock" or "service".`)
        }
        args.preset = value
      } else if (arg === '--config') args.configPath = value
      else if (arg === '--grep') {
        try {
          // Validate pattern eagerly before starting the test runner.
          // eslint-disable-next-line no-new
          new RegExp(value)
        } catch (err) {
          throw new Error(`Invalid --grep pattern "${value}": ${(err as Error).message}`)
        }
        args.grep = value
      } else {
        args.jsonOut = value
      }
    }
  }
  if (args.preset && args.configPath) {
    throw new Error('Cannot combine --preset and --config; specify one or the other.')
  }
  return args
}

/**
 * Resolves the `WechatyTCKAdapter` from `--preset` (defaulting to `'mock'`) or `--config <path>`.
 */
async function loadAdapter (args: CliArgs): Promise<WechatyTCKAdapter> {
  if (args.configPath) {
    const resolved = path.resolve(process.cwd(), args.configPath)
    const mod = await import(pathToFileURL(resolved).href) as { default?: WechatyTCKAdapter }
    if (!mod.default) {
      throw new Error(`TCK config ${args.configPath} must have a default export`)
    }
    return mod.default
  }

  if (args.preset === 'service') {
    const ext = import.meta.url.endsWith('.js') ? '.js' : '.ts'
    const { default: servicePreset } = await import(`../src/node/presets/service${ext}`) as { default: WechatyTCKAdapter }
    return servicePreset
  }

  return mockPreset
}

/**
 * Entrypoint for the `wechaty-tck` CLI: loads the adapter, runs all TCK
 * suites, tears down the adapter, and prints the Compatibility Scorecard.
 */
async function main (): Promise<void> {
  const args = parseArgs(process.argv.slice(2))
  const { grep, jsonOut } = args
  const adapter = await loadAdapter(args)

  setTCKConfig(adapter)

  const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
  const suitesDir = path.join(pkgRoot, 'src', 'suites')
  const entries = await fs.readdir(suitesDir)
  const ext = import.meta.url.endsWith('.js') ? '.test.js' : '.test.ts'
  const files = entries
    .filter((f) => f.endsWith(ext))
    .sort()
    .map((f) => path.join(suitesDir, f))
  if (files.length === 0) {
    throw new Error(`No TCK suite files (*${ext}) found in ${suitesDir}`)
  }

  let passed = 0
  let failed = 0
  let skipped = 0
  let summarySuccess = true
  let runError: unknown

  try {
    const stream = run({
      files,
      isolation: 'none',
      timeout: Math.max(adapter.timeoutSeconds * 1000 * 10, 60_000),
      ...(grep ? { testNamePatterns: [new RegExp(grep)] } : {}),
    })

    stream.on('test:pass', (ev) => {
      if (ev.details?.type === 'suite') return
      if (ev.skip === 'test name does not match pattern') return
      if (ev.skip !== undefined) skipped++
      else passed++
    })
    stream.on('test:fail', (ev) => {
      if (ev.details?.type === 'suite') return
      failed++
    })
    stream.on('test:summary', (ev) => {
      if (!ev.success) summarySuccess = false
    })

    stream.compose(spec).pipe(process.stdout, { end: false })
    await new Promise<void>((resolve, reject) => {
      stream.on('end', resolve)
      stream.on('error', reject)
    })
  } catch (err) {
    runError = err
  } finally {
    if (adapter.teardown) {
      const teardownTimeoutMs = Math.max(adapter.timeoutSeconds * 1000, 10_000)
      try {
        await withWatchdog(Promise.resolve(adapter.teardown()), teardownTimeoutMs, 'teardown')
      } catch (teardownErr) {
        if (runError !== undefined) {
          process.stderr.write(`TCK teardown failed after run error: ${String(teardownErr)}\n`)
        } else {
          runError = teardownErr
        }
      }
    }
  }

  if (runError !== undefined) {
    throw runError
  }

  const total = passed + failed
  const passRatio = total > 0 ? Math.round((passed / total) * 1000) / 10 : 0
  const scorecard = {
    adapter: adapter.name,
    failed,
    passed,
    passRatio,
    skipped,
  }

  process.stdout.write(
    `\n=== Wechaty TCK Scorecard (${adapter.name}) ===\n` +
    `Passed: ${passed} | Failed: ${failed} | Skipped (Unsupported): ${skipped} | Pass Ratio: ${passRatio}%\n`,
  )

  if (jsonOut) {
    await fs.writeFile(path.resolve(process.cwd(), jsonOut), JSON.stringify(scorecard, null, 2))
  }

  const matchedZero = grep !== undefined && passed + failed + skipped === 0
  if (matchedZero) {
    process.stderr.write(`No TCK tests matched --grep "${grep}"\n`)
  }

  process.exitCode = (failed === 0 && summarySuccess && !matchedZero && (passed + failed + skipped > 0)) ? 0 : 1
}

await main()
