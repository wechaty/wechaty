/**
 * Unit tests for `wechaty-tck` portable helpers (`waitForMessage`,
 * `waitForFriendshipConfirm`, `withWatchdog`).
 *
 * Why this module exists:
 * Verifies cancellation and timeout contracts of `helpers.ts` directly across
 * Node.js, Deno, and Chromium without requiring a full TCK adapter session.
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { Wechaty } from 'wechaty'
import { PuppetMock } from 'wechaty-puppet-mock'

import { waitForFriendshipConfirm, waitForMessage, withWatchdog } from './helpers.ts'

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
})
