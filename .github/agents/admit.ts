/** Resolve each identity independently before queueing. Keep task text in the bound source. */
import assert from 'node:assert/strict'
import { registeredName, team } from './registry.ts'
import { originalEvent } from './event.ts'
import { authorize } from './authorize.ts'

export async function admit({ github, context, core, env, record = undefined }) {
  const event = context.eventName === 'workflow_run' ? originalEvent(context, record) : context
  const { eventName, payload } = event
  const dream = env.DREAMING === 'true'
  const manual = eventName === 'workflow_dispatch' && !dream
  const inputs = payload.inputs ?? {}
  if (eventName.startsWith('pull_request_review') &&
      payload.pull_request?.head?.repo?.full_name !== payload.repository.full_name) return []
  const agents = manual ? team.filter(a => a.slug === inputs.agent) : team
  assert(agents.length, 'Unknown agent')
  const rows = []
  for (const { slug, id, engine, client_id } of agents) {
    const fields: Record<string, string> = {}
    const output = { notice: core.notice, warning: core.warning, setOutput(key, value) { fields[key] = value } }
    try {
      await authorize({ github, context: event, core: output, env: {
        MENTION: '@' + slug, ENGINE: engine, DREAMING: String(dream),
        GITHUB_RUN_ATTEMPT: env.GITHUB_RUN_ATTEMPT, GITHUB_TRIGGERING_ACTOR: env.GITHUB_TRIGGERING_ACTOR,
        INPUT_NUMBER: inputs.number, INPUT_TASK: inputs.task, INPUT_MODE: inputs.mode,
      } })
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
    // Queue the exact registration so a visual edit cannot invalidate a waiting turn.
    rows.push({ ...fields, slug, app_id: id, name: registeredName(slug), engine, client_id, queue, source_event: eventName, run: String(context.runId) })
  }
  // Nobody else reports an empty manual request or dream, so a green run must mean that an agent was admitted.
  if (manual || dream) assert(rows.length, 'No agent was authorized')
  return rows
}
