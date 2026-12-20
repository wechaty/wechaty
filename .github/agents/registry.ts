/** Reviewed snapshot of GET /apps/{app_slug}. No network or package install in the launcher. */
// App IDs identify registrations. Bot user IDs identify event senders and Git authors.
export const registry = [
  { id: 5900435, slug: 'huan', botId: 360579530, name: 'Huanˢⁱ ⚡', client_id: 'Iv23li9B7CbAq97a3YvO', role: 'AI Co-Founder', engine: 'antigravity' },
  { id: 5880430, slug: 'shipfail', botId: 360028649, name: 'ShipFailˢⁱ ⚡', client_id: 'Iv23lim0OZir4winf6Uw', role: 'Specialist', engine: 'muse' },
  { id: 6280153, slug: 'zixia', botId: 370614204, name: 'zixiaˢⁱ ⚡', client_id: 'Iv23litCDX0G0RUz4qDw', role: 'AI Co-Founder', engine: 'codex' },
  // RFC #3448: Codex CLI on a ChatGPT subscription login.
  { id: 50159, slug: 'wechaty', botId: 59394408, name: 'Wechatyˢⁱ ⚡', client_id: 'Iv1.de64dfe61cdca062', role: 'Core Engineer', engine: 'codex' },
] as const

// The official Claude App is issued by Anthropic. It has no local private key.
export const claude = { id: 1236702, slug: 'claude', botId: 209825114, name: 'Claude', client_id: 'Iv23liqTIFEtdIu6Vn1r', role: 'Core Engineer', engine: 'claude' } as const
export const team = [...registry, claude] as const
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
