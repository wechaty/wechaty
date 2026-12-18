/**
 * Persist a refreshed Codex ChatGPT login after a Silicon run (RFC #3448).
 *
 * GitHub-hosted runners are discarded after each job, so the repository secret
 * `CODEX_AUTH_JSON` is the only durable copy of the login. Codex rotates the
 * refresh token when the cached session is stale, which invalidates the copy in
 * the secret. This module decides whether the file Codex left behind should
 * replace the secret, writes it through `gh secret set` on stdin, and always
 * deletes the runner copy.
 *
 * Boundaries: it runs after the agent process has exited, with a GitHub App
 * token limited to Secrets write. It never prints login contents. Concurrency
 * is serialized by the consuming workflow, not here.
 */
import { spawnSync } from 'node:child_process'
import { readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'

/** Fields that identify one ChatGPT-managed login generation. */
interface Login {
  auth_mode?: unknown
  last_refresh?: unknown
  tokens?: { access_token?: unknown, refresh_token?: unknown }
}

/** Decode a JWT `exp` claim in seconds; undefined when the token is not a readable JWT. */
function expiry(token: unknown): number | undefined {
  if (typeof token !== 'string') return
  const part = token.split('.')[1]
  if (!part || token.split('.').length !== 3) return
  try {
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '='))
    const exp = JSON.parse(json).exp
    return typeof exp === 'number' ? exp : undefined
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
 * Accept only a ChatGPT-managed login with a refresh token and an unexpired
 * access token, and only when its tokens or `last_refresh` differ from the
 * original. Storing an invalid or older file would break every later run,
 * so every doubt resolves to "keep the secret".
 */
export function refreshedLogin(original: string, current: string, now = Date.now()): string | undefined {
  const next = parse(current)
  if (next?.auth_mode !== 'chatgpt') return
  if (typeof next.tokens?.refresh_token !== 'string' || !next.tokens.refresh_token) return
  const exp = expiry(next.tokens.access_token)
  if (exp === undefined || exp * 1000 <= now) return
  const previous = parse(original)
  if (previous?.tokens?.refresh_token === next.tokens.refresh_token &&
      previous?.tokens?.access_token === next.tokens.access_token &&
      previous?.last_refresh === next.last_refresh) return
  return current
}

/**
 * Write a refreshed login back to the repository secret, then delete `CODEX_HOME`.
 *
 * Reads `CODEX_HOME`, `CODEX_AUTH_JSON` (the restored original), `GH_TOKEN`
 * and `GITHUB_REPOSITORY`. Throws when a needed refresh cannot be stored, so
 * the run reports that the next run will need a fresh login.
 */
export function persist(env = process.env): 'updated' | 'unchanged' {
  const home = env.CODEX_HOME
  if (!home) throw new Error('CODEX_HOME unavailable')
  try {
    let current = ''
    try {
      current = readFileSync(join(home, 'auth.json'), 'utf8')
    } catch {
      return 'unchanged'
    }
    const login = refreshedLogin(env.CODEX_AUTH_JSON ?? '', current)
    if (!login) return 'unchanged'
    if (!env.GH_TOKEN || !env.GITHUB_REPOSITORY) throw new Error('Secret write token unavailable')
    // stdin keeps the login out of argv and process listings.
    const result = spawnSync('gh', ['secret', 'set', 'CODEX_AUTH_JSON', '--repo', env.GITHUB_REPOSITORY], {
      input: login, timeout: 60_000, stdio: ['pipe', 'ignore', 'ignore'],
      env: { PATH: env.PATH, HOME: env.HOME, GH_TOKEN: env.GH_TOKEN },
    })
    if (result.status !== 0) throw new Error('Refreshed Codex login could not be stored')
    return 'updated'
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
}

if (import.meta.main) {
  if (process.argv[2] !== 'persist') throw new Error('Expected persist')
  console.log('Codex login ' + persist())
}
