/**
 * Colocated unit tests for the Node/Deno `PuppetService` TCK adapter (`tck.service.config.ts`).
 *
 * Why this module exists:
 * Exercises `createSession({ autoLogin: true | false })`, role finders,
 * `session.act()` over ConnectRPC, `[Symbol.asyncDispose]()`, and `teardown()`
 * in both `npm test` and native Node coverage runs.
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { waitForMessage } from '../helpers.ts'

describe('tck.service.config', () => {
  test('createSession() starts PuppetService, resolves peer roles, and routes act()', async (t) => {
    if ('Deno' in globalThis) {
      t.skip('PuppetService ConnectRPC http2 transport requires Node.js')
      return
    }
    const { default: serviceConfig } = await import('./tck.service.config.ts')
    try {
      await using session = await serviceConfig.createSession()
      assert.equal(session.bot.isLoggedIn, true)

      const responder = await serviceConfig.findResponder(session.bot)
      const accepter = await serviceConfig.findAccepter?.(session.bot)
      const decliner = await serviceConfig.findDecliner?.(session.bot)
      const initiator = await serviceConfig.findInitiator?.(session.bot)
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
      await serviceConfig.teardown?.()
    }
  })

  test('createSession({ autoLogin: false }) supports manual loginReady() and disposal', async (t) => {
    if ('Deno' in globalThis) {
      t.skip('PuppetService ConnectRPC http2 transport requires Node.js')
      return
    }
    const { default: serviceConfig } = await import('./tck.service.config.ts')
    try {
      await using session = await serviceConfig.createSession({ autoLogin: false })
      assert.equal(session.bot.isLoggedIn, false)
      assert.ok(session.world)
      await session.world.loginReady()
      await session.bot.start()
      await session.bot.ready()
      assert.equal(session.bot.isLoggedIn, true)
    } finally {
      await serviceConfig.teardown?.()
    }
  })
})
