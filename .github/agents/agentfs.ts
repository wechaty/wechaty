/** Prepares and verifies mandatory AgentFS worktrees without saving or discarding agent data. */
import { execFileSync } from 'node:child_process'
import { appendFileSync, existsSync, realpathSync } from 'node:fs'
import { resolve } from 'node:path'

/** Runs Git with noninteractive authentication and visible diagnostics. */
function runGit(env: NodeJS.ProcessEnv, cwd: string, ...args: string[]): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], env: { ...env, GIT_TERMINAL_PROMPT: '0' } }).trim()
}

/** Fetches AgentFS and safely creates or reuses its sibling worktree; never resets existing data. */
export function prepare(env = process.env): void {
  const git = (cwd: string, ...args: string[]) => runGit(env, cwd, ...args)
  const workspace = env.GITHUB_WORKSPACE
  const envFile = env.GITHUB_ENV
  if (!workspace || !envFile) throw new Error('Runner environment unavailable')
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
  appendFileSync(envFile, 'AGENTFS_PATH=' + path + '\n')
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
