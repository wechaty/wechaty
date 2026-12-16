/**
 * By Codex for Huanᶜ. Discover the complete selection before spawning any agents.
 * Listing and normal repository tests require no login or inference.
 */
import { execFileSync } from 'node:child_process'
import { dirname } from 'node:path'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { agentCompletion, agents } from './kdt-agent.ts'
import { discover } from './kdt-markdown.ts'
import { historicalPath, isHistorical, runSuite } from './kdt.ts'

const usage = `node scripts/kdt-cli.ts (--list | --agent ${agents.join('|')}) [--model ID] [--k2 FILE] [FILE_OR_DIRECTORY]
Default selection: kdt/. If Git lacks e6987fd8:AGENTS.md, supply its exact bytes with --k2.
--agent requests a live run. All four adapters currently return Unrun until independently verified.`

/** Consult only local history, without fetching missing objects in a partial clone. */
function historicalInput () {
  try {
    return execFileSync('git', ['show', 'e6987fd8ce18df06195cdae72ea6420f7e9a7a96:AGENTS.md'], {
      cwd: dirname(historicalPath), env: { PATH: process.env['PATH'], GIT_NO_LAZY_FETCH: '1' },
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 5000, killSignal: 'SIGKILL',
    })
  } catch {
    return ''
  }
}

/** Report every planned pair. Exit 1 for unmet expectations and 2 for invalid invocation or an unrun suite. */
async function main () {
  const { values, positionals } = parseArgs({
    options: {
      help: { type: 'boolean', short: 'h' }, list: { type: 'boolean' },
      agent: { type: 'string' }, model: { type: 'string' }, k2: { type: 'string' },
    },
    allowPositionals: true,
  })
  if (values.help) return console.log(usage)
  if (positionals.length > 1 || (values.list ? values.agent || values.model || values.k2 : !values.agent)) throw new Error(usage)
  const units = discover(positionals[0] ?? fileURLToPath(new URL('../kdt', import.meta.url)))
  if (values.list) {
    for (const unit of units) {
      console.log(unit.path, '—', unit.title)
      for (const fixture of unit.fixtures) console.log(`  [${fixture.role}] ${fixture.title}`)
    }
    return
  }
  const pinned = units.some(unit => isHistorical(unit.path))
  if (values.k2 && !pinned) throw new Error('--k2 applies only to the bundled historical probe')
  const complete = agentCompletion(values.agent!, values.model)
  const k2 = typeof complete !== 'function' ? ''
    : values.k2 ? readFileSync(values.k2, 'utf8') : pinned ? historicalInput() : ''
  const report = await runSuite(units, complete, k2)
  const scope = 'Exit status describes this run only, for the selected CLI, model and settings.'
  const controls = units.some(unit => unit.fixtures.some(f => f.role === 'control'))
  console.log(JSON.stringify({
    agent: values.agent, model: values.model ?? 'CLI default', scope,
    ...(!controls ? { note: 'No control fixture. Preservation is untested.' } : {}), ...report,
  }, null, 2))
  process.exitCode = reportExitCode(report)
  if (process.exitCode === 2) {
    if (!k2 && report.pairs.some(p => 'reason' in p && p.reason === 'Invalid historical input')) console.error(usage)
  }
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
