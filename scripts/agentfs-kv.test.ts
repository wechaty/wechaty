/** Verify bytes and key ordering against an exclusive local store without a server. */
import { Buffer } from 'node:buffer'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { migrate } from './agentfs-migrate.ts'
import { openStore } from './agentfs-kv.ts'

test('exact values, empty vs missing, tuple ordering and safe failure', () => {
  const root = mkdtempSync(join(tmpdir(), 'store-'))
  try {
    const store = openStore(root)
    const data = Uint8Array.of(0, 255, 13, 10, 42)
    store.set(['a', 'b'], data)
    assert.throws(() => store.set(['a'], data), /collision/)
    assert.throws(() => store.set(['a', 'b', 'x'], data), /collision/)
    assert.throws(() => store.delete(['a']), /collision/)
    store.set(['a-x'], new Uint8Array())
    store.set(['z'], new TextEncoder().encode('知识'))
    writeFileSync(join(root, 'README.md'), 'metadata')
    assert.deepEqual([...store.list()], [['a', 'b'], ['a-x'], ['z']])
    assert.deepEqual([...store.list({ prefix: ['a'] })], [['a', 'b']])
    assert.deepEqual([...store.list({ start: ['a'], end: ['z'] })], [['a', 'b'], ['a-x']])
    assert.deepEqual(store.getMany([['a-x'], ['missing'], ['a', 'b']]).map(x => x?.length ?? null), [0, null, 5])
    for (const name of ['..', '/outside', 'a/b', 'CON', 'aux.txt', 'README.md']) {
      assert.throws(() => store.set([name], data), /Invalid/)
    }
    assert.throws(() => store.set(['a', 'b'], new Uint8Array(262145)), /Oversized/)
    assert.deepEqual([...store.get(['a', 'b'])!], [...data])
    for (const op of [() => store.get(['readme.md']), () => store.delete(['readme.md']),
      () => store.set(['readme.md', 'x'], data), () => [...store.list({ prefix: ['readme.md'] })]]) {
      assert.throws(op, /Invalid/)
    }
    writeFileSync(join(root, 'over'), new Uint8Array(262145))
    assert.throws(() => store.get(['over']), /Oversized/)
    assert.ok([...store.list()].some(k => k[0] === 'over'))
    store.set(['over'], data)
    store.delete(['over'])
    store.delete(['z'])
    store.delete(['z'])
    assert.equal(store.get(['z']), null)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('a fresh Git clone reads the published bytes after a later local edit', async () => {
  const root = mkdtempSync(join(tmpdir(), 'store-'))
  const source = join(root, 'source')
  const reader = join(root, 'reader')
  const git = async (...args: string[]) => {
    const env = { GIT_CONFIG_NOSYSTEM: '1' }
    // Deno's Node shim probes runner variables outside this test's environment grant.
    const deno = Reflect.get(globalThis, 'Deno')
    if (deno) {
      const result = await new deno.Command('git', {
        args, cwd: source, clearEnv: true, env, signal: AbortSignal.timeout(10000),
      }).output()
      assert.equal(result.code, 0, new TextDecoder().decode(result.stderr))
    } else {
      execFileSync('git', args, { cwd: source, env, timeout: 10000, stdio: 'ignore' })
    }
  }
  try {
    mkdirSync(source)
    await git('init')
    writeFileSync(join(source, 'AGENTS.md'), 'policy')
    writeFileSync(join(source, 'README.md'), 'fixture')
    migrate(source)
    const store = openStore(join(source, 'kvdb'))
    const attributes = join(root, 'global-attributes')
    writeFileSync(attributes, '*.md ident text\n')
    const value = Buffer.from('$Id$\r\n')
    store.set(['example.md'], value)
    const lines = Buffer.from('x\ny\n')
    store.set(['raw.txt'], lines)
    const key = ['experiment', 'chart.png']
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')
    store.set(key, png)
    await git('-c', 'core.autocrlf=true', '-c', 'core.attributesFile=' + attributes, 'add', '.')
    await git('-c', 'user.name=Fixture', '-c', 'user.email=test@example.invalid', 'commit', '-m', 'bytes')
    await git('-c', 'core.autocrlf=true', '-c', 'core.attributesFile=' + attributes, 'clone', '--no-local', source, reader)
    store.set(key, Uint8Array.of(1))
    const clone = openStore(join(reader, 'kvdb'))
    assert.deepEqual(clone.get(key), png)
    assert.deepEqual(clone.get(['example.md']), value)
    assert.deepEqual(clone.get(['raw.txt']), lines)
  } finally { rmSync(root, { recursive: true, force: true }) }
})
