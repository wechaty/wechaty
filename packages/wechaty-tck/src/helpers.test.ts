/**
 * Unit tests for `wechaty-tck` portable helpers (`waitForMessage`,
 * `waitForFriendshipConfirm`, `withWatchdog`, `skipIfUnsupported`,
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
  skipIfUnsupported,
  UnsupportedError,
  waitForFriendshipConfirm,
  waitForMessage,
  withWatchdog,
} from './helpers.ts'
import mockPreset from './presets/mock.ts'

describe('wechaty-tck helpers', () => {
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

  test('skipIfUnsupported skips on UnsupportedError and rethrows unexpected errors', async () => {
    let skippedMsg: string | undefined
    await skipIfUnsupported({ skip: (msg) => { skippedMsg = msg } }, async () => {
      throw new UnsupportedError('feature unsupported')
    })
    assert.equal(skippedMsg, 'feature unsupported')

    await skipIfUnsupported({ skip: (msg) => { skippedMsg = msg } }, async () => {
      throw new GError('postPublish() is not supported', { code: Code.Unimplemented })
    })
    assert.equal(skippedMsg, 'postPublish() is not supported', 'should skip on Code.Unimplemented')

    // A GError from another installed gerror copy (a provider's own dependency):
    // this copy's isGError() rejects it, but its code still says Unimplemented.
    const snapshot = new GError('tapSearch() is not supported', { code: Code.Unimplemented }).toJSON()
    const foreignCopy = Object.assign(new Error(snapshot.message), { name: 'GError', toJSON: () => snapshot })
    assert.equal(GError.isGError(foreignCopy), false, 'the stand-in must fail the brand check, like a real second copy')
    skippedMsg = undefined
    await skipIfUnsupported({ skip: (msg) => { skippedMsg = msg } }, async () => {
      throw foreignCopy
    })
    assert.equal(skippedMsg, 'tapSearch() is not supported', 'should skip on Code.Unimplemented from another gerror copy')

    await assert.rejects(
      skipIfUnsupported({ skip: () => undefined }, async () => {
        throw new Error('[unimplemented] Wechaty Puppet Unsupported API Error.')
      }),
      /Unsupported API/,
      'should not match on message text',
    )

    await assert.rejects(
      skipIfUnsupported({ skip: () => undefined }, async () => {
        throw new Error('real failure')
      }),
      /real failure/,
    )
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
