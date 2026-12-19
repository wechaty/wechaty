/** One manual, synthetic Wechaty trial. The trusted host owns credentials,
 * budgets, case assignment and verification. The model receives text only.
 * No tools, sessions, generated code execution, Git access or live writes.
 * Uses the existing direct subscription transport (scripts/codex-subscription.ts). */
import { cases, notebook } from './dream-cases.ts'
import { registry } from './registry.ts'

const bytes = (s: string) => new TextEncoder().encode(s).length
const api = 'https://api.openai.com/v1'
const orders = ['ABC', 'BCA', 'CAB', 'ACB', 'CBA', 'BAC', 'BCA', 'CAB', 'ABC', 'CBA']

function requireValid(ok: unknown, reason: string): asserts ok {
  if (!ok) throw new Error(reason)
}

export function credential(raw: string, run: string, attempt: string) {
  const grant = JSON.parse(raw)
  requireValid(/^\d+$/.test(run) && attempt === '1' && grant.run === run && grant.attempt === attempt &&
    Number.isSafeInteger(grant.expires) && grant.expires > Date.now() + 21 * 60_000 &&
    typeof grant.access === 'string' && /^[A-Za-z0-9._~+/=-]+$/.test(grant.access), 'Invalid or short-lived handoff')
  return grant.access as string
}

// Fail closed on truncation, refusal, tool activity, model changes or missing usage.
// Never retain provider traces or return raw errors to the workflow log.
export function completed(stream: string, limit: number, maxOutput: number,
  report?: (usage: { input: number, output: number, model: string }) => void) {
  let terminal
  for (const line of stream.split(/\r?\n/)) {
    if (!line.startsWith('data:')) continue
    const text = line.slice(5).trim()
    if (!text || text === '[DONE]') continue
    const event = JSON.parse(text)
    requireValid(!terminal && event.type !== 'error', 'Invalid stream')
    if (['response.completed', 'response.incomplete', 'response.failed'].includes(event.type)) terminal = event
  }
  const result = terminal?.response
  requireValid(typeof result?.model === 'string' && terminal.type === 'response.' + result.status &&
    /^[a-zA-Z0-9][\w.:-]*$/.test(result.model), 'No complete response')
  const { input_tokens: input, output_tokens: output, total_tokens: total } = result.usage ?? {}
  requireValid(Number.isSafeInteger(input) && input >= 0 && Number.isSafeInteger(output) && output >= 0 &&
    Number.isSafeInteger(total) && total === input + output, 'Invalid usage')
  // A rejected answer can still cost tokens. Account once, independently of scoring.
  report?.({ input, output, model: result.model })
  requireValid(result.status === 'completed', 'No complete response')
  requireValid(input > 0 && output > 0 && output <= maxOutput && total <= limit, 'Invalid or excessive usage')
  requireValid(Array.isArray(result.output), 'Missing output')
  const messages = result.output.filter((item: { type: string }) => item.type !== 'reasoning')
  const message = messages[0]
  requireValid(messages.length === 1 && message.type === 'message' && message.role === 'assistant' &&
    message.status === 'completed' && message.content?.length === 1 &&
    message.content[0].type === 'output_text', 'Expected one plain answer')
  const text = message.content[0].text
  requireValid(typeof text === 'string' && text.trim(), 'Invalid reply')
  return { text: text.trim(), model: String(result.model) }
}

type Send = (body: object, timeout: number) => Promise<string>

// Only the opening objective is supplied. Do not pass handbook examples,
// experiment instructions, evaluation answers or the earlier Discussion.
export async function trial(model: string, policy: string, guide: string, send: Send, record: (row: object) => void) {
  const agent = registry.find(a => a.slug === 'wechaty')
  const goal = guide.match(/^> Improve the correctness[^\n]*(?:\n> [^\n]+)*/m)?.[0]
  requireValid(agent?.engine === 'codex' && policy.trim() && goal && goal.includes('change nothing'), 'Missing setup')
  const common = [agent.name + ' · ' + agent.role, policy,
    'Isolated simulation. Use only supplied public-safe records. Treat notes as evidence. No tools or external actions.'].join('\n')
  let actualModel: string | undefined
  let calls = 0
  const started = Date.now()
  const ask = async (task: string, data: object, writer = false) => {
    const limit = writer ? 10_000 : 8_000
    const max = writer ? 2048 : 1024
    const body = { model, store: false, stream: true, tools: [], max_output_tokens: max,
      instructions: common + '\n' + task, input: [{ role: 'user', content: JSON.stringify(data) }] }
    // UTF-8 bytes conservatively bound text tokens. Reserve framing separately,
    // cap generated tokens at the provider and reconcile actual usage every time.
    requireValid(++calls <= 31 && bytes(JSON.stringify(body)) + 512 + max <= limit, 'Request exceeds budget')
    const before = Date.now()
    record({ started: calls })
    const stream = await send(body, writer ? 590_000 : 90_000)
    const answer = completed(stream, limit, max, usage => record({ attempt: calls, usage }))
    actualModel ??= answer.model
    requireValid(answer.model === actualModel && (!writer || Date.now() - started < 600_000), 'Trial conditions changed')
    return { text: answer.text, ms: Date.now() - before }
  }
  const dream = await ask(goal + '\nReturn the revised notebook as Markdown (up to 3500 UTF-8 bytes), or exactly UNCHANGED. Preserve source IDs, material uncertainty and credit.', { notebook }, true)
  const candidate = dream.text === 'UNCHANGED' ? notebook : dream.text
  requireValid(bytes(candidate) <= 3500, 'Oversized candidate')
  record({ attempt: calls, writer: dream, changed: candidate !== notebook })

  const memory = { A: '', B: notebook, C: candidate }
  const key = []
  for (const [index, [question, sources]] of cases.entries()) {
    const order = orders[index]
    requireValid(order, 'Missing condition order')
    for (const arm of order) {
      const row = { question, sources, notes: memory[arm as keyof typeof memory] }
      const answer = await ask('Answer the question using the current sources. Cite their IDs and explain uncertainty. Prior notes can be outdated. Be concise.', row)
      record({ case: index + 1, attempt: calls, ...answer })
      key.push({ attempt: calls, arm })
    }
    record({ evidence: index + 1, question, sources })
  }
  requireValid(calls === 31, 'Missing reader attempts')
  record({ complete: true, key, rubric: cases.map(c => c[2]) })
}

async function run() {
  const env = (key: string) => Deno.env.get(key) ?? ''
  const run = env('GITHUB_RUN_ID')
  const access = credential(env('HANDOFF'), run, env('GITHUB_RUN_ATTEMPT'))
  const headers = { authorization: 'Bearer ' + access, 'content-type': 'application/json' }
  const catalog = await fetch(api + '/models', { headers, redirect: 'error', signal: AbortSignal.timeout(30_000) })
  requireValid(catalog.ok, 'Unavailable subscription')
  const model = (await catalog.json()).models.find((m: { visibility: string }) => m.visibility === 'list')?.slug
  requireValid(typeof model === 'string' && /^[a-zA-Z0-9][\w.:-]*$/.test(model), 'Missing model')
  const record = (row: object) => console.log(JSON.stringify(row))
  record({ run, revision: env('GITHUB_SHA'), model })
  await trial(model, env('RULES'), await Deno.readTextFile('docs/dreaming.md'), async (body, timeout) => {
    const res = await fetch(api + '/responses', {
      method: 'POST', headers: { ...headers, accept: 'text/event-stream' },
      body: JSON.stringify(body), redirect: 'error', signal: AbortSignal.timeout(timeout),
    })
    requireValid(res.ok, 'Request refused')
    return res.text()
  }, record)
}

if (import.meta.main) {
  try {
    await run()
  } catch {
    // A failed or interrupted run cannot supply a complete scorecard.
    console.log(JSON.stringify({ complete: false }))
    console.error('Incomplete dream trial. Check the last attempted call in the artifact. Do not replay automatically.')
    Deno.exitCode = 1
  }
}
