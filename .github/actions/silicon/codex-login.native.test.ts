/** Contracts for Codex login transfer (native: crypto, filesystem and a fake gh): store only a valid newer login for the same account, never leak it, always clean up. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openLogin, persist, refreshedLogin, seal, sealLogin } from './codex-login.ts'

const now = Date.UTC(2026, 11, 17)
const jwt = (exp: number) => ['e30', Buffer.from(JSON.stringify({ exp })).toString('base64url'), 'sig'].join('.')
const login = (refresh: string, { exp = now / 1000 + 10 ** 9, last = '2026-12-17T00:00:00Z', account = 'acct-1' } = {}) =>
  JSON.stringify({ auth_mode: 'chatgpt', last_refresh: last, tokens: { access_token: jwt(exp), refresh_token: refresh, account_id: account } })
const original = login('rt-old')

test('a rotated login replaces the secret', () => {
  const next = login('rt-new')
  assert.equal(refreshedLogin(original, next, now), next)
})

test('a changed last_refresh alone is stored', () => {
  const next = login('rt-old', { last: '2026-12-18T00:00:00Z' })
  assert.equal(refreshedLogin(original, next, now), next)
})

for (const [name, current] of Object.entries({
  unchanged: original,
  malformed: '{',
  'API key login': JSON.stringify({ auth_mode: 'apikey', OPENAI_API_KEY: 'sk-test' }),
  'missing refresh token': JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: jwt(now / 1000 + 60) } }),
  'expired access token': login('rt-new', { exp: now / 1000 - 1 }),
  'non-JWT access token': JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: 'opaque', refresh_token: 'rt' } }),
  'another account': login('rt-new', { account: 'acct-2' }),
})) {
  test('reject ' + name, () => {
    assert.equal(refreshedLogin(original, current, now), undefined)
  })
}

test('a sealed login opens only with the original login as key', () => {
  const sealed = sealLogin(original, login('rt-new'))
  assert.doesNotMatch(sealed.toString('latin1'), /rt-new|rt-old/)
  assert.equal(openLogin(original, sealed), login('rt-new'))
  assert.equal(openLogin(login('rt-other'), sealed), undefined)
  sealed[sealed.length - 1] ^= 1
  assert.equal(openLogin(original, sealed), undefined)
})

/** Temporary root with a fake gh that records arguments and stdin, and fails the first `fail` calls. */
function fixture(fail = 0) {
  const root = mkdtempSync(join(tmpdir(), 'codex-login-'))
  const home = join(root, 'codex'), bin = join(root, 'bin')
  mkdirSync(home); mkdirSync(bin)
  writeFileSync(join(bin, 'gh'), `#!/bin/bash
n=$(cat "${root}/count" 2>/dev/null || echo 0); n=$((n + 1)); echo "$n" > "${root}/count"
printf '%s\\n' "$*" > "${root}/args"; cat > "${root}/stdin"
[ "$n" -gt ${fail} ]
`, { mode: 0o755 })
  writeFileSync(join(bin, 'sleep'), '#!/bin/bash\n', { mode: 0o755 })
  const env = { CODEX_HOME: home, CODEX_LOGIN_SEALED: join(root, 'sealed'), CODEX_AUTH_JSON: original, CODEX_ENVIRONMENT: 'codex',
    GH_TOKEN: 'secret-write-token', GITHUB_REPOSITORY: 'owner/repo', PATH: bin + ':/usr/bin:/bin', HOME: root }
  return { root, home, env, read: (name: string) => readFileSync(join(root, name), 'utf8'), cleanup: () => rmSync(root, { recursive: true, force: true }) }
}

test('seal then persist writes a rotated login to the environment secret through stdin', { skip: process.platform === 'win32' }, () => {
  const f = fixture()
  try {
    writeFileSync(join(f.home, 'auth.json'), login('rt-new'))
    assert.equal(seal(f.env), 'sealed')
    assert.equal(existsSync(f.home), false)
    assert.doesNotMatch(readFileSync(f.env.CODEX_LOGIN_SEALED, 'latin1'), /rt-new/)
    assert.equal(persist(f.env, () => assert.fail('no warning expected')), 'updated')
    assert.equal(f.read('args'), 'secret set CODEX_AUTH_JSON --env codex --repo owner/repo\n')
    assert.equal(f.read('stdin'), login('rt-new'))
  } finally { f.cleanup() }
})

for (const [name, current] of Object.entries({ unchanged: original, missing: undefined })) {
  test('seal writes nothing when the login is ' + name, { skip: process.platform === 'win32' }, () => {
    const f = fixture()
    try {
      if (current !== undefined) writeFileSync(join(f.home, 'auth.json'), current)
      assert.equal(seal(f.env), 'unchanged')
      assert.equal(existsSync(f.env.CODEX_LOGIN_SEALED), false)
      assert.equal(existsSync(f.home), false)
      assert.equal(persist(f.env), 'unchanged')
      assert.equal(existsSync(join(f.root, 'args')), false)
    } finally { f.cleanup() }
  })
}

test('a forged or foreign sealed login warns with fixed text and is not stored', { skip: process.platform === 'win32' }, () => {
  const f = fixture()
  try {
    for (const sealed of [sealLogin(original, login('rt-new', { account: 'acct-2' })), sealLogin(login('rt-x'), login('rt-new'))]) {
      writeFileSync(f.env.CODEX_LOGIN_SEALED, sealed)
      const warnings: string[] = []
      assert.equal(persist(f.env, message => warnings.push(message)), 'unchanged')
      assert.equal(warnings.length, 1)
      assert.doesNotMatch(warnings[0], /rt-|acct/)
      assert.equal(existsSync(join(f.root, 'args')), false)
    }
  } finally { f.cleanup() }
})

test('a transient secret write failure is retried', { skip: process.platform === 'win32' }, () => {
  const f = fixture(2)
  try {
    writeFileSync(f.env.CODEX_LOGIN_SEALED, sealLogin(original, login('rt-new')))
    assert.equal(persist(f.env), 'updated')
    assert.equal(f.read('count').trim(), '3')
  } finally { f.cleanup() }
})

test('a persistent write failure throws without the login', { skip: process.platform === 'win32' }, () => {
  const f = fixture(3)
  try {
    writeFileSync(f.env.CODEX_LOGIN_SEALED, sealLogin(original, login('rt-new')))
    assert.throws(() => persist(f.env), error => /fresh login/.test(String(error)) && !String(error).includes('rt-new'))
  } finally { f.cleanup() }
})

test('a needed write without a token fails closed', { skip: process.platform === 'win32' }, () => {
  const f = fixture()
  try {
    writeFileSync(f.env.CODEX_LOGIN_SEALED, sealLogin(original, login('rt-new')))
    assert.throws(() => persist({ ...f.env, GH_TOKEN: '' }), /token unavailable/)
    assert.equal(existsSync(join(f.root, 'args')), false)
  } finally { f.cleanup() }
})
