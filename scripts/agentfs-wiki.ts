/**
 * Inspect one wiki without editing it or following links on disk. Read the Markdown
 * once. Lint and cost share the graph so a scope never loses routes through siblings.
 */
import { lstatSync, readdirSync, readFileSync } from 'node:fs'
import { join, posix } from 'node:path'
import process from 'node:process'

// Use npm: in both Deno tests and HTTPS runs. Node uses the workspace lock.
const deno = 'Deno' in globalThis
const { default: MarkdownIt }: typeof import('markdown-it') = await import(deno ? 'npm:markdown-it@14.3.3' : 'markdown-it')
const { default: Slugger }: typeof import('github-slugger') = await import(deno ? 'npm:github-slugger@2.0.0' : 'github-slugger')
const { Code, GError }: typeof import('gerror') = await import(deno ? 'npm:gerror@2.5.0' : 'gerror')
const md = new MarkdownIt({ html: true })
const entrance = 'README.md'
const encoder = new TextEncoder()

function invalid(message: string): never {
  throw new GError(message, { code: Code.InvalidArgument })
}

/** Inventory regular articles in a trusted, stationary checkout. Never open a link destination. */
function inventory(root: string) {
  if (!lstatSync(root).isDirectory()) invalid('Expected a wiki directory')
  const files = new Map<string, string>()
  function visit(dir: string) {
    for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
      const name = posix.join(dir, entry.name)
      if (entry.isDirectory()) visit(name)
      else if (entry.isFile() && name.endsWith('.md')) files.set(name, readFileSync(join(root, name), 'utf8'))
    }
  }
  visit('')
  return files
}

interface Link { line: number, href: string, target?: string }
interface Menu { start: number, end: number }
interface Page {
  size: number
  links: Link[]
  menus: Map<string, Menu>
  targets: Set<string>
}

/** Use parser source ranges for headings and lists, including wrapped labels and references. */
function parse(source: string): Page {
  const slugger = new Slugger()
  const links: Link[] = []
  const menus = new Map<string, Menu>()
  const headings: Array<Menu & { level: number }> = []
  let line = 1
  const tokens = md.parse(source, {})
  for (const [i, token] of tokens.entries()) {
    if (token.map) line = token.map[0] + 1
    if (token.type === 'heading_open') {
      const level = Number(token.tag.slice(1))
      while (headings.length && headings.at(-1)!.level >= level) headings.pop()!.end = line
      // A setext heading may span lines. Keep the word boundary in the slug.
      const title = tokens[i + 1]?.children?.map(t => {
        if (t.type === 'softbreak' || t.type === 'hardbreak') return ' '
        return t.type === 'text' || t.type === 'code_inline' ? t.content : ''
      }).join('') ?? ''
      const section = { start: line, end: Infinity, level }
      headings.push(section)
      menus.set('#' + slugger.slug(title), section)
    }
    if (token.type.endsWith('_list_open') && token.map) {
      // Nested lists can start on the same line. The first range includes every item.
      const key = ':L' + line
      if (!menus.has(key)) menus.set(key, { start: line, end: token.map[1] + 1 })
    }
    for (const child of token.children ?? []) {
      const href = child.type === 'link_open' && child.attrGet('href')
      if (href) links.push({ line, href })
    }
  }
  return { size: encoder.encode(source).length, links, menus, targets: new Set() }
}

/** Resolve relative Markdown links only against the inventory, including same-page anchors. */
function connect(file: string, page: Page, pages: Map<string, Page>, broken: string[], warnings: string[]) {
  for (const link of page.links) {
    const { line, href } = link
    if (/^(?:[a-z][a-z\d+.-]*:|\/)/i.test(href)) continue
    const where = file + ':' + line + ' -> ' + href
    const hash = href.indexOf('#')
    let path: string, fragment: string
    try {
      path = decodeURIComponent(href.split(/[?#]/, 1)[0]!)
      fragment = hash === -1 ? '' : decodeURIComponent(href.slice(hash + 1))
    } catch {
      broken.push(where)
      continue
    }
    if (path.endsWith('/')) path += entrance
    if (path && !path.endsWith('.md')) continue
    const target = path ? posix.join(posix.dirname(file), path) : file
    if (target.startsWith('../') || path.startsWith('/')) {
      warnings.push('Outside wiki: ' + where)
      continue
    }
    const dest = pages.get(target)
    if (!dest || (fragment && !dest.menus.has('#' + fragment))) {
      broken.push(where)
      continue
    }
    if (target !== file) page.targets.add(target)
    link.target = target
  }
}

/** Breadth-first traversal finishes all parents at a depth before expanding their children.
 * Equal-hop improvements therefore propagate without searching the graph again. */
function routes(pages: Map<string, Page>) {
  const reached = new Map<string, { hops: number, bytes: number }>()
  if (pages.has(entrance)) reached.set(entrance, { hops: 0, bytes: 0 })
  for (const [file, route] of reached) {
    const page = pages.get(file)!
    const hops = route.hops + 1
    const bytes = route.bytes + page.size
    for (const target of page.targets) {
      const prev = reached.get(target)
      if (!prev || (prev.hops === hops && bytes < prev.bytes)) reached.set(target, { hops, bytes })
    }
  }
  return reached
}

/** Separate defects from advisory prompts. A cycle or a large index can be intentional. */
export function lint(files: ReadonlyMap<string, string>) {
  const pages = new Map<string, Page>()
  const broken: string[] = []
  const warnings: string[] = []
  const dirs = new Map<string, Set<string>>()
  for (const [file, source] of files) {
    pages.set(file, parse(source))
    let child = file
    while (child !== '.') {
      const dir = posix.dirname(child)
      if (dir === child) invalid('Expected wiki-relative article paths')
      if (!dirs.has(dir)) dirs.set(dir, new Set())
      dirs.get(dir)!.add(child)
      child = dir
    }
  }
  if (!pages.has(entrance)) broken.push('Missing ' + entrance)
  for (const [dir, entries] of dirs) {
    if (entries.size > 20) warnings.push(dir + '/ has ' + entries.size + ' wiki entries')
  }
  for (const [file, page] of pages) {
    connect(file, page, pages, broken, warnings)
    if (page.targets.size > 20) warnings.push(file + ' offers ' + page.targets.size + ' choices')
    if (page.size > 16384) warnings.push(file + ' contains ' + page.size + ' bytes')
  }
  const reached = routes(pages)
  const orphaned = [...pages.keys()].filter(file => !reached.has(file)).sort()
  let min = Infinity, max = 0, deepest = ''
  for (const [file, { hops }] of reached) {
    if (hops > max) { max = hops; deepest = file }
    if (hops) min = Math.min(min, hops)
  }
  if (max > 3) warnings.push('Depth ' + min + '..' + max + ' links, deepest at ' + deepest)
  return { pages, reached, report: { broken: broken.sort(), orphaned, warnings: warnings.sort() } }
}

type Wiki = ReturnType<typeof lint>

/** A directory selects articles. An article, section or list selects its direct destinations. */
function select(pages: Map<string, Page>, scope: string) {
  const targets = new Set<string>()
  let choices = 0, widest = ''
  if (!scope || scope.endsWith('/')) {
    for (const [file, page] of pages) {
      if (!file.startsWith(scope)) continue
      if (file !== entrance) targets.add(file)
      if (page.targets.size > choices) { choices = page.targets.size; widest = file }
    }
    if (scope && !targets.size) invalid('Unknown wiki folder: ' + scope)
  } else {
    const match = /^(.+?\.md)(#.*|:L\d+)?$/.exec(scope)
    const file = match?.[1] ?? ''
    const page = pages.get(file)
    const part = match?.[2]
    const menu = part && page?.menus.get(part)
    if (!page || (part && !menu)) invalid('Unknown wiki scope: ' + scope)
    for (const { line, target } of page.links) {
      if (!target || target === file || (menu && (line < menu.start || line >= menu.end))) continue
      targets.add(target)
    }
    choices = targets.size
    widest = scope
  }
  return { targets, choices, widest }
}

function p90(values: number[]) {
  return values.sort((a, b) => a - b)[Math.ceil(values.length * 0.9) - 1] ?? 0
}

/** Keep a fixed answer population for experiments even when intermediate pages change. */
export function cost(wiki: Wiki, scope = '', explain = false, answers?: readonly string[]) {
  const { pages, reached, report } = wiki
  if (report.broken.length || report.orphaned.length) invalid('Run lint and repair the wiki before comparing costs')
  const { targets, choices, widest } = select(pages, scope)
  const routes = [...new Set(answers ?? targets)].sort().map(file => {
    if (!targets.has(file)) invalid('Missing answer in scope: ' + file)
    return { file, ...reached.get(file)! }
  })
  const score = {
    hops: p90(routes.map(r => r.hops)),
    bytes: p90(routes.map(r => r.bytes)),
    choices,
  }
  if (!explain) return score
  return {
    ...score, widest, routes,
    method: 'P90 shortest hops and intermediate UTF-8 bytes from README.md, fewest bytes on ties. Maximum distinct article choices. These estimates cannot judge meaning.',
    reference: 'https://github.com/wechaty/wechaty/blob/HEAD/docs/agentfs-navigation.md#measurements',
  }
}

/** Keep JSON on stdout and distinguish structural findings from invalid arguments. */
export function run(args: string[]) {
  const [command, root, ...rest] = args
  const explain = rest.includes('--explain')
  const scope = rest.filter(arg => arg !== '--explain')
  if (!root || (command !== 'lint' && command !== 'cost') || (command === 'lint' && rest.length)
    || scope.length > 1 || rest.length > scope.length + Number(explain)) {
    invalid('Expected lint WIKI or cost WIKI [SCOPE] [--explain]')
  }
  const wiki = lint(inventory(root))
  if (command === 'cost') return { output: cost(wiki, scope[0], explain), status: 0 }
  const output = wiki.report
  return { output, status: output.broken.length || output.orphaned.length ? 1 : 0 }
}

if (import.meta.main) {
  try {
    const { output, status } = run(process.argv.slice(2))
    console.log(JSON.stringify(output))
    process.exitCode = status
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 2
  }
}
