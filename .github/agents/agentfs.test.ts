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
    const rules = 'Preserve the fixture.\n'
    writeFileSync(join(workspace, 'AGENTS.md'), rules)
    git(workspace, 'add', 'AGENTS.md')
    git(workspace, 'commit', '-m', 'initial')
    const blob = execFileSync('git', ['rev-parse', 'HEAD:AGENTS.md'], { cwd: workspace, encoding: 'utf8' }).trim()
    git(workspace, 'push', 'origin', 'HEAD:agentfs')
    const env = { ...process.env, RUNNER_TEMP: root, GITHUB_WORKSPACE: workspace, GITHUB_ENV: envFile, AGENTFS_PATH: path }
    prepare(env, blob)
    assert.ok(readFileSync(envFile, 'utf8').includes('AGENTFS_PATH=' + path))
    prepare(env, blob)
    verify(env)
    const captured = readFileSync(envFile, 'utf8').trim().split('AGENTFS_POLICY_FILE=').at(-1)!
    assert.equal(readFileSync(captured, 'utf8'), rules)
    writeFileSync(join(path, 'note'), 'memory')
    assert.throws(() => verify(env), /uncommitted/)
    git(path, 'add', 'note')
    git(path, 'commit', '-m', 'memory')
    assert.throws(() => verify(env), /not verified/)
    git(path, 'push', 'origin', 'agentfs')
    verify(env)
    writeFileSync(join(path, 'AGENTS.md'), 'different policy')
    assert.equal(readFileSync(captured, 'utf8'), rules)
    git(path, 'commit', '-am', 'change policy')
    git(path, 'push', 'origin', 'agentfs')
    const before = readFileSync(envFile, 'utf8')
    assert.throws(() => prepare(env, blob), /unapproved/)
    git(path, 'rm', 'AGENTS.md')
    git(path, 'commit', '-m', 'remove policy')
    git(path, 'push', 'origin', 'agentfs')
    assert.throws(() => prepare(env, blob), /unapproved/)
    assert.equal(readFileSync(envFile, 'utf8'), before)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
