/** Prepares and verifies mandatory persistent agent memory without managing its contents or credentials. */
import { execFileSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import { resolve } from 'node:path'

/** Fetches the public AgentFS branch and creates a sibling worktree. Failure blocks agent execution. */
function prepare(): void {
  const workspace = process.env.GITHUB_WORKSPACE
  const envFile = process.env.GITHUB_ENV
  if (!workspace || !envFile) throw new Error('Runner environment unavailable')
  const path = resolve(workspace, '../agentfs')
  const git = (...args: string[]) => execFileSync('git', args, { cwd: workspace, stdio: 'ignore', env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } })
  git('fetch', 'origin', 'refs/heads/agentfs:refs/remotes/origin/agentfs')
  git('worktree', 'add', '-b', 'agentfs', path, 'origin/agentfs')
  appendFileSync(envFile, 'AGENTFS_PATH=' + path + '\n')
}


/** Rejects dirty, detached or unpublished AgentFS state without saving or discarding data. */
function verify(): void {
  const path = process.env.AGENTFS_PATH
  if (!path) throw new Error('AgentFS path unavailable')
  const git = (...args: string[]) => execFileSync('git', args, { cwd: path, encoding: 'utf8', env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } }).trim()
  if (git('status', '--porcelain=v1', '--untracked-files=all', '--ignored')) throw new Error('AgentFS contains uncommitted or ignored data')
  if (git('branch', '--show-current') !== 'agentfs') throw new Error('AgentFS branch changed')
  git('fetch', 'origin', 'refs/heads/agentfs:refs/remotes/origin/agentfs')
  git('merge-base', '--is-ancestor', 'HEAD', 'origin/agentfs')
}

switch (process.argv[2]) {
  case 'prepare': prepare(); break
  case 'verify': verify(); break
  default: throw new Error('Expected prepare or verify')
}
