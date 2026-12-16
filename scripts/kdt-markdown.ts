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
export function parseKnowledge (source: string, path: string) {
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
  const [title, rule, direction, group, ...items] = headings
  if (!title || title.level !== 1 || title.body) return fail(title?.line ?? 1, 'Expected a single # Title before ## Rule')
  if (rule?.level !== 2 || rule.title !== 'Rule' || !rule.body) return fail(rule?.line ?? title.line, 'Expected nonempty ## Rule')
  if (direction?.level !== 2 || direction.title !== 'Direction' || !direction.body) return fail(direction?.line ?? rule.line, 'Expected nonempty ## Direction')
  if (group?.level !== 2 || group.title !== 'Fixtures' || !items.length) return fail(group?.line ?? direction.line, 'Expected ## Fixtures with ### scenarios')
  const [task = '', request = '', extra] = group.body.split('{{scenario}}').map(s => s.trim())
  if (extra !== undefined) fail(group.line, 'Use at most one scenario slot')
  // A misplaced table must fail header validation, never silently turn controls into contrasts.
  const table = /^[ \t]*(?:\||Fixture\s*\|\s*Role\s*\||:?-{3,}:?\s*\|\s*:?-{3,})/im.test(direction.body)
  const rows = new Map<string, { role: Role, criterion: string }>()
  if (table) {
    const [header, divider, ...data] = direction.body.split('\n')
    if (!/^\|\s*Fixture\s*\|\s*Role\s*\|\s*Committed action\s*\|$/.test(header!)
      || !/^\|(?:\s*-{3,}\s*\|){3}$/.test(divider ?? '')) fail(direction.line, 'Expected Fixture | Role | Committed action')
    for (const [i, row] of data.entries()) {
      const cells = row.split('|').map(s => s.trim())
      const [left, id, role, criterion, right] = cells
      if (cells.length !== 5 || left || right || !id || rows.has(id) || !criterion
        || !(role === 'contrast' || role === 'control' || role === 'calibration')) return fail(direction.line + i + 3, 'Invalid or duplicate direction row')
      rows.set(id, { role, criterion })
    }
  }
  const ids = new Set<string>()
  const fixtures: Fixture[] = items.map(h => {
    const id = table ? h.title.split(' — ')[0]!.trim() : h.title
    const entry = rows.get(id)
    if (h.level !== 3 || !id || ids.has(id) || (table && !entry)) return fail(h.line, 'Expected unique ### fixture with matching direction')
    ids.add(id)
    rows.delete(id)
    const scenario = (/^```text\n([\s\S]*?)\n```$/.exec(h.body)?.[1] ?? h.body).trim()
    if (!scenario) return fail(h.line, 'Empty fixture')
    return { id, title: h.title, task, request, scenario, role: entry?.role ?? 'contrast', criterion: entry?.criterion ?? direction.body }
  })
  if (rows.size) fail(direction.line, 'Direction without a matching fixture')
  if (!fixtures.some(f => f.role !== 'calibration')) fail(group.line, 'No runnable fixtures')
  return { title: title.title, path, rule: rule.body, fixtures }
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
