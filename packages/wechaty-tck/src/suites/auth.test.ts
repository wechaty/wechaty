/**
 * `wechaty-tck` Suite: Account & Session (`AUTH-01..03`).
 *
 * Why this module exists:
 * Verifies login lifecycle (`AUTH-01`), self profile & `ding/dong` (`AUTH-02`),
 * and clean `stop()` state unwind (`AUTH-03`) through the Layer 2 public API.
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { createTCKSession, getTCKConfig } from '../context.ts'
import { setup, skipIfUnsupported, withRestoration } from '../helpers.ts'
import { testName } from '../inventory.ts'
import { notRun } from '../outcomes.ts'

describe('Wechaty TCK: AUTH', () => {
  test(testName('AUTH-01'), async (t) => {
    await skipIfUnsupported(t, async () => {
      await using handle = await createTCKSession({ autoLogin: false })
      const { session } = handle
      assert.equal(session.bot.isLoggedIn, false)
      const ac = new AbortController()
      try {
        let scanned = false
        session.bot.addEventListener('scan', ({ detail }) => {
          if (detail.qrcode) scanned = true
        }, { signal: ac.signal })
        // Contact hydration can finish after ready on the service transport.
        // Capture at dispatch. A later scan in this same turn is too late.
        const login = new Promise<boolean>(resolve => {
          session.bot.addEventListener('login', () => resolve(scanned), { once: true, signal: ac.signal })
        })
        const started = session.bot.start()
        const [scanBeforeLogin] = await session.act({
          mock: async (w) => {
            await started
            w.mocker.scan('tck:scan')
            await w.loginReady()
          },
          prompt: 'Scan the QR code to log in.',
          wait: Promise.all([login, started.then(() => session.bot.ready())]),
        })
        assert.ok(scanBeforeLogin, 'scan must provide a QR code before login')
      } finally {
        ac.abort()
      }
      assert.equal(session.bot.isLoggedIn, true)
    })
  })

  test(testName('AUTH-02'), async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      await using handle = await createTCKSession()
      const { session } = handle
      const checkDong = async () => {
        const dongFuture = session.bot.next('dong')
        session.bot.ding('tck-auth-02')
        const dong = await session.act({
          prompt: 'Waiting for bot dong response.',
          wait: dongFuture,
        })
        assert.equal(dong, 'tck-auth-02', 'dong must echo the ding payload')
      }
      if (cfg.readOnlyProfile) {
        await checkDong()
        return
      }

      const self = session.bot.currentUser
      await setup('currentUser.sync', () => self.sync())
      const origName = self.name()
      const nextName = origName === 'TCK Bot User' ? 'TCK Bot User 2' : 'TCK Bot User'
      await withRestoration('bot name', async () => {
        await self.name(nextName)
        assert.ok(self.name() === nextName, 'bot name must reflect the update')
        await checkDong()
      }, async () => {
        await self.name(origName)
        assert.ok(self.name() === origName, 'original bot name must be restored')
      })
    })
  })

  test(testName('AUTH-03'), async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      if (cfg.sharedBot) {
        notRun(t, 'harness constraint', 'sharedBot cannot be stopped mid-run')
        return
      }
      await using handle = await createTCKSession()
      const { session } = handle
      assert.equal(session.bot.isLoggedIn, true)
      await session.bot.stop()
      assert.equal(session.bot.isLoggedIn, false, 'stop must clear login state')
    })
  })
})
