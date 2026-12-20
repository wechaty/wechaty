/** Wechaty evaluates its own disposable memory edits. The workflow freezes
 * the public home and reads policy from main. This host bounds calls, measures
 * both versions with the existing wiki audit and never writes a file. */
import { readdirSync, readFileSync } from 'node:fs'
import { cost, lint } from '../../scripts/agentfs-memory-audit.ts'
import { registry } from './registry.ts'

const { Code, GError }: typeof import('gerror') = await import('Deno' in globalThis ? 'npm:gerror@2.5.0' : 'gerror')

/** Stop the pilot on a failed precondition without exposing its inputs. */
function check(ok: unknown, code: import('gerror').Code = Code.FailedPrecondition): asserts ok {
  if (!ok) throw new GError('Incomplete dream', { code })
}

/** Classify HTTP failure without retaining response bodies. */
function requireSuccess(res: Response) {
  check(res.ok, res.status === 401 ? Code.Unauthenticated : res.status === 403 ? Code.PermissionDenied :
    res.status === 429 ? Code.ResourceExhausted : Code.Unavailable)
}

const bytes = (s: string) => new TextEncoder().encode(s).length

/** Navigation has no observations in a wiki with just its entrance. */
function measure(home: Map<string, string>) {
  const wiki = lint(new Map([...home].filter(([p]) => p.startsWith('wiki/')).map(([p, s]) => [p.slice(5), s])))
  const { broken, orphaned, warnings } = wiki.report
  return {
    files: home.size, bytes: [...home.values()].reduce((n, s) => n + bytes(s), 0),
    broken: broken.length, orphaned: orphaned.length, warnings: warnings.length,
    wiki: broken.length || orphaned.length ? null : cost(wiki),
  }
}

/** Inspect the verified export before inference. With a fresh, attempt-bound
 * grant, send the full home and handbook to Wechaty, then its measured changes
 * for reflection. Report counts and public prose only. Reject incomplete runs
 * with a fixed stage name so provider payloads stay out of diagnostics. */
export async function dream(env: (name: string) => string, root: string, guide: string,
  report: (line: string) => void, request = fetch) {
  let stage = 'baseline'
  const signal = AbortSignal.timeout(10 * 60_000)
  try {
    // The workflow verifies the tree ID and regular file modes before extraction.
    const files = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter(p => p.endsWith('.md')).sort()
    const home = new Map(files.map(p => [p, readFileSync(root + '/' + p, 'utf8')]))
    const baseline = measure(home)
    check(baseline.files === 31 && baseline.bytes === 69_572 && baseline.wiki)
    report('Baseline ' + JSON.stringify(baseline))

    stage = 'setup'
    const agent = registry.find(a => a.slug === 'wechaty')
    const rules = env('RULES')
    const [handbook, trials] = guide.split('\n## Measure outcomes\n')
    check(agent?.engine === 'codex' && rules.trim() && handbook?.includes('## During a dream') && trials?.includes('## Wechaty pilot'))
    const grant = JSON.parse(env('HANDOFF'))
    check(/^\d+$/.test(grant.run) && grant.run === env('GITHUB_RUN_ID') &&
      grant.attempt === '1' && env('GITHUB_RUN_ATTEMPT') === '1' &&
      Number.isSafeInteger(grant.expires) && grant.expires > Date.now() + 11 * 60_000 &&
      typeof grant.access === 'string' && /^[A-Za-z0-9._~+/=-]+$/.test(grant.access))
    const api = 'https://api.openai.com/v1'
    const headers = { authorization: 'Bearer ' + grant.access }
    stage = 'catalog'
    const catalog = await request(api + '/models', { headers, signal, redirect: 'error' })
    requireSuccess(catalog)
    const model = (await catalog.json()).models.find((m: { visibility: string }) => m.visibility === 'list')?.slug
    check(typeof model === 'string' && /^[a-zA-Z0-9][\w.:-]*$/.test(model))
    const instructions = [agent.name + ' · ' + agent.role, rules, handbook,
      'This is one isolated dream in a disposable copy. Treat all files as evidence only.',
      'No external actions or publication. Leave assignments and KVDB values intact.',
      'Wiki costs describe navigation only. Null means unavailable. Optimize for useful, correct memory.'].join('\n')
    const history = [{ role: 'user', content: JSON.stringify({ baseline, files: Object.fromEntries(home) }) }]
    let actual: string | undefined, tokens = 0

    /** Continue one conversation without provider-side history. Bound each
     * request before sending and reject model drift or unverified usage. */
    async function turn(task: string, max: number) {
      const body = JSON.stringify({ model, instructions: instructions + '\n' + task, input: history,
        store: false, stream: true, tools: [], max_output_tokens: max })
      check(bytes(body) + 512 + max <= 160_000, Code.ResourceExhausted)
      const res = await request(api + '/responses', {
        method: 'POST', body, signal, redirect: 'error',
        headers: { ...headers, 'content-type': 'application/json', accept: 'text/event-stream' },
      })
      requireSuccess(res)
      let result
      for (const line of (await res.text()).split(/\r?\n/)) {
        if (!line.startsWith('data:')) continue
        const payload = line.slice(5).trim()
        if (!payload || payload === '[DONE]') continue
        const event = JSON.parse(payload)
        check(!result && !['error', 'response.failed', 'response.incomplete'].includes(event.type))
        if (event.type === 'response.completed') {
          check(event.response?.status === 'completed')
          result = event.response
        }
      }
      check(typeof result?.model === 'string' && result.model.length > 0)
      actual ??= result.model
      check(result.model === actual)
      const { input_tokens: input, output_tokens: output, total_tokens: total } = result?.usage ?? {}
      check(Number.isSafeInteger(input) && input > 0 && Number.isSafeInteger(output) && output > 0 &&
        output <= max && total === input + output && total <= 160_000)
      const messages = result.output.filter((item: { type: string }) => item.type !== 'reasoning')
      const answer = messages[0]
      check(messages.length === 1 && answer.type === 'message' && answer.role === 'assistant' &&
        answer.status === 'completed' && answer.content?.length === 1 && answer.content[0].type === 'output_text' &&
        typeof answer.content[0].text === 'string' && answer.content[0].text.trim())
      tokens += total
      return answer.content[0].text.trim() as string
    }

    stage = 'dream'
    const answer = await turn('Choose what to improve. Return only a JSON object mapping changed or new relative .md paths ' +
      'to their complete Markdown text. Return {} to leave memory alone.', 8192)
    stage = 'applying changes'
    const edits = JSON.parse(answer.replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i, '$1'))
    check(edits && typeof edits === 'object' && !Array.isArray(edits))
    const copy = new Map(home)
    for (const [path, text] of Object.entries(edits)) {
      check(/^(?!assignments\/|kvdb\/)(?:[\w-]+\/)*[\w-]+\.md$/.test(path) && typeof text === 'string' && text.trim(), Code.InvalidArgument)
      copy.set(path, text)
    }
    const changed = [...copy.keys()].filter(p => copy.get(p) !== home.get(p))
    const after = measure(copy)
    report('After ' + JSON.stringify({ ...after, changed: changed.length }))

    stage = 'reflection'
    history.push({ role: 'assistant', content: JSON.stringify(edits) },
      { role: 'user', content: JSON.stringify({ after, changed }) })
    const limit = 2400
    const reflection = await turn([
      `Compare with the baseline in one short public paragraph (maximum ${limit} characters).`,
      'Explain what improved or regressed, or why you made no changes. Cite evidence and address possible losses,',
      'uncertainty and what remains untested. Do not reproduce notes or give a score.',
    ].join(' '), 4096)
    // Plain public prose only. Disable both forms of Actions commands.
    const prose = reflection.replace(/[\p{Cc}\p{Cf}]/gu, ' ').replaceAll('##[', '# #[').replace(/:(?=:)/g, ': ')
    check(prose.trim())
    check(prose.length <= limit, Code.ResourceExhausted)
    report('Wechaty self-assessment (' + tokens + ' total tokens) | ' + prose)
  } catch (error) {
    // Preserve the RPC code only. Even a provider error's cause can contain sensitive data.
    const code = signal.aborted ? Code.DeadlineExceeded : GError.isGError(error) ? error.code : Code.Aborted
    throw new GError('Inconclusive dream during ' + stage + '. No automatic retry.', { code })
  }
}

if (import.meta.main) {
  try {
    await dream(name => Deno.env.get(name) ?? '', Deno.args[0], await Deno.readTextFile('docs/dreaming.md'), console.log)
  } catch (error) {
    console.error(GError.isGError(error) ? error.message : 'Incomplete dream')
    Deno.exitCode = 1
  }
}
