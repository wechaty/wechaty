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
import mockConfig from '../src/tck.mock.config.ts'
import type { WechatyTCKAdapter } from '../src/types.ts'

interface CliArgs {
  configPath?: string
  grep?: string
  jsonOut?: string
}

function parseArgs (argv: string[]): CliArgs {
  const args: CliArgs = {}
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--config' && argv[i + 1]) args.configPath = argv[++i]
    else if (arg === '--grep' && argv[i + 1]) args.grep = argv[++i]
    else if (arg === '--json' && argv[i + 1]) args.jsonOut = argv[++i]
  }
  return args
}

async function main (): Promise<void> {
  const { configPath, grep, jsonOut } = parseArgs(process.argv.slice(2))
  let adapter: WechatyTCKAdapter = mockConfig

  if (configPath) {
    const resolved = path.resolve(process.cwd(), configPath)
    const mod = await import(pathToFileURL(resolved).href) as { default?: WechatyTCKAdapter }
    if (!mod.default) {
      throw new Error(`TCK config ${configPath} must have a default export`)
    }
    adapter = mod.default
  }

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

  try {
    const stream = run({
      files,
      isolation: 'none',
      timeout: Math.max(adapter.timeoutSeconds * 1000, 10_000),
      ...(grep ? { testNamePatterns: [new RegExp(grep)] } : {}),
    })

    stream.on('test:pass', (ev) => {
      if (ev.nesting === 0) return
      if (ev.skip !== undefined) skipped++
      else passed++
    })
    stream.on('test:fail', (ev) => {
      if (ev.nesting === 0) return
      failed++
    })

    stream.compose(spec).pipe(process.stdout)
    await new Promise<void>((resolve, reject) => {
      stream.on('end', resolve)
      stream.on('error', reject)
    })
  } finally {
    await adapter.teardown?.()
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

  process.exitCode = failed === 0 ? 0 : 1
}

await main()
