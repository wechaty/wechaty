/** Verifies AgentFS has no uncommitted or unpublished changes; never saves or discards data. */
import { execFileSync } from 'node:child_process'

const path = process.env.AGENTFS_PATH
if (!path) throw new Error('AgentFS path unavailable')
const git = (...args: string[]) => execFileSync('git', args, { cwd: path, encoding: 'utf8', env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } }).trim()
if (git('status', '--porcelain=v1', '--untracked-files=all', '--ignored')) throw new Error('AgentFS contains uncommitted or ignored data')
if (git('branch', '--show-current') !== 'agentfs') throw new Error('AgentFS branch changed')
git('fetch', 'origin', 'refs/heads/agentfs:refs/remotes/origin/agentfs')
git('merge-base', '--is-ancestor', 'HEAD', 'origin/agentfs')
