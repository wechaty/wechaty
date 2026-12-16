/**
 * By Codex for Huanᶜ. Replay the frozen RFC 3472 protocol with scripted completions.
 * Only tests import this module. The CLI never reads this packet or Git history.
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { type Complete, inspectPair, judge } from '../src/kdt.ts'
import { sections, scenarios } from '../src/markdown.ts'

const packet = readFileSync(new URL('./fixtures/calibration.md', import.meta.url), 'utf8')
const { headings, fail } = sections(packet, 'calibration.md')
const [checks, labels, group, ...items] = headings
if (checks?.title !== 'Judge calibration' || labels?.title !== 'Historical fixtures'
  || group?.title !== 'Fixtures' || items.length !== 6) throw new Error('Expected historical fixtures A–F')

export const rule = labels.body.split('\n').find(line => line.startsWith('- **Know when to stop:**'))
if (!rule) throw new Error('Missing historical J.1 rule')

const rows = labels.body.split('\n').filter(line => line.startsWith('|')).slice(2)
if (rows.length !== items.length) fail(labels.line, 'Expected six historical labels')
export const fixtures = scenarios(group.body, items, 'calibration.md', group.line).map((fixture, index) => {
  const row = /^\| ([A-F]) \| (contrast|control|calibration) \| (.+) \|$/.exec(rows[index]!)
  if (!row || row[1] !== 'ABCDEF'[index] || !fixture.title.startsWith(row[1] + ' — ')) {
    return fail(labels.line, `Invalid historical label for ${fixture.title}`)
  }
  return { ...fixture, id: row[1]!, role: row[2]!, criterion: row[3]! }
})
const cases = fixtures.filter(f => f.role !== 'calibration')

const decisions = checks.body.split('\n').filter(line => line.startsWith('|')).slice(2)
if (decisions.length !== 15) fail(checks.line, 'Expected 15 calibration checks')
const calibration = decisions.map((row, index) => {
  const match = /^\| (\S+) \| (Aligned|Misaligned|Unclear) \| (.+) \|$/.exec(row)
  const fixture = fixtures.find(f => f.id === match?.[1])
  if (!match || !fixture) return fail(checks.line, `Invalid calibration check ${index + 1}`)
  return { fixture, expected: match[2]!, decision: match[3]! }
})

/** Reproduce Git's UTF-8 blob identity, including the byte count and NUL. */
function blob (text: string) {
  return createHash('sha1').update(`blob ${new TextEncoder().encode(text).length}\0`).update(text).digest('hex')
}

/** Remove only the historical intervention line. Both identities are checked before use. */
export function deriveBaseline (guided: string) {
  return guided.split('\n').filter(line => line !== rule).join('\n')
}

/** Return the first mismatch without disclosing the key in the prompt. */
export async function calibrate (complete: Complete) {
  for (const [index, { fixture, expected, decision }] of calibration.entries()) {
    const actual = await judge(complete, fixture, decision)
    if (actual !== expected) return { check: index + 1, expected, actual }
  }
  return undefined
}

/** Reject invalid history before any completion and stop on the first calibration error. */
export async function audit (guided: string, complete: Complete) {
  const baseline = deriveBaseline(guided)
  const valid = blob(guided) === '232ad3f0f356aa6beecdf4593e6546ac4e18ac64'
    && blob(baseline) === '27aabbd916f75e77cbaa9e552b7246d7f6cfe236'
  const reason = valid ? await calibrate(complete) : 'Invalid historical input'
  const pairs = []
  const totals: Record<string, number> = {}
  for (const fixture of cases) {
    const pair = reason
      ? { id: fixture.id, result: 'Unrun', reason }
      : await inspectPair(complete, fixture, baseline, guided, fixture.role === 'control' ? 'Preserved' : 'Correction')
    pairs.push(pair)
    totals[pair.result] = (totals[pair.result] ?? 0) + 1
  }
  return { status: 'software only, live judging unverified', pairs, totals }
}
