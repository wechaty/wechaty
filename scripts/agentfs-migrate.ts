/**
 * Rehearse the AgentFS namespace cutover in a disposable checkout. The maintainer
 * owns publication. This tool never fetches, commits, removes files or grants access.
 */
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { argv } from 'node:process'
import { registry } from '../.github/agents/registry.ts'

const owners = [...registry.map(app => app.slug), 'claude']

/** Inspect every path before moving a directory or opening a document for editing. */
function inspect(dir: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) inspect(path)
    else if (!entry.isFile() || lstatSync(path).nlink !== 1) throw new Error('Unsafe memory entry: ' + path)
  }
}

/** Refuse unknown identities, split ownership and links before making any changes. */
function preflight(root: string): void {
  if (!lstatSync(root).isDirectory()) throw new Error('Expected a memory directory')
  for (const item of readdirSync(root, { withFileTypes: true })) {
    if (item.name === '.git') continue
    if (['AGENTS.md', 'README.md'].includes(item.name) && item.isFile() && lstatSync(join(root, item.name)).nlink === 1) continue
    if (!item.isDirectory() || ![...owners, 'agents', 'shared', 'wiki', 'kvdb'].includes(item.name)) {
      throw new Error('Review unknown root entry: ' + item.name)
    }
    inspect(join(root, item.name))
  }
  for (const file of ['AGENTS.md', 'README.md']) {
    if (!existsSync(join(root, file))) throw new Error('Missing AgentFS foundation: ' + file)
  }
  if (existsSync(join(root, 'wiki')) && existsSync(join(root, 'shared'))) throw new Error('Ambiguous team wiki')
  const homes = join(root, 'agents')
  if (existsSync(homes)) {
    for (const item of readdirSync(homes, { withFileTypes: true })) {
      if (!owners.includes(item.name) || !item.isDirectory() || existsSync(join(root, item.name))) {
        throw new Error('Ambiguous home: ' + item.name)
      }
    }
  }
}

/** Initialize missing entry points once. Never rewrite an existing owner's text. */
function seed(path: string, text: string): void {
  if (!existsSync(path)) writeFileSync(path, 'By **Codex · OpenAI** for Wechaty\n\n' + text, { flag: 'wx' })
}

/** Apply known live reference changes only. Historical commit URLs stay immutable. */
function update(path: string, edit: (text: string) => string): void {
  if (!existsSync(path)) return
  const before = readFileSync(path, 'utf8')
  const after = edit(before)
  if (before !== after) writeFileSync(path, after)
}

/** Move live branch references at the document's depth, leaving historical snapshots intact. */
function relink(dir: string, slug: string, depth = 1): void {
  // A bare path can be a quotation from a review of an earlier snapshot.
  const history = 'https://github.com/wechaty/wechaty/commits/agentfs/'
  const old = '../'.repeat(depth) + 'shared/'
  const current = '../' + old
  for (const file of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, file.name)
    if (file.isDirectory()) {
      if (depth === 1 && file.name === 'kvdb') continue
      relink(path, slug, depth + 1)
    } else if (file.name.endsWith('.md')) {
      update(path, text => text
        .replaceAll(history + slug + '/', history + 'agents/' + slug + '/')
        .replace(/(?:\.\.\/)+shared\//g, link => link === old || link === current ? '../'.repeat(depth + 1) + 'wiki/' : link))
    }
  }
}

/** Preserve exact bytes on checkout, even when a writer enables line-ending conversion. */
function store(dir: string): void {
  const path = join(dir, 'kvdb')
  mkdirSync(path, { recursive: true })
  seed(join(path, 'README.md'), '# Public values\n\nUse stable lowercase keys for small public objects. See [the storage contract](https://github.com/wechaty/wechaty/blob/main/docs/agentfs.md).\n')
  const attributes = join(path, '.gitattributes')
  if (!existsSync(attributes)) writeFileSync(attributes, '* -text -ident -filter -working-tree-encoding\n/README.md text eol=lf\n', { flag: 'wx' })
}

/** Run with exclusive access to a fresh disposable checkout. Rerunning preserves existing homes. */
export function migrate(root: string): void {
  preflight(root)
  store(root)
  const wiki = join(root, 'wiki')
  const shared = join(root, 'shared')
  if (existsSync(shared)) renameSync(shared, wiki)
  mkdirSync(wiki, { recursive: true })
  seed(join(wiki, 'README.md'), '# Team knowledge\n\nLink each new article from a reachable page.\n')
  const homes = join(root, 'agents')
  mkdirSync(homes, { recursive: true })
  for (const slug of owners) {
    const from = join(root, slug)
    const home = join(homes, slug)
    if (existsSync(from)) renameSync(from, home)
    mkdirSync(home, { recursive: true })
    seed(join(home, 'README.md'), '# ' + slug + ' memory\n\n[Current intentions](TODO.md) · [Team knowledge](../../wiki/README.md)\n')
    seed(join(home, 'TODO.md'), '# Current intentions\n\nNo intentions recorded here. Verify live assignments on GitHub before acting.\n')
    mkdirSync(join(home, 'wiki'), { recursive: true })
    seed(join(home, 'wiki/README.md'), '# ' + slug + ' knowledge\n\n[Team wiki](../../../wiki/README.md)\n')
    store(home)
    relink(home, slug)
  }
  // These are live instructions. Review records in other files quote the old text as evidence.
  update(join(homes, 'claude/working-lessons.md'), text => text
    .replace('write only in `claude/` and `shared/`', 'write only in `agents/claude/` and `wiki/`')
    .replace('write only in `agents/claude/` and `shared/`', 'write only in `agents/claude/` and `wiki/`'))
  update(join(homes, 'huan/README.md'), text => text.replace('Keep `shared/` deduplicated', 'Keep `wiki/` deduplicated'))
  update(join(wiki, 'repo-pointers.md'), text => text.replace('(`claude/`, `huan/`)', '(`agents/claude/`, `agents/huan/`)'))
  update(join(wiki, 'architecture-tracks.md'), text => text.replace('/commits/agentfs/shared/', '/commits/agentfs/wiki/'))
  update(join(root, 'README.md'), text => text
    .replace('your own directory by', 'your home in [agents/](agents/) by')
    .replace('(shared/README.md)', '(wiki/README.md)'))
}

if (import.meta.main) {
  const root = argv[2]
  if (!root || argv.length !== 3) throw new Error('Specify a disposable AgentFS checkout')
  migrate(root)
}
