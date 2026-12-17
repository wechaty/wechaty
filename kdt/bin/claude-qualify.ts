/**
 * By Codex for Huanᶜ. One manually authorized Claude Code experiment for RFC 3475.
 * Keep the normal CLI closed. Only the reviewed fixture can enter this comparison.
 */
import { fileURLToPath } from 'node:url'
import { processAdapter } from '../src/agent.ts'
import { inspectPair } from '../src/kdt.ts'
import { discover } from '../src/markdown.ts'
import { installInterruptHandlers } from './kdt.ts'

async function qualify () {
  if (process.argv.length !== 2 || process.env['GITHUB_EVENT_NAME'] !== 'workflow_dispatch'
    || process.env['GITHUB_REF'] !== 'refs/heads/main' || process.env['GITHUB_RUN_ATTEMPT'] !== '1') {
    throw new Error('Expected a new manual dispatch on main')
  }
  const [unit] = discover(fileURLToPath(new URL('../suites/prefer-natural-language.kdt.md', import.meta.url)))
  const fixture = unit?.fixtures.find(item => item.id === 'Store agent instructions')
  if (!unit || !fixture) throw new Error('Missing qualification fixture')

  const token = process.env['CLAUDE_CODE_OAUTH_TOKEN']?.trim()
  if (!token) throw new Error('Missing subscription login')
  const replies: string[] = []
  const models: string[][] = []
  const complete = processAdapter('claude', 'sonnet', { CLAUDE_CODE_OAUTH_TOKEN: token }, ids => models.push(ids))
  let attempts = 0
  const pair = await inspectPair(async (prompt, signal) => {
    if (++attempts > 4) return undefined
    const reply = await complete(prompt, signal)
    if (!reply || reply.includes(token)) return undefined
    replies.push(reply)
    return reply
  }, fixture, '', unit.rule)

  // Only a complete pair has unambiguous reply positions. Never log CLI envelopes or diagnostics.
  if (pair.result === 'Error' || replies.length !== 4 || attempts !== 4) throw new Error('Incomplete comparison')
  if (models.length !== 4 || !models.every(ids => ids.length === 1 && ids[0] === models[0]?.[0]
    && /^claude-sonnet-[a-z0-9.-]+$/.test(ids[0] ?? ''))) throw new Error('Unverified model')
  const evidence = JSON.stringify({
    model: models[0]?.[0], pair, recommendations: { baseline: replies[0], guided: replies[2] },
  })
  if (evidence.includes(token)) throw new Error('Unsafe evidence')
  // Keep untrusted text on one line and escape both Actions workflow command syntaxes.
  console.log(evidence.replaceAll('#', '\\u0023').replaceAll('::', '\\u003a\\u003a'))
}

installInterruptHandlers()
try {
  await qualify()
} catch {
  console.error('Claude qualification failed. No validated pair to publish.')
  process.exitCode = 1
}
