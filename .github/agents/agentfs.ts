/** Prepares and verifies mandatory AgentFS worktrees without saving or discarding agent data. */
import { execFileSync } from 'node:child_process'
import { appendFileSync, existsSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

/** The isolated comparison and engineering worktrees use the same reviewed policy. */
export const approvedPolicy = 'c66bd2fa89344076b754629b5b059181f6edc493'

/** Runs Git with noninteractive authentication and visible diagnostics. */
function runGit(env: NodeJS.ProcessEnv, cwd: string, ...args: string[]): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], env: { ...env, GIT_TERMINAL_PROMPT: '0' } }).trim()
}

/**
 * Prepare the sibling worktree without resetting memory. Require the trusted policyBlob
 * as a regular AGENTS.md and capture it under RUNNER_TEMP. Missing or different rules
 * abort before publishing AGENTFS_PATH and AGENTFS_POLICY_FILE to subsequent steps.
 */
export function prepare(env = process.env, policyBlob = approvedPolicy): void {
  const git = (cwd: string, ...args: string[]) => runGit(env, cwd, ...args)
  const workspace = env.GITHUB_WORKSPACE
  const envFile = env.GITHUB_ENV
  if (!workspace || !envFile || !env.RUNNER_TEMP) throw new Error('Runner environment unavailable')
  const path = resolve(workspace, '../agentfs')
  git(workspace, 'fetch', 'origin', 'refs/heads/agentfs:refs/remotes/origin/agentfs')
  if (existsSync(path)) {
    if (realpathSync(git(path, 'rev-parse', '--show-toplevel')) !== realpathSync(path)
      || git(path, 'branch', '--show-current') !== 'agentfs'
      || realpathSync(resolve(path, git(path, 'rev-parse', '--git-common-dir'))) !== realpathSync(resolve(workspace, git(workspace, 'rev-parse', '--git-common-dir')))) {
      throw new Error('Existing AgentFS path is not the expected worktree')
    }
    verify({ ...env, AGENTFS_PATH: path }, false)
    git(path, 'merge', '--ff-only', 'origin/agentfs')
  } else {
    git(workspace, 'worktree', 'prune', '--expire=now')
    const local = git(workspace, 'branch', '--list', 'agentfs')
    if (local) {
      git(workspace, 'merge-base', '--is-ancestor', 'agentfs', 'origin/agentfs')
      git(workspace, 'worktree', 'add', path, 'agentfs')
      git(path, 'merge', '--ff-only', 'origin/agentfs')
    } else {
      git(workspace, 'worktree', 'add', '-b', 'agentfs', path, 'origin/agentfs')
    }
  }
  // Read the approved object by ID once. A checkout path could be a link or change after validation.
  const entry = git(path, '--no-replace-objects', 'ls-tree', 'HEAD', '--', 'AGENTS.md')
  if (entry !== '100644 blob ' + policyBlob + '\tAGENTS.md') throw new Error('Missing or unapproved AgentFS instructions')
  const policy = execFileSync('git', ['--no-replace-objects', 'cat-file', 'blob', policyBlob], {
    cwd: path, stdio: ['ignore', 'pipe', 'inherit'], env: { ...env, GIT_TERMINAL_PROMPT: '0' },
  })
  const file = resolve(mkdtempSync(resolve(env.RUNNER_TEMP, 'agentfs-')), 'policy.md')
  writeFileSync(file, policy, { flag: 'wx', mode: 0o600 })
  console.log('Approved AgentFS instructions', policyBlob)
  appendFileSync(envFile, 'AGENTFS_PATH=' + path + '\nAGENTFS_POLICY_FILE=' + file + '\n')
}

/** Rejects dirty, detached or unpublished state; remote advancement alone is acceptable. */
export function verify(env = process.env, fetch = true): void {
  const git = (cwd: string, ...args: string[]) => runGit(env, cwd, ...args)
  const path = env.AGENTFS_PATH
  if (!path) throw new Error('AgentFS path unavailable')
  if (realpathSync(git(path, 'rev-parse', '--show-toplevel')) !== realpathSync(path)) throw new Error('AgentFS path is not a worktree root')
  if (git(path, 'status', '--porcelain=v1', '--untracked-files=all', '--ignored')) throw new Error('AgentFS contains uncommitted or ignored data')
  if (git(path, 'branch', '--show-current') !== 'agentfs') throw new Error('AgentFS branch changed')
  if (fetch) git(path, 'fetch', 'origin', 'refs/heads/agentfs:refs/remotes/origin/agentfs')
  try {
    git(path, 'merge-base', '--is-ancestor', 'HEAD', 'origin/agentfs')
  } catch {
    throw new Error('AgentFS HEAD is not verified on remote agentfs')
  }
}

if (import.meta.main) {
  switch (process.argv[2]) {
    case 'prepare': prepare(); break
    case 'verify': verify(); break
    default: throw new Error('Expected prepare or verify')
  }
}
