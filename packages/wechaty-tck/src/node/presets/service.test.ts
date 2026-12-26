/**
 * Colocated unit tests for the Node/Deno `service` preset (`src/node/presets/service.ts`)
 * and `bin/wechaty-tck.ts` CLI `--preset` / `--config -` piping.
 *
 * Why this module exists:
 * Exercises `createSession({ autoLogin: true | false })`, role finders,
 * `session.act()` over ConnectRPC, standalone `dispose()` `os.homedir`
 * restoration, teardown, and the CLI verdict for working and broken
 * providers. Each inventory ID needs a behavioral failure of its own.
 */

import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'

import { PuppetMock } from 'wechaty-puppet-mock'

import { waitForMessage } from '../../helpers.ts'
import { inventoryErrors, testName } from '../../inventory.ts'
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
    const output = await runNode([cli, '--config', '-', '--grep', 'MSG-TEXT-01|POST-01'], os.tmpdir(), {
      stdin: serviceSource,
      timeoutMs: 45_000,
    })
    assert.match(output, /=== Wechaty TCK \(PuppetService \(ConnectRPC\)\) ===\nVerdict: PASS \(profile: core\+room\+roomInvitation\+friendship\+tag\+media, filtered by --grep "MSG-TEXT-01\|POST-01"\)/)
    assert.match(output, /Passed: 1 \| Failed: 0 \| Unsupported: 1 \| Not run: 0\n/)
    assert.match(output, /unsupported: \[POST-01\].*declared out of scope: post, tap/)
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
      assert.match(relOut, /=== Wechaty TCK \(Relative CWD Adapter\) ===\nVerdict: PASS/)
      assert.match(relOut, /Passed: 1 \| Failed: 0 \| Unsupported: 0 \| Not run: 0\n/)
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
      assert.match(output, /Unexpected bot errors: 2\n {2}2x \[Internal\] stray background failure/)

      const scorecard = JSON.parse(fs.readFileSync(jsonPath, 'utf8'))
      assert.deepEqual(scorecard.unexpectedErrors, {
        count: 2,
        groups: [ { code: 13, codeName: 'Internal', count: 2, message: 'stray background failure' } ],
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
    const run = async (config: string, grep: string, ...flags: string[]) => {
      // Runs are serial. A grep expression can contain invalid filename characters.
      const jsonPath = path.join(tmpDir, 'scorecard.json')
      fs.rmSync(jsonPath, { force: true })
      let output = ''
      await assert.rejects(
        runNode([cli, '--config', '-', '--grep', grep, '--json', jsonPath, ...flags], pkgRoot, { stdin: config, timeoutMs: 30_000 }),
        (err: Error & { cause?: { code?: unknown } }) => {
          assert.equal(err.cause?.code, 1, 'exit code')
          output = err.message
          return true
        },
      )
      return { output, verdict: JSON.parse(fs.readFileSync(jsonPath, 'utf8')) }
    }
    try {
      // Remove a registration only in this child. Another selected test
      // passes, so neither zero matches nor a provider error can explain FAIL.
      const missing = await run([
        "import { registerHooks } from 'node:module'",
        "import { mockPreset } from 'wechaty-tck'",
        'registerHooks({ load(url, context, next) {',
        "  if (url.endsWith('/suites/post.test.ts')) return { format: 'module', source: '', shortCircuit: true }",
        '  return next(url, context)',
        '} })',
        'export default mockPreset',
      ].join('\n'), 'AUTH-03|POST-01')
      assert.match(missing.output, /Missing test ID: POST-01/)
      assert.equal(missing.verdict.verdict, 'FAIL')
      assert.equal(missing.verdict.passed, 1)
      assert.equal(missing.verdict.failed, 0)
      assert.deepEqual(missing.verdict.notRun, [])
      assert.deepEqual(missing.verdict.inventoryErrors, ['Missing test ID: POST-01'])

      // Every test that runs passes, but one could not run: not green (RFC #3344 I1).
      const noPeer = await run([
        "import { mockPreset } from 'wechaty-tck'",
        "export default { ...mockPreset, name: 'No Initiator', findInitiator: undefined }",
      ].join('\n'), 'MSG-TEXT-0[12]')
      assert.match(noPeer.output, /Verdict: FAIL/)
      assert.match(noPeer.output, /Passed: 1 \| Failed: 0 \| Unsupported: 0 \| Not run: 1\n/)
      assert.match(noPeer.output, /not run \(missing peer\): \[MSG-TEXT-02\][^\n]*: findInitiator not configured/)
      assert.equal(noPeer.verdict.verdict, 'FAIL')
      assert.deepEqual(noPeer.verdict.inventoryErrors, [])
      assert.deepEqual(noPeer.verdict.notRun.map((entry: { cause: string }) => entry.cause), [ 'missing peer' ])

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
      assert.match(brokenSetup.output, /Passed: 0 \| Failed: 1 \| Unsupported: 0 \| Not run: 0\n/)
      assert.match(brokenSetup.output, /setup step findResponder failed: contactValidate\(\) is not supported/)
      assert.deepEqual(brokenSetup.verdict.unsupported, [])

      // Credit a case only after the CLI failed for its intended reason.
      // The scorecard counts outcomes, the Node spec reporter names each failure.
      type CaseId = Parameters<typeof testName>[0]
      const covered = new Set<string>()
      const checkControls = async (patch: string, expected: Partial<Record<CaseId, RegExp>>, passing: CaseId[] = []) => {
        const ids = Object.keys(expected) as CaseId[]
        const { output, verdict } = await run(`
          import { Code, GError } from 'gerror'
          import { types } from 'wechaty'
          import { mockPreset } from 'wechaty-tck'
          export default { ...mockPreset, timeoutSeconds: 1, async createSession(options) {
            const session = await mockPreset.createSession(options)
            const { bot, world } = session
            const p = bot.puppet
            ${patch}
            return session
          } }
        `, [...ids, ...passing].join('|'))
        assert.equal(verdict.verdict, 'FAIL')
        assert.deepEqual(verdict.inventoryErrors, [])
        assert.deepEqual(verdict.profileErrors, [])
        assert.equal(verdict.failed, ids.length, output)
        assert.equal(verdict.passed, passing.length)
        assert.deepEqual(verdict.unsupported, [])
        assert.deepEqual(verdict.notRun, [])
        assert.equal(verdict.unexpectedErrors.count, 0)
        const failures = output.split('\ntest at ').slice(1)
        for (const id of ids) {
          const name = testName(id)
          const failure = failures.find(block => block.includes(name))
          assert.ok(failure, output)
          assert.match(failure, expected[id]!)
          covered.add(name)
        }
        return output
      }
      const checkBrokenAction = async (id: CaseId, override: string, trigger: RegExp, failure: RegExp) => {
        const output = await checkControls('p.' + override, { [id]: failure })
        assert.match(output, trigger)
      }

      await checkControls(`
        const dispatch = p.dispatchEvent.bind(p)
        p.dispatchEvent = event => event.type === 'scan' || dispatch(event)
      `, { 'AUTH-01': /scan must provide a QR code/ })
      const reversed = await checkControls(`
        const dispatch = bot.dispatchEvent.bind(bot)
        let scan
        bot.dispatchEvent = event => {
          if (event.type === 'scan') { scan = event; return true }
          const result = dispatch(event)
          if (event.type === 'login' && scan) {
            console.log('Login before scan')
            dispatch(scan)
          }
          return result
        }
      `, { 'AUTH-01': /scan must provide a QR code before login/ })
      assert.match(reversed, /Login before scan/)
      const auth = await checkControls(`
        if (options?.autoLogin === false) {
          const dispatch = p.dispatchEvent.bind(p)
          p.dispatchEvent = event => {
            if (event.type !== 'ready') return dispatch(event)
            console.log('Dropped ready')
            return true
          }
        } else {
          // Simulate a stale public login flag without preventing real teardown.
          Object.defineProperty(bot, 'isLoggedIn', { get: () => true })
        }
        p.ding = () => p.emit('dong', { data: 'wrong-dong' })
      `, {
        'AUTH-01': /PuppetMock act timed out/,
        'AUTH-02': /dong must echo the ding payload/,
        'AUTH-03': /stop must clear login state/,
      })
      assert.match(auth, /Dropped ready/)

      await checkControls(`
        await bot.currentUser.name('TCK Bot User')
        p.contactSelfName = async () => {}
      `, { 'AUTH-02': /bot name must reflect the update/ })
      for (const mode of ['ignore', 'reject', 'ignore after wrong dong']) {
        const restore = await checkControls(`
          await bot.currentUser.name('PrivateSynthetic')
          const write = p.contactSelfName.bind(p)
          p.contactSelfName = async name => {
            if (name !== 'PrivateSynthetic') return write(name)
            if (${mode === 'reject'}) throw new Error(name)
          }
          if (${mode === 'ignore after wrong dong'}) p.ding = () => p.emit('dong', { data: 'wrong-dong' })
        `, { 'AUTH-02': /bot name restoration failed/ })
        if (mode === 'ignore after wrong dong') assert.match(restore, /dong must echo the ding payload/)
        assert.doesNotMatch(restore, /PrivateSynthetic/)
      }
      const dual = await checkControls(`
        const self = bot.currentUser
        const sync = self.sync.bind(self)
        let loaded = false
        self.sync = async () => { await sync(); loaded = true }
        p.contactSelfName = async name => {
          if (name === 'TCK Bot User') throw new Error(loaded ? 'update failed after sync' : 'unloaded')
          throw new Error('PrivateRestore')
        }
      `, { 'AUTH-02': /update failed after sync/ })
      assert.match(dual, /bot name restoration failed/)
      assert.doesNotMatch(dual, /PrivateRestore/)

      const readOnly = await runNode([cli, '--config', '-', '--grep', 'AUTH-02'], pkgRoot, {
        stdin: `
          import { mockPreset } from 'wechaty-tck'
          export default { ...mockPreset, readOnlyProfile: true, async createSession(options) {
            const session = await mockPreset.createSession(options)
            const p = session.bot.puppet
            p.contactSelfName = async () => { throw new Error('unexpected profile write') }
            let replied = false
            p.ding = data => {
              setTimeout(() => {
                replied = true
                p.emit('dong', { data })
              }, 20)
            }
            const close = session[Symbol.asyncDispose].bind(session)
            session[Symbol.asyncDispose] = async () => {
              console.log('Disposed after reply', replied)
              await close()
            }
            return session
          } }
        `,
        timeoutMs: 30_000,
      })
      assert.match(readOnly, /Disposed after reply true/)
      assert.match(readOnly, /Passed: 1 [|] Failed: 0/)

      await checkControls(`
        // Keep role lookups intact. Only the unfiltered list loses the responder.
        const search = p.contactSearch.bind(p)
        p.contactSearch = async query => query ? search(query) : []
        p.friendshipAccept = async () => {
          world.mocker.receiveFriendship(world.stranger, 'tck:hello', types.Friendship.Confirm)
        }
        const read = p.messageRawPayload.bind(p)
        p.messageRawPayload = async id => {
          const payload = await read(id)
          return ['tck:inbound-dm', 'tck:dong'].includes(payload.text)
            ? { ...payload, listenerId: world.accepter.id }
            : payload
        }
        p.tap = async (_, __, value) => value === undefined ? false : undefined
        // Both joins succeed and emit events, but membership cannot be verified.
        bot.Room.prototype.has = async () => false
      `, {
        'CONTACT-01': /contact list must include responder/,
        'FRIEND-03': /accepted requester must be a friend/,
        'MSG-TEXT-01': /direct message must address the bot/,
        'MSG-TEXT-02': /direct message must address the bot/,
        'POST-01': /like must be visible after tap/,
        'ROOM-INV-01': /accepter must belong to the invited room/,
        'ROOM-INV-03': /bot must belong to the invited room/,
      })
      await checkBrokenAction(
        'MSG-TEXT-01',
        "messageSendText = async (_, text) => { console.log('Dropped', text); return 'fake-message-id' }",
        /Dropped tck:ding/,
        /say\(\) returns the sent direct message/,
      )
      // A valid local payload must not replace the responder's reply.
      await checkBrokenAction(
        'MSG-TEXT-01',
        `messageSendText = async (listenerId, text) => {
          const p = session.bot.puppet
          const id = crypto.randomUUID()
          const read = p.messageRawPayload.bind(p)
          p.messageRawPayload = async key => {
            if (key !== id) return read(key)
            console.log('Hydrated without delivery', text)
            return { id, listenerId, talkerId: p.currentUserId, text, type: types.Message.Text, timestamp: Date.now() }
          }
          return id
        }`,
        /Hydrated without delivery tck:ding/,
        /PuppetMock act timed out/,
      )
      await checkBrokenAction(
        'FRIEND-04',
        "friendshipAdd = async () => console.log('Dropped friendshipAdd')",
        /Dropped friendshipAdd/,
        /Decliner friend request receipt timed out/,
      )

      await checkControls('p.friendshipSearchPhone = async () => world.responder.id', {
        'FRIEND-01': /search must return the named stranger/,
      })

      // A different sender copies the greeting before the intended request.
      const inbound = await runNode([cli, '--config', '-', '--grep', 'FRIEND-03'], pkgRoot, {
        stdin: `
          import { mockPreset } from 'wechaty-tck'
          import { types } from 'wechaty'
          export default { ...mockPreset, async createSession(options) {
            const session = await mockPreset.createSession(options)
            const { bot } = session
            const other = await mockPreset.findResponder(bot)
            bot.addEventListener('friendship', ({ detail: request }) => {
              const accept = request.accept.bind(request)
              request.accept = () => { console.log('Accepted expected peer'); return accept() }
              const send = type => bot.dispatchEvent(new CustomEvent('friendship', { detail: {
                type: () => type, hello: () => request.hello(), contact: () => other,
                accept: async () => { console.log('Accepted wrong peer'); send(types.Friendship.Confirm) },
              } }))
              send(types.Friendship.Receive)
            }, { once: true })
            return session
          } }
        `,
        timeoutMs: 30_000,
      })
      assert.equal(inbound.match(/Accepted expected peer/g)?.length, 1)
      assert.doesNotMatch(inbound, /Accepted wrong peer/)

      // A real provider can deliver to the peer without emitting Verify.
      const peerOnly = [
        "import { mockPreset } from 'wechaty-tck'",
        'export default { ...mockPreset, async createSession(options) {',
        '  const session = await mockPreset.createSession(options)',
        '  const inbox = []',
        "  session.bot.puppet.friendshipAdd = async (id, opts) => { console.log('Request', opts.hello); inbox.push({ id, hello: opts.hello }) }",
        '  session.observeFriendRequest = (id, hello) => () => inbox.some(r => r.id === id && r.hello === hello)',
        '  return session',
        '} }',
      ].join('\n')
      const delivered = await runNode([cli, '--config', '-', '--grep', 'FRIEND-04'], pkgRoot, { stdin: peerOnly, timeoutMs: 30_000 })
      assert.match(delivered, /Passed: 1 \| Failed: 0 \| Unsupported: 0 \| Not run: 0/)

      // Replay only the preceding run's delivery after the new subscription.
      const previous = /Request (tck:decline-me:[a-f0-9-]+)/.exec(delivered)?.[1]
      assert.ok(previous)
      const replay = await run(peerOnly.replace('hello: opts.hello', `hello: ${JSON.stringify(previous)}`), 'FRIEND-04')
      assert.match(replay.output, /Decliner friend request receipt timed out/)

      // Prove the sender saw a convincing echo, but do not deliver anything
      // to the room or the recipient. Neither echo may drive peer behavior.
      const verifyOnly = `friendshipAdd = async (id, options) => {
        const { bot, world } = session
        bot.addEventListener('friendship', ({ detail }) => {
          if (detail.type() === types.Friendship.Verify) console.log('Local Verify', detail.hello())
        }, { once: true })
        world.mocker.receiveFriendship(world.mocker.ContactMock.load(id), options.hello, types.Friendship.Verify)
      }`
      await checkBrokenAction('FRIEND-02', verifyOnly, /Local Verify tck:add-friend/, /PuppetMock act timed out/)
      await checkBrokenAction('FRIEND-04', verifyOnly, /Local Verify tck:decline-me/, /Decliner friend request receipt timed out/)
      await checkBrokenAction(
        'ROOM-LIFE-01',
        `messageSendText = async (roomId, text) => {
          const { bot } = session
          const puppet = bot.puppet
          const id = crypto.randomUUID()
          const read = puppet.messageRawPayload.bind(puppet)
          puppet.messageRawPayload = async key => key === id
            ? { id, roomId, talkerId: puppet.currentUserId, text, type: types.Message.Text, timestamp: Date.now() }
            : read(key)
          bot.addEventListener('message', ({ detail }) => console.log('Local echo', detail.text()), { once: true })
          puppet.emit('message', { messageId: id })
          return id
        }`,
        /Local echo tck:squad-ping/,
        /PuppetMock act timed out/,
      )
      await checkBrokenAction(
        'ROOM-INV-02',
        "roomAdd = async (_, __, inviteOnly) => { if (inviteOnly) console.log('Dropped room invitation') }",
        /Dropped room invitation/,
        /Decliner room invitation receipt timed out/,
      )
      // Leave the sender's message and downloads intact, dropping only
      // delivery at the receiving contact. Exercise all four sends together.
      const missingReceipt = /Responder message receipt timed out/
      const dropped = await checkControls(`
        const peer = world.responder
        const dispatch = peer.dispatchEvent.bind(peer)
        peer.dispatchEvent = event => {
          if (event.type !== 'message') return dispatch(event)
          console.log('Dropped receiver message', event.detail.id)
          return true
        }
      `, {
        'MSG-MEDIA-01': missingReceipt,
        'MSG-MEDIA-02': missingReceipt,
        'MSG-CARD-01': missingReceipt,
        'MSG-CARD-02': missingReceipt,
      })
      assert.equal(dropped.match(/Dropped receiver message/g)?.length, 4)

      // Corrupt only the receiving copy. The sender can still read the original.
      const corrupt = await checkControls(`
        const watch = session.responderMessages.bind(session)
        session.responderMessages = signal => {
          const stream = watch(signal)
          return (async function * () {
            for await (const msg of stream) {
              yield { ...msg, fileBytes: new TextEncoder().encode('PrivateMedia'), link: { url: 'PrivateLink' }, location: { name: 'PrivateLocation' } }
            }
          })()
        }
      `, {
        'MSG-MEDIA-01': /received file content/,
        'MSG-MEDIA-02': /received image content/,
        'MSG-CARD-01': /received URL/,
        'MSG-CARD-02': /received location/,
      })

      assert.doesNotMatch(corrupt, /PrivateMedia|PrivateLink|PrivateLocation|setup step Responder message receipt failed/)

      // Preserve the bot's copy. Suppress only the destination event for
      // each action, including the recall notice after a delivered original.
      const dropActions = `
        function drop(target, label, type) {
          const dispatch = target.dispatchEvent.bind(target)
          target.dispatchEvent = event => {
            if (event.type !== 'message' || event.detail.type() !== type) return dispatch(event)
            console.log('Dropped', label, event.detail.id)
            return true
          }
        }
        drop(world.accepter, 'forward', types.Message.Text)
        drop(world.responder, 'recall', types.Message.Recalled)
        const create = p.roomCreate.bind(p)
        p.roomCreate = async (...args) => {
          const id = await create(...args)
          drop(world.mocker.RoomMock.load(id), 'mention', types.Message.Text)
          return id
        }
      `
      const actions = await checkControls(dropActions, {
        'MSG-ACT-01': /Forward receipt timed out/,
        'MSG-ACT-02': /Recall receipt timed out/,
        'ROOM-MSG-01': /Room mention receipt timed out/,
      })
      for (const label of ['forward', 'recall', 'mention']) assert.ok(actions.includes('Dropped ' + label))
      const voidForward = await runNode([cli, '--config', '-', '--grep', 'MSG-ACT-01'], pkgRoot, {
        stdin: `
        import { mockPreset } from 'wechaty-tck'
        export default { ...mockPreset, async createSession(options) {
          const session = await mockPreset.createSession(options)
          const puppet = session.bot.puppet
          const forward = puppet.messageForward.bind(puppet)
          puppet.messageForward = async (...args) => { await forward(...args) }
          return session
        } }
        `,
        timeoutMs: 30_000,
      })
      assert.match(voidForward, /Passed: 1 \| Failed: 0/)

      await checkControls(`
        const add = p.roomAdd.bind(p)
        p.roomAdd = (room, who, invite) => add(room, who, who === world.accepter.id ? false : invite)
      `, { 'ROOM-INV-01': /Accepter room invitation receipt timed out/ })

      const blind = await run([
        "import { mockPreset } from 'wechaty-tck'",
        'export default { ...mockPreset, async createSession(options) {',
        '  const session = await mockPreset.createSession(options)',
        '  return { ...session, accepterInvitations: undefined, declinerInvitations: undefined, observeFriendRequest: undefined,',
        '    responderMessages: undefined, accepterMessages: undefined, responderRoomMessages: undefined }',
        '} }',
      ].join('\n'), 'AUTH-03|FRIEND-04|ROOM-INV-0[12]|MSG-MEDIA-0|MSG-CARD-0|MSG-ACT-0|ROOM-MSG-01')
      assert.deepEqual(blind.verdict.notRun.map((entry: { cause: string }) => entry.cause), Array(10).fill('no peer observer'))
      assert.equal(blind.verdict.passed, 1)
      assert.equal(blind.verdict.verdict, 'FAIL')
      assert.equal(blind.verdict.failed, 0)
      assert.deepEqual(blind.verdict.inventoryErrors, [])

      // Exercise actual transitions even when the old fixed test values
      // already exist. A notification alone cannot establish a write.
      const state = `
        const id = world.responder.id
        const create = p.roomCreate.bind(p)
      `
      await checkControls(state + `
        await p.contactAlias(id, 'TCK Ryan Alias')
        await p.tagContactAdd('tck-vip', id)
        p.contactAlias = p.tagContactAdd = async () => {}
        p.roomCreate = async members => create(members, 'TCK Renamed Room')
        const read = p.roomTopic.bind(p)
        p.roomTopic = async (roomId, newTopic) => {
          if (newTopic === undefined) return read(roomId)
          p.emit('room-topic', { roomId, changerId: p.currentUserId, oldTopic: await read(roomId), newTopic, timestamp: Date.now() })
        }
        p.roomQuit = async roomId => {
          p.emit('room-leave', { roomId, removerId: p.currentUserId, removeeIdList: [p.currentUserId], timestamp: Date.now() })
        }
      `, {
        'CONTACT-02': /alias must change after sync/,
        'CONTACT-03': /tag must appear after add/,
        'ROOM-META-01': /room topic must change after sync/,
        'ROOM-MOD-01': /bot must leave after quit/,
      })

      await checkControls(state + `
        const alias = p.contactAlias.bind(p)
        p.contactAlias = async (who, value) => { if (value != null) await alias(who, value) }
        p.tagContactRemove = async () => {}
        const announce = p.roomAnnounce.bind(p)
        p.roomCreate = async (members, topic) => {
          const room = await create(members.filter(m => m !== world.accepter.id), topic)
          await announce(room, 'TCK Notice')
          return room
        }
        p.roomAnnounce = async (room, value) => { if (value === undefined) return announce(room) }
      `, {
        'CONTACT-02': /original alias must be restored/,
        'CONTACT-03': /tag must disappear after remove/,
        'ROOM-META-01': /announcement must change/,
        'ROOM-MOD-01': /accepter must be a member before remove/,
      })

      for (const [method, reject, failure] of [
        ['contactAlias', false, /original alias must be restored/],
        ['contactPhone', false, /original phones must be restored/],
        ['both', false, /original alias must be restored, original phones must be restored/],
        ['contactAlias', true, /alias restoration failed/],
        ['contactPhone', true, /phone restoration failed/],
      ] as const) {
        const output = await checkControls(state + `
          await p.contactAlias(id, 'PrivateSynthetic')
          await p.contactPhone(id, ['+15559999999'])
          for (const key of ['contactAlias', 'contactPhone']) {
            if ('${method}' !== 'both' && key !== '${method}') continue
            const write = p[key].bind(p)
            p[key] = async (who, value) => {
              if (value === 'PrivateSynthetic' || value?.[0] === '+15559999999') {
                if (${reject}) throw new Error(String(value))
                return
              }
              return write(who, value)
            }
          }
        `, { 'CONTACT-02': failure })
        assert.doesNotMatch(output, /PrivateSynthetic|15559999999/)
      }

      // A phone failure must not hide a silently ignored alias restore.
      for (const step of ['update', 'restore']) {
        const mixed = await checkControls(state + `
          await p.contactAlias(id, 'PrivateSynthetic')
          await p.contactPhone(id, ['+15559999999'])
          const alias = p.contactAlias.bind(p)
          const phone = p.contactPhone.bind(p)
          p.contactAlias = async (who, value) => {
            if (value !== 'PrivateSynthetic') return alias(who, value)
          }
          p.contactPhone = async (who, value) => {
            if (value[0] === '+15559999999') {
              if ('${step}' === 'restore') throw new Error(String(value))
            } else if ('${step}' === 'update') throw new Error('phone update rejected')
            return phone(who, value)
          }
        `, { 'CONTACT-02': /original alias must be restored/ })
        assert.match(mixed, step === 'update' ? /phone update rejected/ : /phone restoration failed/)
        assert.doesNotMatch(mixed, /PrivateSynthetic|15559999999/)
      }

      const truncated = await checkControls(state + `
        await p.contactPhone(id, ['+155500001', '+155500002'])
        const write = p.contactPhone.bind(p)
        p.contactPhone = async (who, phones) => {
          phones.splice(1)
          return write(who, phones)
        }
      `, { 'CONTACT-02': /original phones must be restored/ })
      assert.doesNotMatch(truncated, /155500001|155500002/)

      const quit = await checkControls(`
        const leave = p.roomQuit.bind(p)
        p.roomQuit = async roomId => {
          console.log('Attempting quit')
          await leave(roomId)
          bot.Room.prototype.has = async () => { throw new GError('membership read failed', { code: Code.Unavailable }) }
        }
      `, { 'ROOM-MOD-01': /membership read failed/ })
      assert.equal(quit.match(/Attempting quit/g)?.length, 1)

      // Echo the alias for the SDK setter's first read only. Also corrupt
      // the topic event and remove a second member alongside the target.
      const badState = await checkControls(state + `
        const read = p.contactRawPayload.bind(p)
        let echo
        p.contactAlias = async (who, alias) => { echo = alias }
        p.contactRawPayload = async who => {
          const payload = await read(who)
          if (who !== id || !echo) return payload
          const alias = echo
          echo = undefined
          return { ...payload, alias }
        }
        const dispatch = p.dispatchEvent.bind(p)
        p.dispatchEvent = event => {
          if (event.type !== 'room-topic') return dispatch(event)
          console.log('Wrong topic event')
          return dispatch(new CustomEvent('room-topic', { detail: { ...event.detail, newTopic: 'Different topic' } }))
        }
        const del = p.roomDel.bind(p)
        p.roomDel = async (room, who) => del(room, who === p.currentUserId ? who : [who, id])
      `, {
        'CONTACT-02': /alias must change after sync/,
        'ROOM-META-01': /PuppetMock act timed out/,
        'ROOM-MOD-01': /remove must preserve the responder/,
      })

      assert.match(badState, /Wrong topic event/)

      // Setup failures, exclusions and transport errors cannot fill gaps.
      assert.deepEqual(inventoryErrors([...covered]), [], 'missing behavioral negative controls')

      await checkControls(dropActions.replace('types.Message.Recalled', 'types.Message.Text'), {
        'MSG-ACT-02': /setup step say failed: Responder message receipt timed out/,
      })

      // The passing control used to hide the undeclared failure.
      const undeclared = await checkControls(`
        p.postPublish = async () => { throw new GError('undeclared post failure', { code: Code.Unimplemented }) }
      `, { 'POST-01': /GError: undeclared post failure/ }, ['AUTH-03'])
      assert.match(undeclared, /code: 12\b/)
      const excluded = [
        "import { mockPreset } from 'wechaty-tck'",
        "export default { ...mockPreset, unsupportedCapabilities: ['tap'] }",
      ].join('\n')
      const empty = await run(excluded, 'POST-01')
      assert.deepEqual(empty.verdict.profileErrors, ['No in-scope tests selected'])
      assert.equal(empty.verdict.unsupported.length, 1)
      assert.equal(empty.verdict.capabilities.tap, false)
      assert.deepEqual(empty.verdict.inventoryErrors, [])

      assert.equal(empty.verdict.capabilities.post, false)
      const honest = `
        import { mockPreset } from 'wechaty-tck'
        import { Code, GError } from 'gerror'
        export default { ...mockPreset, unsupportedCapabilities: ['tap', 'room', 'friendship', 'media'], async createSession(options) {
          const session = await mockPreset.createSession(options)
          const absent = async () => { throw new GError('absent', { code: Code.Unimplemented }) }
          session.bot.puppet.messageSendFile = absent
          session.bot.puppet.tap = absent
          session.bot.puppet.roomCreate = absent
          session.bot.puppet.friendshipSearchPhone = absent
          return session
        } }
      `
      const honestProbe = await runNode(
        [cli, '--config', '-', '--grep', 'AUTH-03|ROOM-MSG-01|FRIEND-02|POST-01|MSG-MEDIA-01', '--probe-excluded'],
        pkgRoot, { stdin: honest, timeoutMs: 30_000 },
      )
      assert.match(honestProbe, /Passed: 1 \| Failed: 0 \| Unsupported: 4 \| Not run: 0/)

      for (const failure of [
        'throw unavailable()',
        'for await (const msg of stream) yield { ...msg, listener() { throw unavailable() } }',
        'for await (const msg of stream) yield { ...msg, get fileBytes() { throw unavailable() } }',
      ]) {
        const observer = await run(`
          import { mockPreset } from 'wechaty-tck'
          import { Code, GError } from 'gerror'
          export default { ...mockPreset, unsupportedCapabilities: ['media'], async createSession(options) {
            const session = await mockPreset.createSession(options)
            const watch = session.responderMessages.bind(session)
            session.responderMessages = signal => {
              const stream = watch(signal)
              const unavailable = () => new GError('observer unavailable', { code: Code.Unimplemented })
              return (async function * () { ${failure} })()
            }
            return session
          } }
        `, 'AUTH-03|MSG-MEDIA-01', '--probe-excluded')
        assert.match(observer.output, /Responder message receipt failed: .*observer unavailable/)
        assert.equal(observer.verdict.passed, 1)
        assert.equal(observer.verdict.failed, 1)
        assert.deepEqual(observer.verdict.unsupported, [])
      }

      const failures = await run(`
        import { mockPreset } from 'wechaty-tck'
        import { types } from 'wechaty'
        import { Code, GError } from 'gerror'
        export default { ...mockPreset, unsupportedCapabilities: ['tag', 'friendship'], async createSession(options) {
          const session = await mockPreset.createSession(options)
          const { bot } = session
          bot.puppet.tagContactAdd = async () => { throw new GError('add unavailable', { code: Code.Unavailable }) }
          bot.puppet.tagContactRemove = async () => {
            console.log('Cleanup attempted')
            throw new GError('remove unsupported', { code: Code.Unimplemented })
          }
          bot.addEventListener('friendship', ({ detail: request }) => {
            if (request.type() !== types.Friendship.Receive) return
            const accept = request.accept.bind(request)
            request.accept = async () => {
              await accept()
              request.contact().sync = async () => { throw new GError('refresh unsupported', { code: Code.Unimplemented }) }
            }
          })
          return session
        } }
      `, 'AUTH-03|CONTACT-03|FRIEND-03', '--probe-excluded')
      assert.match(failures.output, /Cleanup attempted/)
      assert.match(failures.output, /add unavailable/)
      assert.match(failures.output, /contact.sync failed: .*refresh unsupported/)
      assert.equal(failures.verdict.passed, 1)
      assert.equal(failures.verdict.failed, 2)
      assert.deepEqual(failures.verdict.unsupported, [])

      const hook = await run(`
        import { mockPreset } from 'wechaty-tck'
        import { Code, GError } from 'gerror'
        export default { ...mockPreset, unsupportedCapabilities: ['friendship'], async createSession(options) {
          const session = await mockPreset.createSession(options)
          return Object.defineProperty(session, 'observeFriendRequest', {
            get() { throw new GError('observer unavailable', { code: Code.Unimplemented }) },
          })
        } }
      `, 'AUTH-03|FRIEND-04', '--probe-excluded')
      assert.match(hook.output, /observeFriendRequest failed: .*observer unavailable/)
      assert.equal(hook.verdict.passed, 1)
      assert.equal(hook.verdict.failed, 1)
      assert.deepEqual(hook.verdict.unsupported, [])

      // Deliver a second invitation while the first topic lookup is pending.
      const duplicate = await runNode([cli, '--config', '-', '--grep', 'ROOM-INV-03'], pkgRoot, {
        stdin: `
          import { mockPreset } from 'wechaty-tck'
          export default { ...mockPreset, async createSession(options) {
            const session = await mockPreset.createSession(options)
            const { bot } = session
            bot.addEventListener('room-invite', ({ detail: inv }) => {
              const topic = inv.topic.bind(inv)
              const accept = inv.accept.bind(inv)
              inv.accept = () => { console.log('Accepted original'); return accept() }
              inv.topic = async () => {
                bot.dispatchEvent(new CustomEvent('room-invite', { detail: {
                  inviter: () => inv.inviter(), topic, accept: async () => { console.log('Accepted duplicate') },
                } }))
                await new Promise(resolve => setTimeout(resolve, 30))
                return topic()
              }
            }, { once: true })
            return session
          } }
        `,
        timeoutMs: 30_000,
      })
      assert.equal(duplicate.match(/Accepted original/g)?.length, 1)
      assert.doesNotMatch(duplicate, /Accepted duplicate/)

      const membership = `
        import { mockPreset } from 'wechaty-tck'
        import { Code, GError } from 'gerror'
        export default { ...mockPreset, unsupportedCapabilities: ['roomInvitation'],
          async inviteToRoom(room, contact) {
            await mockPreset.inviteToRoom(room, contact)
            room.wechaty.puppet.roomMemberList = async () => {
              throw new GError('member read', { code: Code.Unimplemented })
            }
          }
        }
      `
      const read = await run(membership, 'AUTH-03|ROOM-INV-02', '--probe-excluded')
      assert.match(read.output, /room.has failed: member read/)
      assert.equal(read.verdict.failed, 1)
      assert.deepEqual(read.verdict.unsupported, [])

      // Replacing the adapter at disposal used to let POST-01 publish before scoring failed.
      const swapped = await run(`
        import { mockPreset, setTCKConfig } from 'wechaty-tck'
        export default { ...mockPreset, unsupportedCapabilities: ['tap'], async createSession(options) {
          const session = await mockPreset.createSession(options)
          const close = session[Symbol.asyncDispose].bind(session)
          session[Symbol.asyncDispose] = async () => {
            await close()
            setTCKConfig({ ...mockPreset, createSession() { throw new Error('POST session opened') } })
          }
          return session
        } }
      `, 'AUTH-03|POST-01')
      assert.match(swapped.output, /Cannot replace the adapter during a TCK run/)
      assert.doesNotMatch(swapped.output, /POST session opened/)
      assert.equal(swapped.verdict.unsupported.length, 1)
      assert.equal(swapped.verdict.failed, 1)

      // Registration must be pinned before even the first async directory read.
      const queued = await runNode([cli, '--config', '-', '--grep', 'AUTH-03|POST-01'], pkgRoot, {
        stdin: `
          import { mockPreset, setTCKConfig } from 'wechaty-tck'
          export default { ...mockPreset, get unsupportedCapabilities() {
            queueMicrotask(() => {
              try { setTCKConfig({ ...mockPreset, unsupportedCapabilities: ['tap'] }) }
              catch (err) { console.log(err.message) }
            })
            return []
          } }
        `,
        timeoutMs: 30_000,
      })
      assert.match(queued, /Cannot replace the adapter during a TCK run/)
      assert.match(queued, /Passed: 2 [|] Failed: 0 [|] Unsupported: 0/)

      const restored = await runNode([cli, '--config', '-', '--grep', 'AUTH-03|POST-01'], pkgRoot, {
        stdin: `
          import { getTCKConfig, mockPreset, setTCKConfig } from 'wechaty-tck'
          const previous = getTCKConfig()
          export default { ...mockPreset, unsupportedCapabilities: ['tap'], teardown() { setTCKConfig(previous) } }
        `,
        timeoutMs: 30_000,
      })
      assert.match(restored, /Verdict: PASS .*profile: core\+room\+roomInvitation\+friendship\+tag\+media/)
      assert.match(restored, /post=out tap=out/)

      const cleanup = await run(`
        import { mockPreset } from 'wechaty-tck'
        import { Code, GError } from 'gerror'
        export default { ...mockPreset, unsupportedCapabilities: ['tap'], async createSession(options) {
          const session = await mockPreset.createSession(options)
          const close = session[Symbol.asyncDispose].bind(session)
          session[Symbol.asyncDispose] = async () => {
            const live = session.bot.isLoggedIn
            await close()
            if (live) throw new GError('broken cleanup', { code: Code.Unimplemented })
          }
          return session
        } }
      `, 'AUTH-03|POST-01', '--probe-excluded')
      assert.match(cleanup.output, /session disposal failed: broken cleanup/)
      assert.equal(cleanup.verdict.passed, 1)
      assert.equal(cleanup.verdict.failed, 1)
      assert.deepEqual(cleanup.verdict.unsupported, [])

      const stale = await run(excluded, 'POST-01', '--probe-excluded')
      assert.match(stale.verdict.profileErrors[0], /Stale declaration: .*POST-01.*tap/)
      assert.equal(stale.verdict.failed, 1)

      const invalid = await run(excluded.replace("'tap'", "'core'"), 'AUTH-01')
      assert.equal(invalid.verdict.profile, 'invalid')
      assert.match(invalid.verdict.profileErrors[0], /Core is required/)
      assert.equal(invalid.verdict.passed, 0)

      // A transient provider failure must fail the action even when the
      // same operation can be unsupported on other providers.
      await checkBrokenAction(
        'POST-01',
        "postPublish = async () => { throw new GError('postPublish failed', { code: Code.Unavailable }) }",
        /GError: postPublish failed/,
        /code: 14\b/,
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
    assert.match(output, /Passed: 10 \| Failed: 0 \| Unsupported: 0 \| Not run: 0\n/)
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
