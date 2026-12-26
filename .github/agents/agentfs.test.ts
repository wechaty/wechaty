/** Exercises AgentFS persistence against a disposable local Git remote, without credentials. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { prepare, verify } from './agentfs.ts'

test('root AGENTS.md fits the Antigravity rule file limit', () => {
  // https://antigravity.google/docs/rules/#size-limits-and-token-budgets
  const rule = readFileSync(new URL('../../AGENTS.md', import.meta.url))
  assert.doesNotMatch(rule.toString(), /@\[[^\]\n]*\]\(/u,
    'Account for Antigravity include expansion before measuring AGENTS.md')
  assert.ok(rule.byteLength <= 24_000,
    `AGENTS.md is ${rule.byteLength} bytes. Antigravity truncates rules over 24,000 bytes.`)
})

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
    const rules = '## AgentFS\n\nPreserve the fixture.\n\n```sh\n# comment\n```\n\n### Details\nKeep credits.\n'
    const conventionsFile = '.agents/rules/agentfs.md'
    const conventionsPath = join(workspace, conventionsFile)
    const conventions = '# AgentFS conventions\n\nKeep evidence.'
    mkdirSync(join(workspace, '.agents/rules'), { recursive: true })
    writeFileSync(conventionsPath, conventions)
    const source = join(workspace, 'AGENTS.md')
    writeFileSync(source, '# Repo\n\n~~~md\n## AgentFS\nExample only.\n~~~\n\n' + rules + '\n## Other\nDo not include.\n')
    git(workspace, 'add', 'AGENTS.md', conventionsFile)
    git(workspace, 'commit', '-m', 'initial')
    git(workspace, 'push', 'origin', 'HEAD:main', 'HEAD:agentfs')
    git(workspace, 'checkout', '-b', 'review')
    writeFileSync(source, '## AgentFS\nPR instructions\n')
    writeFileSync(conventionsPath, 'Untrusted conventions')
    git(workspace, 'commit', '-am', 'untrusted review')
    const env = { ...process.env, RUNNER_TEMP: root, GITHUB_WORKSPACE: workspace, GITHUB_ENV: envFile, AGENTFS_PATH: path }
    prepare(env)
    assert.ok(readFileSync(envFile, 'utf8').includes('AGENTFS_PATH=' + path))
    prepare(env)
    verify(env)
    const latest = () => readFileSync(envFile, 'utf8').trim().split('AGENTFS_POLICY_FILE=').at(-1)!
    const captured = latest()
    assert.equal(readFileSync(captured, 'utf8'), rules + '\n' + conventions + '\n')
    writeFileSync(join(path, 'note'), 'memory')
    assert.throws(() => verify(env), /uncommitted/)
    git(path, 'add', 'note')
    git(path, 'commit', '-m', 'memory')
    assert.throws(() => verify(env), /not verified/)
    git(path, 'push', 'origin', 'agentfs')
    verify(env)
    // Branch writers may update memory independently. Neither that file nor
    // the PR checkout may replace the section captured from main.
    writeFileSync(join(path, 'AGENTS.md'), '## AgentFS\nMemory instructions\n')
    git(path, 'commit', '-am', 'change memory')
    git(path, 'push', 'origin', 'agentfs')
    prepare(env)
    assert.equal(readFileSync(latest(), 'utf8'), rules + '\n' + conventions + '\n')

    // Push by URL to leave origin/main stale until the next preparation.
    git(workspace, 'checkout', 'main')
    const publish = () => {
      git(workspace, 'commit', '-am', 'update main')
      git(workspace, 'push', remote, 'HEAD:main')
    }
    const next = '## AgentFS\n\nUpdated rule.\n'
    writeFileSync(source, next)
    publish()
    writeFileSync(source, '## AgentFS\nUncommitted instructions\n')
    prepare(env)
    assert.equal(readFileSync(latest(), 'utf8'), next + '\n' + conventions + '\n')
    assert.equal(readFileSync(captured, 'utf8'), rules + '\n' + conventions + '\n')

    // Exercise the checked-in instructions as data on the disposable remote.
    // Copying bytes into the fixture would hide an executable or symlink mode.
    const checkout = new URL('../../', import.meta.url)
    const entry = execFileSync('git', ['ls-tree', 'HEAD', '--', 'AGENTS.md'], { cwd: checkout, encoding: 'utf8' })
    assert.match(entry, /^100644 blob /)
    git(workspace, 'rm', conventionsFile)
    publish()
    assert.throws(() => prepare(env), /unapproved/)
    mkdirSync(join(workspace, '.agents/rules'), { recursive: true })
    writeFileSync(conventionsPath, '  ')
    git(workspace, 'add', conventionsFile)
    publish()
    assert.throws(() => prepare(env), /unapproved/)
    assert.match(execFileSync('git', ['ls-tree', 'HEAD', '--', conventionsFile], { cwd: checkout, encoding: 'utf8' }), /^100644 blob /)
    const shippedConventions = readFileSync(new URL(conventionsFile, checkout), 'utf8').trim()
    writeFileSync(conventionsPath, shippedConventions)
    writeFileSync(source, readFileSync(new URL('AGENTS.md', checkout)))
    publish()
    prepare(env)
    const common = readFileSync(latest(), 'utf8')
    assert.ok(common.endsWith('\n\n' + shippedConventions + '\n'))
    assert.match(common, /^### Dreaming$/m)
    assert.doesNotMatch(common, /^# Dreaming rules$/m)

    const dream = { ...env, MODE: 'dream' }
    const file = '.agents/rules/dreaming.md'
    const target = join(workspace, file)
    const shipped = readFileSync(new URL(file, checkout), 'utf8').trim()
    assert.match(execFileSync('git', ['ls-tree', 'HEAD', '--', file], { cwd: checkout, encoding: 'utf8' }), /^100644 blob /)
    assert.throws(() => prepare(dream), /unapproved/)
    mkdirSync(join(workspace, '.agents/rules'), { recursive: true })
    writeFileSync(target, '  ')
    git(workspace, 'add', file)
    publish()
    assert.throws(() => prepare(dream), /unapproved/)
    writeFileSync(target, shipped)
    publish()
    writeFileSync(target, 'Uncommitted dream instructions')
    prepare(dream)
    assert.equal(readFileSync(latest(), 'utf8').trim(), common.trim() + '\n\n' + shipped)
    rmSync(target)
    symlinkSync('../../AGENTS.md', target)
    git(workspace, 'add', file)
    publish()
    assert.throws(() => prepare(dream), /unapproved/)

    const before = readFileSync(envFile, 'utf8')
    for (const invalid of ['# Missing section', '## AgentFS\n\n## Other\nText', next + next, next + '```\n# Open fence']) {
      writeFileSync(source, invalid)
      publish()
      assert.throws(() => prepare(env), /unapproved/)
    }
    git(workspace, 'rm', 'AGENTS.md')
    publish()
    assert.throws(() => prepare(env), /unapproved/)
    symlinkSync('other.md', source)
    git(workspace, 'add', 'AGENTS.md')
    publish()
    assert.throws(() => prepare(env), /unapproved/)
    assert.equal(readFileSync(envFile, 'utf8'), before)

    git(path, 'config', 'core.excludesFile', join(root, 'ignore'))
    writeFileSync(join(root, 'ignore'), 'ignored-note\n')
    writeFileSync(join(path, 'ignored-note'), 'memory')
    git(path, 'check-ignore', '--quiet', 'ignored-note')
    assert.throws(() => verify(env), /uncommitted/)
    rmSync(join(path, 'ignored-note'))
    git(path, 'checkout', '--detach')
    assert.throws(() => verify(env), /branch changed/)
    git(path, 'checkout', 'agentfs')
    git(path, 'checkout', '-b', 'wrong-branch')
    assert.throws(() => verify(env), /branch changed/)
    git(path, 'checkout', 'agentfs')
    // Advance the remote only after all local pushes. Our published HEAD must remain valid.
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
