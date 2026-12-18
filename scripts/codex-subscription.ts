// By Codex · OpenAI for Huanᶜ 🧠
// Local macOS experiment for #3448. Deno 2.7+, no daemon or native Codex login.
// login | status | model | test | token (auth.command only) | logout | self-test
// Protocol reference https://developers.openai.com/siwc/token-sharing-open-source/sign-in
// Keep this under a separate OS user for sensitive accounts. The same user can
// invoke token. Neither a scope list nor disabling Apps proves backend isolation.
import { Buffer } from 'node:buffer'
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { createRemoteJWKSet, jwtVerify } from 'npm:jose@6.1.3'

const issuer = 'https://auth.openai.com'
const resource = 'https://api.openai.com/v1'
const requested = 'openid profile email offline_access resource.invoke chatgpt.tokens.use.direct'
const service = 'org.wechaty.codex-subscription'
const nonce = () => randomBytes(32).toString('base64url')
const timeout = () => AbortSignal.timeout(30_000)
class Failure extends Error {}
function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Failure(message)
}

type Grant = {
  client: string
  subject: string
  access: string
  refresh: string
  scope: string
  expires: number
  earliest: number
}

function validateScope(scope: string) {
  check(typeof scope === 'string', 'Missing OAuth scope')
  const scopes = scope.split(/\s+/).filter(Boolean)
  check(scopes.every(s => requested.split(' ').includes(s)), 'Unexpected OAuth scope')
  for (const s of ['resource.invoke', 'chatgpt.tokens.use.direct', 'offline_access']) {
    check(scopes.includes(s), 'Missing grant for ' + s)
  }
}

function callback(params: URLSearchParams, previous?: string) {
  const client = params.get('client_id') ?? previous
  const code = params.get('code')
  check(!params.has('error') && code && params.getAll('code').length === 1, 'Authorization failed')
  check(client && /^[\w-]{1,200}$/.test(client) && client !== 'dynamic_agent_client' &&
    params.getAll('client_id').length <= 1 && (!previous || previous === client), 'Invalid registration')
  return { code, client }
}

async function discovery() {
  const res = await fetch(issuer + '/.well-known/openid-configuration', { redirect: 'error', signal: timeout() })
  check(res.ok, 'Discovery failed, HTTP ' + res.status)
  const config = await res.json()
  check(config.issuer === issuer, 'Invalid issuer')
  for (const key of ['authorization_endpoint', 'token_endpoint', 'jwks_uri', 'revocation_endpoint']) {
    if (key === 'revocation_endpoint' && !config[key]) continue
    check(new URL(config[key]).origin === issuer, 'Unexpected OAuth endpoint')
  }
  return config as Record<string, string>
}

async function authorize(endpoint: string, previous?: string) {
  const state = nonce(), verifier = nonce(), challenge = nonce()
  const done = Promise.withResolvers<URLSearchParams>()
  const server = Deno.serve({ hostname: '127.0.0.1', port: 0, signal: AbortSignal.timeout(305_000), onListen() {} }, req => {
    const url = new URL(req.url)
    const q = url.searchParams
    if (req.method !== 'GET' || url.pathname !== '/auth/callback' ||
        q.getAll('state').length !== 1 || q.get('state') !== state) {
      return new Response('Invalid callback', { status: 400 })
    }
    done.resolve(q)
    return new Response('Return to your terminal to check sign-in.', {
      headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' },
    })
  })
  const timer = setTimeout(() => done.reject(new Failure('Login timed out')), 300_000)
  try {
    const redirect_uri = 'http://127.0.0.1:' + server.addr.port + '/auth/callback'
    const url = new URL(endpoint)
    url.search = new URLSearchParams({
      client_id: previous ?? 'dynamic_agent_client', response_type: 'code',
      redirect_uri, resource, scope: requested, state, nonce: challenge,
      code_challenge_method: 'S256',
      code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    }).toString()
    if (!previous) url.searchParams.set('agent_name_hint', 'Wechaty Codex Subscription')
    const opened = await new Deno.Command('/usr/bin/open', {
      args: [url.href], stdout: 'null', stderr: 'null', signal: timeout(),
    }).output()
    check(opened.success, 'Could not open the browser')
    const { client, code } = callback(await done.promise, previous)
    return { client, challenge, fields: {
      grant_type: 'authorization_code', code, redirect_uri, code_verifier: verifier,
    } }
  } finally {
    clearTimeout(timer)
    await server.shutdown()
  }
}

async function exchange(provider: Record<string, string>, client: string,
  fields: Record<string, string>, previous?: Grant, challenge?: string): Promise<Grant> {
  const res = await fetch(provider.token_endpoint, {
    method: 'POST', redirect: 'error', signal: timeout(),
    body: new URLSearchParams({ ...fields, client_id: client, resource }),
  })
  check(res.ok, 'Token exchange failed, HTTP ' + res.status + '. Try login again.')
  const data = await res.json()
  const scope = data.scope ?? (challenge ? undefined : previous?.scope)
  validateScope(scope)
  check(data.token_type?.toLowerCase() === 'bearer' &&
    typeof data.access_token === 'string' && /^\S+$/.test(data.access_token) &&
    typeof data.refresh_token === 'string' && data.refresh_token &&
    Number.isFinite(data.expires_in) && data.expires_in > 0, 'Incomplete token response')
  let subject = previous?.subject
  if (challenge || data.id_token !== undefined) {
    const keys = createRemoteJWKSet(new URL(provider.jwks_uri))
    const { payload } = await jwtVerify(data.id_token, keys, {
      issuer, audience: client, algorithms: ['RS256'], clockTolerance: 5,
      requiredClaims: ['iss', 'aud', 'sub', 'iat', 'exp'],
    })
    check(!challenge || payload.nonce === challenge, 'Invalid identity nonce')
    if (payload.azp !== undefined || (Array.isArray(payload.aud) && payload.aud.length > 1)) {
      check(payload.azp === client, 'Invalid authorized party')
    }
    check(!subject || subject === payload.sub, 'Account changed')
    subject = payload.sub
  }
  check(subject, 'Missing verified identity')
  const t = data.earliest_refresh_at
  const earliest = typeof t === 'number' ? t * 1000 : Date.parse(t)
  return { client, subject, access: data.access_token, refresh: data.refresh_token,
    scope, expires: Date.now() + data.expires_in * 1000, earliest: earliest || 0 }
}

// Pass the random key through stdin, never argv. Do not replace an existing key.
async function keychain(create: boolean) {
  const read = () => new Deno.Command('/usr/bin/security', {
    args: ['find-generic-password', '-s', service, '-a', 'local', '-w'],
    signal: timeout(), stderr: 'null',
  }).output()
  let result = await read()
  if (!result.success && create && result.code === 44) {
    const child = new Deno.Command('/usr/bin/security', {
      args: ['-i'], signal: timeout(), stdin: 'piped', stdout: 'null', stderr: 'null',
    }).spawn()
    const input = child.stdin.getWriter()
    await input.write(Buffer.from('add-generic-password -s ' + service +
      ' -a local -w ' + randomBytes(32).toString('hex') + '\n'))
    await input.close()
    await child.status
    result = await read()
  }
  const hex = Buffer.from(result.stdout).toString().trim()
  check(result.success && /^[0-9a-f]{64}$/.test(hex), 'Cannot access macOS Keychain')
  return Buffer.from(hex, 'hex')
}

function seal(key: Buffer, grant: Grant) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const body = cipher.update(JSON.stringify(grant))
  return Buffer.concat([iv, body, cipher.final(), cipher.getAuthTag()])
}

function unseal(key: Buffer, bytes: Uint8Array): Grant {
  const cipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12))
  cipher.setAuthTag(bytes.subarray(-16))
  return JSON.parse(Buffer.concat([cipher.update(bytes.subarray(12, -16)), cipher.final()]).toString())
}

// Serialize refreshes across CLI processes. A failed rotation may require login again.
async function session(action: string) {
  const home = Deno.env.get('HOME')
  check(home && Deno.build.os === 'darwin', 'This experiment requires macOS and HOME')
  const dir = home + '/.codex-subscription-store'
  await Deno.mkdir(dir, { recursive: true, mode: 0o700 })
  const stat = await Deno.lstat(dir)
  check(stat.isDirectory && stat.mode !== null && !(stat.mode & 0o077), 'Credential directory must be private')
  const path = dir + '/grant.enc'
  using lock = await Deno.open(dir + '/lock', { create: true, write: true, mode: 0o600 })
  const deadline = Date.now() + 15_000
  while (!await lock.tryLock(true)) {
    check(Date.now() < deadline, 'Another subscription command is running')
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  const bytes = await Deno.readFile(path).catch(err => {
    if (!(err instanceof Deno.errors.NotFound)) throw err
  })
  check(bytes || action === 'login', 'Run login first')
  const key = await keychain(!bytes)
  const old = bytes ? unseal(key, bytes) : undefined
  if (old && action === 'logout') {
    const provider = await discovery()
    check(provider.revocation_endpoint, 'No revocation endpoint advertised')
    const res = await fetch(provider.revocation_endpoint, {
      method: 'POST', redirect: 'error', signal: timeout(),
      body: new URLSearchParams({ client_id: old.client, token: old.refresh, token_type_hint: 'refresh_token' }),
    })
    await res.body?.cancel()
    check(res.ok, 'Revocation failed. Retry logout or revoke in ChatGPT settings.')
    await Deno.remove(path)
    return
  }
  let grant: Grant
  if (action === 'login') {
    const provider = await discovery()
    const auth = await authorize(provider.authorization_endpoint, old?.client)
    grant = await exchange(provider, auth.client, auth.fields, old, auth.challenge)
  } else {
    check(old, 'Run login first')
    validateScope(old.scope)
    if (Date.now() + 60_000 < old.expires || Date.now() < old.earliest) {
      check(Date.now() < old.expires, 'Refresh unavailable. Try login again.')
      return old
    }
    grant = await exchange(await discovery(), old.client, {
      grant_type: 'refresh_token', refresh_token: old.refresh,
    }, old)
  }
  const temp = path + '.' + nonce()
  await Deno.writeFile(temp, seal(key, grant), { createNew: true, mode: 0o600 })
  await Deno.rename(temp, path)
  return grant
}

async function api(grant: Grant, path: string, body?: object) {
  const res = await fetch(resource + path, {
    method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(90_000), redirect: 'error',
    headers: { authorization: 'Bearer ' + grant.access, 'content-type': 'application/json',
      accept: body ? 'text/event-stream' : 'application/json' },
    body: JSON.stringify(body),
  })
  check(res.ok, path + ' failed, HTTP ' + res.status)
  return res
}

function answer(stream: string) {
  let output = '', completed = false
  for (const line of stream.split(/\r?\n/)) {
    if (!line.startsWith('data:')) continue
    const data = line.slice(5).trim()
    if (!data || data === '[DONE]') continue
    const event = JSON.parse(data)
    if (event.type === 'response.output_text.delta') output += event.delta
    if (event.type === 'response.completed') completed = true
  }
  check(completed && output.trim() === '56088', 'Unexpected or incomplete inference result')
  return output.trim()
}

function selfTest() {
  function rejects(fn: () => unknown) {
    try { fn() } catch { return }
    throw new Failure('Expected rejection')
  }
  validateScope(requested)
  rejects(() => validateScope(requested + ' api.connectors.invoke'))
  rejects(() => validateScope('openid offline_access resource.invoke'))
  const q = new URLSearchParams('client_id=test&code=abc')
  check(callback(q).client === 'test', 'Registration failed')
  rejects(() => callback(q, 'other'))
  q.append('code', 'second')
  rejects(() => callback(q))
  const key = randomBytes(32)
  const bytes = seal(key, { client: 'test', subject: 'demo', scope: requested,
    access: 'fixture', refresh: 'fixture', earliest: 0, expires: 1 })
  check(unseal(key, bytes).client === 'test', 'Storage round trip failed')
  bytes[12] ^= 1
  rejects(() => unseal(key, bytes))
  const delta = 'data: {"type":"response.output_text.delta","delta":"56088"}\n'
  rejects(() => answer(delta))
  answer(delta + 'data: {"type":"response.completed"}\n')
  console.log('Offline checks passed')
}

async function main(action: string) {
  if (action === 'self-test') return selfTest()
  check(['login', 'status', 'token', 'model', 'test', 'logout'].includes(action),
    'Usage: login | status | model | test | token | logout | self-test')
  if (action === 'token') check(!Deno.stdout.isTerminal(), 'Use token through Codex auth.command only')
  const grant = await session(action)
  if (!grant) return console.log('Disconnected')
  if (action === 'token') return console.log(grant.access)
  if (action === 'login') return console.log('Signed in. Granted scopes', grant.scope)
  const catalog = await (await api(grant, '/models')).json()
  const models = catalog.models.filter((m: { visibility: string }) => m.visibility === 'list')
    .map((m: { slug: string }) => m.slug)
  check(models.length && models.every((m: string) => /^[a-zA-Z0-9][\w.:-]*$/.test(m)), 'No usable models')
  if (action === 'status') {
    console.log('Granted scopes', grant.scope)
    console.log('Access token expires', new Date(grant.expires).toISOString())
    return console.log('Models', models.join(', '))
  }
  if (action === 'model') return console.log(models[0])
  const res = await api(grant, '/responses', {
    model: models[0], store: false, stream: true,
    input: [{ role: 'user', content: 'Multiply 123 by 456. Reply with just the digits.' }],
  })
  console.log(models[0], answer(await res.text()))
}

if (import.meta.main) {
  try {
    await main(Deno.args[0])
  } catch (err) {
    // Never log token responses, callback URLs, credentials or raw exception details.
    console.error(err instanceof Failure ? err.message : 'Subscription command failed (' +
      (err instanceof Error ? err.name : 'unknown') + ')')
    Deno.exitCode = 1
  }
}
