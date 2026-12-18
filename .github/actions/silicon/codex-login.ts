/**
 * Carry a refreshed Codex ChatGPT login from the agent job back to its secret (RFC #3448).
 *
 * GitHub-hosted runners are discarded after each job, so the `codex` environment
 * secret `CODEX_AUTH_JSON` is the only durable copy of the login. Codex rotates the
 * refresh token when the cached session is stale, which invalidates that copy.
 *
 * Trust boundary: the agent runs unsandboxed as the runner user, with sudo, so every
 * later step on its VM is untrusted. This module therefore has two halves:
 * - `seal` runs on the agent VM. It encrypts the file Codex left behind and deletes
 *   `CODEX_HOME`. The key derives from the original login: the agent can forge a
 *   sealed file (it holds the login anyway), but nobody without the login can read
 *   the public artifact.
 * - `persist` runs in a separate job on a fresh VM, which never executes agent output.
 *   It opens the file, accepts only a valid newer login for the same ChatGPT account,
 *   and writes it to the environment secret through `gh secret set` on stdin.
 *
 * It never prints login contents.
 */
import { spawnSync } from 'node:child_process'
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

/** Fields that identify one ChatGPT-managed login generation. */
interface Login {
  auth_mode?: unknown
  last_refresh?: unknown
  tokens?: { access_token?: unknown, refresh_token?: unknown, account_id?: unknown }
}

/** Decode a JWT `exp` claim in seconds; undefined when the token is not a readable JWT. */
function expiry(token: unknown): number | undefined {
  if (typeof token !== 'string') return
  const parts = token.split('.')
  if (parts.length !== 3 || !parts[1]) return
  try {
    const exp = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')).exp
    return Number.isFinite(exp) ? exp : undefined
  } catch {
    return
  }
}

/** Parse JSON without throwing; a malformed file is treated as absent. */
function parse(text: string): Login | undefined {
  try {
    const value = JSON.parse(text)
    return value && typeof value === 'object' ? value : undefined
  } catch {
    return
  }
}

/**
 * Return the login to store, or undefined to leave the secret untouched.
 *
 * Accept only a ChatGPT-managed login that:
 * - has a refresh token and an unexpired access token;
 * - keeps the original `tokens.account_id` when the original has one, so a run
 *   cannot swap in another account;
 * - differs from the original in its tokens or `last_refresh`.
 * Storing an invalid, older or foreign file would break every later run, so every
 * doubt resolves to "keep the secret".
 */
export function refreshedLogin(original: string, current: string, now = Date.now()): string | undefined {
  const next = parse(current)
  if (next?.auth_mode !== 'chatgpt') return
  if (typeof next.tokens?.refresh_token !== 'string' || !next.tokens.refresh_token) return
  const exp = expiry(next.tokens.access_token)
  if (exp === undefined || exp * 1000 <= now) return
  const previous = parse(original)
  const account = previous?.tokens?.account_id
  if (typeof account === 'string' && account && next.tokens.account_id !== account) return
  if (previous?.tokens?.refresh_token === next.tokens.refresh_token &&
      previous?.tokens?.access_token === next.tokens.access_token &&
      previous?.last_refresh === next.last_refresh) return
  return current
}

/** Derive the transfer key from the original login; outsiders without it cannot open a sealed file. */
function transferKey(original: string): Buffer {
  return createHash('sha256').update('wechaty codex login transfer\0').update(original).digest()
}

/** Encrypt with AES-256-GCM: 12-byte IV, 16-byte tag, then ciphertext. */
export function sealLogin(original: string, login: string): Buffer {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', transferKey(original), iv)
  const body = Buffer.concat([cipher.update(login, 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), body])
}

/** Decrypt a sealed login; undefined when the key or the data does not match. */
export function openLogin(original: string, sealed: Buffer): string | undefined {
  if (sealed.length < 28) return
  try {
    const decipher = createDecipheriv('aes-256-gcm', transferKey(original), sealed.subarray(0, 12))
    decipher.setAuthTag(sealed.subarray(12, 28))
    return Buffer.concat([decipher.update(sealed.subarray(28)), decipher.final()]).toString('utf8')
  } catch {
    return
  }
}

/**
 * Agent VM: seal `CODEX_HOME/auth.json` to `CODEX_LOGIN_SEALED` when it differs
 * from `CODEX_AUTH_JSON`, then delete `CODEX_HOME`. Returns whether a file was sealed.
 */
export function seal(env = process.env): 'sealed' | 'unchanged' {
  const home = env.CODEX_HOME
  if (!home || !env.CODEX_LOGIN_SEALED) throw new Error('CODEX_HOME or CODEX_LOGIN_SEALED unavailable')
  try {
    let current: string
    try {
      current = readFileSync(join(home, 'auth.json'), 'utf8')
    } catch {
      return 'unchanged'
    }
    const original = env.CODEX_AUTH_JSON ?? ''
    if (current === original) return 'unchanged'
    writeFileSync(env.CODEX_LOGIN_SEALED, sealLogin(original, current), { mode: 0o600 })
    return 'sealed'
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
}

/**
 * Fresh VM: open `CODEX_LOGIN_SEALED` and write a valid newer login to the
 * `CODEX_ENVIRONMENT` secret `CODEX_AUTH_JSON`. Retries the write up to three
 * times, because the old refresh token is already dead. Throws when a needed
 * write cannot be completed, so the run reports that a fresh login is needed.
 */
export function persist(env = process.env, warn = (message: string) => console.log('::warning::' + message)): 'updated' | 'unchanged' {
  if (!env.CODEX_LOGIN_SEALED || !env.CODEX_ENVIRONMENT) throw new Error('Sealed login path or environment unavailable')
  let sealed: Buffer
  try {
    sealed = readFileSync(env.CODEX_LOGIN_SEALED)
  } catch {
    return 'unchanged'
  }
  const original = env.CODEX_AUTH_JSON ?? ''
  const current = openLogin(original, sealed)
  const login = current === undefined ? undefined : refreshedLogin(original, current)
  if (!login) {
    // Fixed text only: a rejected file may still be a real refresh that is now lost.
    warn('The Codex login changed during the run but was not stored. If the next run fails to sign in, seed a fresh login.')
    return 'unchanged'
  }
  if (!env.GH_TOKEN || !env.GITHUB_REPOSITORY) throw new Error('Secret write token unavailable')
  for (let attempt = 1; attempt <= 3; attempt++) {
    // stdin keeps the login out of argv and process listings.
    const result = spawnSync('gh', ['secret', 'set', 'CODEX_AUTH_JSON', '--env', env.CODEX_ENVIRONMENT, '--repo', env.GITHUB_REPOSITORY], {
      input: login, timeout: 60_000, stdio: ['pipe', 'ignore', 'ignore'],
      env: { PATH: env.PATH, HOME: env.HOME, GH_TOKEN: env.GH_TOKEN },
    })
    if (result.status === 0) return 'updated'
    if (attempt < 3) spawnSync('sleep', [String(attempt * 5)], { env: { PATH: env.PATH } })
  }
  throw new Error('Refreshed Codex login could not be stored. Seed a fresh login before the next run.')
}

if (import.meta.main) {
  switch (process.argv[2]) {
    case 'seal': {
      const result = seal()
      console.log('Codex login ' + result)
      if (process.env.GITHUB_OUTPUT) writeFileSync(process.env.GITHUB_OUTPUT, 'codex-login=' + result + '\n', { flag: 'a' })
      break
    }
    case 'persist': console.log('Codex login ' + persist()); break
    default: throw new Error('Expected seal or persist')
  }
}
