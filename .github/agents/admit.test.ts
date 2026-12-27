import assert from 'node:assert/strict'
import { test } from 'node:test'
import { admit } from './admit.ts'
import { restore } from './turn.ts'
import { registeredName, resolveAgent, team } from './registry.ts'

const env = { GITHUB_TRIGGERING_ACTOR: 'writer', GITHUB_RUN_ATTEMPT: '1', DREAMING: 'false' }
const core = { notice() {}, warning() {} }
const context = { repo: { owner: 'wechaty', repo: 'wechaty' }, ref: 'refs/heads/main',
  actor: 'writer', runId: 34, eventName: 'workflow_dispatch', payload: {
    repository: { full_name: 'wechaty/wechaty' },
    inputs: { agent: 'wechaty', number: '23', task: 'original\nmultiline', mode: 'interaction' },
  } }

test('one admitted dispatch keeps prose out of the queue and reads it at launch', async () => {
  const github = { rest: {
    repos: { getCollaboratorPermissionLevel: async () => ({ data: { permission: 'write' } }),
      get: async () => ({ data: { default_branch: 'main' } }), getBranch: async () => ({ data: { commit: { sha: 'abc' } } }) },
    issues: { get: async () => ({ data: { state: 'open', html_url: 'https://github.com/wechaty/wechaty/issues/23' } }) },
  } }
  const denied = { rest: { repos: { getCollaboratorPermissionLevel: async ({ username }) =>
    ({ data: { permission: username === 'reader' ? 'read' : 'write' } }) } } }
  await assert.rejects(admit({ github: denied, context, core, env: { ...env, GITHUB_TRIGGERING_ACTOR: 'reader' } }),
    /write permission/)
  const rows = await admit({ github, context, core, env })
  assert.equal(rows.length, 1)
  assert.equal(rows[0].queue, 'manual')
  assert.equal(JSON.stringify(rows).includes('original'), false)
  assert.equal(restore(context, rows[0], undefined).task, context.payload.inputs.task)
  assert.throws(() => restore({ ...context, runId: 35 }, rows[0], undefined))
})

test('a manual dispatch from an App fails instead of ending green with no agent', async () => {
  const sender = { type: 'Bot', login: 'wechaty[bot]', id: 1 }
  await assert.rejects(admit({ github: {}, core, env: { ...env, GITHUB_TRIGGERING_ACTOR: sender.login },
    context: { ...context, actor: sender.login, payload: { ...context.payload, sender } } }), /No agent was authorized/)
})

test('dreams are per identity even on the same engine', async () => {
  const rows = await admit({ github: {}, core, context: { ...context, eventName: 'schedule', payload: {} },
    env: { ...env, DREAMING: 'true' } })
  assert.deepEqual(rows.map(row => row.slug), team.map(a => a.slug))
  assert.ok(rows.every(row => row.queue === 'dream'))
  for (const row of rows) {
    assert.equal(row.name, registeredName(row.slug))
    const env = { SLUG: row.slug, AGENT_NAME: row.name, ENGINE: row.engine, CLIENT_ID: row.client_id, MENTION: '@' + row.slug }
    assert.equal(resolveAgent(env).name, team.find(a => a.slug === row.slug)?.name)
    assert.throws(() => resolveAgent({ ...env, SLUG: 'different' }), /identity mismatch/)
    assert.throws(() => resolveAgent({ ...env, AGENT_NAME: row.name + ' renamed' }), /identity mismatch/)
  }
})

function review(head: string, unavailable = false, fail = false) {
  const calls: string[] = []
  const sender = { type: 'User', login: 'writer', id: 123 }
  const pull_request = { number: 23, state: 'open', draft: false, html_url: 'https://github.com/wechaty/wechaty/pull/23',
    head: { repo: { full_name: head }, sha: 'abc' }, base: { sha: 'def' } }
  const payload = { repository: context.payload.repository, sender, pull_request,
    comment: { id: 95, user: sender, body: '@wechaty @zixia look', html_url: 'https://github.com/wechaty/wechaty/pull/23#discussion_r95' } }
  const github = { rest: {
    repos: { getCollaboratorPermissionLevel: async () => {
      calls.push('permission')
      if (fail && calls.length === 1) throw Object.assign(new TypeError('private'), { status: 502 })
      return { data: { permission: 'write' } }
    } },
    issues: { get: async () => ({ data: { state: 'open', pull_request: {} } }),
      createComment: async () => calls.push('feedback') },
    pulls: { get: async () => ({ data: unavailable ? { ...pull_request, head: {} } : pull_request }) },
  } }
  const rows = admit({ github, core: { ...core, notice: msg => calls.push(msg), setFailed: msg => calls.push(msg) },
    env, context: { ...context, eventName: 'pull_request_review_comment', payload } })
  return { rows, calls }
}

test('fork reviews skip even feedback while an identical local review admits both agents', async () => {
  const fork = review('other/fork')
  assert.deepEqual(await fork.rows, [])
  assert.deepEqual(fork.calls, [])
  const local = review('wechaty/wechaty')
  assert.deepEqual((await local.rows).map(r => r.slug).sort(), ['wechaty', 'zixia'])
  assert.ok(local.calls.includes('permission'))
})

test('live admission publishes fixed target guidance', async () => {
  const failed = review('wechaty/wechaty', true)
  assert.deepEqual(await failed.rows, [])
  assert.equal(failed.calls.filter(c => c === 'feedback').length, 2)
})

test('one failed lookup marks admission failed while preserving the other assignment', async () => {
  const failed = review('wechaty/wechaty', false, true)
  assert.equal((await failed.rows).length, 1)
  assert.ok(failed.calls.some(msg => msg.includes('HTTP 502')))
  assert.ok(!failed.calls.join('').includes('private'))
})

test('archived Claude cannot be selected, resumed or scheduled', async () => {
  const manual = { ...context, payload: { ...context.payload, inputs: { ...context.payload.inputs, agent: 'claude' } } }
  await assert.rejects(admit({ github: {}, core, env, context: manual }), /Unknown agent/)
  const stale = { run: '34', source_event: 'workflow_dispatch', slug: 'claude', queue: 'manual' }
  assert.throws(() => restore(manual, stale, undefined), /Inactive agent/)
  const rows = await admit({ github: {}, core, context: { ...context, eventName: 'schedule', payload: {} },
    env: { ...env, DREAMING: 'true' } })
  assert.ok(!rows.some(row => row.slug === 'claude'))
  assert.ok(rows.some(row => row.slug === 'osschat'))
})
