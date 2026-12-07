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
          reject(new Error(`${err.message}\nstderr: ${stderr}`, { cause: err }))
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

    const mockSource = await runNode([cli, '--preset', 'mock'], pkgRoot, { timeoutMs: 10_000 })
    assert.match(mockSource, /from 'wechaty-tck'/)
    assert.match(mockSource, /export default mockPreset/)

    const serviceSource = await runNode([cli, '--preset', 'service'], pkgRoot, { timeoutMs: 10_000 })
    assert.match(serviceSource, /from 'wechaty-tck'/)
    assert.match(serviceSource, /export default servicePreset/)

    // Feed --preset service into --config - from os.tmpdir() to verify registerHooks bare-specifier resolution.
    const output = await runNode([cli, '--config', '-', '--grep', 'MSG-TEXT-01'], os.tmpdir(), {
      stdin: serviceSource,
      timeoutMs: 20_000,
    })
    assert.match(output, /Wechaty TCK Scorecard \(PuppetService \(ConnectRPC\)\)/)
    assert.match(output, /Passed: 1 \| Failed: 0 \|.*Pass Ratio: 100%/)
  })
})
