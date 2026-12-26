/** Prepares and verifies mandatory AgentFS worktrees without saving or discarding agent data. */
import { execFileSync } from 'node:child_process'
import { appendFileSync, existsSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

/** Runs Git with noninteractive authentication and visible diagnostics. */
function runGit(env: NodeJS.ProcessEnv, cwd: string, ...args: string[]): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], env: { ...env, GIT_TERMINAL_PROMPT: '0' } }).trim()
}

/**
 * Capture AgentFS policy, conventions and any mandatory dream rules from
 * one main commit. Never follow links in a PR checkout or in memory.
 * Git failures propagate. Missing, empty or ambiguous policy returns undefined.
 */
export function readMainPolicy(env = process.env): string | undefined {
  const workspace = env.GITHUB_WORKSPACE
  if (!workspace) return
  const git = (...args: string[]) => runGit(env, workspace, '--no-replace-objects', ...args)
  git('fetch', '--no-tags', 'origin', 'refs/heads/main:refs/remotes/origin/main')
  const commit = git('show-ref', '--verify', '--hash', 'refs/remotes/origin/main')
  const read = (path: string) => {
    const entry = git('ls-tree', commit, '--', path)
    const blob = /^100644 blob ([a-f0-9]+)\t/.exec(entry)?.[1]
    return blob ? git('cat-file', 'blob', blob) : undefined
  }
  const root = read('AGENTS.md')
  if (!root) return
  // Headings in fenced examples are data. Only a matching fence of at
  // least the opening length can resume heading detection.
  const lines: string[] = []
  let inside = false, fence = ''
  for (const line of root.split(/\r?\n/)) {
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line)
    if (marker) {
      if (!fence) fence = marker[1]!
      else if (marker[1]!.startsWith(fence) && !marker[2]!.trim()) fence = ''
    } else if (!fence && /^ {0,3}#{1,2}(?:[ \t]|$)/.test(line)) {
      inside = /^ {0,3}##[ \t]+AgentFS(?:[ \t]+#+)?[ \t]*$/.test(line)
      if (inside && lines.length) return
    }
    if (inside) lines.push(line)
  }
  if ((inside && fence) || !lines.slice(1).join('\n').trim()) return
  const sections = [lines.join('\n').trimEnd()]
  const modules = ['.agents/rules/agentfs.md']
  if (env.MODE === 'dream') modules.push('.agents/rules/dreaming.md')
  for (const file of modules) {
    const rules = read(file)
    if (!rules) return
    sections.push(rules)
  }
  console.log('AgentFS instructions from main', commit)
  return sections.join('\n\n') + '\n'
}

/** Capture main's policy separately from the sibling memory worktree.
 * Publish both paths only after synchronization and validation succeed. */
export function prepare(env = process.env): void {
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
  const policy = readMainPolicy(env)
  if (!policy) throw new Error('Missing or unapproved AgentFS instructions')
  const file = resolve(mkdtempSync(resolve(env.RUNNER_TEMP, 'agentfs-')), 'policy.md')
  writeFileSync(file, policy, { flag: 'wx', mode: 0o600 })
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
