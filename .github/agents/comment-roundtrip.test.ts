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
// GitHub bot user IDs on issue comments differ from GitHub App IDs.
const reviewers = {
  claude: { type: 'Bot', login: 'claude[bot]', id: 209825114 },
  shipfail: { type: 'Bot', login: 'shipfail[bot]', id: 360028649 },
} as const
type Reviewer = keyof typeof reviewers
const hour = 3_600_000
const now = Date.UTC(2026, 11, 16)

/** Model the fields used from GitHub issue_comment.created, including immutable links. */
function publication(id: number, user: typeof human, body: string) {
  const timestamp = new Date(now - (104 - id) * 1000).toISOString()
  return {
    id, user, body, created_at: timestamp, updated_at: timestamp,
    html_url: 'https://github.com/' + repo + '/issues/42#issuecomment-' + id,
  }
}

/** Build one independently authorized review. Receipts come from the fixture,
 * separately from the event and issue history supplied to each fresh runner. */
function scenario(reviewer: Reviewer) {
  const original = publication(101, human, '@huan Check cancellation cleanup with ' + reviewer + '.')
  const question = publication(102, huan, '@' + reviewer + ' What cleanup is missing? See ' + original.html_url)
  const answer = publication(103, reviewers[reviewer], '@huan The listener survives cancellation. See ' + question.html_url)
  const grant = { active: true, issue: issue.number, reviewer, original, question }
  function delivery(comment: typeof original, history: typeof original[]) {
    return structuredClone({
      event: { action: 'created', repository: { full_name: repo }, issue, sender: comment.user, comment },
      grant: structuredClone({ ...grant, answer: history.length === 2 ? answer : undefined }), history, attempt: 1, priorEffect: 'absent', starts: [] as number[] | null,
    })
  }
  return {
    ask: delivery(question, [original]),
    resume: delivery(answer, [original, question]),
    finish: delivery(publication(104, huan, 'Verified the leak. ' + answer.html_url), [original, question, answer]),
  }
}

/** Count a complete snapshot only. Two concurrent readers can both see the last slot. */
function withinBudget(starts: number[] | null) {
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

/** Only the trusted grant supplies authority. Recheck the entire linked
 * chain on a fresh runner, including the recipient of the earlier question. */
function next(input: ReturnType<typeof scenario>['ask']) {
  const { event, grant, history, starts, attempt, priorEffect } = input
  if (grant.active !== true || attempt !== 1 || priorEffect !== 'absent' || !withinBudget(starts)) return
  if (event.action !== 'created' || event.repository.full_name !== repo || event.issue.state !== 'open' ||
      event.issue.number !== grant.issue || 'pull_request' in event.issue) return
  if (history.length !== 1 && history.length !== 2) return
  if (!Object.hasOwn(reviewers, grant.reviewer)) return
  const comments = [...history, event.comment]
  const expected = [grant.original, grant.question, grant.answer]
  const authors = [human, huan, reviewers[grant.reviewer]]
  const recipients = ['huan', grant.reviewer, 'huan']
  for (const [index, comment] of comments.entries()) {
    const actor = authors[index]
    const verified = expected[index]
    if (!verified || comment.id !== verified.id || comment.html_url !== verified.html_url ||
        verified.user.id !== actor.id || verified.user.login !== actor.login || verified.user.type !== actor.type ||
        verified.updated_at !== verified.created_at || comment.body !== verified.body || comment.created_at !== verified.created_at ||
        comment.updated_at !== comment.created_at || comment.user.type !== actor.type ||
        comment.user.id !== actor.id || comment.user.login !== actor.login) return
    const words = comment.body.trim().split(/\s+/)
    if (words[0].toLowerCase() !== '@' + recipients[index]) return
    if (index > 0) {
      const parent = comments[index - 1]
      if (comment.created_at <= parent.created_at || !words.includes(parent.html_url)) return
    }
  }
  const { sender, comment } = event
  if (sender.id !== comment.user.id || sender.type !== comment.user.type || sender.login !== comment.user.login) return
  return { recipient: recipients[history.length], objective: grant.original.body, evidence: comments.map(c => c.html_url) }
}

for (const reviewer of ['claude', 'shipfail'] as const) {
  test(reviewer + ' can return evidence to a fresh Huan exactly one turn later', () => {
    const { ask, resume, finish } = scenario(reviewer)
    const { original, question } = ask.grant
    const answer = resume.event.comment
    const objective = original.body
    const evidence = [original.html_url, question.html_url]
    assert.deepEqual(next(ask), { recipient: reviewer, objective, evidence })
    assert.deepEqual(next(resume), { recipient: 'huan', objective, evidence: [...evidence, answer.html_url] })
    assert.equal(next(finish), undefined)
  })

  test(reviewer + ' cannot be replaced by another trusted bot or an impersonator', () => {
    const { resume } = scenario(reviewer)
    const other = reviewer === 'claude' ? 'shipfail' : 'claude'
    const actor = reviewers[reviewer]
    for (const user of [huan, human, reviewers[other], { ...actor, id: 99 }, { ...actor, login: 'other[bot]' }]) {
      const event = { ...resume.event, sender: user, comment: { ...resume.event.comment, user } }
      assert.equal(next({ ...resume, event }), undefined)
    }
    const wrong = scenario(other).ask.event.comment
    resume.history[1] = wrong
    resume.grant.question = wrong
    assert.equal(next(resume), undefined)
  })

  test(reviewer + ' and Huan share the 60/hour and 300/day snapshot limits', () => {
    const { ask, resume } = scenario(reviewer)
    for (const input of [ask, resume]) {
      for (const [limit, window] of [[60, hour], [300, 24 * hour]]) {
        const starts = Array(limit - 1).fill(now - window)
        assert.ok(next({ ...input, starts }))
        assert.equal(next({ ...input, starts: [...starts, now - window] }), undefined)
        assert.ok(next({ ...input, starts: [...starts, now - window - 1] }))
      }
      for (const starts of [null, [NaN], [now + 1]]) assert.equal(next({ ...input, starts }), undefined)
    }
  })
}

test('quoted mentions and wrong parent links fail even with a publication receipt', () => {
  const { resume } = scenario('shipfail')
  const { original, question } = resume.grant
  const answer = resume.event.comment
  const link = question.html_url
  for (const body of ['An example: @huan ' + link, '@huan-other ' + link, '@claude ' + link,
    '> @huan ' + link, '@huan done', '@huan ' + original.html_url, '@huan ' + link + '9']) {
    const comment = { ...answer, body }
    assert.equal(next({ ...resume, event: { ...resume.event, comment }, grant: { ...resume.grant, answer: comment } }), undefined)
  }
})

test('reject stale, unrelated and unverified events', () => {
  const { resume } = scenario('claude')
  const answer = resume.event.comment
  for (const change of [{ action: 'edited' }, { sender: huan }, { repository: { full_name: 'other/repo' } },
    { issue: { ...issue, number: 43 } }, { issue: { ...issue, pull_request: {} } },
    { issue: { ...issue, state: 'closed' } }, { comment: { ...answer, id: 105 } },
    { comment: { ...answer, body: 'changed' } }, { comment: { ...answer, updated_at: 'later' } }]) {
    assert.equal(next({ ...resume, event: { ...resume.event, ...change } }), undefined)
  }
})

test('stopped, incomplete and already resumed requests do not continue', () => {
  const { resume } = scenario('shipfail')
  const { grant } = resume
  for (const change of [{ grant: { ...grant, active: false } }, { attempt: 2 },
    { history: [grant.original] }, { history: [grant.original, { ...grant.question, id: 105 }] },
    { priorEffect: 'unknown' }, { priorEffect: 'published' }, { priorEffect: 'claimed' }]) {
    assert.equal(next({ ...resume, ...change }), undefined)
  }
  for (const field of ['original', 'question', 'answer'] as const) {
    assert.equal(next({ ...resume, grant: { ...grant, [field]: undefined } }), undefined)
  }
})
