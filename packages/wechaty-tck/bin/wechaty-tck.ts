#!/usr/bin/env node
/**
 * `npx wechaty-tck` CLI runner & Compatibility Scorecard.
 *
 * Why this module exists:
 * Loads a `WechatyTCKAdapter` via `--config <path | ->` (defaulting to
 * `mockPreset`), executes `src/suites/*.test.ts` via `node:test`'s
 * `run({ files, isolation: 'none' })`, prints the Passed/Failed/Skipped/Ratio
 * Scorecard with the unexpected bot errors seen during the run (report-only,
 * RFC #3315 C1: they do not change the exit code yet), and calls
 * `adapter.teardown?.()` in `finally`. It also prints
 * `--help`, `--version`, or a standalone `--preset <mock|service>` config.
 * Argument parsing and the usage text live in `src/node/cli-args.ts`.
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
import { parseCliArgs, TCKUsageError, USAGE, type TCKPresetName } from '../src/node/cli-args.ts'
import { packageJson } from '../src/package-json.ts'
import mockPreset from '../src/presets/mock.ts'
import type { WechatyTCKAdapter } from '../src/types.ts'
import { unexpectedErrorReport } from '../src/unexpected-errors.ts'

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
 * Entrypoint for the `wechaty-tck` CLI: prints help, the version, or a preset
 * config, or loads the adapter, runs all TCK suites, tears down the adapter,
 * and prints the Compatibility Scorecard.
 *
 * Invalid arguments print the reason and a `--help` pointer to `stderr` and set
 * exit code 2 before any adapter is loaded, so a mistyped flag can never fall
 * back to a run against the mock preset.
 */
async function main (): Promise<void> {
  let command
  try {
    command = parseCliArgs(process.argv.slice(2))
  } catch (err) {
    if (!(err instanceof TCKUsageError)) throw err
    process.stderr.write(`wechaty-tck: ${err.message}\nRun 'wechaty-tck --help' for usage.\n`)
    process.exitCode = 2
    return
  }

  const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

  switch (command.kind) {
    case 'help':
      process.stdout.write(USAGE)
      return
    case 'version':
      // package-json.ts is generated only when packing; source checkouts report 0.0.0.
      process.stdout.write(`${packageJson.version || '0.0.0'}\n`)
      return
    case 'preset':
      await printPreset(command.preset, pkgRoot)
      return
  }

  const { configPath, grep, jsonOut } = command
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
  const unexpectedErrors = unexpectedErrorReport()
  const scorecard = {
    adapter: adapter.name,
    failed,
    passed,
    passRatio,
    skipped,
    unexpectedErrors,
  }

  // Report-only (RFC #3315 C1): unexpected bot errors are listed, not yet counted as failures.
  const unexpectedLines = unexpectedErrors.groups
    .map((group) => `  ${group.count}x [${group.codeName}] ${group.message}\n`)
    .join('')
  process.stdout.write(
    `\n=== Wechaty TCK Scorecard (${adapter.name}) ===\n` +
    `Passed: ${passed} | Failed: ${failed} | Skipped (Unsupported): ${skipped} | Pass Ratio: ${passRatio}%\n` +
    `Unexpected bot errors: ${unexpectedErrors.count} (report-only)\n` +
    unexpectedLines,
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
