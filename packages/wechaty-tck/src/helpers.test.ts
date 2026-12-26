/**
 * Unit tests for `wechaty-tck` portable helpers (`waitForMessage`,
 * `waitForFriendshipConfirm`, `withWatchdog`, `skipIfUnsupported`, `setup`,
 * `captureBotError`) and `mockPreset` manual login.
 *
 * Why this module exists:
 * Verifies cancellation, timeout, unsupported-skip, error-capture, and preset
 * lifecycle contracts across Node.js, Deno, and Chromium.
 */

import { Code, GError } from 'gerror'
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { Wechaty } from 'wechaty'
import { PuppetMock } from 'wechaty-puppet-mock'

import {
  captureBotError,
  observationWindow,
  setup,
  skipIfUnsupported,
  UnsupportedError,
  waitForFriendshipConfirm,
  waitForMessage,
  withWatchdog,
} from './helpers.ts'
import { setTCKConfig } from './context.ts'
import { testName } from './inventory.ts'
import { skipOutcome } from './outcomes.ts'
import mockPreset from './presets/mock.ts'

/** A stand-in `node:test` context that records its skip messages. */
function fakeTest (name: string) {
  const skips: string[] = []
  return { name, skip: (message?: string) => { skips.push(message ?? '') }, skips }
}

describe('wechaty-tck helpers', () => {
  test('observation windows must fit the runtime timer range', async () => {
    assert.equal(await observationWindow(mockPreset), 200)
    assert.equal(await observationWindow({}), 2_000)
    for (const negativeObservationMs of [NaN, 0, -1, 0.5, Infinity, 2_147_483_648]) {
      await assert.rejects(observationWindow({ negativeObservationMs }), /negativeObservationMs/)
    }
  })

  test('waitForMessage rejects on pre-aborted and mid-wait AbortSignal', async () => {
    const bot = new Wechaty({ puppet: new PuppetMock() })
    await assert.rejects(
      waitForMessage(bot, { signal: AbortSignal.abort(new Error('pre-aborted')), text: 'x' }),
      /pre-aborted/,
    )

    const ac = new AbortController()
    const pending = waitForMessage(bot, { signal: ac.signal, text: 'x' })
    ac.abort(new Error('mid-wait-abort'))
    await assert.rejects(pending, /mid-wait-abort/)
  })

  test('waitForFriendshipConfirm rejects on pre-aborted and mid-wait AbortSignal', async () => {
    const bot = new Wechaty({ puppet: new PuppetMock() })
    await assert.rejects(
      waitForFriendshipConfirm(bot, { signal: AbortSignal.abort(new Error('pre-aborted')) }),
      /pre-aborted/,
    )

    const ac = new AbortController()
    const pending = waitForFriendshipConfirm(bot, { signal: ac.signal })
    ac.abort(new Error('mid-wait-abort'))
    await assert.rejects(pending, /mid-wait-abort/)
  })

  test('withWatchdog rejects when promise exceeds timeoutMs', async () => {
    await assert.rejects(
      withWatchdog(new Promise(() => undefined), 10, 'test-op'),
      /test-op timed out after 10ms/,
    )
  })

  test('in-scope unsupported actions fail, including errors from another gerror copy', async () => {
    const t = fakeTest(testName('POST-01'))
    const error = new GError('postPublish failed', { code: Code.Unimplemented })
    const snapshot = error.toJSON()
    const foreignCopy = Object.assign(new Error(snapshot.message), { name: 'GError', toJSON: () => snapshot })
    assert.equal(GError.isGError(foreignCopy), false)
    for (const cause of [new UnsupportedError(), error, foreignCopy]) {
      await assert.rejects(skipIfUnsupported(t, async () => { throw cause }), (err: unknown) => err === cause)
    }
    assert.deepEqual(t.skips, [])
    assert.equal(skipOutcome(t.name), undefined)
  })

  test('exclusions skip setup and explicit probes still propagate operational failures', async () => {
    const adapter = { ...mockPreset, unsupportedCapabilities: ['tap'] as const }
    const t = fakeTest(testName('POST-01'))
    try {
      setTCKConfig(adapter)
      await skipIfUnsupported(t, async () => { assert.fail('excluded setup must not run') })
      assert.deepEqual(t.skips, ['unsupported: declared out of scope: tap'])
      setTCKConfig(adapter, true)
      await assert.rejects(skipIfUnsupported(t, async () => {
        throw new GError('provider offline', { code: Code.Unavailable })
      }), (err: unknown) => GError.hasCode(err, Code.Unavailable))
      await skipIfUnsupported(t, async () => {
        throw new GError('tap unavailable', { code: Code.Unimplemented })
      })
      assert.equal(skipOutcome(t.name)?.category, 'unsupported')
    } finally {
      setTCKConfig(mockPreset)
    }
  })

  test('skipIfUnsupported propagates ordinary failures regardless of message text', async () => {
    const t4 = fakeTest('[TEST-UNSUPPORTED-04] failures')
    await assert.rejects(
      skipIfUnsupported(t4, async () => {
        throw new Error('[unimplemented] Wechaty Puppet Unsupported API Error.')
      }),
      /Unsupported API/,
      'should not match on message text',
    )
    await assert.rejects(
      skipIfUnsupported(t4, async () => {
        throw new Error('real failure')
      }),
      /real failure/,
    )
    assert.deepEqual(t4.skips, [])
    assert.equal(skipOutcome(t4.name), undefined)
  })

  test('setup() fails the test on a broken precondition, even UNIMPLEMENTED, naming the step', async () => {
    assert.equal(await setup('findResponder', async () => 'ryan'), 'ryan')

    const cause = new GError('contactValidate() is not supported', { code: Code.Unimplemented })
    const t = fakeTest('[TEST-SETUP-01] broken precondition')
    await assert.rejects(
      skipIfUnsupported(t, async () => {
        await setup('findResponder', async () => { throw cause })
      }),
      (err: unknown) => {
        assert.ok(GError.hasCode(err, Code.FailedPrecondition))
        assert.match((err as Error).message, /setup step findResponder failed: contactValidate\(\) is not supported/)
        assert.equal((err as Error).cause, cause)
        return true
      },
    )
    assert.deepEqual(t.skips, [], 'a broken precondition is not an unsupported feature')

    // UnsupportedError from a setup step fails too: a missing optional peer is
    // an unset finder ("not run"), never an unsupported feature.
    const t2 = fakeTest('[TEST-SETUP-02] role lookup throws UnsupportedError')
    await assert.rejects(
      skipIfUnsupported(t2, async () => {
        await setup('findAccepter', async () => { throw new UnsupportedError('no accepter role') })
      }),
      (err: unknown) => GError.hasCode(err, Code.FailedPrecondition),
    )
    assert.equal(skipOutcome(t2.name), undefined)
  })

  test('captureBotError surfaces emitted bot error events', async () => {
    const bot = new Wechaty({ puppet: new PuppetMock() })
    await assert.rejects(
      captureBotError(bot, async () => {
        bot.emitError(new Error('emitted-error'))
      }),
      /emitted-error/,
    )
  })

  test('mockPreset supports autoLogin: false with manual loginReady()', async () => {
    await using session = await mockPreset.createSession({ autoLogin: false })
    assert.equal(session.bot.isLoggedIn, false)
    assert.ok(session.world)
    await session.act({
      mock: async (w) => {
        await session.bot.start()
        await w.loginReady()
      },
      prompt: 'Login mockPreset manually',
      wait: session.bot.ready(),
    })
    assert.equal(session.bot.isLoggedIn, true)
  })
})
