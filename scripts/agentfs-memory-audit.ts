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
      // GitHub drops line breaks in setext heading IDs. Only literal spaces become hyphens.
      const title = tokens[i + 1]?.children?.filter(t => t.type === 'text' || t.type === 'code_inline')
        .map(t => t.content).join('') ?? ''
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
  const widths: number[] = []
  let choices = 0, widest = ''
  if (!scope || scope.endsWith('/')) {
    for (const [file, page] of pages) {
      if (!file.startsWith(scope)) continue
      if (file !== entrance) targets.add(file)
      widths.push(page.targets.size)
      if (!widest || page.targets.size > choices || (page.targets.size === choices && file < widest)) {
        choices = page.targets.size
        widest = file
      }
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
    widths.push(choices)
    widest = scope
  }
  return { targets, choices, widest, widths }
}

/** Nearest rank starts at one. Keep an empty sample distinct from a zero-hop route. */
function rank(sorted: number[], percentile: number) {
  return sorted[Math.ceil(percentile * sorted.length / 100) - 1] ?? null
}

/** Describe the complete selected population. Each distinct answer contributes once. */
function distribution(values: number[], ordered = false) {
  if (!values.length) return null
  const sorted = ordered ? values : values.slice().sort((a, b) => a - b)
  const mean = sorted.reduce((sum, n) => sum + n, 0) / sorted.length
  const variance = sorted.reduce((sum, n) => sum + (n - mean) ** 2, 0) / sorted.length
  return {
    count: sorted.length, min: sorted[0], mean, standardDeviation: Math.sqrt(variance),
    p50: rank(sorted, 50), p90: rank(sorted, 90), p99: rank(sorted, 99), max: sorted.at(-1),
  }
}

/** Each edge costs the source page's bytes. Revisit only improved labels.
 * Nonnegative costs and strict improvements let cycles terminate. */
function minimumBytes(pages: Map<string, Page>) {
  const best = new Map([[entrance, 0]])
  const pending = new Set([entrance])
  for (const file of pending) {
    pending.delete(file)
    const page = pages.get(file)!
    const bytes = best.get(file)! + page.size
    for (const next of page.targets) {
      if (bytes >= (best.get(next) ?? Infinity)) continue
      best.set(next, bytes)
      pending.add(next)
    }
  }
  return best
}

/** Distinguish equally short approaches from links that require a detour.
 * A single representative path witnesses the byte tie-break, never reader behavior. */
function describeRoutes(wiki: Wiki, routes: Array<{ file: string, requests: number, hops: number, bytes: number }>) {
  const incoming = new Map<string, string[]>()
  for (const file of [...wiki.pages.keys()].sort()) {
    const page = wiki.pages.get(file)!
    for (const target of page.targets) {
      if (!incoming.has(target)) incoming.set(target, [])
      incoming.get(target)!.push(file)
    }
  }
  const best = minimumBytes(wiki.pages)
  return routes.map(route => {
    const path = [route.file]
    let current = route.file, bits = 0, approaches = 0
    while (current !== entrance) {
      const { hops, bytes } = wiki.reached.get(current)!
      const parents = incoming.get(current)!.filter(file => wiki.reached.get(file)!.hops === hops - 1)
      if (current === route.file) approaches = parents.length
      current = parents.find(file => wiki.reached.get(file)!.bytes + wiki.pages.get(file)!.size === bytes)!
      bits += Math.log2(wiki.pages.get(current)!.targets.size)
      path.push(current)
    }
    return {
      ...route, path: path.reverse(), bits, minimumBytes: best.get(route.file)!,
      incoming: incoming.get(route.file)?.length ?? 0,
      outgoing: wiki.pages.get(route.file)!.targets.size, approaches,
    }
  })
}

/** Each interpretation travels with its assumptions, blind spot and further reading. */
const paths = 'https://networkx.org/documentation/stable/reference/algorithms/shortest_paths.html'
const foraging = 'https://doi.org/10.1037/0033-295X.106.4.643'
const degree = 'https://networkx.org/documentation/stable/reference/classes/digraph.html'
const methods = {
  hops: {
    meaning: 'Fewest links from README.md by breadth-first search. Lower means fewer necessary steps.',
    limit: 'A shortcut may bypass the selected menu. Readers may miss it.', reference: paths,
  },
  bytes: {
    meaning: 'UTF-8 bytes on a fewest-hop path, minimizing bytes on ties. Include the entrance and intermediates, exclude the answer.',
    limit: 'Lower estimates less reading. Readers may skim and bytes differ from model tokens.', reference: foraging,
  },
  minimumBytes: {
    meaning: 'Least intermediate bytes across all paths by relaxing source-page costs. A gap below bytes suggests a lighter detour.',
    limit: 'Extra steps can cost more time than the reading saved.', reference: paths,
  },
  choices: {
    meaning: 'Count distinct other local articles per scoped menu. The headline is the maximum. Lower reduces visible alternatives.',
    limit: 'Human choice experiments cannot establish optimal width for agents.', reference: 'https://doi.org/10.1080/17470215208416600',
  },
  bits: {
    meaning: 'Sum log2(outgoing choices) along the displayed route. Lower means less surprise under uniform local choices.',
    limit: 'This model ignores labels, search and actual reader preferences.', reference: 'https://doi.org/10.1002/j.1538-7305.1948.tb01338.x',
  },
  incoming: {
    meaning: 'Distinct local pages linking to each answer. A low count suggests checking reliance on a single pointer.',
    limit: 'Incoming links may share an upstream bottleneck.', reference: degree,
  },
  outgoing: {
    meaning: 'Distinct other articles linked from each answer in the full wiki. High counts can identify hubs.',
    limit: 'A useful index can be wide. These counts ignore section boundaries.', reference: degree,
  },
  approaches: {
    meaning: 'Distinct last hops on minimum-hop paths. More than one gives alternative approaches.',
    limit: 'These routes may share earlier pages. Longer fallbacks are excluded.', reference: paths,
  },
  workload: {
    meaning: 'Mean hops and intermediate bytes per request. Repeated answer arguments represent repeated lookups.',
    limit: 'Benefit depends on the supplied demand. Test actual time and success with readers.', reference: foraging,
  },
}

const defaultPercentile = 90
const objective = 'Improve correctness, useful outcomes and memory efficiency. Never optimize a cost number at the expense of evidence, exceptions or readers.'
const usage = 'cost WIKI [SCOPE] [--answer=PATH ...] [--percentile=N] [--explain]'

/** Share parameter guidance between help and measured results. */
const parameters = {
  scope: 'Default whole wiki. A folder selects descendants. A page, #heading or :L12 list selects linked answers. Use ./ for literal scopes resembling options. Routes start at README.md.',
  answer: 'Default once per eligible article. Repeat --answer=PATH for demand. Only workload means weight repeat requests. Keep the same targets across revisions.',
  percentile: {
    default: defaultPercentile, range: 'integer 1 through 100',
    meaning: 'Nearest rank over distinct answers for headline hops and bytes. P90 exposes the tail while excluding some extremes on larger samples.',
    tuning: 'Try 50 for typical routes or 99 and 100 for rare costs. Inspect individual answers for small samples. Keep the same percentile across revisions.',
    limit: 'Changing the percentile changes the question. Menu width, workload, validity checks and fixed distribution summaries are unaffected.',
    reference: 'https://en.wikipedia.org/wiki/Percentile#The_nearest-rank_method',
  },
}

/** Reject invalid ranks for both CLI and direct callers before measuring. */
function validatePercentile(n: number) {
  if (!Number.isInteger(n) || n < 1 || n > 100) invalid('Expected --percentile=N with an integer from 1 through 100')
  return n
}

/** Keep a fixed population for comparisons. Repetitions weight workload only. */
export function cost(wiki: Wiki, scope = '', explain = false, answers?: readonly string[], percentile = defaultPercentile) {
  validatePercentile(percentile)
  const { pages, reached, report } = wiki
  if (report.broken.length || report.orphaned.length) invalid('Run lint and repair the wiki before comparing costs')
  const { targets, choices, widest, widths } = select(pages, scope)
  const requests = answers ?? [...targets]
  const frequency = new Map<string, number>()
  for (const file of requests) frequency.set(file, (frequency.get(file) ?? 0) + 1)
  const routes = [...frequency.keys()].sort().map(file => {
    if (!targets.has(file)) invalid('Missing answer in scope: ' + file)
    return { file, requests: frequency.get(file)!, ...reached.get(file)! }
  })
  const hops = routes.map(r => r.hops).sort((a, b) => a - b)
  const bytes = routes.map(r => r.bytes).sort((a, b) => a - b)
  const score = { hops: rank(hops, percentile), bytes: rank(bytes, percentile), choices }
  if (!explain) return percentile === defaultPercentile ? score : { ...score, percentile }
  const details = describeRoutes(wiki, routes)
  const workload = requests.length ? {
    count: requests.length,
    meanHops: requests.reduce((sum, file) => sum + reached.get(file)!.hops, 0) / requests.length,
    meanBytes: requests.reduce((sum, file) => sum + reached.get(file)!.bytes, 0) / requests.length,
  } : null
  return {
    ...score, percentile, scope: scope || '.', population: routes.length, available: targets.size, widest, workload,
    objective, parameters,
    routes: details,
    distributions: {
      hops: distribution(hops, true), bytes: distribution(bytes, true), choices: distribution(widths),
      minimumBytes: distribution(details.map(r => r.minimumBytes)),
      bits: distribution(details.map(r => r.bits)),
      incoming: distribution(details.map(r => r.incoming)),
      outgoing: distribution(details.map(r => r.outgoing)),
      approaches: distribution(details.map(r => r.approaches)),
    },
    method: 'Nearest-rank percentiles, population standard deviation. Headline hops and bytes use distinct answers. Null means no observations. Structure cannot judge meaning.',
    methods,
    reference: 'https://github.com/wechaty/wechaty/blob/HEAD/.agents/references/agentfs-memory-audit.md#measurements',
  }
}

/** Keep JSON on stdout and distinguish structural findings from invalid arguments. */
export function run(args: string[]) {
  const [command, root, ...rest] = args
  if (command === 'cost' && root === '--help' && !rest.length) {
    return { status: 0, output: { usage, objective, parameters, methods } }
  }
  if (!root || (command !== 'lint' && command !== 'cost') || (command === 'lint' && rest.length)) {
    invalid('Expected lint WIKI or ' + usage)
  }
  let scope: string | undefined, percentile: number | undefined, explain = false
  const answers: string[] = []
  for (const arg of rest) {
    if (arg === '--explain') {
      if (explain) invalid('Expected ' + usage)
      explain = true
    } else if (arg.startsWith('--answer=')) {
      const answer = arg.slice('--answer='.length)
      if (!answer) invalid('Expected --answer=PATH')
      answers.push(answer)
    } else if (arg.startsWith('--percentile=')) {
      if (percentile !== undefined) invalid('Expected ' + usage)
      const value = arg.slice('--percentile='.length)
      percentile = validatePercentile(/^\d+$/.test(value) ? Number(value) : NaN)
    } else {
      // Wiki paths may start with dashes. A leading ./ escapes literal option names.
      if (scope !== undefined || !arg || arg === './') invalid('Expected ' + usage)
      scope = arg.startsWith('./') ? arg.slice(2) : arg
    }
  }
  const wiki = lint(inventory(root))
  if (command === 'cost') {
    return { output: cost(wiki, scope, explain, answers.length ? answers : undefined, percentile), status: 0 }
  }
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
