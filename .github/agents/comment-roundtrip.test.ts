/**
 * Offline #3435 PoC. Can a fresh Huan recover one assignment from native issue
 * comments? No workflow imports this fixture. It cannot grant access or launch
 * an agent. The human grant, verified publications and run history are inputs
 * from a hypothetical trusted caller, never inferred from the conversation.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'

const repo = 'wechaty/wechaty'
const issue = { number: 42, state: 'open' }
const human = { type: 'User', login: 'maintainer', id: 1 }
const huan = { type: 'Bot', login: 'huan[bot]', id: 360579530 }
const claude = { type: 'Bot', login: 'claude[bot]', id: 209825114 }
const hour = 3_600_000
const now = Date.UTC(2026, 11, 16)

/** Model the fields used from GitHub issue_comment.created, including immutable links. */
function publication(id, user, body) {
  const timestamp = new Date(now - (104 - id) * 1000).toISOString()
  return {
    id, user, body, created_at: timestamp, updated_at: timestamp,
    html_url: 'https://github.com/' + repo + '/issues/42#issuecomment-' + id,
  }
}

const assignment = publication(101, human, '@huan Check cleanup on cancellation. Ask Claude for one review.')
const question = publication(102, huan, '@claude What cleanup is missing on cancellation? See ' + assignment.html_url)
const answer = publication(103, claude, '@huan The listener survives cancellation. See ' + question.html_url)
const decision = publication(104, huan, 'I verified the listener leak. Dispose it on cancellation. ' + answer.html_url)

/** Trusted fixture state is rebuilt for each simulated runner, including current authority.
 * A publication receipt belongs to the authorized run for this exact assignment.
 * The budget snapshot contains only bot-initiated interactive starts across both agents.
 */
function delivery(comment, history) {
  return {
    event: { action: 'created', repository: { full_name: repo }, issue, sender: comment.user, comment },
    grant: { active: true, issue: issue.number, original: assignment },
    receipt: comment,
    requestReceipt: history.length === 2 ? question : undefined,
    history,
    attempt: 1,
    priorEffect: 'absent',
    starts: [] as number[],
  }
}

/** Count a complete snapshot only. Two concurrent readers can both see the last slot. */
function withinBudget(starts: number[]) {
  if (!Array.isArray(starts)) return false
  let hourly = 0
  let daily = 0
  for (const at of starts) {
    if (!Number.isSafeInteger(at) || at <= 0 || at > now) return false
    if (at >= now - hour) hourly++
    if (at >= now - 24 * hour) daily++
  }
  return hourly < 60 && daily < 300
}

/** Reconstruct only the next turn from a verified thread prefix and one publication.
 * The answers are evidence. Only the trusted human assignment supplies the objective.
 */
function next(input: ReturnType<typeof delivery>) {
  const { event, grant, receipt, history, starts, attempt, priorEffect } = input
  if (grant.active !== true || attempt !== 1 || priorEffect !== 'absent' || !withinBudget(starts)) return
  if (event.action !== 'created' || event.repository.full_name !== repo || event.issue.state !== 'open' ||
      event.issue.number !== grant.issue || 'pull_request' in event.issue) return
  if (history.length !== 1 && history.length !== 2) return
  const resume = history.length === 2
  const comments = [...history, event.comment]
  const expected = [grant.original, ...(resume ? [input.requestReceipt] : []), receipt]
  const authors = [human, huan, claude]
  for (const [index, comment] of comments.entries()) {
    const actor = authors[index]
    const verified = expected[index]
    if (!verified || comment.id !== verified.id || comment.html_url !== verified.html_url ||
        comment.body !== verified.body || comment.created_at !== verified.created_at ||
        comment.updated_at !== comment.created_at || comment.user.type !== actor.type ||
        comment.user.id !== actor.id || comment.user.login !== actor.login) return
    if (index > 0) {
      const parent = comments[index - 1]
      if (comment.created_at <= parent.created_at || !comment.body.split(/\s+/).includes(parent.html_url)) return
    }
  }
  const { sender, comment } = event
  if (sender.id !== comment.user.id || sender.type !== comment.user.type || sender.login !== comment.user.login) return
  const recipient = resume ? 'huan' : 'claude'
  const firstWord = comment.body.trim().split(/\s+/)[0]
  if (firstWord.toLowerCase() !== '@' + recipient) return
  return { recipient, objective: grant.original.body, evidence: comments.map(c => c.html_url) }
}

test('a fresh runner reconstructs the question and reply without a second human prompt', () => {
  const fresh = value => next(JSON.parse(JSON.stringify(value)))
  assert.deepEqual(fresh(delivery(question, [assignment])), {
    recipient: 'claude', objective: assignment.body, evidence: [assignment.html_url, question.html_url],
  })
  assert.deepEqual(fresh(delivery(answer, [assignment, question])), {
    recipient: 'huan', objective: assignment.body, evidence: [assignment.html_url, question.html_url, answer.html_url],
  })
  assert.equal(fresh(delivery(decision, [assignment, question, answer])), undefined)
})

test('a mention, quote or link alone cannot substitute for a trusted publication', () => {
  const valid = delivery(answer, [assignment, question])
  for (const user of [huan, human, { ...claude, id: 99 }, { ...claude, login: 'other[bot]' }]) {
    assert.equal(next(delivery({ ...answer, user }, valid.history)), undefined)
  }
  for (const body of ['An example: @huan', '@huan-other', '@claude', '> @huan']) {
    assert.equal(next(delivery({ ...answer, body: body + ' ' + question.html_url }, valid.history)), undefined)
  }
  for (const body of ['@huan done', '@huan ' + assignment.html_url, '@huan ' + question.html_url + '9']) {
    assert.equal(next(delivery({ ...answer, body }, valid.history)), undefined)
  }
  for (const change of [{ action: 'edited' }, { sender: huan }, { repository: { full_name: 'other/repo' } },
    { issue: { ...issue, number: 43 } }, { issue: { ...issue, pull_request: {} } },
    { issue: { ...issue, state: 'closed' } }, { comment: { ...answer, id: 105 } },
    { comment: { ...answer, body: 'changed' } }, { comment: { ...answer, updated_at: 'later' } }]) {
    assert.equal(next({ ...valid, event: { ...valid.event, ...change } }), undefined)
  }
})

test('stopped, stale, unverified and already resumed requests do not continue', () => {
  const valid = delivery(answer, [assignment, question])
  for (const change of [{ grant: { ...valid.grant, active: false } }, { attempt: 2 }, { receipt: null },
    { requestReceipt: undefined }, { history: [assignment] }, { history: [assignment, { ...question, id: 105 }] },
    { priorEffect: 'unknown' }, { priorEffect: 'published' }, { priorEffect: 'claimed' }]) {
    assert.equal(next({ ...valid, ...change }), undefined)
  }
})

test('both directions use the same 60/hour and 300/day snapshot limits', () => {
  for (const input of [delivery(question, [assignment]), delivery(answer, [assignment, question])]) {
    for (const [limit, window] of [[60, hour], [300, 24 * hour]]) {
      const starts = Array(limit - 1).fill(now - window)
      assert.ok(next({ ...input, starts }))
      assert.equal(next({ ...input, starts: [...starts, now - window] }), undefined)
      assert.ok(next({ ...input, starts: [...starts, now - window - 1] }))
    }
    for (const starts of [null, [NaN], [now + 1]]) assert.equal(next({ ...input, starts }), undefined)
  }
})
