/** Public App identities and execution-engine visuals. Display labels never authorize a run. GitHub-hosted Ubuntu includes Mike Farah's yq v4. */
import assert from 'node:assert/strict'

/** Only these adapters can run. Visual keys alone never enable execution. */
export const executableEngines = Object.freeze(['antigravity', 'muse', 'codex', 'claude', 'cursor', 'copilot'])

const url = new URL('./registry.yml', import.meta.url)
const native = url.protocol === 'file:'
const reader = native ? await import('node:child_process') : await import('js-yaml')

/** Reject duplicates in the source before JSON conversion could hide them. */
export function readRegistry(input: string) {
  const unique = '[.. | select(kind == "map") | keys | ((length == (unique | length)) and (map(kind == "scalar" and tag == "!!str" and . != "<<") | all))] | all'
  const document = 'execFileSync' in reader ? JSON.parse(reader.execFileSync('yq', ['eval-all', '-o=json', '[.] | select(length == 1) | .[0] | select(' + unique + ')', '-'], {
    input, encoding: 'utf8', timeout: 5000,
  })) : reader.load(input)
  // CI validates the full schema. At launch check the fields used for routing and output.
  const { agents: entries, engines } = document
  for (const section of [entries, engines]) {
    assert(section && typeof section === 'object' && !Array.isArray(section), 'Expected registry mapping')
  }
  const visuals = new Map<string, string>()
  for (const key of Object.keys(engines)) {
    const item = engines[key]
    const target = Object.hasOwn(item, 'visual') ? item.visual : key
    assert(typeof target === 'string' && Object.hasOwn(engines, target)
      && !Object.hasOwn(engines[target], 'visual'), 'Expected direct visual reference for ' + key)
    const { emoji } = engines[target]
    assert(typeof emoji === 'string' && /^\p{RGI_Emoji}$/v.test(emoji), 'Invalid engine emoji for ' + key)
    visuals.set(key, emoji)
  }
  const apps = Object.keys(entries).map(slug => {
    const { archived } = entries[slug]
    assert(archived === undefined || typeof archived === 'boolean', 'Invalid archive flag for ' + slug)
    const { name, role, engine, id, bot_id: botId, client_id } = entries[slug]
    assert(/^[a-z][a-z0-9-]*$/.test(slug), 'Invalid App slug')
    assert([name, role, client_id].every(s => typeof s === 'string' && s.trim() && !/[\r\n]/.test(s)), slug)
    assert([id, botId].every(n => Number.isSafeInteger(n) && n > 0), slug)
    assert(executableEngines.includes(engine), 'Unknown engine for ' + slug)
    if (slug === 'claude') assert.equal(engine, 'claude', 'Claude uses its external App exchange')
    return { slug, id, botId, name, client_id, role, engine }
  })
  for (const key of ['id', 'botId', 'client_id'] as const) {
    assert.equal(new Set(apps.map(a => a[key])).size, apps.length, 'Duplicate ' + key)
  }
  const active = apps.filter(app => !entries[app.slug].archived)
  assert(active.length, 'Empty registry')
  return active.map(app => {
    assert(/\S ⚡$/u.test(app.name), 'Expected trailing ⚡ for ' + app.slug)
    return { ...app, name: app.name.replace(/⚡$/u, visuals.get(app.engine) ?? '⚡') }
  })
}

// Browser contract tests read the same source through their local test server.
export const team = readRegistry(native
  ? (await import('node:fs')).readFileSync(url, 'utf8')
  : await (await fetch(url)).text())

export const registry = team.filter(app => app.slug !== 'claude')
type Agent = typeof team[number]

export function identity(agent: Agent) {
  const { slug } = agent
  return { ...agent, mention: '@' + slug, bot: slug + '[bot]', memory: 'agents/' + slug + '/' }
}

/** Compare only public registration fields. Never accept a remotely supplied name as executable input. */
export function verifyMetadata(agent: Agent, metadata: Record<string, unknown>) {
  for (const key of ['id', 'slug', 'client_id'] as const) {
    if (agent[key] !== metadata[key]) throw new Error(agent.slug + ': GitHub App drift in ' + key)
  }
}

/** Match the selected credential adapter, identity and runtime before launch. */
export function resolveAgent(env: Record<string, string | undefined>) {
  const agent = team.find(a => a.slug === env['SLUG'])
  if (!agent || agent.client_id !== env['CLIENT_ID'] || agent.engine !== env['ENGINE'] ||
      identity(agent).mention !== env['MENTION']) {
    throw new Error('GitHub App identity mismatch')
  }
  return identity(agent)
}
