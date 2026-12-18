/**
 * Authorize human requests, peer mentions and automatic reviews for the Silicon and Claude agent workflows.
 * Resolve GitHub targets and revisions before credential setup. Agents interpret the task.
 */
// #3393 pilot + #3486 external peer expansion. GitHub bot user IDs (not App IDs), verified via GitHub API.
// Local workflows accept mentions for @huan, @shipfail, @wechaty and @claude; verified external peers may summon them on open issues.
const localPeers = new Set(['@huan', '@shipfail', '@wechaty', '@claude'])
const peerSenders = [
  { mention: '@huan', login: 'huan[bot]', id: 360579530 },
  { mention: '@shipfail', login: 'shipfail[bot]', id: 360028649 },
  { mention: '@wechaty', login: 'wechaty[bot]', id: 59394408 },
  { mention: '@claude', login: 'claude[bot]', id: 209825114 },
  { mention: '@cursor', login: 'cursor[bot]', id: 206951365 },
  { mention: '@codex', login: 'chatgpt-codex-connector[bot]', id: 199175422 },
  { mention: '@copilot', login: 'Copilot', id: 198982749 },
] as const

/** Return the canonical mention only when the bot's login and numeric user ID both match. */
function peerMention(user) {
  if (user?.type !== 'Bot') return
  return peerSenders.find(peer => user.id === peer.id && user.login === peer.login)?.mention
}

/** Publish execution context only after authorization. GitHub API failures propagate to the workflow. */
export async function authorize({ github, context, core, env }) {
  const { owner, repo } = context.repo
  const p = context.payload
  const automatic = context.eventName === 'pull_request'
  const eventPR = automatic ? p.pull_request : undefined
  const mention = env.MENTION || '@huan'
  const source = p.comment ?? p.review ?? (context.eventName === 'issues' ? p.issue : undefined)
  if (source && !hasMention(source.body ?? '', mention)) return
  const peer = p.sender?.type === 'Bot' && !automatic
  // Verified peers can address local workflows directly on open issues.
  if (peer) {
    const caller = peerMention(p.sender)
    if (!caller || caller === mention || !localPeers.has(mention) || peerMention(p.comment?.user) !== caller ||
        context.eventName !== 'issue_comment' || p.action !== 'created' || !p.issue || p.issue.pull_request ||
        context.actor !== p.sender.login || env.GITHUB_TRIGGERING_ACTOR !== p.sender.login ||
        env.GITHUB_RUN_ATTEMPT !== '1') return
  }
  // Automatic review eligibility is independent of peer delegation.
  const trustedBots = new Set(['claude[bot]', 'chatgpt-codex-connector[bot]', 'copilot-swe-agent[bot]'])
  // Existing reviewers accept Wechaty contributions. Wechaty does not review itself.
  if (mention === '@huan' || mention === '@shipfail') trustedBots.add('wechaty[bot]')
  if (env.MENTION === '@huan') trustedBots.add('shipfail[bot]')
  if (env.MENTION === '@shipfail') trustedBots.add('huan[bot]')
  const eligible = user => user?.type === 'User' || (automatic && user?.type === 'Bot' && trustedBots.has(user.login))
  if (!peer && p.sender && !eligible(p.sender)) return
  if (automatic && (!eventPR || !eligible(eventPR.user) || eventPR.draft || eventPR.head.repo?.full_name !== `${owner}/${repo}`)) return
  const eventBots = new Set([p.sender, eventPR?.user].filter(user => user?.type === 'Bot' && trustedBots.has(user.login)).map(user => user.login))
  if (!automatic && context.eventName !== 'workflow_dispatch' && !source) return
  if (source && !peer && source.user.type !== 'User') return
  const actor = source?.user.login ?? context.actor
  // App identities have no human collaborator grants.
  const actors = peer ? new Set() : new Set([actor, context.actor, p.sender?.login ?? context.actor, env.GITHUB_TRIGGERING_ACTOR])
  if (eventPR) actors.add(eventPR.user.login)
  for (const username of actors) {
    if (!username) throw new Error('Missing execution identity')
    // A rerun must be authorized as a human, even when the original event was a bot.
    if (automatic && eventBots.has(username) && !(env.GITHUB_RUN_ATTEMPT !== '1' && username === env.GITHUB_TRIGGERING_ACTOR)) continue
    const { data } = await github.rest.repos.getCollaboratorPermissionLevel({ owner, repo, username })
    if (!['admin', 'maintain', 'write'].includes(data.permission)) {
      if (automatic) {
        core.notice('Automatic review skipped because a repository write permission check failed.')
        return
      }
      throw new Error('Repository write permission required')
    }
  }
  const number = Number(p.issue?.number ?? p.pull_request?.number ?? env.INPUT_NUMBER)
  if (!Number.isSafeInteger(number) || number <= 0) throw new Error('Invalid issue/PR number')
  const issue = automatic ? undefined : (await github.rest.issues.get({ owner, repo, issue_number: number })).data
  if (peer && (issue.number !== number || issue.state !== 'open' || issue.pull_request)) return
  const isPR = automatic || Boolean(issue?.pull_request)
  let target_url = issue?.html_url
  let sha, base = ''
  let isForkPR = false
  if (isPR) {
    const { data: pr } = await github.rest.pulls.get({ owner, repo, pull_number: number })
    if (!pr.head.repo) {
      if (automatic) return
      throw new Error('PR head repository is unavailable')
    }
    isForkPR = pr.head.repo.full_name !== `${owner}/${repo}`
    if (automatic && (pr.state !== 'open' || pr.draft || isForkPR)) return
    if (eventPR && env.GITHUB_RUN_ATTEMPT === '1' && (pr.state !== 'open' || pr.draft || pr.head.sha !== eventPR.head.sha || pr.base.sha !== eventPR.base.sha)) {
      core.notice('Automatic review skipped because the PR changed since the event.')
      return
    }
    target_url = pr.html_url
    sha = pr.head.sha
    base = pr.base.sha
  } else {
    const { data: repository } = await github.rest.repos.get({ owner, repo })
    sha = (await github.rest.repos.getBranch({ owner, repo, branch: repository.default_branch })).data.commit.sha
  }
  const task = source ? source.body : (env.INPUT_TASK ?? '').trim()
  const mode = automatic || (!source && env.INPUT_MODE === 'review') ? 'review' : 'interaction'
  if (mode === 'review' && !isPR) throw new Error('Review mode requires a pull request')
  // A fork review requires explicit dispatch; natural-language intent is not an authorization boundary.
  if (isForkPR && (context.eventName !== 'workflow_dispatch' || mode !== 'review')) {
    throw new Error('Fork PRs require explicit review dispatch')
  }
  if (!source && mode === 'interaction' && !task) throw new Error('Interaction dispatch requires a task')
  const request_url = source?.html_url ?? ''
  for (const [key, value] of Object.entries({ number, sha, base, task, mode, target_url, request_url, authorized: 'true' })) {
    core.setOutput(key, String(value))
  }
}

/** Match literal agent mentions anywhere; reject longer usernames and email-like prefixes.
 * Punctuation, including the [bot] display suffix, is a boundary; authorization is separate. */
export function hasMention(body: string, mention: string): boolean {
  const escaped = mention.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp('(?:^|[^\\w@-])' + escaped + '(?![\\w-])', 'i').test(body)
}
