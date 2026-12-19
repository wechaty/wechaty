/** Reviewed snapshot of GET /apps/{app_slug}. No network or package install in the launcher. */
export const registry = [
  { id: 5900435, slug: 'huan', name: 'Huanˢⁱ ⚡', client_id: 'Iv23li9B7CbAq97a3YvO', role: 'AI Co-Founder', engine: 'antigravity' },
  { id: 5880430, slug: 'shipfail', name: 'ShipFailˢⁱ ⚡', client_id: 'Iv23lim0OZir4winf6Uw', role: 'Specialist', engine: 'muse' },
  { id: 6280153, slug: 'zixia', name: 'zixiaˢⁱ ⚡', client_id: 'Iv23litCDX0G0RUz4qDw', role: 'AI Co-Founder', engine: 'codex' },
  // RFC #3448: Codex CLI on a ChatGPT subscription login.
  { id: 50159, slug: 'wechaty', name: 'Wechatyˢⁱ ⚡', client_id: 'Iv1.de64dfe61cdca062', role: 'Core Engineer', engine: 'codex' },
] as const

type Agent = typeof registry[number]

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

/** The token action reports the issuer. Check both the selected client and the returned slug. */
export function resolveAgent(env: Record<string, string | undefined>) {
  const agent = registry.find(a => a.slug === env['SLUG'])
  if (!agent || agent.client_id !== env['CLIENT_ID'] || agent.engine !== env['ENGINE'] ||
      identity(agent).mention !== env['MENTION'] || agent.name !== env['AGENT_NAME']) {
    throw new Error('GitHub App identity mismatch')
  }
  return identity(agent)
}
