/** Check the shipped workflow, composite defaults and team table against the offline registry. */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { constants, runInNewContext } from 'node:vm'
import { test } from 'node:test'
import { load } from 'js-yaml'
import { identity, registry, resolveAgent, verifyMetadata } from '../../agents/registry.ts'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const action = load(read('action.yml'))
const codex = load(read('../../workflows/silicon-codex.yml'))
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
    const shared = app.engine === 'codex'
    const job = shared ? codex.jobs.execute : Object.values<any>(workflow.jobs).find(job =>
      job.steps.some(step => step.uses === './.github/actions/silicon'))
    const gate = shared ? workflow.jobs[app.slug] : job
    const inputs = job.steps.find(step => step.uses === './.github/actions/silicon').with
    const value = key => inputs[key] ?? action.inputs[key].default
    const queue = workflow.concurrency ?? job.concurrency
    assert.ok(queue.group.startsWith('silicon-' + app.slug + '-'))
    assert.match(queue.group, /github.event.issue.number.*github.event.pull_request.number.*inputs.number/)
    assert.match(queue.queue, /'pull_request' && 'single' .* 'max'/)
    assert.equal(queue['cancel-in-progress'], false)
    assert.equal(value('engine'), app.engine)
    if (shared) {
      assert.equal(gate.uses, './.github/workflows/silicon-codex.yml')
      assert.deepEqual(gate.with, { slug: app.slug })
      assert.equal(gate.secrets, 'inherit')
      assert.equal(workflow.permissions['pull-requests'], 'write')
      assert.equal(workflow.permissions.issues, 'write')
      assert.equal(value('agent-name'), '${{ needs.admit.outputs.name }}')
      assert.equal(value('mention'), "${{ format('@{0}', inputs.slug) }}")
      assert.equal(value('app-client-id'), '${{ needs.admit.outputs.client }}')
    } else {
      assert.equal(value('agent-name'), app.name)
      assert.equal(value('mention'), app.mention)
      assert.equal(value('app-client-id'), app.client_id)
    }
    for (const source of ['comment', 'review', 'issue']) {
      assert.ok(gate.if.includes("contains(github.event." + source + ".body, '" + app.mention + "')"))
    }
    assert.deepEqual(workflow.on.discussion.types, ['created', 'reopened'])
    assert.ok(gate.if.includes("github.event_name == 'discussion' && github.event.action == 'reopened' && github.event.sender.login != '" + app.bot + "'"))
    assert.deepEqual(workflow.on.discussion_comment.types, ['created'])
    assert.ok(gate.if.includes("github.event_name == 'discussion_comment'"))
    assert.ok(gate.if.includes("contains(github.event.discussion.body, '" + app.mention + "')"))
    assert.ok(queue.group.includes('github.event.discussion.number'))
    assert.equal(workflow.permissions.discussions, shared ? 'write' : 'read')
    assert.deepEqual(workflow.on.issues.types, ['opened', 'reopened'])
    assert.deepEqual(workflow.on.issue_comment.types, ['created'])
    const ownership = "contains(github.event.issue.labels.*.name, 'silicon:" + app.slug + "')"
    const condition = gate.if.replace(/\s+/g, ' ')
    assert.ok(condition.includes("github.event_name == 'issue_comment' || (github.event_name == 'issues' && github.event.action == 'reopened')"))
    assert.ok(condition.includes("!github.event.issue.pull_request && github.event.sender.login != '" + app.bot + "' && " + ownership))
    assert.ok(condition.includes("github.event.action == 'opened' && contains(github.event.issue.body"))
    assert.ok(!condition.includes('github.event.issue.state'))
    if (shared) assert.ok(queue.group.includes(ownership))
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

test('only the matching owner can resume a fork in its requested queue', () => {
  assert.equal(load(read('../../workflows/claude.yml')).on.pull_request_target, undefined)
  for (const { slug } of registry) {
    const workflow = load(read('../../workflows/' + slug + '.yml'))
    assert.deepEqual(workflow.on.pull_request_target.types, ['synchronize', 'ready_for_review'])
    const job = Object.values<any>(workflow.jobs).find(job => job.if?.includes('github.event.issue.body'))
    const gate = job.if.replace(/\s+/g, ' ')
    assert.match(gate, /github.event_name == 'pull_request_target' && github.event.pull_request.head.repo.full_name != github.repository && !github.event.pull_request.draft && contains/)
    assert.ok(gate.includes("contains(github.event.pull_request.labels.*.name, 'silicon:" + slug + "')"))
    const queue = workflow.concurrency ?? job.concurrency
    assert.ok(queue.group.includes('github.event.pull_request.number'))
    assert.equal(queue['cancel-in-progress'], false)
    assert.ok(gate.includes("github.event_name != 'pull_request_target'"))
    if (workflow.concurrency) assert.ok(queue.group.includes("github.event_name == 'pull_request_target'"))
    assert.ok(queue.group.includes("github.event_name == 'pull_request' && 'auto' || 'requested'"))
  }
  assert.ok(action.runs.steps.find(step => step.id === 'ack').if.includes("github.event_name == 'pull_request_target'"))
  for (const job of [codex.jobs.admit, codex.jobs.renew, codex.jobs.execute]) {
    const checkouts = job.steps.filter(step => step.uses?.startsWith('actions/checkout@'))
    assert.equal(checkouts.length, 1)
    assert.equal(checkouts[0].with.ref, '${{ github.event.repository.default_branch }}')
    assert.equal(checkouts[0].with['persist-credentials'], false)
  }
})

test('local callers admit peer conversation comments and exclude automatic fork reviews', () => {
  const peers = [...registry.map(app => app.slug), 'claude']
  for (const slug of peers) {
    const { jobs } = load(read('../../workflows/' + slug + '.yml'))
    const gate = Object.values<any>(jobs).find(job => job.if?.includes('github.event.issue.body'))
    // The issue-only guard belongs to implicit continuation. Explicit peer comments also work on PRs.
    assert.match(gate.if, /github\.event_name == 'issue_comment' &&\s+contains\(fromJSON\(/)
    assert.ok((jobs.review ?? gate).if.includes('github.event.pull_request.head.repo.full_name == github.repository'))
    if (slug === 'claude') {
      const checkout = gate.steps.find(step => step.name === 'Checkout repository')
      assert.ok(checkout.if.includes("steps.context.outputs.mode == 'interaction'"))
      const claude = gate.steps.find(step => step.id === 'claude')
      assert.ok(claude.if.includes("steps.context.outputs.authorized == 'true'"))
      assert.equal(claude.with.allow_fork_prs, "${{ github.event_name == 'issue_comment' && steps.context.outputs.mode == 'review' }}")
      assert.ok(claude.with.prompt.includes('Mode: ${{ steps.context.outputs.mode }}'))
      assert.ok(gate.if.includes("contains(github.event.issue.labels.*.name, 'silicon:claude')"))
    }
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
      payload: { sender: user, issue: { number: 42 }, comment: { body, user, html_url: 'request' } } }
    const github = { rest: {
      issues: { get: () => ({ data: { html_url: 'target' } }) },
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
  for (const file of ['claude', 'huan', 'shipfail', 'silicon-codex']) {
    const workflow = load(read('../../workflows/' + file + '.yml'))
    for (const [name, job] of Object.entries<any>(workflow.jobs)) {
      assert.equal(job.environment, 'silicon')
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
test('Claude and Codex workflow changes select Silicon tests while docs alone do not', { skip: process.platform === 'win32' }, () => {
  const scope = load(read('../../workflows/tests.yaml')).jobs.changes.steps.find(step => step.id === 'scope')
  const script = `
    gh() { echo "$CHANGED_PATH"; }
    export GITHUB_OUTPUT="$(mktemp)"
    trap 'rm -f "$GITHUB_OUTPUT"' EXIT
    ${scope.run}
    cat "$GITHUB_OUTPUT"
  `
  for (const [path, silicon] of [['.github/workflows/claude.yml', 'true'], ['.github/workflows/zixia.yml', 'true'], ['.github/workflows/silicon-codex.yml', 'true'], ['.github/workflows/wechaty-memory.yml', 'true'], ['.github/workflows/claude-discussion.yml', 'true'], ['docs/silicon.md', 'false']]) {
    const result = execFileSync('bash', ['-c', script], { encoding: 'utf8', env: {
      PATH: process.env.PATH, EVENT_NAME: 'pull_request', GITHUB_REPOSITORY: 'owner/repo', PR_NUMBER: '1', CHANGED_PATH: path,
    } })
    assert.equal(result, 'full=false\nsilicon=' + silicon + '\n')
  }
})

test('Claude receives Discussion source IDs only through the unprivileged relay', () => {
  const relay = load(read('../../workflows/claude-discussion.yml'))
  const provider = load(read('../../workflows/claude.yml'))
  assert.deepEqual(relay.on, { discussion: { types: ['created'] }, discussion_comment: { types: ['created'] } })
  assert.deepEqual(relay.permissions, {})
  assert.equal(relay['run-name'], '${{ github.event.comment.node_id || github.event.discussion.node_id }}')
  const [job] = Object.values<any>(relay.jobs)
  assert.equal(job.permissions, undefined)
  assert.equal(job.environment, undefined)
  assert.match(job.if, /github.run_attempt == '1' && github.event.sender.login != 'claude\[bot\]'/)
  assert.match(job.if, /github.event_name == 'discussion_comment' \|\| contains\(github.event.discussion.body, '@claude'\)/)
  assert.equal(provider.on.discussion, undefined)
  assert.equal(provider.on.discussion_comment, undefined)
  assert.deepEqual(provider.on.workflow_run, { workflows: [relay.name], types: ['completed'] })
  const { steps, if: gate } = provider.jobs.claude
  assert.match(gate, /github.event.workflow_run.conclusion == 'success' &&\s+github.event.workflow_run.path == '\.github\/workflows\/claude-discussion.yml'/)
  assert.match(steps.find(step => step.env?.DISCUSSION_SUBJECT).if, /owned_discussion != 'true'/)
  assert.equal(steps.find(step => step.env?.DISCUSSION_ROUTE).env.DISCUSSION_ROUTE, '${{ steps.context.outputs.discussion_route }}')
})

test('Claude acknowledgment requests workflow validation access only in the explicit Discussion payload', { skip: process.platform === 'win32' }, () => {
  // Capture the real shell arguments before any HTTP request. Stop at the exchange.
  const script = `
    exec 3>&1
    jq() { echo dummy; }
    curl() {
      if [[ "$*" == *github-app-token-exchange* ]]; then
        printf '%s\\n' "$@" >&3
        return 1
      fi
    }
    ${read('../../scripts/claude-review-eyes.sh')}
  `
  for (const subject of ['', 'DC_test']) {
    const args = execFileSync('bash', ['-c', script], { encoding: 'utf8', env: {
      GITHUB_REPOSITORY: 'owner/repo', GITHUB_EVENT_NAME: 'workflow_dispatch',
      ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'dummy', ACTIONS_ID_TOKEN_REQUEST_URL: 'dummy',
      DISCUSSION_SUBJECT: subject, REACTION_ROUTE: subject ? '' : '/issues/1/reactions',
    } }).split('\n')
    assert.ok(args.includes('https://api.anthropic.com/api/github/github-app-token-exchange'))
    assert.equal(args.includes('-d'), Boolean(subject))
    if (subject) assert.deepEqual(JSON.parse(args[args.indexOf('-d') + 1]), {
      permissions: { contents: 'read', discussions: 'write' },
    })
  }
})

test('Claude routes reviews and interactions through one authorized launch', () => {
  const jobs = load(read('../../workflows/claude.yml')).jobs
  const launches = Object.values<any>(jobs).flatMap(job => job.steps.filter(step => step.id === 'claude'))
  assert.equal(launches.length, 1)
  const { steps } = jobs.claude
  const auth = steps.find(step => step.id === 'context')
  assert.ok(auth.with.script.includes('await authorize('))
  assert.equal(auth.env.MENTION, '@claude')
  for (const key of ['number', 'mode', 'task']) {
    assert.equal(auth.env['INPUT_' + key.toUpperCase()], '${{ github.event.inputs.' + key + ' }}')
  }
  // The native provider must accept every local App, inbound peer and automatic review bot.
  assert.deepEqual(launches[0].with.allowed_bots.split(',').sort(), [
    ...registry.map(app => identity(app).bot), 'cursor[bot]', 'chatgpt-codex-connector[bot]',
    'Copilot', 'copilot-swe-agent[bot]',
  ].sort())
  assert.ok(steps.indexOf(auth) < steps.indexOf(launches[0]))
  assert.ok(jobs.claude.if.includes("github.event_name == 'pull_request'"))
  assert.ok(jobs.claude.if.includes("github.event_name == 'workflow_dispatch'"))
  assert.ok(!jobs.claude.if.includes('github.event.issue.state'))
  for (const step of launches) {
    assert.ok(step.with.claude_args.includes('--append-system-prompt-file "${{ env.AGENTFS_POLICY_FILE }}"'))
  }
})

/** Execute the shipped github-script admission step with GitHub REST at the boundary. */
for (const app of registry.map(identity)) {
  test(app.slug + ' connects dispatch and automatic reviews to the authorized engineering token', async () => {
    const workflow = load(read('../../workflows/' + app.workflow))
    const [gate] = Object.values<any>(workflow.jobs)
    const shared = app.engine === 'codex'
    const job = shared ? codex.jobs.execute : gate
    const launch = job.steps.find(step => step.uses === './.github/actions/silicon')
    const permissions = job.permissions ?? workflow.permissions
    assert.equal(job.environment, 'silicon')
    assert.equal(job['timeout-minutes'], 50)
    assert.deepEqual(permissions, { contents: 'read', discussions: 'read', issues: 'write', 'pull-requests': 'write' })
    assert.equal(launch.with['app-private-key'], shared
      ? '${{ secrets[needs.admit.outputs.key] }}'
      : '${{ secrets.APP_PRIVATE_KEY_' + app.slug.toUpperCase() + ' }}')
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
    for (const input of ['number', 'mode', 'task']) {
      assert.equal(auth.env['INPUT_' + input.toUpperCase()], '${{ github.event.inputs.' + input + ' }}')
    }
    for (const id of ['app-token', 'identity', 'agentfs', 'installations', 'agent']) {
      const step = steps.find(step => step.id === id)
      assert.ok(steps.indexOf(step) > steps.indexOf(auth))
      const credential = ['app-token', 'installations'].includes(id)
      assert.equal(step.if, "steps.context.outputs.authorized == 'true'" +
        (credential ? " && steps.context.outputs.mode != 'dream'" : ''))
    }
    const agent = steps.find(step => step.id === 'agent')
    assert.equal(agent.env.GITHUB_PERSONAL_ACCESS_TOKEN, '${{ steps.app-token.outputs.token }}')

    const user = { login: 'writer', type: 'User' }
    const pr = { number: 42, state: 'open', user, html_url: 'target', head: { repo: { full_name: 'org/repo' }, sha: 'head' }, base: { sha: 'base' } }
    for (const eventName of ['workflow_dispatch', 'pull_request']) {
      for (const permission of ['write', 'read']) {
        const output = {}
        const context = { eventName, actor: user.login, repo: { owner: 'org', repo: 'repo' },
          payload: { sender: user, ...(eventName === 'pull_request' ? { pull_request: pr } : {}) } }
        const github = { rest: {
          repos: { getCollaboratorPermissionLevel: () => ({ data: { permission } }) },
          issues: { get: () => ({ data: { pull_request: {} } }) },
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

test('Claude automatic rerun checks out the live comparison and leaves requested fork reviews on trusted code', async () => {
  const { steps } = load(read('../../workflows/claude.yml')).jobs.claude
  const auth = steps.find(step => step.id === 'context')
  const checkout = steps.find(step => step.name === 'Checkout repository')
  assert.equal(checkout.if, "steps.context.outputs.authorized == 'true' && (github.event_name == 'pull_request' || (github.event_name != 'workflow_dispatch' && steps.context.outputs.mode == 'interaction'))")
  assert.equal(checkout.with.ref, '${{ steps.context.outputs.sha }}')
  const user = { login: 'writer', type: 'User' }
  const pr = { number: 42, state: 'open', user, head: { repo: { full_name: 'org/repo' }, sha: 'A' }, base: { sha: 'base' } }
  const context = { eventName: 'pull_request', actor: user.login, repo: { owner: 'org', repo: 'repo' },
    payload: { sender: user, pull_request: pr } }
  const github = { rest: {
    repos: { getCollaboratorPermissionLevel: () => ({ data: { permission: 'write' } }) },
    pulls: { get: () => ({ data: { ...pr, head: { ...pr.head, sha: 'B' } } }) },
  } }
  const output = {}
  const env = { MENTION: auth.env.MENTION, GITHUB_WORKSPACE: resolve('.'), GITHUB_TRIGGERING_ACTOR: user.login, GITHUB_RUN_ATTEMPT: '2' }
  await runInNewContext('(async () => {\n' + auth.with.script + '\n})()', {
    github, context, core: { setOutput(key, value) { output[key] = value } }, process: { env },
  }, { importModuleDynamically: constants.USE_MAIN_CONTEXT_DEFAULT_LOADER })
  assert.equal(output.authorized, 'true')
  assert.equal(output.mode, 'review')
  assert.equal(output.sha, 'B')
  assert.ok(steps.find(step => step.id === 'claude').with.prompt.includes('Original HEAD: ' + checkout.with.ref))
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
  const claude = load(read('../../workflows/claude.yml')).jobs.claude.steps
  const report = claude.find(step => step.env?.FAILURE_STAGE)
  assert.match(claude.find(step => step.id === 'claude').with.prompt, /reply_to && format\('Discussion replyToId/)
  const failure = action.runs.steps.find(step => step.env?.FAILURE_STAGE)
  assert.equal(report.env.TARGET_URL, '${{ steps.context.outputs.target_url }}')
  assert.equal(report.env.DISCUSSION_ROUTE, ack.env.DISCUSSION_ROUTE)
  const notice = codex.jobs.notify.steps.find(step => step.id === 'notice')
  assert.match(ack.if, /owned_discussion != 'true' && \(steps.context.outputs.discussion_route/)
  assert.equal(ack.env.DISCUSSION_ROUTE, '${{ steps.context.outputs.discussion_route }}')
  assert.equal(failure.env.DISCUSSION_ROUTE, ack.env.DISCUSSION_ROUTE)
  assert.equal(codex.jobs.admit.outputs.discussion_route, ack.env.DISCUSSION_ROUTE)
  assert.equal(notice.env.DISCUSSION_ROUTE, '${{ needs.admit.outputs.discussion_route }}')
  const context = { eventName: 'workflow_dispatch', repo: { owner: 'org', repo: 'repo' },
    runId: 1, payload: { repository: { default_branch: 'main' } } }
  const env = { ACTION_PATH: resolve('.github/actions/silicon'), APP_SLUG: 'zixia', AGENT_NAME: 'Zixia',
    GITHUB_REPOSITORY: 'org/repo', GITHUB_RUN_ATTEMPT: '1', FAILURE_STAGE: 'execution', EYES: 'DC_source',
    TARGET_URL: 'https://github.com/org/repo/discussions/42',
    DISCUSSION_ROUTE: JSON.stringify({ eventName: 'discussion_comment', payload: {
      discussion: { number: 42, node_id: 'D_target' }, comment: { node_id: 'DC_source' },
    } }) }
  const events = []
  for (const step of [ack, failure, notice, report]) {
    const github = {
      rest: { repos: { getContent: ({ path }) => ({ data: { type: 'file', encoding: 'base64',
        content: readFileSync(path, 'base64') } }) } },
      graphql(query, { subjectId, id, input }) {
        if (query.includes('addReaction')) {
          events.push(['eyes', subjectId])
          return { addReaction: { reaction: { content: 'EYES' } } }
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
    await run(env)
    if (step !== ack) await assert.rejects(run({ ...env, DISCUSSION_ROUTE: '' }), /Invalid failure target/)
  }
  const reply = ['reply', 'D_target', 'DC_parent']
  assert.deepEqual(events, [['eyes', 'DC_source'], reply, ['remove', 'DC_source'], reply, reply])
})

test('daily and confirmed manual dreams share the Silicon launch without engineering credentials', async () => {
  const file = load(read('../../workflows/wechaty-memory.yml'))
  assert.deepEqual(Object.keys(file.on).sort(), ['schedule', 'workflow_dispatch'])
  assert.deepEqual(file.on.schedule, [{ cron: '0 3 * * *', timezone: 'America/Los_Angeles' }])
  assert.equal(file.on.workflow_dispatch.inputs.confirm.default, false)
  assert.deepEqual(file.jobs.dream.with, { slug: 'wechaty', dreaming: true })
  assert.match(file.jobs.dream.if, /inputs.confirm/)
  assert.equal(codex.on.workflow_call.inputs.dreaming.default, false)
  const { admit, renew, execute, notify } = codex.jobs
  for (const job of [file.jobs.dream, admit]) assert.match(job.if, /github.event_name == 'schedule'/)
  assert.match(admit.if, /inputs.slug == 'wechaty'/)
  assert.match(admit.if, /github.event.inputs.confirm == 'true'/)
  for (const job of [admit, renew, execute]) assert.match(job.if, /github.run_attempt == '1'/)
  assert.match(notify.if, /!inputs.dreaming/)
  assert.equal(execute.steps.find(s => s.id === 'silicon').with.dreaming, '${{ inputs.dreaming }}')
  const steps = action.runs.steps
  const step = id => steps.find(s => s.id === id)
  for (const auth of [admit.steps.find(s => s.id === 'context'), step('context')]) {
    assert.equal(auth.env.DREAMING, '${{ inputs.dreaming }}')
    const launch = async ({ eventName = 'workflow_dispatch', permission = 'write', confirm = 'true', attempt = '1',
      ref = 'refs/heads/main', slug = 'wechaty', owner = 'wechaty' } = {}) => {
      const output = {}
      const user = { login: 'writer', type: 'User' }
      const context = { eventName, ref, actor: user.login, repo: { owner, repo: 'wechaty' },
        payload: eventName === 'schedule' ? { schedule: file.on.schedule[0].cron } : { sender: user, inputs: { confirm } } }
      const github = { rest: { repos: { getCollaboratorPermissionLevel: () => ({ data: { permission } }) } } }
      const env = { ACTION_PATH: resolve('.github/actions/silicon'), ENGINE: 'codex', SLUG: slug, MENTION: '@' + slug,
        DREAMING: 'true', GITHUB_TRIGGERING_ACTOR: user.login, GITHUB_RUN_ATTEMPT: attempt }
      await runInNewContext('(async () => {\n' + auth.with.script + '\n})()', {
        github, context, core: { setOutput(key, value) { output[key] = value } }, process: { env },
      }, { importModuleDynamically: constants.USE_MAIN_CONTEXT_DEFAULT_LOADER })
      return output
    }
    for (const eventName of ['workflow_dispatch', 'schedule']) {
      const result = await launch({ eventName })
      assert.equal(result.authorized, 'true')
      assert.equal(result.mode, 'dream')
      for (const invalid of [{ attempt: '2' }, { ref: 'refs/heads/other' }, { slug: 'zixia' }, { owner: 'fork' }]) {
        await assert.rejects(launch({ eventName, ...invalid }), /Invalid dream/)
      }
    }
    await assert.rejects(launch({ permission: 'read' }), /write permission/)
    await assert.rejects(launch({ confirm: 'false' }), /Invalid dream/)
    await assert.rejects(launch({ eventName: 'issue_comment' }), /Invalid dream/)
  }
  assert.doesNotMatch(JSON.stringify([file, codex, action]), /upload-artifact|actions\/cache/)
  const memory = step('memory-token')
  assert.equal(memory.if, "steps.context.outputs.authorized == 'true' && steps.context.outputs.mode == 'dream'")
  assert.equal(memory.with.repositories, '${{ github.event.repository.name }}')
  assert.equal(memory.with['permission-contents'], 'write')
  assert.ok(steps.indexOf(memory) < steps.indexOf(step('identity')))
  assert.equal(step('identity').env.SLUG, '${{ steps.app-token.outputs.app-slug || steps.memory-token.outputs.app-slug }}')
  assert.equal(step('agent').env.GH_TOKEN, '${{ steps.app-token.outputs.token || steps.memory-token.outputs.token }}')
  const lifecycle = ['agentfs', 'agent', 'agentfs-verify']
  assert.deepEqual(steps.map(s => s.id).filter(id => lifecycle.includes(id)), lifecycle)
})
