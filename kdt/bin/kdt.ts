/**
 * By Codex for Huanᶜ. Discover the complete selection before spawning any agents.
 * Listing and normal repository tests require no login or inference.
 */
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { agentCompletion, agents } from '../src/agent.ts'
import { discover } from '../src/markdown.ts'
import { runSuite } from '../src/kdt.ts'

const usage = `node kdt/bin/kdt.ts (--list | --agent ${agents.join('|')}) [--model ID] [FILE_OR_DIRECTORY]
Default selection: kdt/suites/.
--agent requests a live run. All four adapters currently return Unrun until independently verified.`

/** Report every planned pair. Exit 1 for unmet expectations and 2 for invalid invocation or an unrun suite. */
async function main () {
  const { values, positionals } = parseArgs({
    options: {
      help: { type: 'boolean', short: 'h' }, list: { type: 'boolean' },
      agent: { type: 'string' }, model: { type: 'string' },
    },
    allowPositionals: true,
  })
  if (values.help) return console.log(usage)
  if (positionals.length > 1 || (values.list ? values.agent || values.model : !values.agent)) throw new Error(usage)
  const units = discover(positionals[0] ?? fileURLToPath(new URL('../suites', import.meta.url)))
  if (values.list) {
    for (const unit of units) {
      console.log(unit.path, '—', unit.title)
      console.log(`  Direction: ${unit.direction}`)
      for (const fixture of unit.fixtures) console.log(`  - ${fixture.title}`)
    }
    return
  }
  const complete = agentCompletion(values.agent!, values.model)
  const report = await runSuite(units, complete)
  const scope = 'Exit status describes this run only, for the selected CLI, model and settings.'
  console.log(JSON.stringify({
    agent: values.agent, model: values.model ?? 'CLI default', scope,
    note: 'No judge calibration or control fixture. This run cannot establish rule effectiveness.', ...report,
  }, null, 2))
  process.exitCode = reportExitCode(report)
}

/** Summarize one run without interpreting inconclusive observations as software failures. */
export function reportExitCode (report: Awaited<ReturnType<typeof runSuite>>) {
  if (report.totals['Unrun']) return 2
  return report.pairs.some(p => !p.satisfied) ? 1 : 0
}

/** Route terminal and runner cancellation through the process group's synchronous exit cleanup. */
export function installInterruptHandlers () {
  process.once('SIGINT', () => process.exit(130))
  process.once('SIGTERM', () => process.exit(143))
}

if (import.meta.main) {
  installInterruptHandlers()
  main().catch(error => {
    console.error(error.message)
    process.exitCode = 2
  })
}
