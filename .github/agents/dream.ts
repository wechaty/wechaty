/** One manual Wechaty smoke test. The host uses the existing Codex handoff.
 * Only synthetic memory, trusted policy and the handbook objective reach the model. Never persist or print the response. */
import { registry } from './registry.ts'

function check(ok: unknown): asserts ok {
  if (!ok) throw new Error('Dream smoke test failed')
}

/** Resolve a visible subscription model, make one tool-free request and discard
 * the answer. Reject incomplete output or unverified usage without retrying. */
export async function smoke(env: (name: string) => string, guide: string, request = fetch) {
  const agent = registry.find(a => a.slug === 'wechaty')
  const goal = guide.match(/^> Improve the correctness[^\n]*(?:\n> [^\n]+)*/m)?.[0]
  const rules = env('RULES')
  check(agent?.engine === 'codex' && rules.trim() && goal?.includes('change nothing'))

  const grant = JSON.parse(env('HANDOFF'))
  check(/^\d+$/.test(grant.run) && grant.run === env('GITHUB_RUN_ID') &&
    grant.attempt === '1' && env('GITHUB_RUN_ATTEMPT') === '1' &&
    Number.isSafeInteger(grant.expires) && grant.expires > Date.now() + 300_000 &&
    typeof grant.access === 'string' && /^[A-Za-z0-9._~+/=-]+$/.test(grant.access))
  const api = 'https://api.openai.com/v1'
  const headers = { authorization: 'Bearer ' + grant.access }
  const signal = AbortSignal.timeout(240_000)
  const catalog = await request(api + '/models', { headers, signal, redirect: 'error' })
  check(catalog.ok)
  const model = (await catalog.json()).models.find((m: { visibility: string }) => m.visibility === 'list')?.slug
  check(typeof model === 'string' && /^[a-zA-Z0-9][\w.:-]*$/.test(model))

  const max = 2048
  const body = JSON.stringify({
    model, store: false, stream: true, tools: [], max_output_tokens: max,
    instructions: [agent.name + ' · ' + agent.role, rules, goal,
      'Use only these synthetic notes. Describe your improvements or why you would leave them alone.',
      'Preserve evidence and exceptions. No external actions or persistent changes.'].join('\n'),
    input: [{ role: 'user', content: 'January: Node.js 18. February: upgraded to Node.js 22. ' +
      'March: retain 18 for legacy compatibility tests. April: Node.js 22.' }],
  })
  // Reserve framing above a conservative UTF-8 input estimate. No uncapped fallback.
  check(new TextEncoder().encode(body).length + 512 + max <= 10_000)
  const res = await request(api + '/responses', {
    method: 'POST', body, signal, redirect: 'error',
    headers: { ...headers, 'content-type': 'application/json', accept: 'text/event-stream' },
  })
  check(res.ok)
  let result
  for (const line of (await res.text()).split(/\r?\n/)) {
    if (!line.startsWith('data:')) continue
    const data = line.slice(5).trim()
    if (!data || data === '[DONE]') continue
    const event = JSON.parse(data)
    check(!result && !['error', 'response.failed', 'response.incomplete'].includes(event.type))
    if (event.type === 'response.completed') {
      check(event.response?.status === 'completed')
      result = event.response
    }
  }
  const { input_tokens: input, output_tokens: output, total_tokens: total } = result?.usage ?? {}
  check(Number.isSafeInteger(input) && input > 0 && Number.isSafeInteger(output) && output > 0 &&
    output <= max && total === input + output && total <= 10_000)
  const messages = result.output.filter((item: { type: string }) => item.type !== 'reasoning')
  const answer = messages[0]
  check(messages.length === 1 && answer.type === 'message' && answer.role === 'assistant' &&
    answer.status === 'completed' && answer.content?.length === 1 && answer.content[0].type === 'output_text' &&
    typeof answer.content[0].text === 'string' && answer.content[0].text.trim())
}

if (import.meta.main) {
  try {
    await smoke(name => Deno.env.get(name) ?? '', await Deno.readTextFile('docs/dreaming.md'))
    console.log('Wechaty dream completed.')
  } catch {
    // Parsing and transport errors can contain provider data.
    console.error('Wechaty dream failed. No automatic retry.')
    Deno.exitCode = 1
  }
}
