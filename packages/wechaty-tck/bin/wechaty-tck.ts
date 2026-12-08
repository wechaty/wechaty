#!/usr/bin/env node
/**
 * `npx wechaty-tck` CLI runner & Compatibility Scorecard.
 *
 * Why this module exists:
 * Loads a `WechatyTCKAdapter` via `--config <path | ->` (defaulting to
 * `mockPreset`), or prints a standalone preset config via `--preset <mock|service>`,
 * executes `src/suites/*.test.ts` via `node:test`'s `run({ files, isolation: 'none' })`,
 * prints the Passed/Failed/Skipped/Ratio Scorecard, and calls `adapter.teardown?.()` in `finally`.
 */

import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import { registerHooks } from 'node:module'
import os from 'node:os'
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
 * Reads the preset source file (`mock` or `service`), rewrites internal
 * `wechaty-tck` relative imports to `'wechaty-tck'` so the output is
 * standalone, and writes it to `stdout`.
 */
async function printPreset (preset: TCKPresetName, pkgRoot: string): Promise<void> {
  let srcRoot = path.join(pkgRoot, 'src')
  try {
    await fs.access(path.join(srcRoot, 'presets', 'mock.ts'))
  } catch {
    srcRoot = path.resolve(pkgRoot, '..', '..', 'src')
  }
  const relFile = preset === 'service'
    ? path.join('node', 'presets', 'service.ts')
    : path.join('presets', 'mock.ts')
  const raw = await fs.readFile(path.join(srcRoot, relFile), 'utf8')
  const standalone = raw.replace(/from ['"]\.\.\/(?:\.\.\/)?[^'"]+['"]/g, "from 'wechaty-tck'")
  process.stdout.write(standalone)
}

/**
 * Reads TypeScript/JavaScript adapter config content from `stdin`.
 */
async function readStdin (): Promise<string> {
  if (process.stdin.isTTY) {
    throw new Error('--config - requires configuration input on stdin')
  }
  const chunks: Buffer[] = []
  for await (const chunk of process.stdin) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
  }
  const content = Buffer.concat(chunks).toString('utf8')
  if (!content.trim()) {
    throw new Error('--config - received empty stdin')
  }
  return content
}

/**
 * Resolves the `WechatyTCKAdapter` from `--config <path | ->` (defaulting to `mockPreset`).
 */
async function loadAdapter (configPath?: string): Promise<WechatyTCKAdapter> {
  if (!configPath) {
    return mockPreset
  }

  if (configPath === '-') {
    const content = await readStdin()
    // Canonicalize tmpdir (e.g. /var/folders -> /private/var/folders on macOS) so tmpUrl matches context.parentURL.
    const tmpDir = await fs.realpath(os.tmpdir())
    const tmpFile = path.join(tmpDir, `wechaty-tck-stdin-${process.pid}-${crypto.randomUUID()}.mts`)
    const tmpUrl = pathToFileURL(tmpFile).href
    const cwdBaseUrl = pathToFileURL(path.join(process.cwd(), 'package.json')).href
    await fs.writeFile(tmpFile, content, 'utf8')
    const hook = registerHooks({
      resolve (specifier, context, nextResolve) {
        if (
          context.parentURL === tmpUrl
          && !specifier.startsWith('/')
          && !specifier.startsWith('node:')
          && !specifier.startsWith('file:')
          && !specifier.startsWith('data:')
        ) {
          try {
            return nextResolve(specifier, { ...context, parentURL: cwdBaseUrl })
          } catch (err) {
            if (!specifier.startsWith('.')) {
              return { shortCircuit: true, url: import.meta.resolve(specifier) }
            }
            throw err
          }
        }
        return nextResolve(specifier, context)
      },
    })
    try {
      const mod = await import(tmpUrl) as { default?: WechatyTCKAdapter }
      if (!mod.default) {
        throw new Error('TCK config from stdin must have a default export')
      }
      return mod.default
    } finally {
      hook.deregister()
      await fs.unlink(tmpFile).catch(() => undefined)
    }
  }

  const resolved = path.resolve(process.cwd(), configPath)
  const mod = await import(pathToFileURL(resolved).href) as { default?: WechatyTCKAdapter }
  if (!mod.default) {
    throw new Error(`TCK config ${configPath} must have a default export`)
  }
  return mod.default
}

/**
 * Entrypoint for the `wechaty-tck` CLI: prints a preset config when
 * `--preset` is given, or loads the adapter, runs all TCK suites, tears down
 * the adapter, and prints the Compatibility Scorecard.
 */
async function main (): Promise<void> {
  const { configPath, grep, jsonOut, preset } = parseArgs(process.argv.slice(2))
  const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

  if (preset) {
    await printPreset(preset, pkgRoot)
    return
  }

  const adapter = await loadAdapter(configPath)

  setTCKConfig(adapter)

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
