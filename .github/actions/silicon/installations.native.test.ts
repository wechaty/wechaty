/** Exercise production installation discovery, command selection and cleanup without real App access. */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { generateKeyPairSync } from 'node:crypto'
import { existsSync, mkdirSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { prepare, revoke } from './installations.ts'

test('each owner uses its own full grants and cleanup revokes the additional token', async t => {
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
  const original = process.env
  process.env = { ...original, CLIENT_ID: 'test', RUNNER_TEMP: tmpdir(), SOURCE_INSTALLATION: '1',
    APP_KEY: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString() }
  t.after(() => { process.env = original })
  let directory, command, masked, revoked, warning
  const requests = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requests.push(url)
    if (options.method === 'DELETE') {
      revoked = options.headers.Authorization
      return new Response(null, { status: 204 })
    }
    if (options.method === 'POST') {
      assert.equal(options.body, undefined)
      return Response.json({ token: 'other-token' })
    }
    return url.endsWith('page=1')
      ? Response.json([{ id: 1, account: { login: 'source' } }, { id: 2, account: { login: 'paused' }, suspended_at: 'today' }],
        { headers: { link: '<next>; rel="next"' } })
      : url.endsWith('page=2')
        ? Response.json([{ id: 3, account: { login: 'Other' } }], { headers: { link: '<next>; rel="next"' } })
        : new Response(null, { status: 503 })
  })
  try {
    await prepare({
      setOutput: (_, value) => { directory = value },
      setSecret: value => { masked = value },
      warning: value => { warning = value },
      addPath: bin => { command = join(bin, 'silicon-owner') },
    })
    assert.match(warning, /discovery failed/)
    assert.equal(masked, 'other-token')
    const run = owner => execFileSync(command, [owner, 'bash', '-c', 'echo "$GH_TOKEN $GITHUB_PERSONAL_ACCESS_TOKEN"'],
      { encoding: 'utf8', env: { PATH: original.PATH, GH_TOKEN: 'source-token' }, stdio: 'pipe' })
    assert.equal(run('OTHER'), 'other-token other-token\n')
    assert.throws(() => run('missing'))
    assert.throws(() => run('../other'))
  } finally {
    if (directory) await revoke(directory)
  }
  assert.equal(existsSync(directory), false)
  assert.equal(revoked, 'Bearer other-token')
  assert.deepEqual(requests, [
    'https://api.github.com/app/installations?per_page=100&page=1',
    'https://api.github.com/app/installations?per_page=100&page=2',
    'https://api.github.com/app/installations/3/access_tokens',
    'https://api.github.com/app/installations?per_page=100&page=3',
    'https://api.github.com/installation/token',
  ])
})

test('duplicate owners, a failed save and failed revocations leave other owners usable', async t => {
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
  const original = process.env
  process.env = { ...original, CLIENT_ID: 'test', RUNNER_TEMP: tmpdir(), SOURCE_INSTALLATION: '1',
    APP_KEY: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString() }
  t.after(() => { process.env = original })
  let directory, command
  const issued = [], deleted = [], warnings = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (options.method === 'POST') {
      const id = url.split('/').at(-2)
      issued.push(id)
      return Response.json({ token: 'secret-' + id })
    }
    if (options.method === 'DELETE') {
      deleted.push(options.headers.Authorization)
      return new Response(null, { status: options.headers.Authorization === 'Bearer secret-4' ? 204 : 503 })
    }
    return url.endsWith('page=1')
      ? Response.json([{ id: 2, account: { login: 'First' } }], { headers: { link: '<next>; rel="next"' } })
      : Response.json([{ id: 2, account: { login: 'FIRST' } }, { id: 3, account: { login: 'broken' } },
        { id: 4, account: { login: 'last' } }])
  })
  const warn = message => warnings.push(message)
  try {
    await prepare({
      setOutput: (_, value) => { directory = value },
      setSecret: token => {
        // Force rename to fail after staging a complete credential.
        if (token === 'secret-3') mkdirSync(join(directory, 'tokens', 'broken'))
      },
      warning: warn,
      addPath: bin => { command = join(bin, 'silicon-owner') },
    })
    assert.deepEqual(issued, ['2', '3', '4'])
    assert.deepEqual(deleted, ['Bearer secret-3'])
    const run = owner => execFileSync(command, [owner, 'printenv', 'GH_TOKEN'], { encoding: 'utf8', stdio: 'pipe' })
    assert.equal(run('first'), 'secret-2\n')
    rmdirSync(join(directory, 'tokens', 'broken'))
    assert.throws(() => run('broken'))
    assert.throws(() => run('.pending-broken'))
    assert.equal(run('last'), 'secret-4\n')
  } finally {
    if (directory) await revoke(directory, warn)
  }
  assert.equal(existsSync(directory), false)
  assert.deepEqual(deleted.sort(), ['Bearer secret-2', 'Bearer secret-3', 'Bearer secret-3', 'Bearer secret-4'])
  assert.equal(warnings.filter(message => message.includes('revocation')).length, 3)
  assert.match(warnings.join(' '), /installation 3/)
  assert.doesNotMatch(warnings.join(' '), /secret-/)
})

test('TOKEN_PERMISSIONS limits every additional installation token', async t => {
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
  const original = process.env
  const permissions = { contents: 'write', issues: 'write' }
  process.env = { ...original, CLIENT_ID: 'test', RUNNER_TEMP: tmpdir(), SOURCE_INSTALLATION: '1',
    TOKEN_PERMISSIONS: JSON.stringify(permissions), APP_KEY: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString() }
  t.after(() => { process.env = original })
  let directory, body
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (options.method === 'DELETE') return new Response(null, { status: 204 })
    if (options.method === 'POST') {
      body = options.body
      assert.equal(options.headers['Content-Type'], 'application/json')
      return Response.json({ token: 'other-token' })
    }
    return Response.json([{ id: 2, account: { login: 'other' } }])
  })
  try {
    await prepare({ setOutput: (_, value) => { directory = value }, setSecret: () => {}, warning: () => {}, addPath: () => {} })
    assert.deepEqual(JSON.parse(body), { permissions })
  } finally {
    if (directory) await revoke(directory)
  }
})
