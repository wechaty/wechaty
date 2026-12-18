/** Check the shipped workflow, composite defaults and team table against the offline registry. */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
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
    const gate = workflow.jobs.admit ?? job
    const inputs = job.steps.find(step => step.uses === './.github/actions/silicon').with
    const value = key => inputs[key] ?? action.inputs[key].default
    assert.equal(value('engine'), app.engine)
    assert.equal(value('agent-name'), app.name)
    assert.equal(value('mention'), app.mention)
    assert.equal(value('app-client-id'), app.client_id)
    for (const source of ['comment', 'review', 'issue']) {
      assert.ok(gate.if.includes("contains(github.event." + source + ".body, '" + app.mention + "')"))
    }
    // Self-exclusion: automatic PR runs check the PR author too; every workflow checks the sender.
    const self = workflow.on.pull_request ? ['pull_request.user', 'sender'] : ['sender']
    for (const source of self) {
      assert.ok(gate.if.includes("github.event." + source + ".login != '" + app.bot + "'"))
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

test('Wechaty serializes authorized writers and passes only attempt-specific access to the agent', () => {
  const { admit, renew, notify, wechaty, cleanup } = load(read('../../workflows/wechaty.yml')).jobs
  assert.equal(admit.environment, undefined)
  assert.equal(notify.environment, undefined)
  assert.match(notify.if, /needs.renew.result == 'failure'/)
  assert.match(notify.if, /authorized == 'true'/)
  assert.doesNotMatch(JSON.stringify(notify), /secrets\./)
  assert.match(cleanup.if, /needs.renew.outputs.attempt != ''/)
  assert.doesNotMatch(cleanup.if, /github.run_attempt/)
  assert.equal(renew.needs, 'admit')
  assert.match(renew.if, /authorized == 'true'/)
  assert.deepEqual(renew.concurrency, { group: 'silicon-codex-renewal', 'cancel-in-progress': false, queue: 'max' })
  for (const job of [renew, wechaty, cleanup]) assert.equal(job.environment, 'silicon')
  assert.equal(wechaty.needs, 'renew')
  assert.match(JSON.stringify(renew), /CODEX_SUBSCRIPTION_JSON/)
  const launch = wechaty.steps.find(step => step.uses === './.github/actions/silicon')
  assert.match(launch.with['codex-access'], /CODEX_ACCESS_\{0\}_\{1\}.*github.run_id, github.run_attempt/)
  assert.doesNotMatch(JSON.stringify(wechaty), /SUBSCRIPTION_JSON|permission-environments|upload-artifact/)
  assert.deepEqual(cleanup.needs, ['renew', 'wechaty'])
})

// Run the exact github-script step with a simulated partial rerun and API.
test('cleanup retries delete the original bearer and tolerate only an absent secret', async () => {
  const step = load(read('../../workflows/wechaty.yml')).jobs.cleanup.steps.at(-1)
  assert.equal(step.env.RENEW_ATTEMPT, '${{ needs.renew.outputs.attempt }}')
  const cleanup = (status: number) => runInNewContext('(async () => {\n' + step.with.script + '\n})()', {
    process: { env: { GITHUB_RUN_ID: '42', GITHUB_RUN_ATTEMPT: '2', RENEW_ATTEMPT: '1' } },
    context: { repo: { owner: 'wechaty', repo: 'wechaty' } },
    github: { async request(route, params) {
      assert.match(route, /^DELETE .*\/environments\//)
      assert.equal(params.environment_name, 'silicon')
      assert.equal(params.secret_name, 'CODEX_ACCESS_42_1')
      if (status !== 204) throw Object.assign(new Error(String(status)), { status })
    } },
  })
  await cleanup(204)
  await cleanup(404)
  await assert.rejects(cleanup(403), /403/)
  await assert.rejects(cleanup(503), /503/)
})

test('team jobs share silicon and trusted checkouts even for PR refs', () => {
  for (const file of ['claude', 'huan', 'shipfail', 'wechaty']) {
    const workflow = load(read('../../workflows/' + file + '.yml'))
    for (const [name, job] of Object.entries<any>(workflow.jobs)) {
      if (file !== 'wechaty' || !['admit', 'notify'].includes(name)) assert.equal(job.environment, 'silicon')
      const checkouts = job.steps.filter(item => item.uses?.startsWith('actions/checkout@'))
      if (name === 'cleanup') continue
      // Claude loads trusted policy first, then checks out the same-repository review target.
      assert.equal(checkouts.length, file === 'claude' ? 2 : 1)
      assert.equal(checkouts[0].with.ref, '${{ github.event.repository.default_branch }}')
      for (const step of checkouts) assert.equal(step.with['persist-credentials'], false)
    }
  }
})

// Stub only the changed-file API and run the shipped classifier, including its output contract.
test('Claude workflow changes select Silicon tests while docs alone do not', { skip: process.platform === 'win32' }, () => {
  const scope = load(read('../../workflows/tests.yaml')).jobs.changes.steps.find(step => step.id === 'scope')
  const script = `
    gh() { echo "$CHANGED_PATH"; }
    export GITHUB_OUTPUT="$(mktemp)"
    trap 'rm -f "$GITHUB_OUTPUT"' EXIT
    ${scope.run}
    cat "$GITHUB_OUTPUT"
  `
  for (const [path, silicon] of [['.github/workflows/claude.yml', 'true'], ['docs/silicon.md', 'false']]) {
    const result = execFileSync('bash', ['-c', script], { encoding: 'utf8', env: {
      PATH: process.env.PATH, EVENT_NAME: 'pull_request', GITHUB_REPOSITORY: 'owner/repo', PR_NUMBER: '1', CHANGED_PATH: path,
    } })
    assert.equal(result, 'full=false\nsilicon=' + silicon + '\n')
  }
})
