/**
 * By Codex for Huanᶜ. Read KDT's small Markdown format before any agent starts.
 * Only fixture bodies, shared context and criteria cross into the evaluator.
 */
import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

type Role = 'contrast' | 'control' | 'calibration'
export interface Fixture {
  id: string
  title: string
  task: string
  scenario: string
  request: string
  criterion: string
  role: Role
}

/** Parse ATX sections, ignoring headings inside backtick or tilde fences. */
function sections (source: string, path: string) {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  function fail (line: number, reason: string): never {
    throw new Error(`${path}:${line}: ${reason}`)
  }
  const headings: { level: number, title: string, line: number, body: string }[] = []
  let fence = ''
  for (const [i, line] of lines.entries()) {
    if (fence) {
      if (line.trim().startsWith(fence) && /^ {0,3}(?:`+|~+)\s*$/.test(line)) fence = ''
      continue
    }
    fence = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1] ?? ''
    const heading = /^ {0,3}(#{1,6})(?:\s+|$)(.*)$/.exec(line)
    if (heading) headings.push({ level: heading[1]!.length, title: heading[2]!.trim(), line: i + 1, body: '' })
  }
  if (fence) fail(lines.length, 'Unclosed fence')
  for (const [index, h] of headings.entries()) {
    h.body = lines.slice(h.line, (headings[index + 1]?.line ?? lines.length + 1) - 1).join('\n').trim()
    if (!h.title) fail(h.line, 'Empty heading')
  }
  return { headings, fail }
}

/** A discoverable suite has exactly one shared action. Never interpret role tables as prose. */
export function parseKnowledge (source: string, path: string) {
  const { headings, fail } = sections(source, path)
  const [title, rule, direction, group, ...items] = headings
  if (!title || title.level !== 1 || title.body) return fail(title?.line ?? 1, 'Expected a single # Title before ## Rule')
  if (rule?.level !== 2 || rule.title !== 'Rule' || !rule.body) return fail(rule?.line ?? title.line, 'Expected nonempty ## Rule')
  if (direction?.level !== 2 || direction.title !== 'Direction' || !direction.body) return fail(direction?.line ?? rule.line, 'Expected nonempty ## Direction')
  if (group?.level !== 2 || group.title !== 'Fixtures' || !items.length) return fail(group?.line ?? direction.line, 'Expected ## Fixtures with ### scenarios')
  if (/[\n|]/.test(direction.body) || /^(?:[-+*>]|\d+[.)]|~~~|```|<!--)/.test(direction.body)) {
    return fail(direction.line, 'Expected one plain line under ## Direction')
  }
  const fixtures: Fixture[] = scenarios(group.body, items, path, group.line).map(f => ({
    ...f, role: 'contrast', criterion: direction.body,
  }))
  return { title: title.title, path, rule: rule.body, direction: direction.body, fixtures }
}

/** Share scenario framing with the frozen replay without exposing its labels in suite syntax. */
function scenarios (body: string, items: ReturnType<typeof sections>['headings'], path: string, line: number) {
  const [task = '', request = '', extra] = body.split('{{scenario}}').map(s => s.trim())
  if (extra !== undefined) throw new Error(`${path}:${line}: Use at most one scenario slot`)
  const ids = new Set<string>()
  return items.map(h => {
    if (h.level !== 3 || ids.has(h.title)) throw new Error(`${path}:${h.line}: Expected unique ### fixture`)
    ids.add(h.title)
    const scenario = (/^```text\n([\s\S]*?)\n```$/.exec(h.body)?.[1] ?? h.body).trim()
    if (!scenario) throw new Error(`${path}:${h.line}: Empty fixture`)
    return { id: h.title, title: h.title, task, request, scenario }
  })
}

/** Bind the frozen RFC 3472 labels by ID. This packet is never a discoverable knowledge unit. */
export function replayFixtures (packet: string): Fixture[] {
  const { headings, fail } = sections(packet, 'calibration.md')
  const [, labels, group, ...items] = headings
  if (labels?.title !== 'Historical fixtures' || group?.title !== 'Fixtures' || items.length !== 6) {
    return fail(1, 'Expected historical fixtures A–F')
  }
  const rows = labels.body.split('\n').filter(line => line.startsWith('|')).slice(2)
  if (rows.length !== items.length) return fail(labels.line, 'Expected six historical labels')
  const ids = new Set<string>()
  return scenarios(group.body, items, 'calibration.md', group.line).map((fixture, index) => {
    const row = /^\| ([A-F]) \| (contrast|control|calibration) \| (.+) \|$/.exec(rows[index]!)
    if (!row || !fixture.title.startsWith(row[1] + ' — ') || ids.has(row[1]!)) {
      return fail(labels.line, `Invalid historical label for ${fixture.title}`)
    }
    ids.add(row[1]!)
    return { ...fixture, id: row[1]!, role: row[2] as Role, criterion: row[3]! }
  })
}

/** Load a single file or a sorted directory tree. Never follow directory symlinks. */
export function discover (root: string) {
  const paths: string[] = []
  function visit (path: string) {
    const stat = lstatSync(path)
    if (stat.isDirectory()) {
      for (const name of readdirSync(path).sort()) {
        if (name !== '.git' && name !== 'node_modules') visit(join(path, name))
      }
    } else if (stat.isFile() && path.endsWith('.kdt.md')) paths.push(path)
  }
  visit(root)
  if (!paths.length) throw new Error(`No *.kdt.md files in ${root}`)
  return paths.map(path => parseKnowledge(readFileSync(path, 'utf8'), path))
}
