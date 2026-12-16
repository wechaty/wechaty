// #3393 pilot. GitHub bot user IDs (not App IDs), verified on #3435.
const peers = new Map([
  ['@huan', 360579530], ['@shipfail', 360028649], ['@claude', 209825114],
])

function peerMention(user) {
  if (user?.type !== 'Bot') return
  for (const [mention, id] of peers) {
    if (user.id === id && user.login === mention.slice(1) + '[bot]') return mention
  }
}

// Shared #3393 usage limits are independent of who may delegate work.
// A snapshot counts potential peer invocations, without atomic reservations.
async function withinPeerBudget(github, repo, comment) {
  const now = Date.now()
  const hour = 3600000
  const recent = await github.paginate(github.rest.issues.listCommentsForRepo, {
    ...repo, since: new Date(now - 24 * hour).toISOString(), per_page: 100,
  })
  let hourly = 0, daily = 0, seen = false
  for (const c of recent) {
    if (!c.user?.type || !Number.isSafeInteger(c.id)) return
    const author = peerMention(c.user)
    if (!author) continue
    const age = now - Date.parse(c.created_at)
    if (!Number.isFinite(age) || age < 0 || typeof c.body !== 'string') return
    if (age >= 24 * hour) continue
    if (c.id === comment.id && author === peerMention(comment.user) && c.body === comment.body) seen = true
    for (const target of peers.keys()) {
      if (author === target || !hasMention(c.body, target)) continue
      daily++
      if (age < hour) hourly++
    }
  }
  return seen && hourly <= 60 && daily <= 300
}

/** Authorizes humans, scoped peer comments and automatic reviews and resolves immutable context before credentials or agent setup.
 * Uses the caller-supplied GitHub client; never evaluates request content as code. */
/** Fail closed on API errors; ineligible automatic events produce no authorization output. */
export async function authorize({ github, context, core, env }) {
  const { owner, repo } = context.repo
  const p = context.payload
  const automatic = context.eventName === 'pull_request'
  const eventPR = automatic ? p.pull_request : undefined
  const mention = env.MENTION || '@huan'
  const source = p.comment ?? p.review ?? (context.eventName === 'issues' ? p.issue : undefined)
  if (source && !hasMention(source.body ?? '', mention)) return
  const peer = p.sender?.type === 'Bot' && !automatic
  // Verified peers can address each other directly on open issues.
  if (peer) {
    const caller = peerMention(p.sender)
    if (!caller || caller === mention || !peers.has(mention) || peerMention(p.comment?.user) !== caller ||
        context.eventName !== 'issue_comment' || p.action !== 'created' || !p.issue || p.issue.pull_request ||
        context.actor !== p.sender.login || env.GITHUB_TRIGGERING_ACTOR !== p.sender.login ||
        env.GITHUB_RUN_ATTEMPT !== '1') return
  }
  // Automatic review eligibility is independent of peer delegation.
  const trustedBots = new Set(['claude[bot]', 'chatgpt-codex-connector[bot]', 'copilot-swe-agent[bot]'])
  // Only the counterpart may initiate an automatic review, never this agent itself.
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
  if (peer && (issue.number !== number || issue.state !== 'open' || issue.pull_request ||
      !await withinPeerBudget(github, context.repo, source))) return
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
