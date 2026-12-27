/** Resolve each identity independently before queueing. Keep task text in the bound source. */
import assert from 'node:assert/strict'
import { team } from './registry.ts'
import { originalEvent } from './event.ts'
import { liveReviewTarget, reviewBatch } from './review.ts'
import { authorize, hasMention, ownerLabelId } from './authorize.ts'

// A merge-ref workflow may load an older dispatcher from the default branch.
export const supportsReviewDismissal = true

/** Batch owner notifications only for workflows that support review continuations. */
export async function admit({ github, context, core, env, record = undefined, batchReviews = false }) {
  const event = context.eventName === 'workflow_run' ? originalEvent(context, record) : context
  const { eventName, payload } = event
  const dream = env.DREAMING === 'true'
  const manual = eventName === 'workflow_dispatch' && !dream
  const inputs = payload.inputs ?? {}
  if (eventName.startsWith('pull_request_review') &&
      payload.pull_request?.head?.repo?.full_name !== payload.repository.full_name) return []
  // Older merge-ref workflows predate review continuations and dismissal handling.
  const reviewing = eventName === 'pull_request_review' && batchReviews
  if (reviewing && !['submitted', 'dismissed'].includes(payload.action)) return []
  const agents = manual ? team.filter(a => a.slug === inputs.agent) : team
  assert(agents.length, 'Unknown agent')
  const rows = []
  for (const { slug, name, engine, client_id } of agents) {
    const fields: Record<string, string> = {}
    const output = { notice: core.notice, warning: core.warning, setOutput(key, value) { fields[key] = value } }
    try {
      const options = { github, context: event, core: output, env: {
        MENTION: '@' + slug, ENGINE: engine, DREAMING: String(dream),
        GITHUB_RUN_ATTEMPT: env.GITHUB_RUN_ATTEMPT, GITHUB_TRIGGERING_ACTOR: env.GITHUB_TRIGGERING_ACTOR,
        INPUT_NUMBER: inputs.number, INPUT_TASK: inputs.task, INPUT_MODE: inputs.mode,
      } }
      if (!reviewing || payload.action === 'submitted') await authorize(options)
      if (reviewing && fields.authorized !== 'true') {
        // Only the sole owner needs a batch. Failures must not block independent requests.
        if (!ownerLabelId(payload.pull_request, 'silicon:' + slug)) continue
        const batch = await reviewBatch(github, payload)
        if (!batch) continue
        const live = await liveReviewTarget(github, event, slug)
        if (!live) continue
        const overlap = batch.some(item => hasMention(item.body ?? '', '@' + slug))
        if (overlap && await authorize({ ...options, probeInline: true })) continue
        Object.assign(fields, { authorized: 'true', owned_issue: 'true', mode: 'interaction',
          number: String(live.number), sha: live.head.sha, base: live.base.sha,
          target_url: live.html_url, request_url: payload.review.html_url, review_id: payload.review.id })
      }
    } catch (error) {
      if (manual) throw error
      const status = Number.isInteger(error?.status) ? ' HTTP ' + error.status : ''
      core.setFailed('Admission failed for ' + slug + status + '. Other identities will continue.')
      continue
    }
    if (fields.authorized !== 'true') continue
    const queue = dream ? 'dream' : manual ? 'manual'
      : ['pull_request', 'pull_request_target'].includes(eventName) ? 'automatic'
      : fields.owned_issue === 'true' || fields.owned_discussion === 'true' ? 'continuation' : fields.mode
    rows.push({ ...fields, slug, name, engine, client_id, queue, source_event: eventName, run: String(context.runId) })
  }
  // Nobody else reports an empty manual request or dream, so a green run must mean that an agent was admitted.
  if (manual || dream) assert(rows.length, 'No agent was authorized')
  return rows
}
