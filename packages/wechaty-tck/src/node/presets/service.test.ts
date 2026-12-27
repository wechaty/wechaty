/**
 * Colocated unit tests for the Node/Deno `service` preset (`src/node/presets/service.ts`)
 * and `bin/wechaty-tck.ts` CLI `--preset` / `--config -` piping.
 *
 * Why this module exists:
 * Exercises `createSession({ autoLogin: true | false })`, role finders,
 * `session.act()` over ConnectRPC, standalone `dispose()` `os.homedir`
 * restoration, `teardown()`, and bounded `--preset` / `--config -` CLI execution.
 */

import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { log } from 'wechaty'
import { PuppetMock } from 'wechaty-puppet-mock'

import { waitForMessage } from '../../helpers.ts'
import servicePreset from './service.ts'

async function runNode (
  args: string[],
  cwd: string,
  opts: { stdin?: string; timeoutMs?: number } = {},
): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = execFile(
      process.execPath,
      args,
      { cwd, timeout: opts.timeoutMs ?? 15_000 },
      (err, stdout, stderr) => {
        if (err) {
          // stdout too: a run that exits 1 still prints its scorecard.
          reject(new Error(`${err.message}\nstdout: ${stdout}\nstderr: ${stderr}`, { cause: err }))
        } else {
          resolve(stdout)
        }
      },
    )
    if (opts.stdin !== undefined) {
      child.stdin?.end(opts.stdin)
    }
  })
}

describe('wechaty-tck service preset', () => {
  test('only the four post cases are excluded from service conformance', () => {
    assert.deepEqual([...(servicePreset.skip ?? [])].sort(), ['POST-01', 'POST-LIKE', 'POST-READ', 'POST-UNLIKE'])
  })

  test('createSession() starts PuppetService, resolves peer roles, and routes act()', async () => {
    try {
      await using session = await servicePreset.createSession()
      assert.equal(session.bot.isLoggedIn, true)

      const responder = await servicePreset.findResponder(session.bot)
      const accepter = await servicePreset.findAccepter?.(session.bot)
      const decliner = await servicePreset.findDecliner?.(session.bot)
      const initiator = await servicePreset.findInitiator?.(session.bot)
      assert.equal(responder.name(), 'Ryan')
      assert.equal(accepter?.name(), 'Anna')
      assert.equal(decliner?.name(), 'Dave')
      assert.equal(initiator?.name(), 'Iris')

      const ac = new AbortController()
      const dongFuture = waitForMessage(session.bot, {
        from: responder,
        room: false,
        signal: ac.signal,
        text: 'tck:dong',
      })
      try {
        const reply = await session.act({
          prompt: 'Ryan: reply tck:dong',
          wait: (async () => {
            await responder.say('tck:ding')
            return dongFuture
          })(),
        })
        assert.equal(reply.text(), 'tck:dong')
      } finally {
        void dongFuture.catch(() => undefined)
        ac.abort()
      }
    } finally {
      await servicePreset.teardown?.()
    }
  })

  test('createSession({ autoLogin: false }) supports bounded manual login and standalone dispose() homedir restore', async () => {
    const origHomedir = os.homedir()
    let isolatedHome = ''
    {
      await using session = await servicePreset.createSession({ autoLogin: false })
      isolatedHome = os.homedir()
      assert.notEqual(isolatedHome, origHomedir)
      assert.equal(fs.existsSync(isolatedHome), true)
      assert.equal(session.bot.isLoggedIn, false)
      assert.ok(session.world)

      await session.act({
        mock: (w) => w.loginReady(),
        prompt: 'Login manually',
        wait: (async () => {
          await session.bot.start()
          await session.bot.ready()
        })(),
      })
      assert.equal(session.bot.isLoggedIn, true)
    }
    // Standalone Symbol.asyncDispose() must restore os.homedir and remove tempHome without calling teardown().
    assert.equal(os.homedir(), origHomedir)
    assert.equal(fs.existsSync(isolatedHome), false)
  })

  test('CLI --preset mock and --preset service | --config - execute cleanly from external cwd', async (t) => {
    if ('Deno' in globalThis) {
      t.skip('execFile node CLI check runs under Node.js')
      return
    }
    const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
    const cli = path.join(pkgRoot, 'bin', 'wechaty-tck.ts')

    // Allow extra startup headroom for emulated linux/arm64 Docker builds (QEMU).
    const mockSource = await runNode([cli, '--preset', 'mock'], pkgRoot, { timeoutMs: 30_000 })
    assert.match(mockSource, /from 'wechaty-tck'/)
    assert.match(mockSource, /export default mockPreset/)

    const serviceSource = await runNode([cli, '--preset', 'service'], pkgRoot, { timeoutMs: 30_000 })
    assert.match(serviceSource, /from 'wechaty-tck'/)
    assert.match(serviceSource, /export default servicePreset/)

    // Feed --preset service into --config - from os.tmpdir() to verify registerHooks bare-specifier resolution.
    const output = await runNode([cli, '--config', '-', '--grep', 'MSG-TEXT-01'], os.tmpdir(), {
      stdin: serviceSource,
      timeoutMs: 45_000,
    })
    assert.match(output, /Provider: PuppetService \(ConnectRPC\)\nVerdict: PASS\nScope: filtered by --grep "MSG-TEXT-01"/)
    assert.match(output, /Passed: 1 \| Failed: 0 \| Skipped: 0 \| Not run: 0\n/)
    assert.match(output, /Unexpected bot errors: 0\n/)

    // Verify ./ relative imports inside --config - resolve against process.cwd().
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wechaty-tck-rel-'))
    try {
      fs.writeFileSync(path.join(tmpDir, 'helper.mjs'), 'export const adapterName = "Relative CWD Adapter"\n')
      const relConfig = [
        "import { mockPreset } from 'wechaty-tck'",
        "import { adapterName } from './helper.mjs'",
        'export default { ...mockPreset, name: adapterName }',
      ].join('\n')
      const relOut = await runNode([cli, '--config', '-', '--grep', 'AUTH-03'], tmpDir, {
        stdin: relConfig,
        timeoutMs: 30_000,
      })
      assert.match(relOut, /Provider: Relative CWD Adapter\nVerdict: PASS/)
      assert.match(relOut, /Passed: 1 \| Failed: 0 \| Skipped: 0 \| Not run: 0\n/)
    } finally {
      fs.rmSync(tmpDir, { force: true, recursive: true })
    }
  })

  test('CLI fails the run on unexpected bot errors and lists them in the scorecard', async (t) => {
    if ('Deno' in globalThis) {
      t.skip('execFile node CLI check runs under Node.js')
      return
    }
    const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
    const cli = path.join(pkgRoot, 'bin', 'wechaty-tck.ts')
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wechaty-tck-stray-'))
    try {
      // Each session's bot emits one failure that no test asked for.
      const strayConfig = [
        "import { Code, GError } from 'gerror'",
        "import { mockPreset } from 'wechaty-tck'",
        'export default {',
        '  ...mockPreset,',
        "  name: 'Stray Errors Adapter',",
        '  createSession: async (options) => {',
        '    const session = await mockPreset.createSession(options)',
        "    setTimeout(() => session.bot.emitError(new GError('stray background failure', { code: Code.Internal })), 0)",
        '    return session',
        '  },',
        '}',
      ].join('\n')
      const jsonPath = path.join(tmpDir, 'scorecard.json')
      // Every test passes, yet the stray errors fail the run (exit 1).
      let output = ''
      await assert.rejects(
        runNode([cli, '--config', '-', '--grep', 'AUTH-0[12]', '--json', jsonPath], pkgRoot, {
          stdin: strayConfig,
          timeoutMs: 30_000,
        }),
        (err: Error & { cause?: { code?: unknown } }) => {
          assert.equal(err.cause?.code, 1, 'exit code')
          output = err.message
          return true
        },
      )
      assert.match(output, /Verdict: FAIL/)
      assert.match(output, /Passed: 2 \| Failed: 0 \|/)
      assert.match(output, /2x Internal .*\n.*\nUnexpected bot errors: 2/)

      const scorecard = JSON.parse(fs.readFileSync(jsonPath, 'utf8'))
      assert.deepEqual(scorecard.unexpectedErrors, {
        count: 2,
        groups: [ { code: 13, codeName: 'Internal', count: 2 } ],
      })
    } finally {
      fs.rmSync(tmpDir, { force: true, recursive: true })
    }
  })

  test('CLI names missing tests, missing peers, setup failures and broken provider actions', async (t) => {
    if ('Deno' in globalThis) {
      t.skip('execFile node CLI check runs under Node.js')
      return
    }
    const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
    const cli = path.join(pkgRoot, 'bin', 'wechaty-tck.ts')
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wechaty-tck-verdict-'))
    const run = async (config: string, grep: string) => {
      // Filters may contain characters forbidden in Windows filenames.
      const jsonPath = path.join(tmpDir, 'scorecard.json')
      fs.rmSync(jsonPath, { force: true })
      let output = ''
      await assert.rejects(
        runNode([cli, '--config', '-', '--grep', grep, '--json', jsonPath], pkgRoot, { stdin: config, timeoutMs: 30_000 }),
        (err: Error & { cause?: { code?: unknown } }) => {
          assert.equal(err.cause?.code, 1, 'exit code')
          output = err.message
          return true
        },
      )
      return { output, verdict: JSON.parse(fs.readFileSync(jsonPath, 'utf8')) }
    }
    try {
      const hiddenMember = await run([
        "import { mockPreset } from 'wechaty-tck'",
        'let quits = 0',
        'export default { ...mockPreset, async createSession(options) {',
        '  const session = await mockPreset.createSession(options)',
        '  const p = session.bot.puppet',
        '  const dave = session.world.decliner.id',
        '  const create = p.roomCreate.bind(p)',
        '  const list = p.roomMemberList.bind(p)',
        '  const quit = p.roomQuit.bind(p)',
        '  p.roomCreate = (ids, topic) => create([...ids, dave], topic)',
        '  p.roomMemberList = async id => (await list(id)).filter(who => who !== dave)',
        '  p.roomQuit = async id => { quits++; await quit(id) }',
        '  return session',
        '}, teardown() { console.log("creation quits=" + quits) } }',
      ].join('\n'), '^ROOM-LIFE-01$')
      assert.match(hiddenMember.output, /creation quits=1\b/)
      assert.equal(hiddenMember.verdict.verdict, 'FAIL')
      assert.equal(hiddenMember.verdict.failed, 1)
      assert.equal(hiddenMember.verdict.cases[0].id, 'ROOM-LIFE-01')

      const invalid = await run([
        "import { mockPreset } from 'wechaty-tck'",
        "export default { ...mockPreset, skip: ['POST-1'] }",
      ].join('\n'), 'POST-01')
      assert.match(invalid.output, /Invalid deadline or unknown skip ID/)
      assert.equal(invalid.output.includes('Missing test ID:'), false)

      // Remove a registration only in this child. Another selected test
      // is selected too. Inventory failure prevents both from executing.
      const missing = await run([
        "import { registerHooks } from 'node:module'",
        "import { mockPreset } from 'wechaty-tck'",
        'registerHooks({ load(url, context, next) {',
        "  if (url.endsWith('/behavior/posts.ts')) return { format: 'module', source: 'export const posts = []', shortCircuit: true }",
        '  return next(url, context)',
        '} })',
        'export default mockPreset',
      ].join('\n'), 'AUTH-03|POST-01')
      assert.match(missing.output, /Missing test ID: POST-01/)
      assert.equal(missing.verdict.verdict, 'FAIL')
      assert.equal(missing.verdict.passed, 0)
      assert.equal(missing.verdict.failed, 0)
      assert.deepEqual(missing.verdict.notRun, [])
      assert.ok(missing.verdict.inventoryErrors.includes('Missing test ID: POST-01'))

      // Every test that runs passes, but one could not run: not green (RFC #3344 I1).
      const noPeer = await run([
        "import { mockPreset } from 'wechaty-tck'",
        "export default { ...mockPreset, name: 'No Initiator', findInitiator: undefined }",
      ].join('\n'), 'MSG-TEXT-0[12]')
      assert.match(noPeer.output, /Verdict: FAIL/)
      assert.match(noPeer.output, /Passed: 1 \| Failed: 0 \| Skipped: 0 \| Not run: 1\n/)
      assert.match(noPeer.output, /NOT_RUN +\[MSG-TEXT-02\]/)
      assert.equal(noPeer.verdict.verdict, 'FAIL')
      assert.deepEqual(noPeer.verdict.inventoryErrors, [])
      assert.deepEqual(noPeer.verdict.notRun.map((entry: { id: string }) => entry.id), [ 'MSG-TEXT-02' ])

      // UNIMPLEMENTED from a precondition fails the test; it is not an unsupported feature (I2).
      const brokenSetup = await run([
        "import { Code, GError } from 'gerror'",
        "import { mockPreset } from 'wechaty-tck'",
        'export default {',
        '  ...mockPreset,',
        "  name: 'Broken Precondition',",
        "  findResponder: async () => { throw new GError('contactValidate() is not supported', { code: Code.Unimplemented }) },",
        '}',
      ].join('\n'), 'CONTACT-01')
      assert.match(brokenSetup.output, /Verdict: FAIL/)
      assert.match(brokenSetup.output, /Passed: 0 \| Failed: 1 \| Skipped: 0 \| Not run: 0\n/)
      assert.match(brokenSetup.output, /action failed \(code 12\)/)
      assert.deepEqual(brokenSetup.verdict.skipped, [])

      // Break one action on a fresh PuppetMock and require the intended
      // behavioral failure, so a broken setup cannot satisfy the control.
      const checkBrokenAction = async (grep: string, override: string, trigger: RegExp, failure: RegExp, passed = 0) => {
        const { output, verdict } = await run([
          "import { Code, GError } from 'gerror'",
          "import { types } from 'wechaty'",
          "import { mockPreset } from 'wechaty-tck'",
          'export default {',
          '  ...mockPreset, timeout: 300,',
          '  async createSession(options) {',
          '    const session = await mockPreset.createSession(options)',
          `    session.bot.puppet.${override}`,
          '    return session',
          '  },',
          '}',
        ].join('\n'), grep)
        assert.match(output, trigger)
        assert.match(output, failure)
        assert.equal(verdict.verdict, 'FAIL')
        assert.deepEqual(verdict.inventoryErrors, [])
        assert.equal(verdict.failed, 1)
        assert.equal(verdict.passed, passed)
        assert.deepEqual(verdict.skipped, [])
        assert.deepEqual(verdict.notRun, [])
        assert.equal(verdict.unexpectedErrors.count, 0)
      }
      await checkBrokenAction(
        'MSG-TEXT-01',
        "messageSendText = async (_, text) => { console.log('Dropped', text); return 'fake-message-id' }",
        /Dropped tck:ding/,
        /FAIL +\[MSG-TEXT-01\]/,
      )
      await checkBrokenAction(
        'FRIEND-DELIVERY-04',
        "friendshipAdd = async () => console.log('Dropped friendshipAdd')",
        /Dropped friendshipAdd/,
        /FAIL +\[FRIEND-DELIVERY-04\]/,
      )
      await checkBrokenAction(
        'FRIEND-DELIVERY-04',
        `friendshipAdd = async (id, options) => {
          const { world } = session
          session.bot.addEventListener('friendship', ({ detail }) => {
            if (detail.type() === types.Friendship.Verify) console.log('Local Verify', detail.hello())
          })
          world.mocker.receiveFriendship(world.mocker.ContactMock.load(id), options.hello, types.Friendship.Verify)
        }`,
        /Local Verify tck:decline:/,
        /FAIL +\[FRIEND-DELIVERY-04\]/,
      )
      // A real provider can deliver to the peer without emitting Verify.
      const peerOnly = [
        "import { mockPreset } from 'wechaty-tck'",
        'export default { ...mockPreset, async createSession(options) {',
        '  const session = await mockPreset.createSession(options)',
        '  const inbox = []',
        '  session.bot.puppet.friendshipAdd = async (id, opts) => { inbox.push({ id, hello: opts.hello }) }',
        '  session.observeFriendRequest = (id, hello) => () => inbox.some(r => r.id === id && r.hello === hello)',
        '  return session',
        '} }',
      ].join('\n')
      const delivered = await runNode([cli, '--config', '-', '--grep', 'FRIEND-04'], pkgRoot, { stdin: peerOnly, timeoutMs: 30_000 })
      assert.match(delivered, /Passed: 1 \| Failed: 0 \| Skipped: 0 \| Not run: 0/)
      const unobserved = await run([
        "import { mockPreset } from 'wechaty-tck'",
        'export default { ...mockPreset, async createSession(options) {',
        '  const session = await mockPreset.createSession(options)',
        '  delete session.observeFriendRequest',
        '  return session',
        '} }',
      ].join('\n'), 'FRIEND-04')
      assert.equal(unobserved.verdict.verdict, 'FAIL')
      assert.equal(unobserved.verdict.failed, 0)
      assert.deepEqual(unobserved.verdict.notRun.map((entry: { reason: string }) => entry.reason), [
        'missing prerequisite or peer observer',
      ])
      // A transient provider failure must fail the action even when the
      // same operation can be unsupported on other providers.
      await checkBrokenAction(
        '^POST-',
        "postPublish = async () => { throw new GError('postPublish failed', { code: Code.Unavailable }) }",
        /FAIL +\[POST-01\]/,
        /code 14\b/,
        3,
      )
    } finally {
      fs.rmSync(tmpDir, { force: true, recursive: true })
    }
  })

  test('CLI calls every adapter method on the adapter itself, so a class-based adapter keeps #private state', async (t) => {
    if ('Deno' in globalThis) {
      t.skip('execFile node CLI check runs under Node.js')
      return
    }
    const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
    const cli = path.join(pkgRoot, 'bin', 'wechaty-tck.ts')
    // Each method reads a #private field, which throws a TypeError if the
    // suites call it detached from the adapter.
    const classConfig = [
      "import { mockPreset } from 'wechaty-tck'",
      'class PrivateAdapter {',
      "  name = 'Private Class Adapter'",
      '  timeoutSeconds = mockPreset.timeoutSeconds',
      '  #preset = mockPreset',
      '  createSession (options) { return this.#preset.createSession(options) }',
      '  findTestRoom (bot) { return this.#preset.findTestRoom(bot) }',
      '  findResponder (bot) { return this.#preset.findResponder(bot) }',
      '  findAccepter (bot) { return this.#preset.findAccepter(bot) }',
      '  findDecliner (bot) { return this.#preset.findDecliner(bot) }',
      '  findInitiator (bot) { return this.#preset.findInitiator(bot) }',
      '  inviteToRoom (room, contact) { return this.#preset.inviteToRoom(room, contact) }',
      '}',
      'export default new PrivateAdapter()',
    ].join('\n')
    const output = await runNode(
      [cli, '--config', '-', '--grep', 'MSG-TEXT-02|MSG-ACT-01|FRIEND-04|ROOM-'],
      pkgRoot,
      { stdin: classConfig, timeoutMs: 45_000 },
    )
    assert.match(output, /Verdict: PASS/)
    assert.match(output, /Passed: 27 \| Failed: 0 \| Skipped: 0 \| Not run: 0\n/)
  })

  test('createSession() failure rolls back PuppetMock, os.homedir, and tempHome cleanly', async () => {
    const origHomedir = os.homedir()
    const proto = PuppetMock.prototype as unknown as { onStart: () => Promise<void> }
    const origOnStart = proto.onStart
    proto.onStart = async () => {
      throw new Error('simulated-mock-start-failure')
    }
    try {
      await assert.rejects(
        servicePreset.createSession(),
        /simulated-mock-start-failure/,
      )
      assert.equal(os.homedir(), origHomedir)
    } finally {
      proto.onStart = origOnStart
      await servicePreset.teardown?.()
    }
  })
})

test('profile writes keep synthetic values out of verbose logs across the service', { timeout: 15000 }, async () => {
  const verbose = log.verbose
  const marker = 'private-' + crypto.randomUUID()
  let observed = false
  let leaked = false
  try {
    await using s = await servicePreset.createSession()
    const peer = await servicePreset.findResponder(s.bot)
    log.verbose = (...args) => {
      observed = true
      if (args.some(arg => typeof arg === 'string' ? arg.includes(marker) : Array.isArray(arg) && arg.includes(marker))) leaked = true
    }
    await peer.alias(marker)
    await peer.phone([marker])
    await s.bot.currentUser.name(marker)
    await peer.alias("TCK peer")
    await peer.phone(["+15550104"])
    await s.bot.currentUser.name("Bot User")
    assert.equal(observed, true)
    assert.equal(leaked, false)
  } finally {
    log.verbose = verbose
    await servicePreset.teardown?.()
  }
})

test('formatted tag logs omit aliases and display names', { timeout: 15000 }, async () => {
  const printer = log.textPrinter
  const level = log.level()
  const lines: string[] = []
  try {
    await using s = await servicePreset.createSession()
    const peer = await servicePreset.findResponder(s.bot)
    const tag = await s.bot.Tag.get('disposable')
    assert.ok(tag)
    const marker = 'private-' + crypto.randomUUID()
    const payload = s.world!.mocker.contactPayload(peer.id)
    payload.name = marker + '-name'
    log.textPrinter = (_, line) => lines.push(line)
    log.level('verbose')
    for (const alias of [marker + '-alias', null]) {
      if (alias === null) await peer.alias(null)
      else await peer.alias(alias)
      await peer.sync()
      assert.equal(String(peer).includes(marker), true)
      await peer.tags()
      await tag.add(peer)
      await tag.remove(peer)
    }
    await s.bot.Tag.delete(tag)
    assert.ok(lines.some(line => line.includes('tagContactRemove')))
    assert.equal(lines.some(line => line.includes(marker)), false)
  } finally {
    log.level(level)
    log.textPrinter = printer
    await servicePreset.teardown?.()
  }
})
