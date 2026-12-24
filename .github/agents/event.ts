/** Only a default-branch producer can supply task text to a privileged consumer. */
import { strict as assert } from 'node:assert'

const sources = new Set(['issues', 'issue_comment', 'discussion', 'discussion_comment', 'pull_request_target'])

export function originalEvent(context, record) {
  const { workflow_run: run, repository } = context.payload
  assert(context.eventName === 'workflow_run' && run.path === '.github/workflows/event.yml' &&
    run.conclusion === 'success' && run.run_attempt === 1 && sources.has(run.event) &&
    run.repository.id === repository.id && record.run === String(run.id) && record.event === run.event,
    'Untrusted Silicon event')
  const { payload } = record
  assert(payload.repository.id === repository.id && payload.repository.full_name === repository.full_name &&
    payload.sender.id && payload.sender.id === run.actor.id && payload.sender.login === run.actor.login,
    'Mismatched event identity')
  let eventName = run.event
  if (eventName === 'pull_request_target') {
    const pr = payload.pull_request
    assert(pr.base.repo.full_name === repository.full_name, 'Wrong PR destination')
    if (pr.head.repo?.full_name === repository.full_name) eventName = 'pull_request'
  }
  return { ...context, repo: context.repo, eventName, payload, actor: payload.sender.login }
}
