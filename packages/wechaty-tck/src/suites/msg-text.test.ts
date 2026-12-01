/**
 * `wechaty-tck` Suite: 1:1 Direct Text Messaging (`MSG-TEXT-01..02`).
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { getTCKConfig } from '../context.ts'
import { skipIfUnsupported, waitForMessage } from '../helpers.ts'

describe('Wechaty TCK: MSG-TEXT', () => {
  test('[MSG-TEXT-01] Bot sends tck:ding -> responder replies tck:dong', async () => {
    await using session = await getTCKConfig().createSession()
    const peer = await getTCKConfig().findResponder(session.bot)
    // Register dongFuture before triggering peer.say('tck:ding') inside wait
    const dongFuture = waitForMessage(session.bot, { from: peer, text: 'tck:dong' })
    const reply = await session.act({
      prompt: 'Ryan (responder): reply "tck:dong" when you receive "tck:ding".',
      wait: (async () => {
        await peer.say('tck:ding')
        return dongFuture
      })(),
    })
    assert.equal(reply.text(), 'tck:dong')
  })

  test('[MSG-TEXT-02] Initiator sends inbound DM tck:inbound-dm -> bot receives', async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      if (!cfg.findInitiator) {
        t.skip('findInitiator not configured')
        return
      }
      await using session = await cfg.createSession()
      const initiator = await cfg.findInitiator(session.bot)
      const inboundFuture = waitForMessage(session.bot, { from: initiator, text: 'tck:inbound-dm' })
      const received = await session.act({
        mock: (w) => {
          w.initiator.say('tck:inbound-dm').to(w.botUser)
        },
        prompt: 'Iris (initiator): send DM "tck:inbound-dm" to the bot.',
        wait: inboundFuture,
      })
      assert.equal(received.text(), 'tck:inbound-dm')
    })
  })
})
