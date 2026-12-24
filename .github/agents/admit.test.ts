import assert from 'node:assert/strict'
import { test } from 'node:test'
import { admit } from './admit.ts'
import { restore } from './turn.ts'
import { team } from './registry.ts'

const env = { GITHUB_RUN_ATTEMPT: '1', DREAMING: 'false' }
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
  const rows = await admit({ github, context, core, env })
  assert.equal(rows.length, 1)
  assert.equal(rows[0].queue, 'manual')
  assert.equal(JSON.stringify(rows).includes('original'), false)
  assert.equal(restore(context, rows[0], undefined).task, context.payload.inputs.task)
  assert.throws(() => restore({ ...context, runId: 35 }, rows[0], undefined))
})

test('dreams are per identity even on the same engine', async () => {
  const rows = await admit({ github: {}, core, context: { ...context, eventName: 'schedule', payload: {} },
    env: { ...env, DREAMING: 'true' } })
  assert.deepEqual(rows.map(row => row.slug), team.map(a => a.slug))
  assert.ok(rows.every(row => row.queue === 'dream'))
})

test('fork review comments skip all work and feedback', async () => {
  const rows = await admit({ github: {}, core, env, context: { ...context, eventName: 'pull_request_review_comment',
    payload: { repository: context.payload.repository, pull_request: { head: { repo: { full_name: 'other/fork' } } } } } })
  assert.deepEqual(rows, [])
})
