/** Check the shipped workflow, composite defaults and team table against the offline registry. */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { restore } from '../../agents/turn.ts'
import { runInNewContext } from 'node:vm'
import { dump, load } from 'js-yaml'
import { executableEngines, readRegistry, identity, registry, team, resolveAgent, verifyMetadata } from '../../agents/registry.ts'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const action = load(read('action.yml'))

test('the editor schema and launcher allow the same executable engines', () => {
  const schema = JSON.parse(read('../../agents/registry.schema.json'))
  assert.deepEqual(new Set(schema.definitions.agent.properties.engine.enum), new Set(executableEngines))
})

test('a list of visuals cannot silently replace the engine mapping', () => {
  const source = load(read('../../agents/registry.yml'))
  source.engines = [{ emoji: '🌀' }]
  assert.throws(() => readRegistry(dump(source)), /Expected registry mapping/)
})

test('managed App IDs, slugs and clients are unique', () => {
  for (const field of ['id', 'slug', 'client_id'] as const) {
    assert.equal(new Set(registry.map(a => a[field])).size, registry.length)
  }
})

for (const entry of team) {
  const app = identity(entry)
  test(app.slug + ' rejects replacement and inconsistent launcher inputs', () => {
    const raw = load(read('../../agents/registry.yml')).agents[entry.slug]
    const metadata = { ...entry, name: raw.name }
    verifyMetadata(entry, metadata)
    verifyMetadata(entry, { ...metadata, name: 'Renamed' })
    for (const key of ['id', 'slug', 'client_id']) {
      assert.throws(() => verifyMetadata(entry, { ...metadata, [key]: key === 'id' ? 0 : 'different' }), {
        message: app.slug + ': GitHub App drift in ' + key,
      })
    }
    const env = { SLUG: app.slug, MENTION: app.mention, ENGINE: app.engine, CLIENT_ID: app.client_id }
    assert.deepEqual(resolveAgent(env), app)
    for (const key of Object.keys(env)) {
      assert.throws(() => resolveAgent({ ...env, [key]: 'other' }), /identity mismatch/)
    }
  })
}
test('engineering tokens use installation grants and registered roles across engines', () => {
  const steps = action.runs.steps
  const source = steps.find(step => step.id === 'app-token').with
  assert.deepEqual(Object.keys(source).sort(), ['client-id', 'owner', 'private-key'])
  assert.equal(steps.find(step => step.id === 'installations').env.TOKEN_PERMISSIONS, undefined)
  assert.equal(steps.find(step => step.id === 'agent').env.AGENT_ROLE, '${{ steps.identity.outputs.role }}')
  assert.equal(registry.find(app => app.slug === 'zixia')?.role, 'CPO (Product & Culture)')
  assert.equal(registry.find(app => app.slug === 'wechaty')?.role, 'CTO / Lead Maintainer')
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
  for (const [path, silicon] of [['.github/workflows/event.yml', 'true'], ['.github/workflows/agent.yml', 'true'], ['.github/workflows/engine.yml', 'true'], ['.github/workflows/agentfs-dreaming.yml', 'true'], ['docs/silicon.md', 'false']]) {
    const result = execFileSync('bash', ['-c', script], { encoding: 'utf8', env: {
      PATH: process.env.PATH, EVENT_NAME: 'pull_request', GITHUB_REPOSITORY: 'owner/repo', PR_NUMBER: '1', CHANGED_PATH: path,
    } })
    assert.equal(result, 'full=false\nsilicon=' + silicon + '\n')
  }
})
const workflows = (name: string) => load(read('../../workflows/' + name + '.yml'))
const agent = workflows('agent')
const engine = workflows('engine')
const event = workflows('event')

test('default-branch events have one recorder and direct reviews stay separate', () => {
  assert.deepEqual(Object.keys(event.on).sort(), ['discussion', 'discussion_comment', 'issue_comment', 'issues', 'pull_request_target'])
  assert.deepEqual(event.on.pull_request_target.types, ['opened', 'reopened', 'ready_for_review', 'synchronize'])
  assert.deepEqual(event.permissions, {})
  assert.ok(!JSON.stringify(event.jobs).includes('checkout'))
  assert.deepEqual(agent.on.workflow_run.workflows, [event.name])
  assert.deepEqual(agent.on.pull_request_review.types, ['submitted', 'dismissed'])
  assert.deepEqual(agent.on.pull_request_review_comment.types, ['created'])
  assert.ok(agent.jobs.admit.if.includes("github.event_name == 'pull_request_review_comment' && contains(github.event.comment.body, '@')"))
  const upload = event.jobs.record.steps.find(step => step.uses?.startsWith('actions/upload-artifact'))
  for (const steps of [agent.jobs.admit.steps, action.runs.steps]) {
    const download = steps.find(step => step.uses?.startsWith('actions/download-artifact'))
    assert.equal(download.with.name, upload.with.name)
    assert.equal(download.with['run-id'], '${{ github.event.workflow_run.id }}')
    assert.equal(download.if, "github.event_name == 'workflow_run'")
  }
})

test('merge-ref workflow keeps dismissals away from submission-only dispatchers', async () => {
  const script = agent.jobs.admit.steps.find(step => step.id === 'select').with.script
    .replace(/await import\(.*\)/g, 'dispatcher')
  for (const action of ['submitted', 'dismissed']) {
    for (const supported of [false, true]) {
      let calls = 0
      const dispatcher = {
        ...(supported ? { supportsReviewDismissal: true } : {}),
        admit() { calls++; return [] },
      }
      await runInNewContext('(async () => {' + script + '})()', {
        dispatcher, context: { eventName: 'pull_request_review', payload: { action } },
        core: { info() {}, notice() {}, setOutput() {} }, github: {}, process: { env: {} },
      })
      assert.equal(calls, action === 'submitted' || supported ? 1 : 0)
    }
  }
})

test('only implicit review continuations revalidate the Coordinator before credentials', () => {
  const select = agent.jobs.admit.steps.find(step => step.id === 'select').with.script
  assert.match(select, /batchReviews: true/)
  const prepare = action.runs.steps.find(step => step.id === 'context').with.script
  assert.match(prepare, /if \(row.review_id\).*await liveReviewTarget.*if \(!live\).*return.*core.setOutput/s)
})

test('admission stays outside every queue and dreams serialize whole calls', () => {
  const { admit, turn } = agent.jobs
  assert.match(event.jobs.record.if, /github.run_attempt == '1'/)
  assert.ok(admit.if.includes("github.event.workflow_run.path == '.github/workflows/event.yml'"))
  assert.match(admit.if, /workflow_run.run_attempt == 1/)
  assert.match(admit.if, /pull_request.head.repo.full_name == github.repository/)
  assert.match(turn.if, /!cancelled\(\).*needs.admit.outputs.rows != '\[\]'/)
  assert.equal(admit.concurrency, undefined)
  assert.equal(admit.environment, undefined)
  assert.equal(turn.needs, 'admit')
  assert.equal(turn.uses, './.github/workflows/engine.yml')
  assert.equal(turn.strategy['fail-fast'], false)
  assert.match(turn.strategy['max-parallel'], /inputs.dreaming && 1/)
  assert.equal(turn.name, '${{ matrix.slug }}[bot] / ${{ matrix.queue }}')
  assert.match(turn.concurrency.group, /matrix.slug.*matrix.number.*matrix.queue/)
  assert.match(turn.concurrency.queue, /manual.*max.*single/)
  assert.equal(turn.concurrency['cancel-in-progress'], false)
  const schedule = workflows('agentfs-dreaming')
  assert.equal(schedule.jobs.dreams.uses, './.github/workflows/agent.yml')
  assert.equal(schedule.jobs.dreams.with.dreaming, true)
  assert.equal(schedule.on.schedule[0].cron, '17 * * * *')
  assert.equal(schedule.on.workflow_dispatch.inputs.confirm.default, false)
})

test('GitHub credentials follow the App identity even when two Apps share Claude Code', () => {
  assert.deepEqual(registry, team.filter(app => app.slug !== 'claude'))
  const launch = engine.jobs.turn.steps.at(-1).with
  assert.match(launch['app-private-key'], /fromJSON\(inputs.assignment\).slug != 'claude'/)
  assert.match(launch['claude-auth'], /fromJSON\(inputs.assignment\).engine == 'claude'/)
  // Exercise the shared engine even when no managed App currently selects it.
  for (const slug of ['example', 'claude']) {
    for (const mode of ['interaction', 'dream']) {
      const managed = slug !== 'claude', dream = mode === 'dream'
      const evaluate = (expression: string) => runInNewContext(
        // Actions allows hyphenated keys in dot notation.
        expression.replace(/\.([a-z]+-[a-z-]+)/g, "['$1']"), {
          inputs: { assignment: JSON.stringify({ slug, engine: 'claude' }), engine: 'claude' },
          fromJSON: JSON.parse, github: { token: 'workflow', event_name: 'issues' },
          steps: {
            context: { outputs: { authorized: 'true', mode, owned_issue: 'true' } },
            'app-token': { outputs: managed && !dream ? { token: 'app', 'app-slug': slug } : {} },
            'memory-token': { outputs: managed && dream ? { token: 'memory', 'app-slug': slug } : {} },
            'claude-token': { outputs: !managed && !dream ? { token: 'oidc' } : {} },
          },
        }, { timeout: 1000 })
      const step = (id: string) => action.runs.steps.find(item => item.id === id)
      const enabled = (id: string) => evaluate(step(id).if)
      assert.equal(evaluate(step('identity').env.SLUG.slice(3, -2)), slug)
      assert.equal(evaluate(step('agent').env.GH_TOKEN.slice(3, -2)),
        managed ? (dream ? 'memory' : 'app') : (dream ? 'workflow' : 'oidc'))
      if (!dream) assert.equal(enabled('ack'), managed)
      assert.equal(enabled('claude-token'), !managed && !dream)
      assert.equal(enabled('app-token'), managed && !dream)
      assert.equal(enabled('installations'), managed && !dream)
      assert.equal(enabled('memory-token'), managed && dream)
    }
  }
})

test('a rolled-back dispatcher rejects queued reviews before issuing a renewal token', async () => {
  const { steps } = engine.jobs.renew
  const guard = steps.find(step => step.id === 'review-compatibility')
  assert.equal(guard.if, 'fromJSON(inputs.assignment).review_id')
  assert.equal(guard.env.ASSIGNMENT, '${{ inputs.assignment }}')
  assert.equal(steps.indexOf(guard), 1) // immediately after trusted checkout
  assert.ok(!guard['continue-on-error'])
  const script = guard.with.script.replace(/await import\(.*\)/g, 'dispatcher')
  const legacy = (context, row) => assert.equal(row.run, String(context.runId), 'Wrong assignment source')
  const row = { engine: 'codex', mode: 'interaction', slug: 'wechaty', source_event: 'pull_request_review' }
  for (const action of ['submitted', 'dismissed']) {
    const context = { runId: 42, eventName: row.source_event, payload: { action, review: { id: 17 } } }
    let tokens = 0
    const renew = async (assignment, dispatcher) => {
      for (const step of steps) {
        if (step === guard && assignment.review_id) {
          await runInNewContext('(async () => {' + script + '})()', {
            dispatcher, context, process: { env: { ASSIGNMENT: JSON.stringify(assignment) } },
          })
        }
        if (step.uses?.startsWith('actions/create-github-app-token')) tokens++
      }
    }
    const queued = { ...row, queue: 'continuation', review_run: '42', review_id: 17 }
    await assert.rejects(renew(queued, { restore: legacy }), /Wrong assignment source/)
    assert.equal(tokens, 0)
    await renew(queued, { restore })
    assert.equal(tokens, 1)
    await renew({ ...row, queue: 'interaction', run: '42' }, { restore: legacy })
    assert.equal(tokens, 2)
  }
})

test('each engine job keeps its own grants and the native cleanup path', () => {
  const { renew, turn, claude, 'claude-dream': dream } = engine.jobs
  const field = 'fromJSON(inputs.assignment).'
  assert.ok(turn.if.includes(field + "slug != 'claude'"))
  assert.ok(turn.if.includes(field + "engine != 'codex' || needs.renew.result == 'success'"))
  assert.equal(claude.if, field + "slug == 'claude' && " + field + "mode != 'dream'")
  assert.equal(dream.if, field + "slug == 'claude' && " + field + "mode == 'dream' && github.run_attempt == '1'")
  assert.equal(engine.jobs.notify.if, "failure() && needs.renew.result == 'failure' && " + field + "mode != 'dream'")
  assert.equal(renew.concurrency.group, 'silicon-codex-renewal')
  assert.equal(renew.concurrency.queue, 'max')
  assert.equal(turn.permissions['id-token'], undefined)
  assert.equal(claude.permissions['id-token'], 'write')
  assert.deepEqual(dream.permissions, { contents: 'write' })
  for (const job of Object.values(engine.jobs)) {
    assert.equal(job.environment, 'silicon')
    assert.equal(job.steps[0].with.ref, '${{ github.event.repository.default_branch }}')
    assert.equal(job.steps[0].with['persist-credentials'], false)
    if (job !== renew) assert.equal(JSON.stringify(job).includes('CODEX_SUBSCRIPTION_JSON'), false)
  }
  for (const job of [turn, claude, dream]) {
    assert.equal(job.steps.at(-1).uses, './.github/actions/silicon')
  }
  assert.equal(action.runs.steps.find(step => step.id === 'agentfs').env.MODE, '${{ steps.context.outputs.mode }}')
  const launch = action.runs.steps.find(step => step.id === 'agent')
  assert.equal(launch.env.TASK, undefined)
  assert.equal(launch.env.ENGINE_COAUTHOR, '${{ steps.identity.outputs.coauthor }}')
  assert.equal(launch.env.REPLY_TO, '${{ steps.context.outputs.reply_to }}')
  assert.equal(action.runs.steps.at(-1).name, 'Revoke Claude installation token')
  assert.match(action.runs.steps.at(-1).if, /always\(\)/)
})

test('registration accepts one new App and rejects ambiguous or unsupported identities', () => {
  const source = read('../../agents/registry.yml')
  const extra = '  example: {id: 1, bot_id: 2, name: Example ⚡, client_id: test, role: Specialist, engine: codex}\n'
  assert.equal(readRegistry(source + extra).at(-1)?.slug, 'example')
  for (const invalid of [extra + extra, '---\n' + extra + extra,
    extra.replace('{id: 1', '{"<<": {id: 3}, id: 1'),
    extra.replace('{id: 1', '{&key id: 1, *key: 3'),
    extra.replace('{id: 1', '!custom {id: 1, id: 3'), extra.replace('id: 1', 'id: 1, id: 3'),
    extra.replace('id: 1', 'id: ' + team[0].id), extra.replace('codex', 'unknown')]) {
    assert.throws(() => readRegistry(source + invalid))
  }
})

test('each published team row matches the registered identity', () => {
  const lines = read('../../../docs/silicon.md').split('\n')
  for (const entry of team) {
    const app = identity(entry)
    const row = lines.find(line => line.startsWith('| `' + app.slug + '` |'))
    for (const value of [app.bot, '[' + app.name.slice(0, app.name.lastIndexOf(' ')) + ']', app.role, app.memory]) assert.ok(row?.includes(value), value)
  }
})

test('engine metadata changes follow the assignment without changing the App or enabling adapters', () => {
  // Keep fixture values independent of the live alias target and engine assignments.
  const source = `engines:
  cursor: { emoji: "🪐", symbol: "⌀", company: xAI, color: "#000000" }
  gemini: { emoji: "💎", symbol: "✦", company: Google, email: test@example.org, color: "#8E75FF" }
  antigravity: { alias: gemini }
  claude: { emoji: "☀️", symbol: "✳", company: Anthropic, color: "#D97757" }
agents:
`
  const fixture = (engine: string) => source + '  sample: {id: 1, bot_id: 2, name: Sampleˢⁱ ⚡, client_id: test, role: Specialist, engine: ' + engine + '}\n'
  for (const [engine, emoji] of Object.entries({
    codex: '⚡', claude: '☀️', copilot: '⚡', muse: '⚡', antigravity: '💎', cursor: '🪐',
  })) {
    const app = readRegistry(fixture(engine)).at(-1)
    assert.equal(app.name, 'Sampleˢⁱ ' + emoji)
    assert.equal(app.engine, engine)
    assert.equal(app.coauthor, engine === 'antigravity' ? 'Google Gemini <test@example.org>' : undefined)
    assert.deepEqual(Object.keys(app).sort(), ['botId', 'client_id', 'coauthor', 'engine', 'id', 'name', 'role', 'slug'])
  }
  const changed = fixture('antigravity').replace('test@example.org', 'new@example.org')
  assert.equal(readRegistry(changed)[0].coauthor, 'Google Gemini <new@example.org>')
  const direct = fixture('cursor').replace('company: xAI', 'company: xAI, email: cli@example.org')
  assert.equal(readRegistry(direct)[0].coauthor, 'xAI Cursor <cli@example.org>')
  assert.equal(readRegistry(fixture('cursor').replace('🪐', '🌊')).at(-1)?.name, 'Sampleˢⁱ 🌊')
  assert.equal(readRegistry(fixture('cursor').replace(/^  cursor: .*$/m, '')).at(-1)?.name, 'Sampleˢⁱ ⚡')
  assert.equal(readRegistry(fixture('cursor').replace('Sampleˢⁱ ⚡', 'A ⚡ B ⚡')).at(-1)?.name, 'A ⚡ B 🪐')
  assert.throws(() => readRegistry(fixture('grok')), /Unknown engine/)
  for (const invalid of ['antigravity', 'missing']) {
    assert.throws(() => readRegistry(fixture('cursor').replace('alias: gemini', 'alias: ' + invalid)), /engine alias/)
  }
  assert.throws(() => readRegistry(fixture('cursor').replace('🪐', 'plain text')), /engine emoji/)
  assert.equal(readRegistry(fixture('cursor').replace('#000000', 'invalid')).at(-1)?.name, 'Sampleˢⁱ 🪐')
})

test('a skipped identity step still supplies admitted fields to the workflow publisher', () => {
  const { env } = action.runs.steps.find(step => step.name === 'Report unsuccessful agent execution')
  assert.equal(env.AGENT_NAME, '${{ steps.identity.outputs.name || inputs.agent-name }}')
  assert.equal(workflows('engine').jobs.notify.steps.find(step => step.id === 'notice').env.ASSIGNMENT, '${{ inputs.assignment }}')
  assert.match(env.APP_SLUG, /steps.identity.outcome == 'success' .*\|\| 'github-actions'/)
})

test('queued registrations survive an emoji change', () => {
  const previous = load(read('../../agents/registry.yml'))
  const current = team[0]
  previous.engines[current.engine] = { company: 'Example', color: '#123456', symbol: '✳',
    emoji: current.name.endsWith('🌊') ? '🌀' : '🌊' }
  const before = readRegistry(dump(previous)).find(a => a.slug === current.slug)
  assert.notEqual(before.name, current.name)
  const env = { SLUG: before.slug, ENGINE: before.engine, CLIENT_ID: before.client_id, MENTION: '@' + current.slug, AGENT_NAME: before.name }
  assert.equal(resolveAgent(env).name, current.name)
  assert.equal(resolveAgent({ ...env, AGENT_NAME: 'Legacy ⚡' }).name, current.name)
})

test('archiving preserves App IDs and does not archive its engine', () => {
  const source = read('../../agents/registry.yml')
  const { claude } = load(source).agents
  assert.equal(claude.name, 'Claude')
  assert.equal(claude.archived, true)
  assert.ok(!team.some(app => app.slug === 'claude'))
  assert.throws(() => resolveAgent({ SLUG: 'claude', MENTION: '@claude', AGENT_NAME: claude.name,
    ENGINE: claude.engine, CLIENT_ID: claude.client_id }), /identity mismatch/)
  assert.throws(() => readRegistry(source + '  duplicate: {name: Other ⚡, role: Test, engine: claude, id: ' + claude.id +
    ', bot_id: 1, client_id: other}\n'), /Duplicate id/)
})

test('the launcher requires an active team and the correct Claude adapter', () => {
  const { agents: { claude } } = load(read('../../agents/registry.yml'))
  const source = { agents: { claude }, engines: {} }
  assert.throws(() => readRegistry(dump(source)), /Empty registry/)
  claude.engine = 'codex'
  assert.throws(() => readRegistry(dump(source)), /external App exchange/)
})
