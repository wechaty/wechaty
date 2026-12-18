/**
 * GitHub scopes tokens to one installation. Supplement the source token with
 * short-lived credentials for other owners, keeping App signing out of run.sh.
 */
import { sign } from 'node:crypto'
import { mkdir, mkdtemp, rename, writeFile, readdir, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'

/** Sign a short-lived App JWT only during setup, allowing for clock skew. */
function appJWT(client: string, key: string) {
  const now = Math.floor(Date.now() / 1000)
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const payload = encode({ alg: 'RS256', typ: 'JWT' }) + '.' + encode({ iss: client, iat: now - 60, exp: now + 540 })
  return payload + '.' + sign('RSA-SHA256', Buffer.from(payload), key.replace(/\\n/g, '\n')).toString('base64url')
}

/** Keep credentials on GitHub and bound each API call without logging response bodies. */
async function request(token: string, path: string, method = 'GET', body?: object) {
  const response = await fetch('https://api.github.com' + path, {
    method, redirect: 'error', signal: AbortSignal.timeout(15000),
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'wechaty-silicon', Authorization: 'Bearer ' + token,
      ...(body ? { 'Content-Type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  if (!response.ok) throw new Error('GitHub installation API returned ' + response.status)
  return response
}

type Warning = (message: string) => void
type ActionsCore = {
  setOutput(name: string, value: string): void
  setSecret(value: string): void
  addPath(path: string): void
  warning: Warning
}

/** Report remote cleanup failures without leaking tokens or changing the engineering result. */
async function revokeToken(token: string, warn: Warning) {
  try {
    await request(token, '/installation/token', 'DELETE')
  } catch {
    warn('Could not confirm GitHub token revocation. Treat the credential as valid until expiry.')
  }
}

/**
 * Preserve working installations when another account or a later page is unavailable.
 * When `permissions` is given, every token is limited to it, matching the source token.
 */
async function provision(
  source: string, jwt: () => string, save: (owner: string, token: string) => Promise<void>, warn: Warning,
  permissions?: Record<string, string>,
) {
  const provisioned = new Set<string>()
  for (let page = 1; ; page++) {
    let response, installations
    try {
      response = await request(jwt(), '/app/installations?per_page=100&page=' + page)
      installations = await response.json()
    } catch {
      warn('Installation discovery failed. Only previously provisioned owners are available.')
      return
    }
    for (const { id, account, suspended_at } of installations) {
      if (String(id) === source || suspended_at || !account?.login) continue
      const owner = account.login.toLowerCase()
      if (!/^[a-z0-9_-]+$/.test(owner) || provisioned.has(owner)) continue
      let token
      try {
        const result = await request(jwt(), '/app/installations/' + id + '/access_tokens', 'POST', permissions && { permissions })
        token = (await result.json()).token
        if (!token) throw new Error('Missing installation token')
      } catch {
        warn('Could not issue a token for installation ' + id)
        continue
      }
      try {
        await save(owner, token)
        provisioned.add(owner)
      } catch {
        warn('Could not store credentials for installation ' + id + '. Skipping this owner.')
        await revokeToken(token, warn)
      }
    }
    if (!response.headers.get('link')?.includes('rel="next"')) break
  }
}

/**
 * Register cleanup before provisioning. Publish only complete files to the selector.
 * `TOKEN_PERMISSIONS` (JSON object, optional) limits every additional token, so an
 * engine whose App also holds Secrets write never hands that grant to the agent.
 * @param core GitHub Actions toolkit for masking, warnings, cleanup output and PATH.
 */
export async function prepare(core: ActionsCore) {
  const env = process.env
  const directory = await mkdtemp(join(env.RUNNER_TEMP!, 'silicon-owners-'))
  core.setOutput('directory', directory)
  await mkdir(join(directory, 'tokens'))
  await provision(env.SOURCE_INSTALLATION!, () => appJWT(env.CLIENT_ID!, env.APP_KEY!), async (owner, token) => {
    core.setSecret(token)
    // Cleanup scans this directory even after interruption. The selector rejects dots.
    const staging = join(directory, 'tokens', '.pending-' + owner)
    await writeFile(staging, token, { mode: 0o600, flag: 'wx' })
    await rename(staging, join(directory, 'tokens', owner))
  }, core.warning, env.TOKEN_PERMISSIONS ? JSON.parse(env.TOKEN_PERMISSIONS) : undefined)
  const bin = join(directory, 'bin')
  await mkdir(bin)
  await writeFile(join(bin, 'silicon-owner'), [
    '#!/usr/bin/env bash',
    'set -euo pipefail',
    '[[ $# -ge 2 && $1 =~ ^[a-zA-Z0-9_-]+$ ]] || exit 2',
    'GH_TOKEN="$(cat "${0%/*}/../tokens/${1,,}")"',
    'export GH_TOKEN GITHUB_PERSONAL_ACCESS_TOKEN="$GH_TOKEN"',
    'shift',
    'exec "$@"',
  ].join('\n') + '\n', { mode: 0o700 })
  core.addPath(bin)
}

/**
 * Attempt every revocation. Remote failures warn, local deletion failures propagate.
 * @param directory Private root returned by prepare.
 * @param warn Emit a credential-free Actions annotation on cleanup failure.
 */
export async function revoke(directory: string, warn: Warning = message => console.warn('::warning::' + message)) {
  try {
    const results = await Promise.allSettled((await readdir(join(directory, 'tokens'))).map(async owner => {
      const token = await readFile(join(directory, 'tokens', owner), 'utf8')
      await revokeToken(token, warn)
    }))
    if (results.some(result => result.status === 'rejected')) warn('Could not read all installation tokens for revocation. Check credential expiry.')
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}
