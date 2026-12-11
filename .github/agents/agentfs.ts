/** Prepares optional persistent agent memory without managing its contents or credentials. */
import { execFileSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'
import { resolve } from 'node:path'

/** Fetches the public AgentFS branch and creates a sibling worktree. Failure is nonfatal. */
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

try {
  prepare()
} catch {
  console.log('::warning::AgentFS unavailable; continue without persistent memory.')
}
