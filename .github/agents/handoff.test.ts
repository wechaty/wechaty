/** Exercise the public handoff reader at the GitHub HTTP boundary. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readHandoff } from './handoff.ts'

const issue = 'https://github.com/wechaty/wechaty/issues/42'
const link = (id: number) => issue + '#issuecomment-' + id
const huan = { type: 'Bot', login: 'huan[bot]', id: 360579530 }
const claude = { type: 'Bot', login: 'claude[bot]', id: 209825114 }
const shipfail = { type: 'Bot', login: 'shipfail[bot]', id: 360028649 }
const writer = { type: 'User', login: 'maintainer', id: 1 }
const at = '2026-12-16T00:00:00Z'

/** GitHub timestamps can tie. IDs and parent links still establish order. */
function thread() {
  return [writer, huan, claude, shipfail, huan].map((user, i) => ({
    id: 101 + i, html_url: link(101 + i), user: { ...user }, created_at: at, updated_at: at,
    body: [
      '@huan Assess cleanup on cancellation.',
      '@claude @shipfail Any leaks? ' + link(101),
      '@huan Check listeners. ' + link(102),
      '@huan Abort pending work. ' + link(102),
      'Both concerns verified. ' + link(103) + ' ' + link(104),
    ][i] ?? '',
  }))
}

function inspect(comments: ReturnType<typeof thread>, overrides = {}, headers = {}) {
  const get: typeof fetch = async (url, options) => {
    assert.equal(options?.credentials, 'omit')
    const base = 'https://api.github.com/repos/wechaty/wechaty/issues/42'
    if (url === base) return Response.json({ state: 'open', html_url: issue, comments: comments.length, ...overrides })
    assert.equal(url, base + '/comments?per_page=100')
    return Response.json(comments, { headers })
  }
  return readHandoff(link(101), get)
}

test('a fresh reader recovers the assignment, question, both replies and synthesis', async () => {
  const comments = thread()
  for (const [i, status] of ['awaiting question', 'awaiting reviews', 'awaiting reviews',
    'both reviews posted', 'synthesis posted'].entries()) {
    const prefix = comments.slice(0, i + 1)
    const report = await inspect(prefix)
    assert.equal(report.status, status)
    assert.deepEqual(report.comments, prefix.map(c => ({ author: c.user.login, url: c.html_url, body: c.body })))
  }
  const reverse = thread()
  reverse[2]!.user = shipfail
  reverse[3]!.user = claude
  assert.equal((await inspect(reverse)).status, 'synthesis posted')
})

test('bind every URL to its actual repository, issue and comment ID', async () => {
  for (const i of thread().keys()) {
    for (const url of [link(101 + i).replace('/42', '/43'), link(101 + i).replace('wechaty/', 'other/'), link(999)]) {
      const comments = thread()
      comments[i]!.html_url = url
      await assert.rejects(inspect(comments), /Assignment not found|Invalid/)
    }
  }
  await assert.rejects(readHandoff(link(101).replace('github.com', 'example.org')), /Expected a Wechaty/)
})

test('reject edits, wrong addresses, impersonation, duplicate authors and unrelated links', async () => {
  for (const i of thread().keys()) {
    const original = thread()[i]!
    for (const change of [
      { updated_at: '2026-12-16T00:00:01Z' },
      { user: i === 0 ? huan : { ...original.user, id: 99 } },
      { body: i === 4 ? 'unlinked' : 'quoted ' + original.body },
    ]) {
      const comments = thread()
      Object.assign(comments[i]!, change)
      await assert.rejects(inspect(comments))
    }
  }
  const duplicate = thread()
  duplicate[2]!.user = shipfail
  await assert.rejects(inspect(duplicate), /Duplicate/)
  const reversed = thread()
  reversed[2]!.created_at = reversed[2]!.updated_at = '2025-01-01T00:00:00Z'
  await assert.rejects(inspect(reversed), /out-of-order/)
  for (const i of [1, 2, 3, 4]) {
    const comments = thread()
    comments[i]!.body += '9'
    await assert.rejects(inspect(comments))
  }
})

test('reject closed, incomplete or interrupted discussions', async () => {
  for (const change of [{ state: 'closed' }, { pull_request: {} }, { comments: 6 }, { html_url: issue + '0' }]) {
    await assert.rejects(inspect(thread(), change))
  }
  await assert.rejects(inspect(thread(), {}, { link: '<next>; rel="next"' }), /incomplete/)
  await assert.rejects(inspect([...thread(), { ...thread()[0]!, body: 'Stop' }]), /Unexpected activity/)
  await assert.rejects(readHandoff(link(101), async () => new Response(null, { status: 403 })), /unavailable/)
})
