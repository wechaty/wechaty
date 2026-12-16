/** Authorizes humans and trusted automatic-review agents and resolves immutable context before credentials or agent setup.
 * Uses the caller-supplied GitHub client; never evaluates request content as code. */
/** Fail closed on API errors; ineligible automatic events produce no authorization output. */
export async function authorize({ github, context, core, env }) {
  const { owner, repo } = context.repo
  const p = context.payload
  const automatic = context.eventName === 'pull_request'
  const eventPR = automatic ? p.pull_request : undefined
  // GitHub App identities are not human collaborators. Only named engineering Apps
  // may initiate automatic reviews; never accept their comments as commands.
  const trustedBots = new Set(['claude[bot]', 'chatgpt-codex-connector[bot]', 'copilot-swe-agent[bot]'])
  // Only the counterpart may initiate an automatic review, never this agent itself.
  if (env.MENTION === '@huan') trustedBots.add('shipfail[bot]')
  if (env.MENTION === '@shipfail') trustedBots.add('huan[bot]')
  const eligible = user => user?.type === 'User' || (automatic && user?.type === 'Bot' && trustedBots.has(user.login))
  if (p.sender && !eligible(p.sender)) return
  if (automatic && (!eventPR || !eligible(eventPR.user) || eventPR.draft || eventPR.head.repo?.full_name !== `${owner}/${repo}`)) return
  const eventBots = new Set([p.sender, eventPR?.user].filter(user => user?.type === 'Bot' && trustedBots.has(user.login)).map(user => user.login))
  const source = p.comment ?? p.review ?? (context.eventName === 'issues' ? p.issue : undefined)
  const mention = env.MENTION || '@huan'
  if (!automatic && context.eventName !== 'workflow_dispatch' && !source) return
  if (source && (source.user.type !== 'User' || !hasMention(source.body ?? '', mention))) return
  const actor = source?.user.login ?? context.actor
  // Authorize the event actor, rerun initiator, and (for automatic reviews) the PR author.
  const actors = new Set([actor, context.actor, p.sender?.login ?? context.actor, env.GITHUB_TRIGGERING_ACTOR])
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
 * Punctuation, including the [bot] display suffix, is a boundary; human references
 * may activate the agent, privileged jobs still reject bot commands. */
export function hasMention(body: string, mention: string): boolean {
  const escaped = mention.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp('(?:^|[^\\w@-])' + escaped + '(?![\\w-])', 'i').test(body)
}

/** One B01 issue, first maintainer assignment and first request per direction.
 * Only the tool-free Models pilot consumes these targets. */
export function peerTargets(sender, comment, comments, now = Date.now()) {
  const peers = { huan: 360579530, claude: 209825114, shipfail: 360028649 }
  const source = Object.keys(peers).find(key => sender.login === key + '[bot]' && sender.id === peers[key])
  const [assignment] = comments
  if (!source || sender.type !== 'Bot' || assignment?.user?.type !== 'User' ||
      assignment.user.id !== 1361891 || assignment.user.login !== 'huan' ||
      assignment.created_at !== assignment.updated_at ||
      !(now - Date.parse(assignment.created_at) < 3600000)) return []
  const names = Object.keys(peers)
  if (!names.every(name => hasMention(assignment.body, '@' + name))) return []
  return names.filter(name => {
    if (name === source) return false
    const first = comments.find(c => c.user?.id === sender.id && hasMention(c.body, '@' + name))
    return first?.id === comment.id && first.user.type === 'Bot' && first.user.login === sender.login &&
      first.created_at === first.updated_at && first.body === comment.body
  })
}
