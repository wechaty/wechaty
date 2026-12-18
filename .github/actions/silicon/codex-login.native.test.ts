/** Contracts for Codex login write-back (native: spawns a fake gh and uses the filesystem): store only a valid newer login, never leak it, always clean up. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { persist, refreshedLogin } from './codex-login.ts'

const now = Date.UTC(2026, 11, 17)
const jwt = (exp: number) => ['e30', btoa(JSON.stringify({ exp })).replace(/=+$/, ''), 'sig'].join('.')
const login = (refresh: string, exp = now / 1000 + 864000, last = '2026-12-17T00:00:00Z') =>
  JSON.stringify({ auth_mode: 'chatgpt', last_refresh: last, tokens: { access_token: jwt(exp), refresh_token: refresh } })

test('a rotated login replaces the secret', () => {
  const next = login('rt-new')
  assert.equal(refreshedLogin(login('rt-old'), next, now), next)
})

test('an unchanged login leaves the secret untouched', () => {
  assert.equal(refreshedLogin(login('rt'), login('rt'), now), undefined)
})

test('a changed last_refresh alone is stored', () => {
  const next = login('rt', undefined, '2026-12-18T00:00:00Z')
  assert.equal(refreshedLogin(login('rt'), next, now), next)
})

for (const [name, current] of Object.entries({
  malformed: '{',
  'API key login': JSON.stringify({ auth_mode: 'apikey', OPENAI_API_KEY: 'sk-test' }),
  'missing refresh token': JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: jwt(now / 1000 + 60) } }),
  'expired access token': login('rt-new', now / 1000 - 1),
  'non-JWT access token': JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: 'opaque', refresh_token: 'rt' } }),
})) {
  test('reject ' + name, () => {
    assert.equal(refreshedLogin(login('rt-old'), current, now), undefined)
  })
}

/** Run persist with a fake gh that records its arguments and stdin. */
function fixture(current: string | undefined, ghExit = 0) {
  const root = mkdtempSync(join(tmpdir(), 'codex-login-'))
  const home = join(root, 'codex'), bin = join(root, 'bin')
  mkdirSync(home); mkdirSync(bin)
  if (current !== undefined) writeFileSync(join(home, 'auth.json'), current)
  writeFileSync(join(bin, 'gh'), `#!/bin/bash\nprintf '%s\\n' "$*" > "${root}/args"\ncat > "${root}/stdin"\nexit ${ghExit}\n`, { mode: 0o755 })
  const env = { CODEX_HOME: home, CODEX_AUTH_JSON: login('rt-old'), GH_TOKEN: 'secret-write-token',
    GITHUB_REPOSITORY: 'owner/repo', PATH: bin + ':/usr/bin:/bin', HOME: root }
  return { root, home, env, cleanup: () => rmSync(root, { recursive: true, force: true }) }
}

test('persist writes a rotated login through stdin and removes CODEX_HOME', { skip: process.platform === 'win32' }, () => {
  const next = login('rt-new', now / 1000 + 10 ** 9)
  const f = fixture(next)
  try {
    assert.equal(persist(f.env), 'updated')
    assert.equal(readFileSync(join(f.root, 'args'), 'utf8'), 'secret set CODEX_AUTH_JSON --repo owner/repo\n')
    assert.equal(readFileSync(join(f.root, 'stdin'), 'utf8'), next)
    assert.equal(existsSync(f.home), false)
  } finally { f.cleanup() }
})

for (const [name, current] of Object.entries({ unchanged: login('rt-old'), missing: undefined })) {
  test('persist skips gh when the login is ' + name, { skip: process.platform === 'win32' }, () => {
    const f = fixture(current)
    try {
      assert.equal(persist(f.env), 'unchanged')
      assert.equal(existsSync(join(f.root, 'args')), false)
      assert.equal(existsSync(f.home), false)
    } finally { f.cleanup() }
  })
}

test('a failed secret write throws without the login and still removes CODEX_HOME', { skip: process.platform === 'win32' }, () => {
  const f = fixture(login('rt-new', now / 1000 + 10 ** 9), 1)
  try {
    assert.throws(() => persist(f.env), error => !String(error).includes('rt-new'))
    assert.equal(existsSync(f.home), false)
  } finally { f.cleanup() }
})

test('a needed write without a token fails closed', { skip: process.platform === 'win32' }, () => {
  const f = fixture(login('rt-new', now / 1000 + 10 ** 9))
  try {
    assert.throws(() => persist({ ...f.env, GH_TOKEN: '' }), /token unavailable/)
    assert.equal(existsSync(join(f.root, 'args')), false)
    assert.equal(existsSync(f.home), false)
  } finally { f.cleanup() }
})
