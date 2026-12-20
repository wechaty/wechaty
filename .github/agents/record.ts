/**
 * Admission records for RFC 3579 (I1, I5 origin, I6).
 *
 * When a request has no reaction target (a manual run or a submitted PR review), admission records it
 * on its target, under the agent's own App, before a newer trigger can replace its run. A later run
 * then finds the request on the target and handles it (I5).
 *
 * Boundaries:
 * - A record is evidence, never a request. `isAdmissionRecord` is checked before mention dispatch and
 *   owner continuation, and it lands before any workflow writes a record.
 * - Recognition uses the author's verified App identity (login and numeric bot ID) and this fixed
 *   format, never wording. A look-alike from any other identity is ordinary content.
 * - Authority never comes from a record. `verifyAdmissionRecord` takes it from the linked run attempt
 *   through the Actions API and rechecks the requester's permission now. Content comes from the record,
 *   and only from an unedited record authored by the agent's own App.
 * - Records state only public-safe content. Dispatchers treat a manual task as public.
 */
import { team } from './registry.ts'

type Mode = 'interaction' | 'review'
/** A request as admission records it. `agent` is the registry slug of the recording agent. */
export type AdmissionRequest = { agent: string, requester: string, mode: Mode, reply: string, run: string, task: string }

const runPattern = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/actions\/runs\/([1-9]\d*)\/attempts\/([1-9]\d*)$/
// Reply destinations: an issue or PR conversation, a submitted PR review, or a Discussion.
const replyPattern = /^https:\/\/github\.com\/(?:[\w.-]+\/[\w.-]+\/(?:issues|pull)\/[1-9]\d*(?:#issuecomment-[1-9]\d*)?|[\w.-]+\/[\w.-]+\/pull\/[1-9]\d*#pullrequestreview-[1-9]\d*|(?:orgs\/[\w.-]+|[\w.-]+\/[\w.-]+)\/discussions\/[1-9]\d*(?:#discussioncomment-[1-9]\d*)?)$/
// A submitted review is the only reaction-less request with its own permalink. Every other record
// comes from a manual run. Origin decides the expected event; mode is kept exactly as admitted.
const reviewOrigin = (reply: string) => /#pullrequestreview-[1-9]\d*$/.test(reply)
const loginPattern = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})(?:\[bot\])?$/
// Header, one metadata line, then the task in a tilde fence longer than any tilde run inside it.
const recordPattern = /^\*\*(.+) — Request recorded\*\*\n\nRequester: `([^`\n]+)` · Mode: (interaction|review) · \[Run\]\(([^)\s]+)\) · \[Reply\]\(([^)\s]+)\)\n\n(~{4,})text\n([\s\S]*)\n\6$/

const agentBySlug = (slug: string) => team.find(app => app.slug === slug)

/** Format a record. Throws for an unregistered agent or any field outside the fixed grammar,
 * so a record can always be parsed back exactly. */
export function admissionRecord(request: AdmissionRequest): string {
  const app = agentBySlug(request.agent)
  if (!app) throw new Error('Unknown recording agent')
  if (!loginPattern.test(request.requester)) throw new Error('Invalid requester')
  if (request.mode !== 'interaction' && request.mode !== 'review') throw new Error('Invalid mode')
  if (!runPattern.test(request.run)) throw new Error('Invalid run link')
  if (!replyPattern.test(request.reply)) throw new Error('Invalid reply link')
  if (typeof request.task !== 'string' || request.task.includes('\r')) throw new Error('Invalid task')
  if (request.mode === 'interaction' && !request.task.trim()) throw new Error('Interaction records need a task')
  if (request.mode === 'review' && !/\/pull\/[1-9]\d*(?:#|$)/.test(request.reply)) throw new Error('Review records need a pull request')
  const longest = Math.max(3, ...(request.task.match(/~+/g) ?? []).map(run => run.length))
  const fence = '~'.repeat(longest + 1)
  return `**${app.name} — Request recorded**\n\nRequester: \`${request.requester}\` · Mode: ${request.mode} · ` +
    `[Run](${request.run}) · [Reply](${request.reply})\n\n${fence}text\n${request.task}\n${fence}`
}

/** Parse a body in the exact record format. Returns undefined for anything else, including near misses.
 * A record is accepted only if formatting it again reproduces the body byte for byte, so readback
 * enforces every rule of `admissionRecord` and the two can never drift apart. */
export function parseAdmissionRecord(body: string): AdmissionRequest | undefined {
  const match = typeof body === 'string' ? recordPattern.exec(body) : null
  const app = match && team.find(a => a.name === match[1])
  if (!app) return
  const [, , requester, mode, run, reply, , task] = match
  const request = { agent: app.slug, requester, mode: mode as Mode, reply, run, task }
  try {
    return admissionRecord(request) === body ? request : undefined
  } catch {
    return
  }
}

/** True only for a record authored by the recording agent's own App, matched by login and numeric ID. */
export function isAdmissionRecord(user: { type?: string, login?: string, id?: number } | undefined, body: string): boolean {
  const record = parseAdmissionRecord(body)
  const app = record && agentBySlug(record.agent)
  return Boolean(app && user?.type === 'Bot' && user.login === app.slug + '[bot]' && user.id === app.botId)
}

type RecordComment = {
  user?: { type?: string, login?: string, id?: number }, body: string,
  created_at?: string, updated_at?: string, lastEditedAt?: string | null,
}

/**
 * Verify a record before a later run acts on it (RFC 3579 I5 origin). Returns the request, or the
 * reason it is evidence only. A record is accepted only if all of these hold:
 * - the recording agent's own App authored it, and it was never edited;
 * - its reply points into `target` (the live thread);
 * - its run attempt is this repository's workflow for that agent, attempt 1, with the requester as both
 *   actor and triggering actor, and an event that matches the request's origin: `pull_request_review`
 *   for a submitted review permalink, `workflow_dispatch` otherwise. Mode is never inferred from the
 *   event: a manual run can request a review, and a writer's mention in a submitted review is an
 *   interaction (resolveTarget);
 * - the requester is a user who still holds write access: admin, write or maintain, except that Claude
 *   Discussion records need admin or write, matching the authorizer's Claude Discussion rule.
 * Callers dedupe by `run`, so a reused record cannot yield a second request.
 * API errors propagate, so a lookup failure is never mistaken for a verdict.
 */
export async function verifyAdmissionRecord(
  { github, repo, comment, slug, target }: { github, repo: { owner: string, repo: string }, comment: RecordComment, slug: string, target: string },
): Promise<{ request: AdmissionRequest } | { evidence: string }> {
  const record = parseAdmissionRecord(comment.body)
  if (!record || record.agent !== slug || !isAdmissionRecord(comment.user, comment.body)) return { evidence: 'Not this agent’s record.' }
  const edited = comment.lastEditedAt !== undefined ? comment.lastEditedAt !== null
    : !comment.created_at || comment.updated_at !== comment.created_at
  if (edited) return { evidence: 'Record was edited.' }
  if (record.reply !== target && !record.reply.startsWith(target + '#')) return { evidence: 'Record points outside this target.' }
  const [, fullName, runId, attempt] = runPattern.exec(record.run)
  if (fullName !== repo.owner + '/' + repo.repo || attempt !== '1') return { evidence: 'Record run is outside this repository or not a first attempt.' }
  const { data: run } = await github.rest.actions.getWorkflowRunAttempt({ ...repo, run_id: Number(runId), attempt_number: 1 })
  const expectedEvent = reviewOrigin(record.reply) ? 'pull_request_review' : 'workflow_dispatch'
  if (run?.repository?.full_name !== fullName || run.path !== '.github/workflows/' + slug + '.yml' ||
      run.id !== Number(runId) || run.run_attempt !== 1 || run.event !== expectedEvent ||
      run.actor?.login !== record.requester || run.triggering_actor?.login !== record.requester ||
      run.actor.type !== 'User' || run.triggering_actor.type !== 'User') {
    return { evidence: 'Record run does not match the request.' }
  }
  const { data } = await github.rest.repos.getCollaboratorPermissionLevel({ ...repo, username: record.requester })
  // Same rule as admission: Claude Discussion tasks exclude maintain (authorize.ts providerCheck).
  const discussion = /\/discussions\/[1-9]\d*(?:#|$)/.test(record.reply)
  const writers = slug === 'claude' && discussion ? ['admin', 'write'] : ['admin', 'write', 'maintain']
  if (!writers.includes(data.permission)) return { evidence: 'Requester no longer has write access.' }
  return { request: record }
}
