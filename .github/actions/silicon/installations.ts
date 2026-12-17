/**
 * GitHub scopes tokens to one installation. Supplement the source token with
 * short-lived credentials for other owners, keeping App signing out of run.sh.
 */
import { sign } from 'node:crypto'
import { mkdir, mkdtemp, writeFile, readdir, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'

/** Sign a short-lived App JWT only during setup, allowing for clock skew. */
function appJWT(client: string, key: string) {
  const now = Math.floor(Date.now() / 1000)
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const payload = encode({ alg: 'RS256', typ: 'JWT' }) + '.' + encode({ iss: client, iat: now - 60, exp: now + 540 })
  return payload + '.' + sign('RSA-SHA256', Buffer.from(payload), key.replace(/\\n/g, '\n')).toString('base64url')
}

/** Keep credentials on GitHub and bound each API call without logging response bodies. */
async function request(token: string, path: string, method = 'GET') {
  const response = await fetch('https://api.github.com' + path, {
    method, headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'wechaty-silicon', Authorization: 'Bearer ' + token }, redirect: 'error', signal: AbortSignal.timeout(15000),
  })
  if (!response.ok) throw new Error('GitHub installation API returned ' + response.status)
  return response
}

/** Preserve working installations when another account or a later page is unavailable. */
async function provision(source, jwt, save, warn) {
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
      if (!/^[a-z0-9_-]+$/.test(owner)) continue
      let token
      try {
        const result = await request(jwt(), '/app/installations/' + id + '/access_tokens', 'POST')
        token = (await result.json()).token
        if (!token) throw new Error('Missing installation token')
      } catch {
        warn('Could not issue a token for installation ' + id)
        continue
      }
      await save(owner, token)
    }
    if (!response.headers.get('link')?.includes('rel="next"')) break
  }
}

/** Register cleanup before writing masked credentials and add the owner selector to PATH. */
export async function prepare(core) {
  const env = process.env
  const directory = await mkdtemp(join(env.RUNNER_TEMP!, 'silicon-owners-'))
  core.setOutput('directory', directory)
  await mkdir(join(directory, 'tokens'))
  await provision(env.SOURCE_INSTALLATION, () => appJWT(env.CLIENT_ID!, env.APP_KEY!), async (owner, token) => {
    core.setSecret(token)
    await writeFile(join(directory, 'tokens', owner), token, { mode: 0o600, flag: 'wx' })
  }, core.warning)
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

/** Attempt every revocation and remove the private directory even when GitHub fails. */
export async function revoke(directory: string) {
  try {
    const results = await Promise.allSettled((await readdir(join(directory, 'tokens'))).map(async owner => {
      const token = await readFile(join(directory, 'tokens', owner), 'utf8')
      await request(token, '/installation/token', 'DELETE')
    }))
    if (results.some(result => result.status === 'rejected')) throw new Error('Installation token revocation failed')
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}
