/** Check the shipped workflow, composite defaults and team table against the offline registry. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { load } from 'js-yaml'
import { identity, registry, resolveAgent, verifyMetadata } from '../../agents/registry.ts'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const action = load(read('action.yml'))
const docs = read('../../../docs/silicon.md')

test('managed App IDs, slugs and clients are unique', () => {
  for (const field of ['id', 'slug', 'client_id'] as const) {
    assert.equal(new Set(registry.map(a => a[field])).size, registry.length)
  }
})

for (const entry of registry) {
  const app = identity(entry)
  test(app.slug + ' consumer agrees with its registered App', () => {
    const workflow = load(read('../../workflows/' + app.workflow))
    assert.equal(workflow.name, app.name)
    const jobs = Object.values(workflow.jobs).filter((job: any) =>
      job.steps.some(step => step.uses === './.github/actions/silicon'))
    assert.equal(jobs.length, 1)
    const job: any = jobs[0]
    const inputs = job.steps.find(step => step.uses === './.github/actions/silicon').with
    const value = key => inputs[key] ?? action.inputs[key].default
    assert.equal(value('engine'), app.engine)
    assert.equal(value('agent-name'), app.name)
    assert.equal(value('mention'), app.mention)
    assert.equal(value('app-client-id'), app.client_id)
    for (const source of ['comment', 'review', 'issue']) {
      assert.ok(job.if.includes("contains(github.event." + source + ".body, '" + app.mention + "')"))
    }
    // Self-exclusion: automatic PR runs check the PR author too; every workflow checks the sender.
    const self = workflow.on.pull_request ? ['pull_request.user', 'sender'] : ['sender']
    for (const source of self) {
      assert.ok(job.if.includes("github.event." + source + ".login != '" + app.bot + "'"))
    }
    const row = docs.split('\n').find(line => line.includes(app.bot))
    assert.ok(row?.includes(app.name) && row.includes('`' + app.memory + '`'))
  })

  test(app.slug + ' rejects replacement, rename and inconsistent launcher inputs', () => {
    verifyMetadata(entry, entry)
    for (const key of ['id', 'slug', 'name', 'client_id']) {
      assert.throws(() => verifyMetadata(entry, { ...entry, [key]: key === 'id' ? 1 : 'different' }), /drift/)
    }
    const env = { SLUG: app.slug, MENTION: app.mention, AGENT_NAME: app.name, ENGINE: app.engine, CLIENT_ID: app.client_id }
    assert.deepEqual(resolveAgent(env), app)
    for (const key of Object.keys(env)) {
      assert.throws(() => resolveAgent({ ...env, [key]: 'other' }), /identity mismatch/)
    }
  })
}

test('codex agent tokens share one grant list and exclude Secrets, Environments and Workflows', () => {
  const steps: any[] = (action as any).runs.steps
  const codex = (value: string) => /inputs\.engine == 'codex' && '([^']+)'/.exec(value)?.[1]
  const sourceToken = Object.fromEntries(Object.entries(steps.find(step => step.id === 'app-token').with)
    .filter(([key]) => key.startsWith('permission-'))
    .map(([key, value]) => [key.slice('permission-'.length).replace(/-/g, '_'), codex(String(value))]))
  const others = JSON.parse(codex(steps.find(step => step.id === 'installations').env.TOKEN_PERMISSIONS)!)
  assert.deepEqual(others, sourceToken)
  for (const grant of ['secrets', 'environments', 'workflows']) assert.equal(grant in sourceToken, false)
})
