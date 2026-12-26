/**
 * `wechaty-tck` Suite: 1:1 Direct Text Messaging (`MSG-TEXT-01..02`).
 *
 * Why this module exists:
 * Verifies outbound direct text messaging (`MSG-TEXT-01`) and inbound direct
 * text messaging (`MSG-TEXT-02`), requiring a direct message addressed
 * to the signed-in bot in both directions.
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { createTCKSession, getTCKConfig } from '../context.ts'
import { setup, skipIfUnsupported, waitForMessage } from '../helpers.ts'
import { testName } from '../inventory.ts'
import { notRun } from '../outcomes.ts'

describe('Wechaty TCK: MSG-TEXT', () => {
  test(testName('MSG-TEXT-01'), async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      await using handle = await createTCKSession()
      const { session } = handle
      const peer = await setup('findResponder', () => cfg.findResponder(session.bot))
      const ac = new AbortController()
      const dongFuture = waitForMessage(session.bot, {
        from: peer,
        room: false,
        signal: ac.signal,
        text: 'tck:dong',
      })
      try {
        const reply = await session.act({
          prompt: 'Ryan (responder): reply "tck:dong" when you receive "tck:ding".',
          wait: (async () => {
            assert.ok(await peer.say('tck:ding'), 'say() returns the sent direct message')
            return dongFuture
          })(),
        })
        assert.ok(reply.text() === 'tck:dong', 'reply.text() mismatch')
        assert.ok(reply.room() === undefined, 'reply.room() mismatch')
        assert.ok(reply.listener()?.id === session.bot.currentUser.id, 'direct message must address the bot')
      } finally {
        void dongFuture.catch(() => undefined)
        ac.abort()
      }
    })
  })

  test(testName('MSG-TEXT-02'), async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      const findInitiator = cfg.findInitiator
      if (!findInitiator) {
        notRun(t, 'missing peer', 'findInitiator not configured')
        return
      }
      await using handle = await createTCKSession()
      const { session } = handle
      const initiator = await setup('findInitiator', () => findInitiator.call(cfg, session.bot))
      const ac = new AbortController()
      const inboundFuture = waitForMessage(session.bot, {
        from: initiator,
        room: false,
        signal: ac.signal,
        text: 'tck:inbound-dm',
      })
      try {
        const received = await session.act({
          mock: (w) => {
            w.initiator.say('tck:inbound-dm').to(w.botUser)
          },
          prompt: 'Iris (initiator): send DM "tck:inbound-dm" to the bot.',
          wait: inboundFuture,
        })
        assert.ok(received.text() === 'tck:inbound-dm', 'received.text() mismatch')
        assert.ok(received.room() === undefined, 'received.room() mismatch')
        assert.ok(received.listener()?.id === session.bot.currentUser.id, 'direct message must address the bot')
      } finally {
        void inboundFuture.catch(() => undefined)
        ac.abort()
      }
    })
  })
})
