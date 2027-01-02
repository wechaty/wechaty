/**
 * Colocated tests for `src/node/cli-args.ts` and the `bin/wechaty-tck.ts`
 * argument contract.
 *
 * Why this module exists:
 * Pins that every invocation either maps to exactly one command or fails as a
 * usage error, so an unknown or mistyped flag can never start a run against the
 * mock preset. The CLI checks run the real bin under Node.js; Deno skips them,
 * as the other bin checks in this package do.
 */

import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import path from 'node:path'
import { describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { parseCliArgs, TCKUsageError, USAGE } from './cli-args.ts'

const CLI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'bin', 'wechaty-tck.ts')

describe('parseCliArgs()', () => {
  test('maps each documented invocation to one command', () => {
    assert.deepEqual(parseCliArgs(['--probe-excluded']), { kind: 'run', configPath: undefined, grep: undefined, jsonOut: undefined, probeExcluded: true })
    assert.deepEqual(parseCliArgs([]), { kind: 'run', configPath: undefined, grep: undefined, jsonOut: undefined })
    assert.deepEqual(
      parseCliArgs(['--config', './tck.config.ts', '--grep', 'AUTH', '--json', './scorecard.json']),
      { kind: 'run', configPath: './tck.config.ts', grep: 'AUTH', jsonOut: './scorecard.json' },
    )
    assert.deepEqual(parseCliArgs(['--config', '-']), { kind: 'run', configPath: '-', grep: undefined, jsonOut: undefined })
    assert.deepEqual(parseCliArgs(['--config=./a.ts']), { kind: 'run', configPath: './a.ts', grep: undefined, jsonOut: undefined })
    assert.deepEqual(parseCliArgs(['--preset', 'mock']), { kind: 'preset', preset: 'mock' })
    assert.deepEqual(parseCliArgs(['--preset', 'service']), { kind: 'preset', preset: 'service' })
    assert.deepEqual(parseCliArgs(['--version']), { kind: 'version' })
  })

  test('--help and -h win over other valid options', () => {
    assert.deepEqual(parseCliArgs(['--help']), { kind: 'help' })
    assert.deepEqual(parseCliArgs(['-h']), { kind: 'help' })
    assert.deepEqual(parseCliArgs(['--config', './a.ts', '--help']), { kind: 'help' })
    assert.deepEqual(parseCliArgs(['--version', '-h']), { kind: 'help' })
  })

  test('rejects anything it does not understand as a usage error', () => {
    const cases: Array<[string[], RegExp]> = [
      [['--confg', './a.ts'], /Unknown option '--confg'/],
      [['--verbose'], /Unknown option '--verbose'/],
      [['-x'], /Unknown option '-x'/],
      [['./tck.config.ts'], /Unexpected argument/],
      [['--config'], /argument missing/],
      [['--config', '--grep', 'AUTH'], /ambiguous/],
      [['--config='], /'--config' requires a non-empty value/],
      [['--preset', 'service', '--probe-excluded'], /cannot be combined/],
      [['--preset', 'puppeteer'], /Invalid --preset "puppeteer"/],
      [['--preset', 'mock', '--config', './a.ts'], /cannot be combined with --config/],
      [['--preset', 'mock', '--grep', 'AUTH', '--json', 'o.json'], /cannot be combined with --grep, --json/],
      [['--grep', '('], /Invalid --grep pattern "\("/],
    ]
    for (const [argv, message] of cases) {
      assert.throws(
        () => parseCliArgs(argv),
        (err: unknown) => err instanceof TCKUsageError && message.test(err.message),
        `argv ${JSON.stringify(argv)}`,
      )
    }
  })

  test('USAGE documents every option the parser accepts', () => {
    for (const flag of ['--config', '--grep', '--json', '--probe-excluded', '--preset', '-h, --help', '--version']) {
      assert.ok(USAGE.includes(flag), `USAGE mentions ${flag}`)
    }
  })
})

interface CliResult { code: number | null, stdout: string, stderr: string }

/** Runs the bin with a bound timeout and resolves with its exit code and output. */
function runCli (args: string[]): Promise<CliResult> {
  return new Promise((resolve, reject) => {
    execFile(process.execPath, [CLI, ...args], { timeout: 30_000 }, (err, stdout, stderr) => {
      if (err && typeof err.code !== 'number') {
        reject(err)
        return
      }
      resolve({ code: err ? err.code as number : 0, stdout, stderr })
    })
  })
}

describe('wechaty-tck bin arguments', () => {
  test('--help prints usage and exits 0 without running suites', async t => {
    if ('Deno' in globalThis) {
      t.skip('execFile node CLI check runs under Node.js')
      return
    }
    for (const flag of ['--help', '-h']) {
      const { code, stdout, stderr } = await runCli([flag])
      assert.equal(code, 0, `${flag} exit code`)
      assert.equal(stdout, USAGE)
      assert.equal(stderr, '')
    }
  })

  test('--version prints one version line and exits 0', async t => {
    if ('Deno' in globalThis) {
      t.skip('execFile node CLI check runs under Node.js')
      return
    }
    const { code, stdout } = await runCli(['--version'])
    assert.equal(code, 0)
    assert.match(stdout, /^\d+\.\d+\.\d+\S*\n$/)
  })

  test('a mistyped flag exits 2 with a usage hint instead of running the mock preset', async t => {
    if ('Deno' in globalThis) {
      t.skip('execFile node CLI check runs under Node.js')
      return
    }
    const { code, stdout, stderr } = await runCli(['--confg', './tck.config.ts'])
    assert.equal(code, 2)
    assert.equal(stdout, '', 'no suite output or scorecard')
    assert.match(stderr, /^wechaty-tck: Unknown option '--confg'/)
    assert.match(stderr, /Run 'wechaty-tck --help' for usage\.\n$/)
  })
})
