#!/usr/bin/env node
/**
 * `npx wechaty-tck` CLI runner and verdict.
 *
 * Why this module exists:
 * Loads a `WechatyTCKAdapter` via `--config <path | ->` (defaulting to
 * `mockPreset`), executes `src/suites/*.test.ts` via `node:test`'s
 * `run({ files, isolation: 'none' })`, and calls `adapter.teardown?.()` in
 * `finally`. It then prints a binary PASS or FAIL verdict over the profile it
 * ran (RFC #3344 I1), checking selected IDs against the independent inventory
 * (I12) and reporting the count of each outcome category beneath it:
 * passed, failed, unsupported and not run, each skip listed with its reason
 * (I2, recorded by `src/outcomes.ts`), and the unexpected bot errors (any of
 * them fails the run, RFC #3315 C1). The exit status is 0 only for PASS:
 * every selected ID is accounted for and no failure was recorded. There is no ratio. It also prints
 * `--help`, `--version`, or a standalone `--preset <mock|service>` config.
 * Argument parsing and the usage text live in `src/node/cli-args.ts`.
 *
 * Until capability declarations land (I3), no adapter can declare a domain
 * out of scope, so the profile is always `full`, and a provider's
 * `UNIMPLEMENTED` for a test's own action still counts as unsupported.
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
import { inventoryErrors } from '../src/inventory.ts'
import { parseCliArgs, TCKUsageError, USAGE, type TCKPresetName } from '../src/node/cli-args.ts'
import { skipOutcome } from '../src/outcomes.ts'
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
 * and prints the verdict.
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

  const pattern = grep === undefined ? undefined : new RegExp(grep)
  const observed: string[] = []
  let passed = 0
  let failed = 0
  const unsupportedTests: Array<{ test: string; reason: string }> = []
  const notRunTests: Array<{ test: string; cause: string; detail: string }> = []
  // A skip that did not go through src/outcomes.ts has no category: it fails.
  const unclassifiedSkips: string[] = []
  let summarySuccess = true
  let runError: unknown

  try {
    const stream = run({
      files,
      isolation: 'none',
      timeout: Math.max(adapter.timeoutSeconds * 1000 * 10, 60_000),
      ...(pattern ? { testNamePatterns: [pattern] } : {}),
    })

    stream.on('test:pass', (ev) => {
      if (ev.details?.type === 'suite') return
      if (ev.skip === 'test name does not match pattern') return
      observed.push(ev.name)
      if (ev.skip === undefined && ev.todo === undefined) {
        passed++
        return
      }
      const outcome = skipOutcome(ev.name)
      if (outcome?.category === 'unsupported') {
        unsupportedTests.push({ reason: outcome.reason, test: ev.name })
      } else if (outcome?.category === 'not run') {
        notRunTests.push({ cause: outcome.cause, detail: outcome.detail, test: ev.name })
      } else {
        unclassifiedSkips.push(ev.name)
      }
    })
    stream.on('test:fail', (ev) => {
      if (ev.details?.type === 'suite') return
      observed.push(ev.name)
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

  failed += unclassifiedSkips.length
  const unexpectedErrors = unexpectedErrorReport()
  const ran = passed + failed + unsupportedTests.length + notRunTests.length
  // Missing registrations have no terminal outcome. Keep them separate
  // from explicit skips and failures in the four outcome counts.
  const inventory = inventoryErrors(observed, pattern)
  const matchedZero = grep !== undefined && ran === 0 && inventory.length === 0
  if (matchedZero) {
    process.stderr.write(`No TCK tests matched --grep "${grep}"\n`)
  }
  // RFC #3344 I1: PASS means every selected ID is accounted for and no failure was recorded. A test
  // that did not run never turns the verdict green; an unsupported one may,
  // until declarations (I3) decide what is in scope.
  const verdict = failed === 0
    && notRunTests.length === 0
    && unexpectedErrors.count === 0
    && inventory.length === 0
    && summarySuccess
    && ran > 0
    ? 'PASS'
    : 'FAIL'
  const profile = 'full'
  const scorecard = {
    adapter: adapter.name,
    failed,
    ...(grep === undefined ? {} : { grep }),
    inventoryErrors: inventory,
    notRun: notRunTests,
    passed,
    profile,
    unsupported: unsupportedTests,
    unexpectedErrors,
    verdict,
  }

  const lines = [
    `\n=== Wechaty TCK (${adapter.name}) ===`,
    `Verdict: ${verdict} (profile: ${profile}${grep === undefined ? '' : `, filtered by --grep "${grep}"`})`,
    `Passed: ${passed} | Failed: ${failed} | Unsupported: ${unsupportedTests.length} | Not run: ${notRunTests.length}`,
    ...inventory,
    ...unclassifiedSkips.map((test) => `  failed: ${test} skipped without a category (use notRun() or skipIfUnsupported())`),
    ...unsupportedTests.map(({ reason, test }) => `  unsupported: ${test}: ${reason}`),
    ...notRunTests.map(({ cause, detail, test }) => `  not run (${cause}): ${test}: ${detail}`),
    // RFC #3315 C1: an unexpected bot error fails the run; the groups say which ones.
    `Unexpected bot errors: ${unexpectedErrors.count}`,
    ...unexpectedErrors.groups.map((group) => `  ${group.count}x [${group.codeName}] ${group.message}`),
  ]
  process.stdout.write(lines.join('\n') + '\n')

  if (jsonOut) {
    await fs.writeFile(path.resolve(process.cwd(), jsonOut), JSON.stringify(scorecard, null, 2))
  }

  process.exitCode = verdict === 'PASS' ? 0 : 1
}

await main()
