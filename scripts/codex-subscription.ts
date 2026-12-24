/** By Codex · OpenAI for Huanᶜ 🧠
 * Test ChatGPT plan inference with stock Codex without loading a personal profile (#3448).
 * getAccessToken owns portable renewal. The macOS CLI supplies browser login,
 * Keychain storage and the scodex launcher. Only provision creates a separate runner grant.
 * The launcher is unsandboxed. Any process under this user can request a token.
 * Deno 2.7+ checks this npm: entry point separately from Node's tsconfig. Keep the
 * offline self-test in this file so reviewers can test the same pinned URL they run.
 * @see https://developers.openai.com/siwc/token-sharing-open-source/sign-in
 */
import { Buffer } from 'node:buffer'
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { Code, GError } from 'npm:gerror@2.5.0'
import { createRemoteJWKSet, jwtVerify } from 'npm:jose@6.1.3'

const { Deno } = globalThis
const issuer = 'https://auth.openai.com'
const resource = 'https://api.openai.com/v1'
const requested = 'openid profile email offline_access resource.invoke chatgpt.tokens.use.direct'
const service = 'org.wechaty.codex-subscription'
const nonce = () => randomBytes(32).toString('base64url')
const timeout = () => AbortSignal.timeout(30_000)
function check(ok: unknown, message: string, code: Code = Code.InvalidArgument): asserts ok {
  if (!ok) throw new GError(message, { code })
}

/** Portable plan grant. Both time fields are Unix milliseconds. Keep the whole record secret. */
export type Grant = {
  issuer: string
  resource: string
  client: string
  subject: string
  access: string
  refresh: string
  scope: string
  expires: number
  earliest: number
}

/** Reject unexpected permissions and require renewable plan inference on every grant. */
function validateScope(scope: string) {
  check(typeof scope === 'string', 'Missing OAuth scope')
  const scopes = scope.split(/\s+/).filter(Boolean)
  check(scopes.every(s => requested.split(' ').includes(s)), 'Unexpected OAuth scope', Code.PermissionDenied)
  check(scopes.includes('chatgpt.tokens.use.direct'), 'Plan sharing was not granted. To enable it, run login --consent.', Code.PermissionDenied)
  for (const s of ['resource.invoke', 'offline_access']) {
    check(scopes.includes(s), 'Missing grant for ' + s, Code.PermissionDenied)
  }
}

/** Bind the single-use code to the registered client after loopback state validation. */
function callback(params: URLSearchParams, previous?: string) {
  const client = params.get('client_id') ?? previous
  const code = params.get('code')
  check(!params.has('error') && code && params.getAll('code').length === 1, 'Authorization failed')
  check(client && /^[\w-]{1,200}$/.test(client) && client !== 'dynamic_agent_client' &&
    params.getAll('client_id').length <= 1 && (!previous || previous === client), 'Invalid registration')
  return { code, client }
}

/** Trust only the configured issuer and same-origin OAuth endpoints. */
async function discovery() {
  const res = await fetch(issuer + '/.well-known/openid-configuration', { redirect: 'error', signal: timeout() })
  check(res.ok, 'Discovery failed, HTTP ' + res.status, Code.Unavailable)
  const config = await res.json()
  check(config.issuer === issuer, 'Invalid issuer')
  for (const key of ['authorization_endpoint', 'token_endpoint', 'jwks_uri', 'revocation_endpoint']) {
    if (key === 'revocation_endpoint' && !config[key]) continue
    check(new URL(config[key]).origin === issuer, 'Unexpected OAuth endpoint')
  }
  return config as Record<string, string>
}

/** Preserve registration on retry. Ask for plan consent only on explicit user request. */
function loginOptions(url: URL, previous: string | undefined, consent: boolean) {
  if (!previous) url.searchParams.set('agent_name_hint', 'Wechaty Codex Subscription')
  if (consent) url.searchParams.set('prompt', 'consent')
}

/** Bind the browser response to this ephemeral loopback listener, PKCE verifier and nonce. */
async function authorize(endpoint: string, host: string, previous: string | undefined, consent: boolean) {
  const state = nonce(), verifier = nonce(), challenge = nonce()
  const done = Promise.withResolvers<URLSearchParams>()
  const server = Deno.serve({ hostname: '127.0.0.1', port: 0, onListen() {} }, req => {
    const url = new URL(req.url)
    const q = url.searchParams
    if (req.method !== 'GET' || url.pathname !== '/auth/callback' ||
        q.getAll('state').length !== 1 || q.get('state') !== state) {
      return new Response('Invalid callback', { status: 400 })
    }
    done.resolve(q)
    return new Response('Return to your terminal to check sign-in.', {
      headers: { Connection: 'close', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' },
    })
  })
  const timer = setTimeout(() => done.reject(new GError('Login timed out', { code: Code.DeadlineExceeded })), 300_000)
  try {
    const redirect_uri = 'http://127.0.0.1:' + server.addr.port + '/auth/callback'
    const url = new URL(endpoint)
    url.search = new URLSearchParams({
      client_id: previous ?? 'dynamic_agent_client', response_type: 'code',
      redirect_uri, resource, ext_agent_host_id: host, scope: requested, state, nonce: challenge,
      code_challenge_method: 'S256',
      code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    }).toString()
    loginOptions(url, previous, consent)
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
    // An idle browser socket must not keep a completed login open.
    const stop = Promise.withResolvers<void>()
    const deadline = setTimeout(() => stop.resolve(), 2000)
    try {
      await Promise.race([server.shutdown(), stop.promise])
    } finally {
      clearTimeout(deadline)
    }
  }
}

/** Verify the identity on sign-in and on rotation when a new ID token is issued.
 * Only a refresh may inherit scope and subject from an authenticated grant.
 */
async function exchange(provider: Record<string, string>, client: string,
  fields: Record<string, string>, previous?: Grant, challenge?: string): Promise<Grant> {
  const res = await fetch(provider.token_endpoint, {
    method: 'POST', redirect: 'error', signal: timeout(),
    body: new URLSearchParams({ ...fields, client_id: client, resource }),
  })
  check(res.ok, 'Token exchange failed, HTTP ' + res.status,
    res.status === 429 ? Code.ResourceExhausted : res.status >= 500 ? Code.Unavailable : Code.Unauthenticated)
  const data = await res.json()
  const scope = data.scope ?? (challenge ? undefined : previous?.scope)
  validateScope(scope)
  check(data.token_type?.toLowerCase() === 'bearer' &&
    typeof data.access_token === 'string' && /^\S+$/.test(data.access_token) &&
    typeof data.refresh_token === 'string' && /^\S+$/.test(data.refresh_token) &&
    Number.isFinite(data.expires_in) && data.expires_in > 0, 'Incomplete token response')
  let subject = previous?.subject
  if (challenge || data.id_token !== undefined) {
    check(typeof data.id_token === 'string' && data.id_token.length > 0, 'Missing ID token')
    const keys = createRemoteJWKSet(new URL(provider.jwks_uri))
    const { payload } = await jwtVerify(data.id_token, keys, {
      issuer, audience: client, algorithms: ['RS256'], clockTolerance: 5,
      requiredClaims: ['iss', 'aud', 'sub', 'iat', 'exp'],
    })
    check(!challenge || payload.nonce === challenge, 'Invalid identity nonce')
    if (payload.azp !== undefined || (Array.isArray(payload.aud) && payload.aud.length > 1)) {
      check(payload.azp === client, 'Invalid authorized party')
    }
    check(!subject || subject === payload.sub, 'Account changed. Run logout before switching accounts.', Code.Unauthenticated)
    subject = payload.sub
  }
  check(subject, 'Missing verified identity')
  const t = data.earliest_refresh_at
  const earliest = t == null ? 0 : typeof t === 'number' ? t * 1000 : Date.parse(t)
  check(Number.isFinite(earliest) && earliest >= 0, 'Invalid renewal time')
  // Conservative rounding keeps sub-millisecond provider values inside their window.
  const grant = { issuer, resource, client, subject, access: data.access_token, refresh: data.refresh_token,
    scope, expires: Date.now() + Math.floor(data.expires_in * 1000), earliest: Math.ceil(earliest) }
  validateGrant(grant)
  return grant
}

/** Keep key material out of process listings by passing it through stdin.
 * Only interactive login may provision a missing Keychain item.
 */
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

/** Encrypt and authenticate one grant with a fresh IV for every write. */
function seal(key: Buffer, grant: Grant) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const body = cipher.update(JSON.stringify(grant))
  return Buffer.concat([iv, body, cipher.final(), cipher.getAuthTag()])
}

/** Verify the authentication tag before parsing any saved credentials. */
function unseal(key: Buffer, bytes: Uint8Array): Grant {
  const cipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12))
  cipher.setAuthTag(bytes.subarray(-16))
  // Only pre-portability local ciphertext may omit the two fixed endpoints.
  const saved = JSON.parse(Buffer.concat([cipher.update(bytes.subarray(12, -16)), cipher.final()]).toString())
  const grant = { issuer, resource, ...saved }
  if (!('issuer' in saved) && !('resource' in saved)) {
    if (typeof grant.expires === 'number') grant.expires = Math.floor(grant.expires)
    if (typeof grant.earliest === 'number') grant.earliest = Math.ceil(grant.earliest)
  }
  validateGrant(grant)
  return grant
}

/** Preserve the original UUID when migrating the initial bare identifier. */
function hostIdentifier(value: string) {
  const urn = value.startsWith('urn:uuid:') ? value : 'urn:uuid:' + value
  check(/^urn:uuid:[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(urn),
    'Invalid host identifier')
  return urn
}

/** Recover malformed registration only during interactive login. Prefer the
 * authenticated grant's client and keep a valid host even if its client is damaged.
 */
function registrationForLogin(saved: string | undefined, previous?: string) {
  let host = ''
  let client: string | undefined
  if (saved !== undefined) {
    try {
      const data = JSON.parse(saved)
      if (typeof data?.host === 'string') host = hostIdentifier(data.host)
      if (host && typeof data.client === 'string' && /^[\w-]{1,200}$/.test(data.client) &&
          data.client !== 'dynamic_agent_client') client = data.client
    } catch (error) {
      if (!(error instanceof SyntaxError || GError.hasCode(error, Code.InvalidArgument))) throw error
    }
  }
  return { host: host || hostIdentifier(crypto.randomUUID()), client: previous ?? client }
}

/** Allow 60 seconds of provider caching plus a 90-second request and 30 seconds
 * of skew. Access expiry does not imply that the refresh token has expired.
 */
function refreshDue(expires: number, earliest: number, now: number, marginMs = 180_000) {
  check(Number.isFinite(expires) && Number.isFinite(earliest), 'Invalid stored renewal times')
  if (now < earliest) {
    check(now < expires, 'Refresh unavailable. Try login again.', Code.FailedPrecondition)
    return false
  }
  return now + marginMs >= expires
}

/** The caller serializes load through save. Load reads the latest trusted snapshot.
 * Save must reject unless the entire replacement has been durably committed.
 */
export interface CredentialStore {
  load(): Promise<unknown>
  beforeExchange?(): Promise<void>
  save(grant: Grant): Promise<void>
}

/** Check structure and fixed endpoints before any provider call. The store is
 * trusted to bind the opaque tokens to the verified subject of the initial login.
 */
function validateGrant(input: unknown): asserts input is Grant {
  check(input && typeof input === 'object', 'Missing subscription grant')
  check(!('pending' in input), 'Interrupted renewal. Disable the workflow and run provision again.', Code.FailedPrecondition)
  const g = input as Partial<Grant>
  check(g.issuer === issuer && g.resource === resource, 'Unexpected subscription provider')
  check(typeof g.client === 'string' && /^[\w-]{1,200}$/.test(g.client) &&
    g.client !== 'dynamic_agent_client' && typeof g.subject === 'string' && g.subject.trim(),
    'Invalid subscription identity')
  check(typeof g.access === 'string' && /^\S+$/.test(g.access) &&
    typeof g.refresh === 'string' && /^\S+$/.test(g.refresh), 'Invalid subscription tokens')
  check(typeof g.expires === 'number' && Number.isSafeInteger(g.expires) && g.expires > 0 &&
    typeof g.earliest === 'number' && Number.isSafeInteger(g.earliest) && g.earliest >= 0,
    'Invalid stored renewal times')
  check(typeof g.scope === 'string', 'Missing OAuth scope')
  validateScope(g.scope)
}

/** Reuse a valid bearer or exchange once and await persistence before release.
 * Never return the refresh token. On an uncertain exchange or failed save, stop.
 * A writer may retry persisting the same replacement, never replay the old grant.
 */
export async function getAccessToken(store: CredentialStore, marginMs?: number) {
  let current: unknown
  try {
    current = await store.load()
  } catch {
    throw new GError('Cannot read subscription credentials', { code: Code.Unavailable })
  }
  validateGrant(current)
  let grant = current
  if (refreshDue(current.expires, current.earliest, Date.now(), marginMs)) {
    try {
      const provider = await discovery()
      await store.beforeExchange?.()
      grant = await exchange(provider, current.client, {
        grant_type: 'refresh_token', refresh_token: current.refresh,
      }, current)
    } catch (error) {
      if (GError.isGError(error)) throw error
      throw new GError('Unable to verify renewal. Check grant state before retrying.', { code: Code.Aborted })
    }
    try {
      await store.save(grant)
    } catch {
      // The foreign error may contain credential material. Never include it in output.
      throw new GError('Write-back unconfirmed. Stop and recover the grant.', { code: Code.DataLoss })
    }
  }
  check(grant.expires > Date.now(), 'Access token expired before handoff', Code.FailedPrecondition)
  return { access: grant.access, expires: grant.expires, scope: grant.scope }
}

/** Serialize refresh and atomic replacement under one process-scoped lock.
 * Logout keeps registration data. If rotation fails after the server consumes
 * a refresh token, run login to recover. Never reset a grant during a token read.
 */
async function session(action: string, consent: boolean) {
  const home = Deno.env.get('HOME')
  check(home && Deno.build.os === 'darwin', 'This experiment requires macOS and HOME')
  const dir = home + '/.codex-subscription-store'
  await Deno.mkdir(dir, { recursive: true, mode: 0o700 })
  const stat = await Deno.lstat(dir)
  check(stat.isDirectory && stat.mode !== null && !(stat.mode & 0o077), 'Credential directory must be private')
  const path = dir + '/grant.enc'
  using lock = await Deno.open(dir + '/lock', { create: true, write: true, mode: 0o600 })
  const deadline = Date.now() + 120_000
  while (!await lock.tryLock(true)) {
    check(Date.now() < deadline, 'Another subscription command is running')
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  const bytes = await Deno.readFile(path).catch(err => {
    if (!(err instanceof Deno.errors.NotFound)) throw err
  })
  check(bytes || action === 'login', 'Run login first')
  const key = await keychain(action === 'login')
  let old: Grant | undefined
  if (bytes) {
    try {
      old = unseal(key, bytes)
    } catch {
      check(action === 'login', 'Unreadable grant. Revoke the previous session in ChatGPT settings and run login.')
      console.error('Replacing an unreadable grant after sign-in. Revoke the old session in ChatGPT settings.')
    }
  }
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
  const persist = (next: Grant) => save(path, seal(key, next))
  if (action === 'login') {
    const registration = dir + '/registration.json'
    const saved = await Deno.readTextFile(registration).catch(err => {
      if (!(err instanceof Deno.errors.NotFound)) throw new GError('Cannot read registration.json. Check file permissions.', { code: Code.PermissionDenied })
      return undefined
    })
    const { host, client } = registrationForLogin(saved, old?.client)
    if (saved !== JSON.stringify({ host, client })) await save(registration, JSON.stringify({ host, client }))
    const provider = await discovery()
    const auth = await authorize(provider.authorization_endpoint, host, client, consent)
    await save(registration, JSON.stringify({ host, client: auth.client }))
    const grant = await exchange(provider, auth.client, auth.fields, old, auth.challenge)
    await persist(grant)
    return { access: grant.access, expires: grant.expires, scope: grant.scope }
  }
  return getAccessToken({ load: async () => old, save: persist })
}

/** Send the access token only to the fixed API resource and refuse redirects. */
async function api(grant: Pick<Grant, 'access'>, path: string, body?: object) {
  const res = await fetch(resource + path, {
    method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(90_000), redirect: 'error',
    headers: { authorization: 'Bearer ' + grant.access, 'content-type': 'application/json',
      accept: body ? 'text/event-stream' : 'application/json' },
    body: JSON.stringify(body),
  })
  check(res.ok, path + ' failed, HTTP ' + res.status)
  return res
}

/** Accept only a completed stream with the expected arithmetic result. */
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

/** Generate a dedicated Codex profile. Only the requested launcher runs unsandboxed. */
function profile(moduleUrl: string, store: string) {
  const args = ['run', '--no-config', '--cached-only', '--quiet', '--no-prompt',
    '--allow-env=HOME', '--allow-read=' + store, '--allow-write=' + store,
    '--allow-net=auth.openai.com', '--allow-run=/usr/bin/security', moduleUrl, 'token']
  return `# Generated by codex-subscription setup. Re-run setup to update.
model_provider = "subscription"
approval_policy = "never"
sandbox_mode = "danger-full-access"
web_search = "live"

[features]
apps = false
multi_agent = true
shell_tool = true

[model_providers.subscription]
name = "ChatGPT Subscription"
base_url = "${resource}"
wire_api = "responses"
requires_openai_auth = false

[model_providers.subscription.auth]
command = "deno"
args = ${JSON.stringify(args)}
timeout_ms = 240000
refresh_interval_ms = 60000
`
}

/** Replace only the dedicated profile and launcher, leaving the native Codex login alone. */
async function setup() {
  const store = Deno.env.get('HOME') + '/.codex-subscription-store'
  const config = store + '/profile/config.toml'
  const command = store + '/bin/scodex'
  for (const name of ['profile', 'bin']) {
    await Deno.mkdir(store + '/' + name, { recursive: true, mode: 0o700 })
  }
  await save(config, profile(import.meta.url, store))
  await save(command, `#!/bin/sh
set -eu
unset OPENAI_API_KEY CODEX_API_KEY CODEX_ACCESS_TOKEN CODEX_CONNECTORS_TOKEN OPENAI_BASE_URL
export CODEX_HOME="$HOME/.codex-subscription-store/profile"
exec codex "$@"
`, 0o700)
  console.log('Full access without approval prompts. Use on an isolated machine.')
  console.log('export PATH="$HOME/.codex-subscription-store/bin:$PATH"')
}

/** Publish a private file by same-directory rename so readers never see partial bytes. */
async function save(path: string, content: string | Uint8Array, mode = 0o600) {
  const temp = path + '.' + nonce()
  const bytes = typeof content === 'string' ? new TextEncoder().encode(content) : content
  await Deno.writeFile(temp, bytes, { createNew: true, mode })
  await Deno.rename(temp, path)
}

/** Run the public store contract with synthetic data and a local HTTP fixture.
 * No files, network, Keychain or environment permissions are needed.
 */
async function testPortableRenewal() {
  const now = Date.now()
  const base: Grant = { issuer, resource, subject: 'fixture', client: 'test-client',
    access: 'original', refresh: 'r1', scope: requested, expires: now + 3600000, earliest: 0 }
  const stale = { ...base, expires: now - 7 * 86400000 }
  let stored = base
  const trace: string[] = []
  const store: CredentialStore = {
    async load() { return structuredClone(stored) },
    async save(grant) {
      await Promise.resolve()
      stored = structuredClone(grant)
      trace.push('saved')
    },
  }
  const rotation = { token_type: 'Bearer', access_token: 'new', refresh_token: 'r2', expires_in: 3600.1234, earliest_refresh_at: 1766035897.1234 }
  let response: object = rotation
  let status = 200
  const originalFetch = globalThis.fetch
  globalThis.fetch = async (url, init) => {
    if (String(url) === issuer + '/.well-known/openid-configuration') {
      trace.push('discovery')
      return Response.json({ issuer, authorization_endpoint: issuer + '/authorize',
        token_endpoint: issuer + '/token', jwks_uri: issuer + '/keys' })
    }
    check(String(url) === issuer + '/token' && init?.method === 'POST' &&
      init.body instanceof URLSearchParams && init.body.get('grant_type') === 'refresh_token' &&
      init.body.get('refresh_token') === 'r1' && init.body.get('client_id') === base.client &&
      init.body.get('resource') === resource, 'Incorrect renewal request')
    trace.push('exchange')
    return Response.json(response, { status })
  }
  async function fails(source: CredentialStore, code: Code) {
    try { await getAccessToken(source) } catch (err) {
      if (GError.hasCode(err, code)) return
      throw err
    }
    throw new GError('Released a token after a failed operation', { code: Code.Internal })
  }
  try {
    check((await getAccessToken(store)).access === base.access, 'Fresh grant not reused')
    await fails({ ...store, async load() { throw new Deno.errors.NotFound() } }, Code.Unavailable)
    await fails({ ...store, async load() { return { pending: '42', attempt: '1' } } }, Code.FailedPrecondition)
    stored = { ...base, resource: 'https://example.invalid' }
    await fails(store, Code.InvalidArgument)
    stored = { ...base, subject: '' }
    await fails(store, Code.InvalidArgument)
    stored = { ...base, scope: requested + ' api.connectors.read' }
    await fails(store, Code.PermissionDenied)
    check(!trace.length, 'Unexpected I/O before renewal')

    stored = stale
    const result = await getAccessToken(store)
    trace.push('returned')
    check(result.access === 'new' && !('refresh' in result) && stored.refresh === 'r2' &&
      stored.subject === base.subject && result.scope === requested, 'Incomplete rotation')
    check(Number.isSafeInteger(result.expires) && stored.earliest === 1766035897124,
      'Fractional renewal times were not normalized')
    check((await getAccessToken(store)).access === 'new', 'Successor was not reusable')
    check(trace.join() === 'discovery,exchange,saved,returned', 'Wrong write-back order or duplicate exchange')

    trace.length = 0
    stored = stale
    await fails({ ...store, async save() {
      trace.push('write failed')
      throw new Deno.errors.PermissionDenied('fixture')
    } }, Code.DataLoss)
    check(trace.join() === 'discovery,exchange,write failed', 'Retried a consumed token')

    trace.length = 0
    const writes: object[] = []
    const short = { ...base, expires: now + 5 * 60_000 }
    check((await getAccessToken({ ...store, async load() { return short } })).access === base.access,
      'Local use refreshed too soon')
    await renew(JSON.stringify(short), '42', '1', async (name, data) => {
      trace.push(name)
      writes.push(data)
    })
    check(trace.join() === 'discovery,CODEX_SUBSCRIPTION_JSON,exchange,CODEX_SUBSCRIPTION_JSON,CODEX_ACCESS_42_1' &&
      'pending' in writes[0] && 'refresh' in writes[1] && writes[1].refresh === 'r2' &&
      !('refresh' in writes[2]), 'Unsafe runner handoff')
    trace.length = 0
    await renew(JSON.stringify(base), '43', '2', async name => { trace.push(name) })
    check(trace.join() === 'CODEX_ACCESS_43_2', 'Rewrote fresh grant')
    let snapshot = ''
    await renew(JSON.stringify(base), '43', '2', async (name, data) => {
      check(name === 'CODEX_ACCESS' && !('refresh' in data), 'Shared handoff leaked the rotating grant')
      snapshot = JSON.stringify(data)
    }, '')
    check(snapshot === JSON.stringify({ access: base.access, expires: base.expires }), 'Missing shared access')
    await renew(JSON.stringify(base), '43', '3', async () => { check(false, 'Rewrote unchanged access') }, snapshot)
    trace.length = 0
    await renew(JSON.stringify({ ...short, earliest: now + 60_000 }), '44', '1', async name => { trace.push(name) })
    check(trace.join() === 'CODEX_ACCESS_44_1', 'Hosted renewal ignored provider refresh floor')
    trace.length = 0
    response = { ...rotation, scope: requested + ' api.connectors.invoke' }
    await fails(store, Code.PermissionDenied)
    response = { ...rotation, refresh_token: '' }
    await fails(store, Code.InvalidArgument)
    response = { ...rotation, refresh_token: 'bad token' }
    await fails(store, Code.InvalidArgument)
    status = 400
    await fails(store, Code.Unauthenticated)
    status = 503
    await fails(store, Code.Unavailable)
    check(!trace.includes('saved'), 'Invalid rotation reached storage')
  } finally {
    globalThis.fetch = originalFetch
  }
}

/** Exercise production parsing, timing and encryption with synthetic data and no permissions. */
async function selfTest() {
  function rejects(fn: () => unknown) {
    try { fn() } catch { return }
    throw new GError('Expected rejection', { code: Code.Internal })
  }
  const retry = new URL(issuer)
  loginOptions(retry, 'existing', false)
  check(!retry.searchParams.has('prompt'), 'Unexpected consent prompt')
  loginOptions(retry, 'existing', true)
  check(retry.searchParams.get('prompt') === 'consent' && !retry.searchParams.has('agent_name_hint'),
    'Consent recovery must reuse the existing client')
  const uuid = crypto.randomUUID()
  const urn = 'urn:uuid:' + uuid
  check(hostIdentifier(uuid) === urn && hostIdentifier(urn) === urn, 'Host registration changed')
  rejects(() => hostIdentifier('invalid'))
  for (const bad of ['{', 'null', '{}', '{"host":1}', '{"host":"broken"}']) {
    const restored = registrationForLogin(bad, 'existing')
    check(restored.client === 'existing' && restored.host.startsWith('urn:uuid:'), 'Registration recovery failed')
  }
  const saved = JSON.stringify({ host: uuid, client: 'registered' })
  check(registrationForLogin(saved).client === 'registered', 'Forgot previous client')
  check(registrationForLogin(saved, 'active').client === 'active', 'Ignored authenticated client')
  const damaged = registrationForLogin(JSON.stringify({ host: uuid, client: 123 }))
  check(damaged.host === urn && !damaged.client, 'Damaged client changed host')
  check(!refreshDue(180001, 0, 0) && refreshDue(180000, 0, 0), 'Wrong renewal boundary')
  check(!refreshDue(100, 50, 49) && refreshDue(100, 50, 50), 'Wrong earliest renewal')
  check(refreshDue(3600000, 0, 7 * 86400000), 'Missed renewal after idle week')
  rejects(() => refreshDue(100, 200, 100))
  const config = profile('file:///helper.ts', '/private dir')
  check(!/^(model|(?:model|plan_mode)_reasoning_effort)\s*=/m.test(config), 'Expected Codex defaults')
  for (const setting of ['model_provider = "subscription"', 'approval_policy = "never"', 'sandbox_mode = "danger-full-access"',
    'apps = false', 'requires_openai_auth = false', '"file:///helper.ts","token"']) {
    check(config.includes(setting), 'Missing setting ' + setting)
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
  const bytes = seal(key, { issuer, resource, client: 'test', subject: 'demo', scope: requested,
    access: 'fixture', refresh: 'fixture', earliest: 0, expires: 1 })
  check(unseal(key, bytes).client === 'test', 'Storage round trip failed')
  const { issuer: _issuer, resource: _resource, ...legacy } = unseal(key, bytes)
  const migrated = unseal(key, seal(key, { ...legacy, expires: 4.9, earliest: 1.1 } as Grant))
  check(migrated.expires === 4 && migrated.earliest === 2, 'Legacy timestamp migration failed')
  bytes[12] ^= 1
  rejects(() => unseal(key, bytes))
  const delta = 'data: {"type":"response.output_text.delta","delta":"56088"}\n'
  rejects(() => answer(delta))
  answer(delta + 'data: {"type":"response.completed"}\n')
  await testPortableRenewal()
  console.log('Offline checks passed')
}

const subscription = 'CODEX_SUBSCRIPTION_JSON'
type Writer = (name: string, data: object) => Promise<void>

/** Pipe JSON to gh. Never put a bearer in argv, logs or a workspace file. */
function environmentWriter(repo: string): Writer {
  check(/^[\w.-]+\/[\w.-]+$/.test(repo), 'Expected OWNER/REPO')
  return async (name, data) => {
    const child = new Deno.Command('gh', {
      args: ['secret', 'set', name, '--repo', 'github.com/' + repo, '--env', 'silicon'],
      stdin: 'piped', stdout: 'null', stderr: 'null', signal: timeout(),
    }).spawn()
    const stream = child.stdin.getWriter()
    try {
      await stream.write(new TextEncoder().encode(JSON.stringify(data)))
    } finally {
      await stream.close()
    }
    check((await child.status).success, 'Cannot update silicon environment secret', Code.Unavailable)
  }
}

/** Use a dedicated registration so local scodex never races the hosted writer. */
async function provision() {
  check(Deno.args.length === 3 && Deno.args[1] === '--repo', 'Usage: provision --repo OWNER/REPO')
  const repo = Deno.args[2]
  const write = environmentWriter(repo)
  check(Deno.stdin.isTerminal() && confirm('Replace ' + subscription + ' in github.com/' + repo +
    ' environment silicon? Confirm the workflow is idle and you trust every workflow admitted to this environment.'), 'Cancelled')
  const provider = await discovery()
  const auth = await authorize(provider.authorization_endpoint, hostIdentifier(crypto.randomUUID()), undefined, true)
  const grant = await exchange(provider, auth.client, auth.fields, undefined, auth.challenge)
  await write(subscription, grant)
  console.log('Provisioned', repo, 'silicon', subscription)
}

/** Only the serialized job reads this snapshot. Invalidate it before exchange so
 * cancellation cannot replay a consumed refresh token. Recovery is provision.
 */
async function renew(snapshot: string, run: string, attempt: string, write: Writer, shared?: string) {
  check(/^[1-9]\d*$/.test(run) && /^[1-9]\d*$/.test(attempt), 'Missing workflow identity')
  // Budget ten minutes for hosted setup and forty for execution when refresh is allowed.
  const hostedMarginMs = 50 * 60_000
  let renewed = false
  let earliest = 0
  const { access, expires } = await getAccessToken({
    async load() {
      const grant = JSON.parse(snapshot)
      earliest = grant?.earliest
      return grant
    },
    beforeExchange: () => write(subscription, { pending: run, attempt }),
    async save(grant) {
      await write(subscription, grant)
      earliest = grant.earliest
      renewed = true
    },
  }, hostedMarginMs)
  const now = Date.now()
  const next = Math.max(earliest, expires - hostedMarginMs)
  const waitSeconds = (time: number) => Math.max(0, Math.ceil((time - now) / 1000))
  console.log(`Codex ${renewed ? 'renewed' : 'reused'}: ${Math.floor((expires - now) / 1000)}s token lifetime remaining, ` +
    `provider allows refresh in ${waitSeconds(earliest)}s, next renewal due in ${waitSeconds(next)}s`)
  // Recover an interrupted snapshot publication from the authoritative grant without replaying it.
  if (shared !== undefined) {
    const snapshot = { access, expires }
    if (shared !== JSON.stringify(snapshot)) await write('CODEX_ACCESS', snapshot)
    return
  }
  await write('CODEX_ACCESS_' + run + '_' + attempt, { access, expires, run, attempt })
}

/** Keep token output exclusive to the noninteractive provider command. */
async function main(action: string) {
  if (action === 'provision') return provision()
  if ((action === 'renew' || action === 'share') && Deno.args.length === 1) {
    const env = (name: string) => Deno.env.get(name) ?? ''
    check(env('GITHUB_ACTIONS') === 'true', 'Runner only')
    return renew(env(subscription), env('GITHUB_RUN_ID'), env('GITHUB_RUN_ATTEMPT'), environmentWriter(env('GITHUB_REPOSITORY')), action === 'share' ? env('CODEX_ACCESS') : undefined)
  }
  const consent = action === 'login' && Deno.args[1] === '--consent'
  check(Deno.args.length <= (consent ? 2 : 1), 'Only login accepts --consent')
  if (action === 'self-test') return selfTest()
  check(['login', 'setup', 'status', 'token', 'model', 'test', 'logout'].includes(action),
    'Usage: provision --repo OWNER/REPO | login [--consent] | setup | status | model | test | token | logout | self-test')
  if (action === 'token') check(!Deno.stdout.isTerminal(), 'Use token through Codex auth.command only')
  const grant = await session(action, consent)
  if (!grant) return console.log('Disconnected')
  if (action === 'token') return console.log(grant.access)
  if (action === 'login') return console.log('Signed in. Granted scopes', grant.scope)
  if (action === 'setup') return setup()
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
    console.error(GError.isGError(err) ? err.message : 'Subscription command failed (' +
      (err instanceof Error ? err.name : 'unknown') + ')')
    Deno.exitCode = 1
  }
  // The grant is saved, the lock released and the listener closed. Do not let
  // pending runtime handles keep the one-shot browser command alive.
  if (['login', 'provision'].includes(Deno.args[0])) Deno.exit(Deno.exitCode)
}
