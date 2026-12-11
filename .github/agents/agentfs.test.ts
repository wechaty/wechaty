/** Exercises AgentFS persistence against a disposable local Git remote, without credentials. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { prepare, verify } from './agentfs.ts'

test('missing runner environment fails closed', () => {
  assert.throws(() => prepare({}), /Runner environment unavailable/)
  assert.throws(() => verify({}), /AgentFS path unavailable/)
})

test('prepare, reuse, dirty and unpublished checks, then published verification', () => {
  const root = mkdtempSync(join(tmpdir(), 'agentfs-test-'))
  const remote = join(root, 'remote.git')
  const workspace = join(root, 'source')
  const path = join(root, 'agentfs')
  const envFile = join(root, 'env')
  const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, stdio: 'ignore' })
  try {
    git(root, 'init', '--bare', remote)
    git(root, 'clone', remote, workspace)
    git(workspace, 'config', 'user.name', 'Fixture')
    git(workspace, 'config', 'user.email', 'fixture@example.invalid')
    git(workspace, 'checkout', '-b', 'main')
    git(workspace, 'commit', '--allow-empty', '-m', 'initial')
    git(workspace, 'push', 'origin', 'HEAD:agentfs')
    const env = { ...process.env, GITHUB_WORKSPACE: workspace, GITHUB_ENV: envFile, AGENTFS_PATH: path }
    prepare(env)
    assert.ok(readFileSync(envFile, 'utf8').includes('AGENTFS_PATH=' + path))
    prepare(env)
    verify(env)
    writeFileSync(join(path, 'note'), 'memory')
    assert.throws(() => verify(env), /uncommitted/)
    git(path, 'add', 'note')
    git(path, 'commit', '-m', 'memory')
    assert.throws(() => verify(env), /not verified/)
    git(path, 'push', 'origin', 'agentfs')
    verify(env)
    git(path, 'config', 'core.excludesFile', join(root, 'ignore'))
    writeFileSync(join(root, 'ignore'), 'ignored-note\n')
    writeFileSync(join(path, 'ignored-note'), 'memory')
    assert.throws(() => verify(env), /uncommitted/)
    rmSync(join(path, 'ignored-note'))
    git(path, 'checkout', '--detach')
    assert.throws(() => verify(env), /branch changed/)
    git(path, 'checkout', 'agentfs')
    git(path, 'checkout', '-b', 'wrong-branch')
    assert.throws(() => verify(env), /branch changed/)
    git(path, 'checkout', 'agentfs')
    const peer = join(root, 'peer')
    git(root, 'clone', '-b', 'agentfs', remote, peer)
    git(peer, 'config', 'user.name', 'Peer')
    git(peer, 'config', 'user.email', 'peer@example.invalid')
    git(peer, 'commit', '--allow-empty', '-m', 'peer advancement')
    git(peer, 'push', 'origin', 'agentfs')
    verify(env)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
