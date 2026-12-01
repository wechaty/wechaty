/**
 * `wechaty-tck` Suite: Extended Room Operations (`ROOM-MSG-01`, `ROOM-META-01`, `ROOM-MOD-01`).
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { getTCKConfig } from '../context.ts'
import { skipIfUnsupported } from '../helpers.ts'

describe('Wechaty TCK: ROOM EXTENDED', () => {
  test('[ROOM-MSG-01 & ROOM-META-01] Room @mention, topic(), and announce()', async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      if (!cfg.findAccepter) {
        t.skip('findAccepter not configured')
        return
      }
      await using session = await cfg.createSession()
      const responder = await cfg.findResponder(session.bot)
      const accepter = await cfg.findAccepter(session.bot)
      const room = await session.bot.Room.create([responder, accepter], 'TCK Meta Room')

      await room.say('Hello @Ryan', responder)
      const topicFuture = session.bot.next('room-topic')
      await session.act({
        prompt: 'Waiting for room-topic update to "TCK Renamed Room".',
        wait: (async () => {
          await room.topic('TCK Renamed Room')
          return topicFuture
        })(),
      })
      assert.equal(await room.topic(), 'TCK Renamed Room')

      await room.announce('TCK Notice')
      assert.equal(await room.announce(), 'TCK Notice')
    })
  })

  test('[ROOM-MOD-01] Room remove() and quit()', async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      if (!cfg.findAccepter) {
        t.skip('findAccepter not configured')
        return
      }
      await using session = await cfg.createSession()
      const responder = await cfg.findResponder(session.bot)
      const accepter = await cfg.findAccepter(session.bot)
      const room = await session.bot.Room.create([responder, accepter], 'TCK Mod Room')

      await room.remove(accepter)
      assert.equal(await room.has(accepter), false)
      await room.quit()
      await new Promise<void>((resolve) => setTimeout(resolve, 50))
      const inRoomAfterQuit = await room.has(session.bot.currentUser).catch(() => false)
      assert.equal(inRoomAfterQuit, false)
    })
  })
})
