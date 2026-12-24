/** Public identities only. GitHub-hosted Ubuntu includes Mike Farah's yq v4. */
import assert from 'node:assert/strict'

const url = new URL('./registry.yml', import.meta.url)
const native = url.protocol === 'file:'
const reader = native ? await import('node:child_process') : await import('js-yaml')

/** Reject duplicates in the source before JSON conversion could hide them. */
export function readRegistry(input: string) {
  const unique = '[.. | select(kind == "map") | ((keys | length) == (keys | unique | length)) and ([keys | .[] | kind == "scalar" and tag == "!!str"] | all)] | all'
  const entries = 'execFileSync' in reader ? JSON.parse(reader.execFileSync('yq', ['eval-all', '-o=json', '[.] | select(length == 1) | .[0] | select(' + unique + ')', '-'], {
    input, encoding: 'utf8', timeout: 5000,
  })) : reader.load(input)
  assert(entries && !Array.isArray(entries) && typeof entries === 'object', 'Expected App mapping')
  const apps = Object.keys(entries).map(slug => {
    const { name, role, engine, id, bot_id: botId, client_id } = entries[slug]
    assert(/^[a-z][a-z0-9-]*$/.test(slug), 'Invalid App slug')
    assert([name, role, client_id].every(s => typeof s === 'string' && s.trim() && !/[\r\n]/.test(s)), slug)
    assert([id, botId].every(n => Number.isSafeInteger(n) && n > 0), slug)
    assert(['antigravity', 'muse', 'codex', 'claude'].includes(engine), 'Unknown engine for ' + slug)
    assert.equal(engine === 'claude', slug === 'claude', 'Claude uses its external App exchange')
    return { slug, id, botId, name, client_id, role, engine }
  })
  assert(apps.length, 'Empty registry')
  for (const key of ['id', 'botId', 'client_id'] as const) {
    assert.equal(new Set(apps.map(a => a[key])).size, apps.length, 'Duplicate ' + key)
  }
  return apps
}

// Browser contract tests read the same source through their local test server.
export const team = readRegistry(native
  ? (await import('node:fs')).readFileSync(url, 'utf8')
  : await (await fetch(url)).text())
export const registry = team.filter(app => app.engine !== 'claude')
export const claude = team.find(app => app.engine === 'claude')
assert(claude, 'Missing Claude App for the existing Claude caller')
type Agent = typeof team[number]

export function identity(agent: Agent) {
  const { slug } = agent
  return { ...agent, mention: '@' + slug, bot: slug + '[bot]', memory: 'agents/' + slug + '/', workflow: slug + '.yml' }
}

/** Compare only public registration fields. Never accept a remotely supplied name as executable input. */
export function verifyMetadata(agent: Agent, metadata: Record<string, unknown>) {
  for (const key of ['id', 'slug', 'name', 'client_id'] as const) {
    if (agent[key] !== metadata[key]) throw new Error(agent.slug + ': GitHub App drift in ' + key)
  }
}

/** Match the selected credential adapter, identity and runtime before launch. */
export function resolveAgent(env: Record<string, string | undefined>) {
  const agent = team.find(a => a.slug === env['SLUG'])
  if (!agent || agent.client_id !== env['CLIENT_ID'] || agent.engine !== env['ENGINE'] ||
      identity(agent).mention !== env['MENTION'] || agent.name !== env['AGENT_NAME']) {
    throw new Error('GitHub App identity mismatch')
  }
  return identity(agent)
}
