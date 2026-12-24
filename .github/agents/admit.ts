/** Resolve each identity independently before queueing. Keep task text in the bound source. */
import assert from 'node:assert/strict'
import { team } from './registry.ts'
import { originalEvent } from './event.ts'
import { authorize } from './authorize.ts'

export async function admit({ github, context, core, env, record = undefined }) {
  const event = context.eventName === 'workflow_run' ? originalEvent(context, record) : context
  const { eventName, payload } = event
  const dream = env.DREAMING === 'true'
  const manual = eventName === 'workflow_dispatch' && !dream
  const inputs = payload.inputs ?? {}
  if (eventName.startsWith('pull_request_review') &&
      payload.pull_request?.head.repo?.full_name !== payload.repository.full_name) return []
  const agents = manual ? team.filter(a => a.slug === inputs.agent) : team
  assert(agents.length, 'Unknown agent')
  const feedback = env.SHADOW === 'true'
    ? { rest: { issues: { createComment: async () => core.notice('Shadow admission would post guidance') } } }
    : github
  const rows = []
  for (const { slug, name, engine, client_id } of agents) {
    const fields: Record<string, string> = {}
    const output = { notice: core.notice, warning: core.warning, setOutput(key, value) {
      if (key !== 'task') fields[key] = value
    } }
    try {
      await authorize({ github, feedback, context: event, core: output, env: {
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
    rows.push({ ...fields, slug, name, engine, client_id, queue, source_event: eventName, run: String(context.runId) })
  }
  if (dream) assert(rows.length, 'No dream was authorized')
  return rows
}
