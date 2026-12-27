#!/usr/bin/env node
/**
 * Drive the RFC 3344 behavioral inventory once per process. Keep the CLI
 * responsible for loading operator code, teardown and reporting only.
 */
import { execute, pilots } from '../src/behavior/runner.ts'
import { catalog } from '../src/behavior/catalog.ts'
import { report, render } from '../src/behavior/report.ts'
import { accounts } from '../src/behavior/accounts.ts'
import { friends } from '../src/behavior/friends.ts'
import { messages } from '../src/behavior/messages.ts'
import { rooms } from '../src/behavior/rooms.ts'
import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import { registerHooks } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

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


  const { posts } = await import('../src/behavior/posts.ts')
  const scenarios = [...accounts, ...pilots, ...messages, ...friends, ...rooms, ...posts]
  let asynchronousFailure = false
  const unexpected = () => { asynchronousFailure = true }
  process.on('unhandledRejection', unexpected)
  let run: Awaited<ReturnType<typeof execute>>
  let teardownFailed = false
  try {
    run = await execute(adapter, Object.keys(catalog), scenarios, grep === undefined ? undefined : new RegExp(grep))
  } catch (error) {
    const reason = error instanceof Error && error.message === 'Invalid deadline or unknown skip ID'
      ? 'Invalid deadline or unknown skip ID' : 'Invalid adapter configuration or runner failure'
    const selected = grep === undefined ? undefined : new RegExp(grep)
    run = {
      results: Object.keys(catalog).filter(id => !selected || selected.test(id)).map(id => ({ id, status: 'NOT_RUN', reason })),
      errors: [reason],
    }
  } finally {
    try {
      const ms = adapter.timeout ?? (adapter.timeoutSeconds ?? 60) * 1000
      await withWatchdog(Promise.resolve(adapter.teardown?.()), Number.isSafeInteger(ms) && ms <= 86_400_000 ? Math.max(10_000, ms) : 10_000, 'teardown')
    } catch {
      teardownFailed = true
    }
  }
  if (teardownFailed) run.errors.push('Session cleanup failed for adapter')
  if (grep && !run.results.length && !run.errors.length) process.stderr.write('No TCK tests matched --grep ' + JSON.stringify(grep) + '\n')
  // Drain errors queued by completed sessions before freezing the CLI verdict.
  await new Promise(resolve => setTimeout(resolve, 0))
  process.off('unhandledRejection', unexpected)
  if (asynchronousFailure) run.errors.push('action failed due to unhandled rejection')
  const card = report(adapter.name, catalog, run.results, run.errors, unexpectedErrorReport(), grep)
  process.stdout.write(render(card) + '\n')
  if (jsonOut) await fs.writeFile(path.resolve(jsonOut), JSON.stringify(card, null, 2))
  process.exitCode = card.verdict === 'PASS' ? 0 : 1
}

await main()
