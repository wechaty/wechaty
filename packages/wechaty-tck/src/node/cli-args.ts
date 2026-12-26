/**
 * Command-line parsing for the `wechaty-tck` bin (`bin/wechaty-tck.ts`).
 *
 * Why this module exists:
 * The CLI certifies an adapter, so a flag it does not understand must never
 * fall through to a run. A mistyped `--config` once ran the built-in mock
 * preset and reported a green scorecard. This module turns `argv` into one
 * {@link TCKCliCommand} or throws {@link TCKUsageError}; the bin owns all I/O,
 * exit codes, and the test run itself.
 *
 * Boundaries: Node.js / Deno only (`node:util` `parseArgs`), so it lives under
 * `src/node/` and stays out of the web-platform `src/` entry and browser suite.
 */
import { parseArgs } from 'node:util'

/** Built-in adapter configurations that `--preset` can print. */
export type TCKPresetName = 'mock' | 'service'

/**
 * What one CLI invocation asks for. Each kind carries only the options valid
 * for it, so the bin cannot act on a combination the parser rejected.
 */
export type TCKCliCommand =
  | { kind: 'help' }
  | { kind: 'version' }
  | { kind: 'preset', preset: TCKPresetName }
  | { kind: 'run', configPath?: string, grep?: string, jsonOut?: string, probeExcluded?: boolean }

/**
 * Invalid command-line arguments. The bin reports it with a pointer to
 * `--help` and exits with code 2, distinct from test failures (exit 1).
 */
export class TCKUsageError extends Error {

  override name = 'TCKUsageError'

}

/** Help text printed by `--help`. Keep it in step with the README's CLI section. */
export const USAGE = `Usage: wechaty-tck [options]

Run the Wechaty TCK suites against a puppet adapter and print a PASS or FAIL verdict.
Without --config, the suites run against the built-in mock preset.

Options:
  --config <path|->  Load the adapter from a module's default export,
                     or from stdin with "-"
  --grep <regex>     Run only tests whose names match <regex>
  --probe-excluded   Also execute selected excluded actions to detect stale declarations
  --json <path>      Also write the verdict and its counts as JSON to <path>
  --preset <name>    Print the "mock" or "service" preset config and exit
  -h, --help         Show this help and exit
  --version          Show the version and exit

Examples:
  wechaty-tck
  wechaty-tck --preset service | wechaty-tck --config -
  wechaty-tck --config ./tck.config.ts --grep AUTH --json ./scorecard.json

Exit codes:
  0  PASS: all selected in-scope tests passed, at least one ran, and
     the bot emitted no unexpected error
  1  FAIL: a test failed or did not run, the bot emitted an unexpected
     error, no test ran, or the run could not complete
  2  invalid command-line arguments
`

const OPTIONS = {
  config: { type: 'string' },
  grep: { type: 'string' },
  help: { type: 'boolean', short: 'h' },
  json: { type: 'string' },
  preset: { type: 'string' },
  'probe-excluded': { type: 'boolean' },
  version: { type: 'boolean' },
} as const

/**
 * Runs `node:util` `parseArgs` in strict mode, which rejects unknown options,
 * positional arguments, and missing or dash-leading values.
 */
function parseStrict (argv: readonly string[]) {
  try {
    return parseArgs({ args: [...argv], options: OPTIONS, strict: true, allowPositionals: false }).values
  } catch (err) {
    // node:util reports every syntax problem as ERR_PARSE_ARGS_*; anything else is a bug.
    if ((err as { code?: string }).code?.startsWith('ERR_PARSE_ARGS_')) {
      throw new TCKUsageError((err as Error).message, { cause: err })
    }
    throw err
  }
}

/**
 * Parses CLI arguments (without the `node` and script entries) into a command.
 *
 * Contract:
 * - `--help` wins over every other valid option, then `--version`.
 * - `--preset` stands alone: it prints a config, so run options would be ignored.
 * - String options require a non-empty value; `--grep` must be a valid RegExp.
 *
 * @throws {TCKUsageError} on unknown options, positional arguments, missing or
 *   empty values, an unknown preset, conflicting options, or an invalid regex.
 */
export function parseCliArgs (argv: readonly string[]): TCKCliCommand {
  const values = parseStrict(argv)

  if (values.help) return { kind: 'help' }
  if (values.version) return { kind: 'version' }

  for (const name of ['config', 'grep', 'json', 'preset'] as const) {
    if (values[name] === '') {
      throw new TCKUsageError(`Option '--${name}' requires a non-empty value`)
    }
  }

  if (values.preset !== undefined) {
    if (values.preset !== 'mock' && values.preset !== 'service') {
      throw new TCKUsageError(`Invalid --preset "${values.preset}". Expected "mock" or "service".`)
    }
    const extra = (['config', 'grep', 'json', 'probe-excluded'] as const).filter(name => values[name] !== undefined)
    if (extra.length > 0) {
      throw new TCKUsageError(
        `--preset prints a config and exits; it cannot be combined with ${extra.map(name => `--${name}`).join(', ')}`,
      )
    }
    return { kind: 'preset', preset: values.preset }
  }

  if (values.grep !== undefined) {
    try {
      // Validate eagerly so a bad pattern fails before any adapter starts.
      // eslint-disable-next-line no-new
      new RegExp(values.grep)
    } catch (err) {
      throw new TCKUsageError(`Invalid --grep pattern "${values.grep}": ${(err as Error).message}`, { cause: err })
    }
  }

  return {
    kind: 'run', configPath: values.config, grep: values.grep, jsonOut: values.json,
    ...(values['probe-excluded'] ? { probeExcluded: true } : {}),
  }
}
