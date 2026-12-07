/**
 * Colocated unit tests for the Node/Deno `service` preset (`src/node/presets/service.ts`).
 *
 * Why this module exists:
 * Exercises `createSession({ autoLogin: true | false })`, role finders,
 * `session.act()` over ConnectRPC, `[Symbol.asyncDispose]()`, and `teardown()`
 * in both `npm test` and native Node/Deno coverage runs.
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { waitForMessage } from '../../helpers.ts'
import servicePreset from './service.ts'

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

  test('createSession({ autoLogin: false }) supports manual loginReady() and disposal', async () => {
    try {
      await using session = await servicePreset.createSession({ autoLogin: false })
      assert.equal(session.bot.isLoggedIn, false)
      assert.ok(session.world)
      await session.world.loginReady()
      await session.bot.start()
      await session.bot.ready()
      assert.equal(session.bot.isLoggedIn, true)
    } finally {
      await servicePreset.teardown?.()
    }
  })
})
