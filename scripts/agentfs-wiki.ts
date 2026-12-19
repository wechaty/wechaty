/**
 * Measure discovery from one wiki entrance. This bounded experiment follows relative
 * inline Markdown article links. It never edits memory, reads other stores or fetches URLs.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join, posix } from 'node:path'
import { argv } from 'node:process'

/** Inventory regular Markdown files without traversing links. */
function pages(root: string, dir = '', result = new Map<string, string>()) {
  for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
    const name = posix.join(dir, entry.name)
    if (entry.isDirectory()) pages(root, name, result)
    else if (entry.isFile() && name.endsWith('.md')) result.set(name, readFileSync(join(root, name), 'utf8'))
  }
  return result
}

/** Code spans may cross soft line breaks. Blank lines and fences end the paragraph. */
function* proseLines(source: string) {
  let fence = ''
  const lines: string[] = []
  // A final blank line flushes the last paragraph even without a trailing newline.
  for (const line of source.split(/\r?\n/).concat('')) {
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1]
    if (fence) {
      if (marker?.startsWith(fence) && line.trim() === marker) fence = ''
      continue
    }
    if (marker && !(marker.startsWith('`') && line.trimStart().slice(marker.length).includes('`'))) {
      fence = marker
    }
    if (!fence && line.trim()) {
      lines.push(line)
    } else if (lines.length) {
      const prose = lines.join('\n').replace(/(?<![\\`])(`+)(?!`).*?(?<!`)\1(?!`)/gs, ' ')
      yield* prose.split('\n')
      lines.length = 0
    }
  }
}

/** Report minimum link counts and defects. Ignore other stores and literal examples. */
export function audit(files: ReadonlyMap<string, string>) {
  const links = new Map<string, Set<string>>()
  const broken: string[] = []
  for (const [file, source] of files) {
    const targets = new Set<string>()
    links.set(file, targets)
    for (const prose of proseLines(source)) {
      for (const match of prose.matchAll(/(?<![!\\])\[[^[\]\\]+\]\(([^()\s#?]+\.md)(?:[?#][^)]*)?\)/g)) {
        const href = match[1]!
        if (/^(?:[a-z]+:|\/)/i.test(href)) continue
        const path = posix.join(posix.dirname(file), href)
        if (path.startsWith('../')) continue
        if (files.has(path)) targets.add(path)
        else broken.push(file + ' -> ' + path)
      }
    }
  }
  const distance = new Map<string, number>()
  if (files.has('README.md')) distance.set('README.md', 0)
  else broken.push('Missing README.md')
  // Map iteration visits entries in insertion order, including newly discovered pages.
  for (const [page, depth] of distance) {
    for (const target of links.get(page)!) {
      if (!distance.has(target)) distance.set(target, depth + 1)
    }
  }
  const orphaned = [...files.keys()].filter(file => !distance.has(file))
  return { broken: broken.sort(), orphaned: orphaned.sort(), distance }
}

if (import.meta.main) {
  const root = argv[2]
  if (!root) throw new Error('Specify a wiki directory')
  const { broken, orphaned, distance } = audit(pages(root))
  console.log(JSON.stringify({ broken, orphaned, distance: Object.fromEntries(distance) }))
}
