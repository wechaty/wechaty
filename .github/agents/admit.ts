/** Resolve each identity independently before queueing. Keep task text in the bound source. */
import assert from 'node:assert/strict'
import { team } from './registry.ts'
import { originalEvent } from './event.ts'
import { liveReviewTarget, requestsFor, reviewBatch } from './review.ts'
import { authorize } from './authorize.ts'

/** Produce routing rows and optionally capture bound review requests outside matrix output. */
export async function admit({ github, context, core, env, record = undefined, requests = undefined }) {
  const event = context.eventName === 'workflow_run' ? originalEvent(context, record) : context
  const { eventName, payload } = event
  const dream = env.DREAMING === 'true'
  const manual = eventName === 'workflow_dispatch' && !dream
  const inputs = payload.inputs ?? {}
  if (eventName.startsWith('pull_request_review') &&
      payload.pull_request?.head?.repo?.full_name !== payload.repository.full_name) return []
  // Older merge-ref workflows still deliver individual inline events and cannot transport snapshots.
  const reviewing = eventName === 'pull_request_review' && Boolean(requests)
  const batch = reviewing ? await reviewBatch(github, payload) : undefined
  if (reviewing && !batch) return []
  const agents = manual ? team.filter(a => a.slug === inputs.agent) : team
  assert(agents.length, 'Unknown agent')
  const rows = []
  for (const { slug, name, engine, client_id } of agents) {
    const fields: Record<string, string> = {}
    const output = { notice: core.notice, warning: core.warning, setOutput(key, value) { fields[key] = value } }
    try {
      const addressed = reviewing ? requestsFor(payload, batch, slug) : []
      if (!reviewing || addressed.length) {
        // All selected items have the same verified author and PR. Reuse the existing
        // writer/peer checks once, without merging unrelated text into the request.
        const source = reviewing ? { ...event, repo: event.repo, payload: { ...payload, review: {
          ...payload.review, body: addressed[0].body, html_url: addressed[0].url,
        } } } : event
        await authorize({ github, context: source, core: output, env: {
          MENTION: '@' + slug, ENGINE: engine, DREAMING: String(dream),
          GITHUB_RUN_ATTEMPT: env.GITHUB_RUN_ATTEMPT, GITHUB_TRIGGERING_ACTOR: env.GITHUB_TRIGGERING_ACTOR,
          INPUT_NUMBER: inputs.number, INPUT_TASK: inputs.task, INPUT_MODE: inputs.mode,
        } })
      }
      if (reviewing) {
        if (fields.authorized === 'true') requests[slug] = addressed
        else {
          const live = await liveReviewTarget(github, event, slug, true)
          if (!live) continue
          Object.assign(fields, { authorized: 'true', owned_issue: 'true', mode: 'interaction',
            number: String(live.number), sha: live.head.sha, base: live.base.sha,
            target_url: live.html_url, request_url: payload.review.html_url })
        }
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
    rows.push({ ...fields, ...(reviewing && { review_id: payload.review.id }), slug, name, engine, client_id, queue, source_event: eventName, run: String(context.runId) })
  }
  // Nobody else reports an empty manual request or dream, so a green run must mean that an agent was admitted.
  if (manual || dream) assert(rows.length, 'No agent was authorized')
  return rows
}
