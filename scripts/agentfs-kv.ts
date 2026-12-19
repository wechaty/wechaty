/**
 * Address exact public bytes in a single, authorized, exclusively held AgentFS store.
 * Git owns snapshot selection and publication. Callers supply a fresh pinned checkout,
 * enforce ownership and keep concurrent writers in separate worktrees.
 */
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { argv, stdout } from 'node:process'

type Key = readonly string[]
const limit = 256 * 1024

/** Validate every part before doing I/O. README.md and temporary names lie outside the keyspace. */
function validate(key: Key, prefix = false): void {
  if (!prefix && !key.length) throw new Error('Expected a nonempty key')
  if (key[0] === 'readme.md') throw new Error('Invalid metadata key')
  for (const part of key) {
    if (!/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/.test(part) || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/.test(part)) {
      throw new Error('Invalid key part')
    }
  }
}

/** Reject links and special files. Opening a directory as a value would alias a prefix. */
function kind(path: string) {
  const stat = lstatSync(path, { throwIfNoEntry: false })
  if (!stat) return 'missing'
  if (stat.isDirectory()) return 'directory'
  if (!stat.isFile() || stat.nlink !== 1) throw new Error('Unsafe store entry')
  return 'file'
}

/** Enforce the trial read cap without preventing recovery of oversized existing entries. */
function readValue(path: string) {
  if (lstatSync(path).size > limit) throw new Error('Oversized value')
  return readFileSync(path)
}

/** Bind operations to a single store root supplied by a trusted caller. */
export function openStore(root: string) {
  if (kind(root) !== 'directory') throw new Error('Expected store directory')

  function locate(key: Key, create = false) {
    validate(key)
    let parent = root
    for (const part of key.slice(0, -1)) {
      parent = join(parent, part)
      const type = kind(parent)
      if (type === 'file') throw new Error('Prefix collision')
      if (type === 'missing' && create) mkdirSync(parent)
    }
    const file = join(root, ...key)
    const type = kind(file)
    if (type === 'directory') throw new Error('Prefix collision')
    return { parent, file, exists: type === 'file' }
  }

  /** Return exact bytes or null for a miss. Invalid paths, prefix collisions and oversized reads throw. */
  function get(key: Key) {
    const { file, exists } = locate(key)
    return exists ? readValue(file) : null
  }

  /** Traverse in tuple order. Do not follow filesystem links or include store metadata. */
  function* list(prefix: Key = []): Generator<string[]> {
    validate(prefix, true)
    let dir = root
    for (const part of prefix) {
      dir = join(dir, part)
      if (kind(dir) !== 'directory') return
    }
    for (const name of readdirSync(dir).sort()) {
      if (!prefix.length && (name === 'README.md' || name === '.gitattributes')) continue
      const key = [...prefix, name]
      validate(key)
      if (kind(join(dir, name)) === 'directory') yield* list(key)
      else yield key
    }
  }

  return {
    get,
    /** Read in input order from this exclusive checkout. A failed read rejects the batch. */
    getMany: (keys: readonly Key[]) => keys.map(get),
    /** Yield strict descendants or a half-open tuple range. Reject invalid keys and unsafe entries. */
    *list(selector: { prefix: Key } | { start: Key, end: Key } = { prefix: [] }) {
      if ('prefix' in selector) {
        yield* list(selector.prefix)
        return
      }
      validate(selector.start)
      validate(selector.end)
      // NUL sorts before every permitted key character, preserving tuple boundaries.
      for (const key of list()) {
        const value = key.join('\0')
        if (value >= selector.end.join('\0')) break
        if (value >= selector.start.join('\0')) yield key
      }
    },
    /** Replace one limited value via adjacent rename. Reject collisions and leave Git publication to the caller. */
    set(key: Key, bytes: Uint8Array) {
      if (bytes.length > limit) throw new Error('Oversized value')
      const { parent, file } = locate(key, true)
      const tmp = mkdtempSync(join(parent, '.write-'))
      try {
        writeFileSync(join(tmp, 'value'), bytes)
        renameSync(join(tmp, 'value'), file)
      } finally { rmSync(tmp, { recursive: true, force: true }) }
    },
    /** Remove exactly one regular value. Missing is harmless and directories are never deleted. */
    delete(key: Key) {
      const { file, exists } = locate(key)
      if (exists) unlinkSync(file)
    },
  }
}

if (import.meta.main) {
  const [, , root, op, ...key] = argv
  if (!root) throw new Error('Expected a store root and operation')
  const store = openStore(root)
  if (op === 'list') {
    for (const entry of store.list({ prefix: key })) console.log(entry.join('/'))
  } else if (op === 'get') {
    const bytes = store.get(key)
    if (bytes === null) throw new Error('Missing key')
    stdout.write(bytes)
  } else if (op === 'set' && key.length >= 2) {
    const source = key.pop()!
    if (kind(source) !== 'file') throw new Error('Expected a regular input file')
    store.set(key, readValue(source))
  } else if (op === 'delete') store.delete(key)
  else throw new Error('Expected get, list, set with a source file, or delete')
}
