/** Check the shipped workflow, composite defaults and team table against the offline registry. */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { constants, runInNewContext } from 'node:vm'
import { test } from 'node:test'
import { load } from 'js-yaml'
import { readRegistry, claude, identity, registry, team, resolveAgent, verifyMetadata } from '../../agents/registry.ts'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const action = load(read('action.yml'))
const codex = load(read('../../workflows/engine-codex.yml'))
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
    const { admit: gate, [app.slug]: launcher, ...others } = workflow.jobs
    assert.deepEqual(others, {})
    assert.equal(workflow.concurrency, undefined)
    assertAdmission(gate, launcher, app.slug)
    assert.equal(launcher.uses, './.github/workflows/silicon-agent.yml')
    assert.deepEqual(launcher.with, { slug: app.slug, engine: app.engine })
    assert.equal(launcher.secrets, 'inherit')
    assert.deepEqual(launcher.permissions, dreams.jobs.dream.permissions)
    assert.equal(turn.on.workflow_call.inputs.dreaming.default, false)
    for (const source of ['comment', 'review', 'issue']) {
      assert.ok(gate.if.includes("contains(github.event." + source + ".body, '" + app.mention + "')"))
    }
    assert.deepEqual(workflow.on.discussion.types, ['created', 'reopened'])
    assert.ok(gate.if.includes("github.event_name == 'discussion' && github.event.action == 'reopened' && github.event.sender.login != '" + app.bot + "'"))
    assert.deepEqual(workflow.on.discussion_comment.types, ['created'])
    assert.ok(gate.if.includes("github.event_name == 'discussion_comment'"))
    assert.ok(gate.if.includes("contains(github.event.discussion.body, '" + app.mention + "')"))
    assert.deepEqual(workflow.permissions, {})
    assert.deepEqual(workflow.on.issues.types, ['opened', 'reopened'])
    assert.deepEqual(workflow.on.issue_comment.types, ['created'])
    const ownership = "contains(github.event.issue.labels.*.name, 'silicon:" + app.slug + "')"
    const condition = gate.if.replace(/\s+/g, ' ')
    assert.ok(condition.includes("github.event_name == 'issue_comment' || (github.event_name == 'issues' && github.event.action == 'reopened')"))
    // RFC 3579 D3: owner continuation also reaches owned PR conversations; admission checks live ownership.
    assert.ok(condition.includes("github.event.action == 'reopened')) && github.event.sender.login != '" + app.bot + "' && " + ownership))
    assert.ok(!condition.includes('!github.event.issue.pull_request'))
    assert.ok(condition.includes("github.event.action == 'opened' && contains(github.event.issue.body"))
    assert.ok(!condition.includes('github.event.issue.state'))
    assert.deepEqual(workflow.on.pull_request, { types: ['opened', 'reopened', 'ready_for_review', 'synchronize'] })
    for (const source of ['pull_request.user', 'sender']) {
      assert.ok(gate.if.includes("github.event." + source + ".login != '" + app.bot + "'"))
    }
    const row = docs.split('\n').find(line => line.includes(app.bot))
    assert.ok(row?.includes(app.name) && row.includes(app.role) && row.includes('`' + app.memory + '`'))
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

/** RFC 3579 revision 8: an unqueued admission job filters, authorizes and resolves the canonical target.
 * The turn waits in one of the five kinds of queue (explicit ones per requester class) per agent and target for its whole duration. */
function assertAdmission(gate, launcher, slug) {
  assert.equal(gate.uses, './.github/workflows/silicon-admit.yml')
  assert.deepEqual(gate.with, { slug })
  assert.equal(gate.secrets, 'inherit')
  // actions: read downloads a relayed event's own source text (RFC 3579 I1).
  assert.deepEqual(gate.permissions, { actions: 'read', contents: 'read', discussions: 'read', issues: 'write', 'pull-requests': 'read' })
  assert.equal(gate.concurrency, undefined)
  assert.equal(launcher.needs, 'admit')
  assert.equal(launcher.if, "needs.admit.outputs.authorized == 'true'")
  const queue = launcher.concurrency
  assert.equal(queue.group, 'silicon-' + slug + '-${{ github.repository }}-${{ needs.admit.outputs.number }}-${{ needs.admit.outputs.queue }}')
  assert.equal(queue.queue, "${{ needs.admit.outputs.queue == 'manual' && 'max' || 'single' }}")
  assert.equal(queue['cancel-in-progress'], false)
}

/** Exercise the exact shell and jq used by the unprivileged producer. */
function relayRecord(record: { run: string }, name: string, event: object) {
  const dir = mkdtempSync(resolve(tmpdir(), 'relay-'))
  try {
    writeFileSync(resolve(dir, 'event.json'), JSON.stringify(event))
    execFileSync('bash', ['-c', record.run], { env: { PATH: process.env.PATH, GITHUB_EVENT_NAME: name,
      GITHUB_EVENT_PATH: resolve(dir, 'event.json'), RUNNER_TEMP: dir } })
    return JSON.parse(readFileSync(resolve(dir, 'relay-source.json'), 'utf8'))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

test('only the matching owner can resume a fork in its requested queue', () => {
  for (const { slug } of registry) {
    const workflow = load(read('../../workflows/' + slug + '.yml'))
    assert.deepEqual(workflow.on.pull_request_target.types, ['synchronize', 'ready_for_review'])
    const job = Object.values<any>(workflow.jobs).find(job => job.if?.includes('github.event.issue.body'))
    const gate = job.if.replace(/\s+/g, ' ')
    assert.match(gate, /github.event_name == 'pull_request_target' && github.event.pull_request.head.repo.full_name != github.repository && !github.event.pull_request.draft && contains/)
    assert.ok(gate.includes("contains(github.event.pull_request.labels.*.name, 'silicon:" + slug + "')"))
    assert.ok(gate.includes("github.event_name != 'pull_request_target'"))
    assertAdmission(workflow.jobs.admit, workflow.jobs[slug], slug)
  }
  // One relay carries every event Anthropic's exchange rejects (Discussions and fork updates).
  const fork = load(read('../../workflows/relay-claude.yml'))
  assert.deepEqual(fork.on.pull_request_target.types, ['synchronize', 'ready_for_review'])
  assert.match(fork['run-name'], /format\('fork-\{0\}-\{1\}', github.event.pull_request.number, github.event.pull_request.head.sha\)/)
  assert.deepEqual(fork.permissions, {})
  assert.ok(fork.jobs.relay.if.includes("contains(github.event.pull_request.labels.*.name, 'silicon:claude')"))
  assert.deepEqual(fork.jobs.relay.steps.map(s => s.uses), [undefined, 'actions/upload-artifact@v6'])
  assert.equal(fork.jobs.relay.steps[1].with.name, 'relay-source')
  const pr = { number: 1, state: 'open', locked: false, draft: false, labels: [{ id: 1, name: 'silicon:claude' }],
    head: { sha: 'abc', repo: { full_name: 'fork/repo' } }, base: { ref: 'main', repo: { full_name: 'owner/repo' } } }
  const event = { action: 'synchronize', pull_request: { ...pr, body: 'untrusted' } }
  assert.deepEqual(relayRecord(fork.jobs.relay.steps[0], 'pull_request_target', event),
    { action: event.action, pull_request: pr })
  assert.ok(action.runs.steps.find(step => step.id === 'ack').if.includes("github.event_name == 'pull_request_target'"))
  for (const job of [codex.jobs.admit, codex.jobs.renew, codex.jobs.execute]) {
    const checkouts = job.steps.filter(step => step.uses?.startsWith('actions/checkout@'))
    assert.equal(checkouts.length, 1)
    assert.equal(checkouts[0].with.ref, '${{ github.event.repository.default_branch }}')
    assert.equal(checkouts[0].with['persist-credentials'], false)
  }
})

test('local callers admit teammate requests wherever a human can ask and exclude automatic fork reviews', () => {
  const peers = team.map(app => app.slug)
  for (const slug of peers) {
    const { jobs } = load(read('../../workflows/' + slug + '.yml'))
    const gate = Object.values<any>(jobs).find(job => job.if?.includes('github.event.issue.body'))
    // RFC 3579 rev. 8.9: teammates ask from comments, review bodies and inline comments, like humans.
    assert.match(gate.if, /github\.event\.sender\.type == 'User' \|\|\s+contains\(fromJSON\(/)
    assert.ok((jobs.review ?? gate).if.includes('github.event.pull_request.head.repo.full_name == github.repository'))
    assert.ok(gate.if.includes("contains(github.event.issue.labels.*.name, 'silicon:" + slug + "')"))
    for (const peer of peers) {
      assert.equal(gate.if.includes('"' + peer + '[bot]"'), peer !== slug, peer + ' to ' + slug)
    }
  }
})

test('engineering tokens use installation grants and registered roles across engines', () => {
  const steps = action.runs.steps
  const source = steps.find(step => step.id === 'app-token').with
  assert.deepEqual(Object.keys(source).sort(), ['client-id', 'owner', 'private-key'])
  assert.equal(steps.find(step => step.id === 'installations').env.TOKEN_PERMISSIONS, undefined)
  assert.equal(steps.find(step => step.id === 'agent').env.AGENT_ROLE, '${{ steps.identity.outputs.role }}')
  assert.equal(registry.find(app => app.slug === 'zixia')?.role, 'AI Co-Founder')
  assert.equal(registry.find(app => app.slug === 'wechaty')?.role, 'Core Engineer')
})

test('Codex admission resolves the registered App before authorizing the original event', async () => {
  const step = codex.jobs.admit.steps.find(s => s.id === 'context')
  assert.equal(step.env.SLUG, '${{ inputs.slug }}')
  const admit = async (slug: string, body: string, eventName = 'issue_comment') => {
    const output: Record<string, string> = {}
    const user = { login: 'maintainer', type: 'User' }
    const context = { eventName, actor: user.login, repo: { owner: 'org', repo: 'repo' },
      payload: { sender: user, issue: { number: 42, state: 'open' }, comment: { body, user, html_url: 'request' } } }
    const github = { rest: {
      issues: { get: () => ({ data: { state: 'open', html_url: 'target' } }) },
      repos: {
        getCollaboratorPermissionLevel: () => ({ data: { permission: 'write' } }),
        get: () => ({ data: { default_branch: 'main' } }),
        getBranch: () => ({ data: { commit: { sha: 'base' } } }),
      },
    } }
    await runInNewContext('(async () => {\n' + step.with.script + '\n})()', {
      github, context, core: { notice() {}, setOutput(key, value) { output[key] = value } },
      process: { env: { SLUG: slug, GITHUB_TRIGGERING_ACTOR: user.login } },
    }, { importModuleDynamically: constants.USE_MAIN_CONTEXT_DEFAULT_LOADER })
    return output
  }
  for (const app of registry.filter(a => a.engine === 'codex')) {
    const result = await admit(app.slug, '@' + app.slug + ' investigate')
    assert.equal(result.authorized, 'true')
    assert.equal(result.client, app.client_id)
    assert.equal(result.name, app.name)
    assert.equal(result.key, 'APP_PRIVATE_KEY_' + app.slug.toUpperCase())
    assert.equal((await admit(app.slug, '@huan investigate')).authorized, undefined)
  }
  assert.deepEqual(await admit('unregistered', '', 'pull_request'), {})
  await assert.rejects(admit('huan', '', 'pull_request'), /Unknown Codex App/)
  for (const slug of ['unknown', 'huan', 'shipfail']) await assert.rejects(admit(slug, '@' + slug), /Unknown Codex App/)
})

test('Codex serializes authorized writers and passes only attempt-specific access to the agent', () => {
  const { admit, renew, notify, execute, cleanup } = codex.jobs
  assert.equal(admit.environment, 'silicon')
  assert.deepEqual(Object.keys(codex.on), ['workflow_call'])
  assert.equal(admit.permissions.discussions, 'read')
  assert.equal(execute.permissions.discussions, 'read')
  assert.equal(notify.permissions.discussions, 'write')
  assert.equal(codex.permissions.issues, 'read')
  for (const job of [admit, notify, execute]) {
    assert.equal(job.permissions.issues, 'write')
    assert.equal(job.permissions['pull-requests'], 'write')
  }
  assert.equal(codex.permissions['pull-requests'], 'read')
  for (const job of [admit, renew, notify, execute, cleanup]) {
    assert.equal((job.permissions ?? codex.permissions).contents, 'read')
    const prefix = job === admit ? 'steps.context' : 'needs.admit'
    const step = job.steps.find(s => s.uses?.startsWith('actions/create-github-app-token@') || s.id === 'silicon')
    assert.equal(step.with[job === execute ? 'app-private-key' : 'private-key'],
      '${{ secrets[' + prefix + '.outputs.key] }}')
  }
  const token = admit.steps.find(step => step.id === 'reaction-token')
  assert.match(token.if, /outputs.authorized == 'true'/)
  // Exercise the shipped condition with the event and inputs seen by the reusable workflow.
  const reacts = (event_name: string, dreaming: boolean) => runInNewContext(token.if, {
    github: { event_name }, inputs: { dreaming }, steps: { context: { outputs: { authorized: 'true' } } },
  })
  assert.equal(reacts('schedule', true), false)
  assert.equal(reacts('workflow_dispatch', true), false)
  assert.equal(reacts('pull_request', false), true)
  assert.ok(token.if.includes("github.event_name != 'pull_request_target'"))
  assert.ok(token.if.includes("steps.context.outputs.owned_issue != 'true'"))
  assert.match(admit.steps.find(step => step.id === 'ack').if, /app-slug == inputs\.slug/)
  for (const field of ['number', 'mode']) assert.equal(admit.outputs[field], '${{ steps.context.outputs.' + field + ' }}')
  assert.equal(admit.outputs.eyes, '${{ steps.ack.outputs.eyes }}')
  assert.match(action.runs.steps.find(step => step.id === 'ack').if, /inputs.eyes == ''/)
  assert.equal(notify.environment, 'silicon')
  assert.match(notify.if, /needs.renew.result == 'failure'/)
  assert.match(notify.if, /authorized == 'true'/)
  const publication = notify.steps.find(step => step.id === 'notice')
  assert.doesNotMatch(JSON.stringify(publication), /secrets\.|github-token/)
  assert.match(notify.steps.find(step => step.id === 'reaction-token').if, /outputs.published == 'true'/)
  assert.equal(notify.steps.at(-1).with['github-token'], '${{ steps.reaction-token.outputs.token }}')
  assert.match(notify.steps.at(-1).if, /app-slug == inputs\.slug/)
  assert.doesNotMatch(JSON.stringify(notify), /CODEX_SUBSCRIPTION_JSON/)
  assert.match(cleanup.if, /needs.renew.outputs.attempt != ''/)
  assert.doesNotMatch(cleanup.if, /github.run_attempt/)
  assert.equal(renew.needs, 'admit')
  assert.match(renew.if, /authorized == 'true'/)
  assert.deepEqual(renew.concurrency, { group: 'silicon-codex-renewal', 'cancel-in-progress': false, queue: 'max' })
  for (const job of [renew, execute, cleanup]) assert.equal(job.environment, 'silicon')
  assert.deepEqual(execute.needs, ['admit', 'renew'])
  assert.match(JSON.stringify(renew), /CODEX_SUBSCRIPTION_JSON/)
  const launch = execute.steps.find(step => step.uses === './.github/actions/silicon')
  assert.equal(launch.with.eyes, '${{ needs.admit.outputs.eyes }}')
  assert.match(launch.with['codex-access'], /CODEX_ACCESS_\{0\}_\{1\}.*github.run_id, github.run_attempt/)
  assert.doesNotMatch(JSON.stringify(execute), /SUBSCRIPTION_JSON|permission-environments|upload-artifact/)
  assert.deepEqual(cleanup.needs, ['admit', 'renew', 'execute'])
})

// Run the exact github-script step with a simulated partial rerun and API.
test('cleanup retries delete the original bearer and tolerate only an absent secret', async () => {
  const step = codex.jobs.cleanup.steps.at(-1)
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
  for (const file of ['claude', 'engine-codex', 'silicon-agent']) {
    const workflow = load(read('../../workflows/' + file + '.yml'))
    for (const [name, job] of Object.entries<any>(workflow.jobs)) {
      if (job.uses) continue
      assert.equal(job.environment, 'silicon')
      const checkouts = job.steps.filter(item => item.uses?.startsWith('actions/checkout@'))
      if (name === 'cleanup') continue
      assert.equal(checkouts.length, 1)
      assert.equal(checkouts[0].with.ref, '${{ github.event.repository.default_branch }}')
      for (const step of checkouts) assert.equal(step.with['persist-credentials'], false)
    }
  }
})

// Stub only the changed-file API and run the shipped classifier, including its output contract.
test('Claude and Codex workflow changes select Silicon tests while docs alone do not', { skip: process.platform === 'win32' }, () => {
  const scope = load(read('../../workflows/tests.yaml')).jobs.changes.steps.find(step => step.id === 'scope')
  const script = `
    gh() { echo "$CHANGED_PATH"; }
    export GITHUB_OUTPUT="$(mktemp)"
    trap 'rm -f "$GITHUB_OUTPUT"' EXIT
    ${scope.run}
    cat "$GITHUB_OUTPUT"
  `
  for (const [path, silicon] of [['.github/workflows/claude.yml', 'true'], ['.github/workflows/zixia.yml', 'true'], ['.github/workflows/engine-codex.yml', 'true'], ['.github/workflows/agentfs-dreaming.yml', 'true'], ['.github/workflows/silicon-agent.yml', 'true'], ['.github/workflows/relay-claude.yml', 'true'], ['docs/silicon.md', 'false']]) {
    const result = execFileSync('bash', ['-c', script], { encoding: 'utf8', env: {
      PATH: process.env.PATH, EVENT_NAME: 'pull_request', GITHUB_REPOSITORY: 'owner/repo', PR_NUMBER: '1', CHANGED_PATH: path,
    } })
    assert.equal(result, 'full=false\nsilicon=' + silicon + '\n')
  }
})

test('Claude receives Discussion source IDs only through the unprivileged relay', () => {
  const relay = load(read('../../workflows/relay-claude.yml'))
  const provider = load(read('../../workflows/claude.yml'))
  assert.deepEqual(relay.on, { discussion: { types: ['created', 'reopened'] }, discussion_comment: { types: ['created'] },
    pull_request_target: { types: ['synchronize', 'ready_for_review'] } })
  // #3612: Claude must hear every Discussion activity a direct agent subscribes to, or behavior drifts.
  for (const slug of registry.map(app => app.slug)) {
    const direct = load(read('../../workflows/' + slug + '.yml')).on
    for (const event of ['discussion', 'discussion_comment']) {
      for (const type of direct[event]?.types ?? []) assert.ok(relay.on[event]?.types.includes(type), slug + ' ' + event + ' ' + type)
    }
  }
  assert.deepEqual(relay.permissions, {})
  assert.match(relay['run-name'], /\|\| github.event.comment.node_id \|\| github.event.discussion.node_id \}\}$/)
  const [job] = Object.values<any>(relay.jobs)
  assert.equal(job.permissions, undefined)
  assert.equal(job.environment, undefined)
  assert.match(job.if, /github.run_attempt == '1' && github.event.sender.login != 'claude\[bot\]'/)
  assert.match(job.if, /github.event_name == 'discussion_comment' \|\| github.event.action == 'reopened' \|\|\s+\(github.event_name == 'discussion' && contains\(github.event.discussion.body, '@claude'\)\)/)
  // RFC 3579 I1: the relay hands over the event's own text, so the relayed agent acts on it as posted.
  const [record, upload] = job.steps
  // Step env values are printed to the log and large bodies hit E2BIG: read the event file directly.
  assert.equal(record.env, undefined)
  assert.ok(!record.run.includes('${{'), 'no event data is expanded inline')
  assert.match(record.run, /"\$GITHUB_EVENT_PATH"/)
  // #3612: run the record step itself. A reopening must be recorded as one, or the fallback for
  // records without an action would replay the original post as a new request.
  const recordOf = (name: string, event: object) => relayRecord(record, name, event)
  const discussion = { node_id: 'D', number: 7, state: 'open', locked: false, body: '@claude old request' }
  assert.deepEqual(recordOf('discussion', { action: 'reopened', discussion }), { node_id: 'D', body: '@claude old request',
    action: 'reopened', discussion_id: 'D', discussion_number: 7, state: 'open', locked: false })
  assert.equal(recordOf('discussion_comment', { action: 'created', discussion, comment: { node_id: 'C', body: 'hi' } }).action, 'created')
  assert.equal(upload.uses, 'actions/upload-artifact@v6')
  assert.deepEqual(upload.with, { name: 'relay-source', path: '${{ runner.temp }}/relay-source.json', 'retention-days': 30, 'if-no-files-found': 'error' })
  for (const steps of [load(read('action.yml')).runs.steps, load(read('../../workflows/silicon-admit.yml')).jobs.admit.steps]) {
    const download = steps.find(step => step.uses === 'actions/download-artifact@v7')
    assert.equal(download.if, "github.event_name == 'workflow_run'")
    assert.equal(download['continue-on-error'], undefined, 'a failed source download must fail the run, never pass as no request')
    const name = steps.some(step => step.id === 'agent') ? "${{ inputs.assignment && 'silicon-event' || 'relay-source' }}" : 'relay-source'
    assert.deepEqual(download.with, { name, 'run-id': '${{ github.event.workflow_run.id }}',
      'github-token': '${{ github.token }}', path: '${{ runner.temp }}/relay-source' })
    assert.ok(steps.indexOf(download) < steps.findIndex(step => step.id === 'context'))
  }
  assert.equal(provider.on.discussion, undefined)
  assert.equal(provider.on.discussion_comment, undefined)
  assert.deepEqual(provider.on.workflow_run, { workflows: [relay.name], types: ['completed'] })
  const { steps } = provider.jobs.claude
  assertAdmission(provider.jobs.admit, provider.jobs.claude, 'claude')
  assert.equal(provider.on.pull_request_target, undefined)
  assert.ok(provider.jobs.admit.if.includes("github.event.workflow_run.conclusion == 'success'"))
  assert.ok(provider.jobs.admit.if.includes("github.event.workflow_run.path == '.github/workflows/relay-claude.yml'"))
  assert.equal(steps.at(-1).uses, './.github/actions/silicon')
  assert.equal(action.runs.steps.find(step => step.id === 'ack').env.SOURCE_ROUTE, '${{ steps.context.outputs.discussion_route || steps.context.outputs.fork_route }}')
})

test('every Silicon caller supplies an explicit identity without a fallback teammate', () => {
  const callers = [turn.jobs.managed, turn.jobs.claude, turn.jobs.engineering,
    codex.jobs.execute, load(read('../../workflows/claude.yml')).jobs.claude]
  for (const key of ['engine', 'agent-name', 'mention', 'app-client-id']) {
    assert.equal(action.inputs[key].default, undefined)
    assert.equal(action.inputs[key].required, true)
    for (const job of callers) {
      const launch = job.steps.find(step => step.uses === './.github/actions/silicon')
      assert.ok(launch?.with[key], key)
    }
  }
})

test('Claude uses the native Silicon adapter with a separately issued App identity', () => {
  const workflow = load(read('../../workflows/claude.yml'))
  const job = workflow.jobs.claude
  const launch = job.steps.at(-1)
  assert.equal(workflow.name, claude.name)
  assert.equal(job.steps.length, 2)
  assert.deepEqual(launch.with, { 'app-client-id': claude.client_id, engine: 'claude', mention: '@claude', 'agent-name': 'Claude',
    'claude-auth': '${{ secrets.CLAUDE_CODE_OAUTH_TOKEN }}' })
  assert.ok(!job.if.includes('github.event.issue.state'))
  assert.equal(job.permissions, 'write-all')
  const env = { SLUG: 'claude', CLIENT_ID: claude.client_id, ENGINE: 'claude', MENTION: '@claude', AGENT_NAME: 'Claude' }
  assert.deepEqual(resolveAgent(env), identity(claude))
  for (const key of Object.keys(env)) assert.throws(() => resolveAgent({ ...env, [key]: 'other' }), /identity mismatch/)
  verifyMetadata(claude, claude)
  assert.throws(() => verifyMetadata(claude, { ...claude, client_id: '' }), /drift/)
  assert.throws(() => verifyMetadata(claude, { ...claude, id: 1 }), /drift/)
  const steps = action.runs.steps
  const token = steps.find(step => step.id === 'claude-token')
  assert.equal(token.if, "steps.context.outputs.authorized == 'true' && inputs.engine == 'claude' && steps.context.outputs.mode != 'dream'")
  assert.ok(steps.indexOf(token) < steps.findIndex(step => step.id === 'ack'))
  assert.equal(steps.find(step => step.id === 'agent').env.CLAUDE_CODE_OAUTH_TOKEN, '${{ inputs.claude-auth }}')
  assert.deepEqual(steps.filter(step => JSON.stringify(step).includes('inputs.claude-auth')).map(s => s.id), ['agent'])
  assert.equal(steps.at(-1).if, "always() && steps.claude-token.outputs.token != ''")
})

/** Execute the shipped github-script admission step with GitHub REST at the boundary. */
for (const app of team.map(identity)) {
  test(app.slug + ' connects dispatch and automatic reviews to the authorized engineering token', async () => {
    const workflow = load(read('../../workflows/' + app.workflow))
    const { admit: gate, [app.slug]: launcher } = workflow.jobs
    const shared = app.engine === 'codex'
    const inputs = { dreaming: turn.on.workflow_call.inputs.dreaming.default, ...launcher.with }
    const [route, ...others] = app.engine === 'claude' ? [launcher] : Object.values<any>(turn.jobs)
      .filter(job => runInNewContext(job.if, { inputs }))
    assert.ok(route)
    assert.equal(others.length, 0)
    if (shared) assert.equal(route.uses, './.github/workflows/engine-codex.yml')
    const job = shared ? codex.jobs.execute : route
    const launch = job.steps.find(step => step.uses === './.github/actions/silicon')
    const permissions = job.permissions ?? workflow.permissions
    assert.equal(job.environment, 'silicon')
    assert.equal(job['timeout-minutes'], 50)
    if (app.engine === 'claude') {
      assert.equal(permissions, 'write-all')
      assert.equal(launch.with['app-private-key'], undefined)
    } else {
      assert.deepEqual(permissions, { contents: 'read', discussions: 'read', issues: 'write', 'pull-requests': 'write' })
      if (shared) {
        assert.equal(launch.with['app-private-key'], '${{ secrets[needs.admit.outputs.key] }}')
        assert.equal(launch.with['agent-name'], '${{ needs.admit.outputs.name }}')
        assert.equal(launch.with['app-client-id'], '${{ needs.admit.outputs.client }}')
        assert.equal(launch.with.mention, "${{ format('@{0}', inputs.slug) }}")
      } else {
        assert.deepEqual(job.steps, turn.jobs.managed.steps)
        assert.equal(launch.with.dreaming, '${{ inputs.dreaming }}')
      }
    }
    assert.deepEqual(workflow.on.pull_request_review.types, ['submitted'])
    assert.deepEqual(workflow.on.pull_request_review_comment.types, ['created'])
    const { number, mode, task } = workflow.on.workflow_dispatch.inputs
    assert.equal(number.required, true)
    assert.deepEqual(mode.options, ['interaction', 'review'])
    assert.equal(mode.default, 'interaction')
    assert.equal(task.type, 'string')
    assert.ok(gate.if.includes("github.event_name == 'workflow_dispatch'"))
    const steps = action.runs.steps
    const auth = steps.find(step => step.id === 'context')
    assert.equal(auth.env.INPUT_TASK, "${{ !inputs.assignment && github.event.inputs.task || '' }}")
    for (const input of ['number', 'mode']) {
      assert.equal(auth.env['INPUT_' + input.toUpperCase()], '${{ github.event.inputs.' + input + ' }}')
    }
    for (const id of ['app-token', 'identity', 'agentfs', 'installations', 'agent']) {
      const step = steps.find(step => step.id === id)
      assert.ok(steps.indexOf(step) > steps.indexOf(auth))
      const credential = ['app-token', 'installations'].includes(id)
      assert.equal(step.if, "steps.context.outputs.authorized == 'true'" +
        (credential ? " && steps.context.outputs.mode != 'dream' && inputs.engine != 'claude'" : ''))
    }
    const agent = steps.find(step => step.id === 'agent')
    assert.equal(agent.env.GITHUB_PERSONAL_ACCESS_TOKEN, '${{ steps.app-token.outputs.token || steps.claude-token.outputs.token }}')

    const user = { login: 'writer', type: 'User' }
    const pr = { number: 42, state: 'open', user, html_url: 'target', head: { repo: { full_name: 'org/repo' }, sha: 'head' }, base: { sha: 'base' } }
    for (const eventName of ['workflow_dispatch', 'pull_request']) {
      for (const permission of ['write', 'read']) {
        const output = {}
        const context = { eventName, actor: user.login, repo: { owner: 'org', repo: 'repo' },
          payload: { sender: user, ...(eventName === 'pull_request' ? { pull_request: pr } : {}) } }
        const github = { rest: {
          repos: { getCollaboratorPermissionLevel: () => ({ data: { permission } }) },
          issues: { get: () => ({ data: { state: 'open', pull_request: {} } }) },
          pulls: { get: () => ({ data: pr }) },
        } }
        const env = { ACTION_PATH: resolve('.github/actions/silicon'), ENGINE: app.engine, MENTION: app.mention,
          INPUT_NUMBER: '42', INPUT_MODE: 'review', INPUT_TASK: eventName === 'workflow_dispatch' ? 'check' : '', GITHUB_TRIGGERING_ACTOR: user.login, GITHUB_RUN_ATTEMPT: '1' }
        const run = runInNewContext('(async () => {\n' + auth.with.script + '\n})()', {
          github, context, core: { notice() {}, setOutput(key, value) { output[key] = value } }, process: { env },
        }, { importModuleDynamically: constants.USE_MAIN_CONTEXT_DEFAULT_LOADER })
        if (permission === 'read' && eventName === 'workflow_dispatch') await assert.rejects(run, /write permission/)
        else await run
        if (permission === 'read') assert.deepEqual(output, {})
        else assert.deepEqual(output, { number: '42', sha: 'head', base: 'base', mode: 'review', authorized: 'true',
          task: eventName === 'workflow_dispatch' ? 'check' : '', target_url: 'target', request_url: '' })
      }
    }
  })
}

test('Claude reruns receive the live comparison from a trusted main checkout', async () => {
  const steps = action.runs.steps
  const auth = steps.find(step => step.id === 'context')
  assert.equal(steps.find(step => step.id === 'agent').env.HEAD_SHA, '${{ steps.context.outputs.sha }}')
  const user = { login: 'writer', type: 'User' }
  const pr = { number: 42, state: 'open', user, head: { repo: { full_name: 'org/repo' }, sha: 'A' }, base: { sha: 'base' } }
  const context = { eventName: 'pull_request', actor: user.login, repo: { owner: 'org', repo: 'repo' },
    payload: { sender: user, pull_request: pr } }
  const github = { rest: {
    repos: { getCollaboratorPermissionLevel: () => ({ data: { permission: 'write' } }) },
    pulls: { get: () => ({ data: { ...pr, head: { ...pr.head, sha: 'B' } } }) },
  } }
  const output = {}
  const env = { ENGINE: 'claude', MENTION: '@claude', ACTION_PATH: resolve('.github/actions/silicon'), GITHUB_TRIGGERING_ACTOR: user.login, GITHUB_RUN_ATTEMPT: '2' }
  await runInNewContext('(async () => {\n' + auth.with.script + '\n})()', {
    github, context, core: { notice() {}, setOutput(key, value) { output[key] = value } }, process: { env },
  }, { importModuleDynamically: constants.USE_MAIN_CONTEXT_DEFAULT_LOADER })
  assert.equal(output.authorized, 'true')
  assert.equal(output.mode, 'review')
  assert.equal(output.sha, 'B')
})

test('all local dispatchers preserve numeric and Discussion inputs', () => {
  for (const slug of ['claude', ...registry.map(app => app.slug)]) {
    const { number } = load(read('../../workflows/' + slug + '.yml')).on.workflow_dispatch.inputs
    assert.equal(number.type, 'string')
    assert.equal(number.required, true)
    assert.match(number.description, /Issue or PR number.*Discussion URL.*comment GraphQL ID/)
  }
})

test('manual Discussion acknowledgment and failures stay on the authorized thread', async () => {
  const ack = action.runs.steps.find(step => step.id === 'ack')
  assert.equal(action.runs.steps.find(step => step.id === 'agent').env.REPLY_TO, '${{ steps.context.outputs.reply_to }}')
  const failure = action.runs.steps.find(step => step.env?.FAILURE_STAGE)
  assert.equal(failure.env.TARGET_URL, '${{ steps.context.outputs.target_url }}')
  const notice = codex.jobs.notify.steps.find(step => step.id === 'notice')
  // RFC 3579 I6: a manual dispatch has no reaction target, so its failure can never clear an event run's 👀.
  assert.match(ack.if, /owned_discussion != 'true' && github.event_name != 'workflow_dispatch' && \(steps.context.outputs.discussion_route/)
  assert.equal(ack.env.SOURCE_ROUTE, '${{ steps.context.outputs.discussion_route || steps.context.outputs.fork_route }}')
  assert.equal(failure.env.SOURCE_ROUTE, ack.env.SOURCE_ROUTE)
  assert.equal(codex.jobs.admit.outputs.discussion_route, '${{ steps.context.outputs.discussion_route }}')
  assert.equal(notice.env.DISCUSSION_ROUTE, '${{ needs.admit.outputs.discussion_route }}')
  const context = { eventName: 'workflow_dispatch', repo: { owner: 'org', repo: 'repo' },
    runId: 1, payload: { repository: { default_branch: 'main' } } }
  const env = { ACTION_PATH: resolve('.github/actions/silicon'), APP_SLUG: 'zixia', AGENT_NAME: 'Zixia',
    GITHUB_REPOSITORY: 'org/repo', GITHUB_RUN_ATTEMPT: '1', FAILURE_STAGE: 'execution', EYES: 'DC_source',
    TARGET_URL: 'https://github.com/org/repo/discussions/42',
    SOURCE_ROUTE: JSON.stringify({ eventName: 'discussion_comment', payload: {
      discussion: { number: 42, node_id: 'D_target' }, comment: { node_id: 'DC_source' },
    } }) }
  const events = []
  for (const step of [ack, failure, notice]) {
    const github = {
      rest: { repos: { getContent: ({ path }) => ({ data: { type: 'file', encoding: 'base64',
        content: readFileSync(path, 'base64') } }) } },
      graphql(query, { subjectId, id, input }) {
        if (query.includes('addReaction')) {
          events.push(['eyes', subjectId])
          return { addReaction: { reaction: { content: 'EYES', user: { login: 'zixia[bot]' } } } }
        }
        if (query.includes('removeReaction')) return events.push(['remove', subjectId])
        if (id === 'DC_source') return { node: { id, discussion: { id: 'D_target' }, replyTo: { id: 'DC_parent' } } }
        events.push(['reply', input.discussionId, input.replyToId])
        const author = { __typename: 'Bot', login: step === failure ? 'zixia' : 'github-actions' }
        return { addDiscussionComment: { comment: { body: input.body, author } } }
      },
    }
    const run = (env) => runInNewContext('(async () => {\n' + step.with.script + '\n})()', {
      github, context, Buffer, core: { setOutput() {} }, process: { env },
    }, { importModuleDynamically: constants.USE_MAIN_CONTEXT_DEFAULT_LOADER })
    await run(step === notice ? { ...env, DISCUSSION_ROUTE: env.SOURCE_ROUTE } : env)
    if (step !== ack) await assert.rejects(run({ ...env, SOURCE_ROUTE: '', DISCUSSION_ROUTE: '' }), /Invalid failure target/)
  }
  const reply = ['reply', 'D_target', 'DC_parent']
  assert.deepEqual(events, [['eyes', 'DC_source'], reply, ['remove', 'DC_source'], reply])
})

const dreams = load(read('../../workflows/agentfs-dreaming.yml'))
const turn = load(read('../../workflows/silicon-agent.yml'))

test('one scheduled or confirmed run serializes complete turns and keeps failures visible', () => {
  const { roster, dream } = dreams.jobs
  assert.equal(dreams.concurrency, 'wechaty-memory-dream')
  assert.deepEqual(dreams.permissions, { contents: 'read' })
  const eligible = (event_name, confirm = false, run_attempt = '1') =>
    runInNewContext(roster.if, { github: { event_name, repository: 'wechaty/wechaty', ref: 'refs/heads/main',
      run_attempt }, inputs: { confirm } })
  assert.equal(eligible('schedule'), true)
  assert.equal(eligible('workflow_dispatch', true), true)
  assert.equal(eligible('workflow_dispatch'), false)
  assert.equal(eligible('schedule', false, '2'), false)
  assert.equal(eligible('pull_request', true), false)
  assert.equal(roster.steps[0].with.ref, '${{ github.event.repository.default_branch }}')
  assert.equal(roster.steps[0].with['persist-credentials'], false)
  assert.equal(roster.outputs.matrix, '${{ steps.agents.outputs.result }}')
  assert.deepEqual(dream.permissions, { contents: 'write', issues: 'write', discussions: 'write', 'pull-requests': 'write' })
  assert.equal(dream.needs, 'roster')
  assert.equal(dream.if, "github.run_attempt == '1'")
  assert.equal(dream.uses, './.github/workflows/silicon-agent.yml')
  assert.equal(dream.secrets, 'inherit')
  assert.deepEqual(dream.strategy, { 'max-parallel': 1, 'fail-fast': false,
    matrix: '${{ fromJSON(needs.roster.outputs.matrix) }}' })
})

/** Run the launcher's actual public registry lookup with the caller's input bindings. */
async function registeredInputs(step, inputs) {
  const env = Object.fromEntries(Object.entries<string>(step.env).map(([key, expr]) =>
    [key, runInNewContext(expr.slice(3, -2), { inputs })]))
  const out = {}
  await runInNewContext('(async () => {\n' + step.with.script + '\n})()', {
    process: { env }, core: { setOutput(key, value) { out[key] = value }, setFailed: assert.fail },
  }, { importModuleDynamically: constants.USE_MAIN_CONTEXT_DEFAULT_LOADER })
  return out
}

test('the launcher rejects an unknown native agent or a mismatched engine', async () => {
  const step = turn.jobs.managed.steps.find(s => s.id === 'app')
  for (const slug of ['unknown', 'wechaty', 'claude']) {
    await assert.rejects(registeredInputs(step, { slug, engine: 'muse' }), /Unknown Silicon/)
  }
})

test('the shipped matrix routes each registered identity to one launcher with its own credentials', async () => {
  const { roster, dream } = dreams.jobs
  const script = roster.steps.find(s => s.id === 'agents').with.script
  const result = await runInNewContext('(async () => {\n' + script + '\n})()', {}, {
    importModuleDynamically: constants.USE_MAIN_CONTEXT_DEFAULT_LOADER,
  })
  const entries = JSON.parse(JSON.stringify(result)).include
  assert.deepEqual(entries.map(a => a.slug).sort(), team.map(a => a.slug).sort())
  assert.deepEqual(Object.keys(dream.with).sort(), Object.keys(turn.on.workflow_call.inputs).sort())
  for (const matrix of entries) {
    const app = identity(team.find(a => a.slug === matrix.slug)!)
    const inputs = Object.fromEntries(Object.entries<string>(dream.with).map(([k, expr]) =>
      [k, typeof expr === 'string' ? runInNewContext(expr.slice(3, -2), { matrix }) : expr]))
    assert.equal(inputs.dreaming, true)
    const routes = Object.values<any>(turn.jobs).filter(job => runInNewContext(job.if, { inputs }))
    assert.equal(routes.length, 1, app.slug)
    const [job] = routes
    if (app.engine === 'codex') {
      assert.equal(job.uses, './.github/workflows/engine-codex.yml')
      assert.deepEqual(job.with, { slug: '${{ inputs.slug }}', dreaming: '${{ inputs.dreaming }}' })
      assert.deepEqual(job.permissions, { contents: 'read', issues: 'write', discussions: 'write', 'pull-requests': 'write' })
      assert.equal(inputs.slug, app.slug)
      assert.equal(job.secrets, 'inherit')
      continue
    }
    assert.equal(job.environment, 'silicon')
    assert.deepEqual(job.permissions ?? turn.permissions, { contents: app.engine === 'claude' ? 'write' : 'read' })
    const [checkout, lookup, launch] = job.steps
    assert.deepEqual(checkout.with, roster.steps[0].with)
    const outputs = await registeredInputs(lookup, inputs)
    const steps = { app: { outputs } }
    assert.equal(launch.uses, './.github/actions/silicon')
    // Compare secret names, never values. GitHub looks them up case-insensitively.
    const secrets = new Proxy({}, { get: (_, key) => String(key).toUpperCase() })
    const format = (template, arg) => template.replace('{0}', arg)
    const value = key => {
      const expr = launch.with[key]
      return expr ? runInNewContext(expr.slice(3, -2), { inputs, steps, secrets, format }) : ''
    }
    assert.equal(value('dreaming'), true)
    assert.equal(value('engine'), app.engine)
    assert.equal(value('agent-name'), app.name)
    assert.equal(value('mention'), app.mention)
    assert.equal(value('app-client-id'), app.client_id)
    assert.equal(value('app-private-key'), app.engine === 'claude' ? '' : 'APP_PRIVATE_KEY_' + app.slug.toUpperCase())
    assert.equal(value('antigravity-auth'), app.engine === 'antigravity' ? 'ANTIGRAVITY_AUTH_JSON' : '')
    assert.equal(value('muse-auth'), app.engine === 'muse' ? 'MUSE_AUTH_JSON' : '')
    assert.equal(value('claude-auth'), app.engine === 'claude' ? 'CLAUDE_CODE_OAUTH_TOKEN' : '')
  }
})

test('scheduled and confirmed dreams require the right engine, event, writer and repository', async () => {
  const file = dreams
  assert.deepEqual(Object.keys(file.on).sort(), ['schedule', 'workflow_dispatch'])
  assert.deepEqual(file.on.schedule, [{ cron: '17 * * * *' }])
  assert.equal(file.on.workflow_dispatch.inputs.confirm.default, false)
  assert.equal(codex.on.workflow_call.inputs.dreaming.default, false)
  const { admit, renew, execute, notify } = codex.jobs
  assert.match(admit.if, /github.event_name == 'schedule'/)
  assert.doesNotMatch(admit.if, /inputs\.slug/)
  assert.match(admit.if, /github.event.inputs.confirm == 'true'/)
  for (const job of [admit, renew, execute]) assert.match(job.if, /github.run_attempt == '1'/)
  assert.match(notify.if, /!inputs.dreaming/)
  assert.equal(execute.steps.find(s => s.id === 'silicon').with.dreaming, '${{ inputs.dreaming }}')
  const steps = action.runs.steps
  const step = id => steps.find(s => s.id === id)
  for (const auth of [admit.steps.find(s => s.id === 'context'), step('context')]) {
    assert.equal(auth.env.DREAMING, '${{ inputs.dreaming }}')
    const launch = async ({ eventName = 'workflow_dispatch', permission = 'write', confirm = 'true', attempt = '1',
      ref = 'refs/heads/main', slug = 'wechaty', engine = 'codex', owner = 'wechaty' } = {}) => {
      const output = {}
      const user = { login: 'writer', type: 'User' }
      const context = { eventName, ref, actor: user.login, repo: { owner, repo: 'wechaty' },
        payload: eventName === 'schedule' ? { schedule: file.on.schedule[0].cron } : { sender: user, inputs: { confirm } } }
      const github = { rest: { repos: { getCollaboratorPermissionLevel: () => ({ data: { permission } }) } } }
      const env = { ACTION_PATH: resolve('.github/actions/silicon'), ENGINE: engine, SLUG: slug, MENTION: '@' + slug,
        DREAMING: 'true', GITHUB_TRIGGERING_ACTOR: user.login, GITHUB_RUN_ATTEMPT: attempt }
      await runInNewContext('(async () => {\n' + auth.with.script + '\n})()', {
        github, context, core: { setOutput(key, value) { output[key] = value } }, process: { env },
      }, { importModuleDynamically: constants.USE_MAIN_CONTEXT_DEFAULT_LOADER })
      return output
    }
    for (const eventName of ['workflow_dispatch', 'schedule']) {
      for (const { slug, engine } of team) {
        if (auth !== step('context') && engine !== 'codex') continue
        const result = await launch({ eventName, slug, engine })
        assert.equal(result.authorized, 'true')
        assert.equal(result.mode, 'dream')
      }
      for (const invalid of [{ attempt: '2' }, { ref: 'refs/heads/other' }, { owner: 'fork' }]) {
        await assert.rejects(launch({ eventName, ...invalid }), /Invalid dream/)
      }
    }
    if (auth === step('context')) {
      await assert.rejects(launch({ slug: 'other' }), /Invalid dream/)
      await assert.rejects(launch({ slug: 'claude', engine: 'codex' }), /Invalid dream/)
      await assert.rejects(launch({ eventName: 'workflow_run' }), /Invalid dream/)
    }
    await assert.rejects(launch({ permission: 'read' }), /write permission/)
    await assert.rejects(launch({ confirm: 'false' }), /Invalid dream/)
    await assert.rejects(launch({ eventName: 'issue_comment' }), /Invalid dream/)
  }
  assert.doesNotMatch(JSON.stringify([file, turn, codex, action]), /upload-artifact|actions\/cache/)
  const memory = step('memory-token')
  assert.equal(memory.if, "steps.context.outputs.authorized == 'true' && steps.context.outputs.mode == 'dream' && inputs.engine != 'claude'")
  assert.equal(memory.with.repositories, '${{ github.event.repository.name }}')
  assert.equal(memory.with['permission-contents'], 'write')
  assert.ok(steps.indexOf(memory) < steps.indexOf(step('identity')))
  assert.equal(step('identity').env.SLUG, "${{ inputs.engine == 'claude' && 'claude' || steps.app-token.outputs.app-slug || steps.memory-token.outputs.app-slug }}")
  assert.equal(step('agent').env.AGENT_SLUG, '${{ steps.identity.outputs.slug }}')
  assert.equal(step('agent').env.AGENT_EMAIL, '${{ steps.identity.outputs.email }}')
  const token = step('agent').env.GH_TOKEN.slice(3, -2).replaceAll(/(app|memory|claude)-token/g, '$1')
  for (const { engine } of team) {
    for (const mode of ['dream', 'interaction']) {
      const expected = mode === 'dream' ? (engine === 'claude' ? 'job' : 'memory') : (engine === 'claude' ? 'claude' : 'app')
      const source = name => ({ outputs: { token: expected === name ? name : '' } })
      assert.equal(runInNewContext(token, { inputs: { engine }, github: { token: 'job' }, steps: {
        context: { outputs: { mode } }, app: source('app'), memory: source('memory'), claude: source('claude'),
      } }), expected)
    }
  }
  assert.match(steps.find(s => s.env?.FAILURE_STAGE).if, /steps.context.outputs.mode != 'dream'/)
  const lifecycle = ['agentfs', 'agent', 'agentfs-verify']
  assert.deepEqual(steps.map(s => s.id).filter(id => lifecycle.includes(id)), lifecycle)
})

test('admission queues by capability and publishes the canonical target before waiting', async () => {
  const admission = load(read('../../workflows/silicon-admit.yml'))
  const { admit } = admission.jobs
  assert.equal(admit.concurrency, undefined)
  // D1 (Huanᶜ): a run may only replace a run that does the same work, so the queue follows the mode.
  const queue = admit.outputs.queue.trim().replace(/^\$\{\{|\}\}$/g, '').replace(/\.(?=[a-z_])/g, '?.')
  const classify = (event_name, mode, outputs = {}, type = 'User', event = '') => runInNewContext(queue,
    { github: { event_name, event: { sender: { type }, workflow_run: { event } } }, steps: { context: { outputs: { mode, ...outputs } } } })
  assert.equal(classify('workflow_run', 'review', {}, 'User', 'pull_request_target'), 'automatic')
  assert.equal(classify('workflow_dispatch', 'interaction'), 'manual')
  assert.equal(classify('workflow_dispatch', 'review'), 'manual')
  for (const event_name of ['pull_request', 'pull_request_target']) assert.equal(classify(event_name, 'review'), 'automatic', event_name)
  for (const event_name of ['issue_comment', 'pull_request_review', 'pull_request_review_comment', 'discussion_comment', 'workflow_run']) {
    // RFC 3579 rev. 8.9: agents ask like humans, so humans and agents share each mode's queue.
    for (const mode of ['interaction', 'review']) {
      for (const type of ['User', 'Bot']) assert.equal(classify(event_name, mode, {}, type), mode, event_name + ' ' + mode)
    }
  }
  for (const owned of [{ owned_issue: 'true' }, { owned_discussion: 'true' }]) {
    for (const mode of ['interaction', 'review']) assert.equal(classify('issue_comment', mode, owned), 'continuation')
  }
  const { script } = admit.steps.find(step => step.id === 'context').with
  const human = { login: 'writer', id: 7, type: 'User' }
  const peer = { login: 'huan[bot]', id: 360579530, type: 'Bot' }
  const owner = { id: 101, name: 'silicon:zixia' }
  const admitComment = async (sender, body) => {
    const output = {}
    const issue = { number: 42, id: 9, state: 'open', html_url: 'target', pull_request: {}, labels: [owner] }
    const context = { eventName: 'issue_comment', actor: sender.login, runId: 1, repo: { owner: 'org', repo: 'repo' },
      payload: { action: 'created', sender, issue, comment: { id: 5, user: sender, body, html_url: 'request' } } }
    const github = { rest: {
      repos: { getCollaboratorPermissionLevel: () => ({ data: { permission: 'write' } }) },
      issues: { get: () => ({ data: issue }) },
      pulls: { get: () => ({ data: { number: 42, state: 'open', html_url: 'target', user: human,
        head: { sha: 'head', repo: { full_name: 'org/repo' } }, base: { sha: 'base', repo: { full_name: 'org/repo' } } } }) },
    } }
    await runInNewContext('(async () => {\n' + script + '\n})()', {
      github, context, core: { notice() {}, setOutput(key, value) { output[key] = value } },
      fetch: () => { throw new Error('a valid admission posts no feedback') },
      process: { env: { SLUG: 'zixia', GITHUB_TRIGGERING_ACTOR: sender.login, GITHUB_RUN_ATTEMPT: '1', WORKFLOW_TOKEN: 'workflow' } },
    }, { importModuleDynamically: constants.USE_MAIN_CONTEXT_DEFAULT_LOADER })
    return { ...output, queue: classify('issue_comment', output.mode, output, sender.type) }
  }
  // A human's request (B) and a peer's request (C) on one same-repository PR do the same work (rev. 8.9).
  const b = await admitComment(human, '@zixia please fix the typo')
  const c = await admitComment(peer, '@zixia please fix this PR')
  assert.equal(b.authorized, 'true', JSON.stringify(b)); assert.equal(c.authorized, 'true', JSON.stringify(c))
  assert.equal(b.number, '42'); assert.equal(c.number, '42')
  assert.equal(b.queue, 'interaction')
  assert.equal(c.queue, 'interaction', 'a teammate asks with the same mode as a human, so either may replace the other')
  const fork = classify('issue_comment', 'review')
  assert.equal(fork, 'review', 'a fork review never replaces a waiting engineering request')
  // A requested review answers a request, even on a draft; an automatic review covers a ready PR's live head.
  assert.notEqual(classify('pull_request', 'review'), fork, 'a push never replaces a requested review, nor a reference a push review')
  assert.notEqual(classify('pull_request_target', 'review'), classify('issue_comment', 'review'), 'a fork update never replaces an explicit fork review request')
  // An owner wake-up needs live ownership and an open, ready target; an explicit request does not.
  const wake = await admitComment(human, 'thanks, looks good')
  assert.equal(wake.authorized, 'true', JSON.stringify(wake)); assert.equal(wake.owned_issue, 'true')
  assert.equal(wake.queue, 'continuation', 'an owner wake-up never replaces an explicit request')
  assert.notEqual(wake.queue, b.queue); assert.notEqual(wake.queue, c.queue)
  // D9: each agent's admission spends its own App budget; Claude falls back to the workflow token.
  assert.deepEqual(admit.environment, { name: 'silicon', deployment: false })
  const token = admit.steps.find(step => step.id === 'token')
  assert.equal(token.uses, 'actions/create-github-app-token@v3')
  assert.equal(token['with']['private-key'], "${{ secrets[format('APP_PRIVATE_KEY_{0}', inputs.slug)] }}")
  assert.equal(token['continue-on-error'], undefined, 'a managed mint failure fails visibly instead of spending the shared budget')
  assert.equal(token.if, "steps.app.outputs.client != '' && github.actor != 'dependabot[bot]'")
  for (const scope of ['contents', 'discussions', 'issues', 'pull-requests']) assert.equal(token['with']['permission-' + scope], 'read')
  assert.equal(admit.steps.find(step => step.id === 'context').env.WORKFLOW_TOKEN, '${{ github.token }}')
  assert.equal(admit.steps.find(step => step.id === 'context').with['github-token'], '${{ steps.token.outputs.token || github.token }}')
  const lookup = admit.steps.find(step => step.id === 'app').with.script
  for (const app of team.map(identity)) {
    const output = {}
    await runInNewContext('(async () => {\n' + lookup + '\n})()', { core: { setOutput(key, value) { output[key] = value } }, process: { env: { SLUG: app.slug } } },
      { importModuleDynamically: constants.USE_MAIN_CONTEXT_DEFAULT_LOADER })
    assert.equal(output.client, app.engine === 'claude' ? undefined : app.client_id, app.slug)
  }
  assert.equal(admit.steps.find(step => step.id === 'context').with.script, script)
  const user = { login: 'writer', type: 'User' }
  for (const app of team.map(identity)) {
    const output = {}
    const context = { eventName: 'issue_comment', actor: user.login, runId: 1, repo: { owner: 'org', repo: 'repo' },
      payload: { sender: user, issue: { number: 7, state: 'open', pull_request: {} },
        comment: { user, body: app.mention + ' please check', html_url: 'request' } } }
    const github = { rest: {
      repos: { getCollaboratorPermissionLevel: () => ({ data: { permission: 'write' } }) },
      issues: { get: () => ({ data: { number: 7, state: 'open', html_url: 'target', pull_request: {} } }) },
      pulls: { get: () => ({ data: { number: 7, state: 'open', html_url: 'target', user,
        head: { sha: 'head', repo: { full_name: 'org/repo' } }, base: { sha: 'base' } } }) },
    } }
    await runInNewContext('(async () => {\n' + script + '\n})()', {
      github, context, core: { notice() {}, setOutput(key, value) { output[key] = value } },
      fetch: () => { throw new Error('a valid admission posts no feedback') },
      process: { env: { SLUG: app.slug, GITHUB_TRIGGERING_ACTOR: user.login, GITHUB_RUN_ATTEMPT: '1', WORKFLOW_TOKEN: 'workflow' } },
    }, { importModuleDynamically: constants.USE_MAIN_CONTEXT_DEFAULT_LOADER })
    assert.equal(output.authorized, 'true', app.slug)
    assert.equal(output.number, '7', app.slug)
  }
})

test('admission rejection feedback posts with the workflow token through the only available bindings', async () => {
  const { admit } = load(read('../../workflows/silicon-admit.yml')).jobs
  const script = admit.steps.find(step => step.id === 'context').with.script
  const user = { login: 'writer', type: 'User' }
  const context = { eventName: 'issue_comment', actor: user.login, runId: 1, repo: { owner: 'org', repo: 'repo' },
    payload: { sender: user, issue: { number: 7, state: 'open', pull_request: {} }, comment: { user, body: '@zixia please check', html_url: 'request' } } }
  const appComments = []
  const github = { rest: {
    repos: { getCollaboratorPermissionLevel: () => ({ data: { permission: 'write' } }) },
    issues: { get: () => ({ data: { number: 7, state: 'open', html_url: 'target', pull_request: {} } }), createComment: c => appComments.push(c) },
    pulls: { get: () => ({ data: { number: 7, state: 'open', html_url: 'target', user, head: { sha: 'head', repo: null }, base: { sha: 'base' } } }) },
  } }
  const requests = []
  const fetch = async (url, init) => { requests.push({ url, init }); return { ok: true, status: 201 } }
  // Only github-script v8's real bindings: no getOctokit.
  await assert.rejects(runInNewContext('(async () => {\n' + script + '\n})()', {
    github, context, core: { notice() {}, warning() {}, setOutput() {} }, fetch,
    process: { env: { SLUG: 'zixia', GITHUB_TRIGGERING_ACTOR: user.login, GITHUB_RUN_ATTEMPT: '1',
      WORKFLOW_TOKEN: 'workflow-token', GITHUB_API_URL: 'https://api.github.com' } },
  }, { importModuleDynamically: constants.USE_MAIN_CONTEXT_DEFAULT_LOADER }), /head repository/)
  assert.deepEqual(appComments, [], 'the App token never posts feedback')
  assert.equal(requests.length, 1)
  assert.equal(requests[0].url, 'https://api.github.com/repos/org/repo/issues/7/comments')
  assert.equal(requests[0].init.headers.authorization, 'Bearer workflow-token')
  assert.equal(requests[0].init.method, 'POST')
  assert.equal(requests[0].init.headers['content-type'], 'application/json')
  assert.match(JSON.parse(requests[0].init.body).body, /could not start/)
})

/** RFC 3579 D1 (Huanᶜ, rev. 8.5): a waiting run may only be replaced by a run that does the same work under
 * the same conditions. Admit every pair of explicit requests, change the target while they wait, then
 * re-authorize: two requests may share a queue only if the change invalidates both or neither. */
test('explicit requests share a queue only when every state change invalidates both or neither', async () => {
  const { admit } = load(read('../../workflows/silicon-admit.yml')).jobs
  const queue = admit.outputs.queue.trim().replace(/^\$\{\{|\}\}$/g, '').replace(/\.(?=[a-z_])/g, '?.')
  const format = (template, ...args) => template.replace(/\{(\d+)\}/g, (_, i) => args[i])
  const { script } = admit.steps.find(step => step.id === 'context').with
  const senders = [{ login: 'alice', id: 7, type: 'User' }, { login: 'bob', id: 8, type: 'User' },
    { login: 'huan[bot]', id: 360579530, type: 'Bot' }, { login: 'wechaty[bot]', id: 59394408, type: 'Bot' }]
  const admitOn = async (target, sender) => {
    const output = {}
    const pr = target.kind !== 'issue' && { number: 42, state: target.state, draft: target.draft, html_url: 'target', user: senders[0],
      head: { sha: 'head', repo: { full_name: target.kind === 'fork' ? 'fork/repo' : 'org/repo' } }, base: { sha: 'base', repo: { full_name: 'org/repo' } } }
    const issue = { number: 42, id: 9, state: target.state, locked: false, html_url: 'target', labels: [], ...(pr && { pull_request: {} }) }
    const context = { eventName: 'issue_comment', actor: sender.login, runId: 1, repo: { owner: 'org', repo: 'repo' },
      payload: { action: 'created', sender, issue: { ...issue, state: 'open' }, comment: { id: 5, user: sender, body: '@zixia please help', html_url: 'request' } } }
    const github = { rest: {
      repos: { getCollaboratorPermissionLevel: () => ({ data: { permission: 'write' } }), get: () => ({ data: { default_branch: 'main' } }),
        getBranch: () => ({ data: { commit: { sha: 'main' } } }) },
      issues: { get: () => ({ data: issue }), createComment() {} },
      pulls: { get: () => ({ data: pr }) },
    } }
    await runInNewContext('(async () => {\n' + script + '\n})()', {
      github, context, core: { notice() {}, warning() {}, setOutput(key, value) { output[key] = value } },
      fetch: async () => ({ ok: true, status: 201 }),
      process: { env: { SLUG: 'zixia', GITHUB_TRIGGERING_ACTOR: sender.login, GITHUB_RUN_ATTEMPT: '1',
        WORKFLOW_TOKEN: 'workflow', GITHUB_API_URL: 'https://api.github.com' } },
    }, { importModuleDynamically: constants.USE_MAIN_CONTEXT_DEFAULT_LOADER }).catch(error => { output.error = String(error) })
    return output
  }
  for (const kind of ['issue', 'pr', 'fork']) {
    const changes = kind === 'issue' ? [{ state: 'closed' }] : [{ state: 'closed' }, { draft: true }]
    const keyed = []
    for (const sender of senders) {
      const admitted = await admitOn({ kind, state: 'open', draft: false }, sender)
      assert.equal(admitted.authorized, 'true', kind + ' ' + sender.login + ' ' + JSON.stringify(admitted))
      const key = runInNewContext(queue, { format, github: { event_name: 'issue_comment', event: { sender } }, steps: { context: { outputs: admitted } } })
      const valid = []
      for (const change of changes) valid.push((await admitOn({ kind, state: 'open', draft: false, ...change }, sender)).authorized === 'true')
      keyed.push({ sender: sender.login, key, valid })
    }
    for (const a of keyed) for (const b of keyed) {
      if (a.key === b.key) assert.deepEqual(a.valid, b.valid, `${kind}: ${a.sender} and ${b.sender} share ${a.key} but a change invalidates only one`)
    }
    // RFC 3579 rev. 8.9: humans and teammates ask under the same rules, so one mode shares one queue.
    assert.equal(new Set(keyed.map(entry => entry.key)).size, 1, kind)
  }
})


test('registration accepts one new App and rejects ambiguous or unsupported identities', () => {
  const source = read('../../agents/registry.yml')
  const extra = 'example: {id: 1, bot_id: 2, name: Example, client_id: test, role: Specialist, engine: codex}\n'
  assert.equal(readRegistry(source + extra).at(-1)?.slug, 'example')
  for (const invalid of [extra + extra, '---\n' + extra + extra,
    extra.replace('{id: 1', '{"<<": {id: 3}, id: 1'),
    extra.replace('{id: 1', '{&key id: 1, *key: 3'),
    extra.replace('{id: 1', '!custom {id: 1, id: 3'), extra.replace('id: 1', 'id: 1, id: 3'),
    extra.replace('id: 1', 'id: ' + team[0].id), extra.replace('codex', 'unknown')]) {
    assert.throws(() => readRegistry(source + invalid))
  }
})
