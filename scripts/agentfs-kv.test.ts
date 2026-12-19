/** Verify bytes and key ordering against an exclusive local store without a server. */
import { Buffer } from 'node:buffer'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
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
    store.delete(['z'])
    store.delete(['z'])
    assert.equal(store.get(['z']), null)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('a fresh Git clone reads the published bytes after a later local edit', () => {
  const root = mkdtempSync(join(tmpdir(), 'store-'))
  const source = join(root, 'source')
  const reader = join(root, 'reader')
  const git = (...args: string[]) => execFileSync('git', args, { cwd: source, env: { GIT_CONFIG_NOSYSTEM: '1' }, timeout: 10000, stdio: 'ignore' })
  try {
    mkdirSync(source)
    git('init')
    const store = openStore(source)
    const key = ['experiment', 'chart.png']
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')
    store.set(key, png)
    git('add', '.')
    git('-c', 'user.name=Fixture', '-c', 'user.email=test@example.invalid', 'commit', '-m', 'bytes')
    git('clone', '--no-local', source, reader)
    store.set(key, Uint8Array.of(1))
    assert.deepEqual(openStore(reader).get(key), png)
  } finally { rmSync(root, { recursive: true, force: true }) }
})
