import { readFileSync } from 'node:fs'
import { hasMention } from '../../agents/authorize.ts'

// Use the JSON subset of YAML so the trusted checkout needs no package install.
export const registry = JSON.parse(readFileSync(new URL('./registry.yaml', import.meta.url), 'utf8'))

// Claude's automatic review policy differs from Silicon's trusted bot list.
const claudeBots = new Set(["Claude","Codex","claude[bot]","huan[bot]","chatgpt-codex-connector[bot]","Copilot","copilot-pull-request-reviewer[bot]","copilot-swe-agent[bot]","gemini-code-assist[bot]"])

export function route (context, agent: 'silicon' | 'claude') {
  const { eventName, payload: p, actor, repo } = context
  const config = registry[agent]
  if (!config?.mention) throw new Error('Missing agent configuration')
  if (eventName === 'workflow_dispatch') return agent === 'silicon' ? 'manual' : ''
  if (eventName === 'pull_request') {
    const pr = p.pull_request
    if (!config.autoReview || pr.draft || pr.head.repo?.full_name !== repo.owner + '/' + repo.repo) return ''
    if (agent === 'claude') {
      if (actor === 'dependabot[bot]' || pr.user.login === 'dependabot[bot]') return ''
      if (p.sender.type === 'Bot' && !claudeBots.has(p.sender.login)) return ''
    } else if (pr.user.login === 'huan[bot]' || p.sender.login === 'huan[bot]') return ''
    return 'review'
  }
  const source = p.comment ?? p.review ?? (eventName === 'issues' ? p.issue : undefined)
  return p.sender?.type === 'User' && source?.user?.type === 'User' &&
    hasMention(source.body ?? '', config.mention) ? 'interaction' : ''
}
