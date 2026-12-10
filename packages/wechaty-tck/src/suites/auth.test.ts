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
import { skipIfUnsupported } from '../helpers.ts'
import { notRun } from '../outcomes.ts'

describe('Wechaty TCK: AUTH', () => {
  test('[AUTH-01] Pre-start -> scan QR -> login -> ready', async (t) => {
    await skipIfUnsupported(t, async () => {
      await using session = await createTCKSession({ autoLogin: false })
      assert.equal(session.bot.isLoggedIn, false)
      const started = session.bot.start()
      await session.act({
        mock: async (w) => {
          await started
          await w.loginReady()
        },
        prompt: 'Scan the QR code to log in.',
        wait: started.then(() => session.bot.ready()),
      })
      assert.equal(session.bot.isLoggedIn, true)
    })
  })

  test('[AUTH-02] Self profile (name) & ding/dong', async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      await using session = await createTCKSession()
      const origName = session.bot.currentUser.name()
      try {
        if (!cfg.readOnlyProfile) {
          await session.bot.currentUser.name('TCK Bot User')
          assert.equal(session.bot.currentUser.name(), 'TCK Bot User')
        }
        const dongFuture = session.bot.next('dong')
        session.bot.ding('tck-auth-02')
        const dong = await session.act({
          prompt: 'Waiting for bot dong response.',
          wait: dongFuture,
        })
        assert.equal(dong, 'tck-auth-02')
      } finally {
        if (!cfg.readOnlyProfile) {
          await session.bot.currentUser.name(origName).catch(() => undefined)
        }
      }
    })
  })

  test('[AUTH-03] Clean stop() unwinds isLoggedIn', async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      if (cfg.sharedBot) {
        notRun(t, 'harness constraint', 'sharedBot cannot be stopped mid-run')
        return
      }
      await using session = await createTCKSession()
      assert.equal(session.bot.isLoggedIn, true)
      await session.bot.stop()
      assert.equal(session.bot.isLoggedIn, false)
    })
  })
})
