/**
 * `wechaty-tck` Suite: Extended Room Operations (`ROOM-MSG-01`, `ROOM-META-01`, `ROOM-MOD-01`).
 *
 * Why this module exists:
 * Verifies room `@mention` messaging (`ROOM-MSG-01`), room topic & announcement
 * updates (`ROOM-META-01`), and member removal / `room.quit()` (`ROOM-MOD-01`).
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { createTCKSession, getTCKConfig } from '../context.ts'
import { setup, skipIfUnsupported } from '../helpers.ts'
import { notRun } from '../outcomes.ts'

describe('Wechaty TCK: ROOM EXTENDED', () => {
  test('[ROOM-MSG-01] Room @mention delivery', async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      const findAccepter = cfg.findAccepter
      if (!findAccepter) {
        notRun(t, 'missing peer', 'findAccepter not configured')
        return
      }
      await using session = await createTCKSession()
      const responder = await setup('findResponder', () => cfg.findResponder(session.bot))
      const accepter = await setup('findAccepter', () => findAccepter.call(cfg, session.bot))
      const room = await setup('Room.create', () => session.bot.Room.create([responder, accepter], 'TCK Mention Room'))
      try {
        const mentionMsg = await room.say('Hello', responder)
        assert.ok(mentionMsg, 'room.say() returns the sent message')
        const mentions = await mentionMsg.mentionList()
        assert.ok(mentions.some((c) => c.id === responder.id), 'mentionList() must include responder')
      } finally {
        if (!session.world) {
          await room.quit().catch(() => undefined)
        }
      }
    })
  })

  test('[ROOM-META-01] Room topic() and announce()', async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      const findAccepter = cfg.findAccepter
      if (!findAccepter) {
        notRun(t, 'missing peer', 'findAccepter not configured')
        return
      }
      if (cfg.supportsRoomTopic === false) {
        notRun(t, 'adapter option', 'supportsRoomTopic disabled by adapter')
        return
      }
      await using session = await createTCKSession()
      const responder = await setup('findResponder', () => cfg.findResponder(session.bot))
      const accepter = await setup('findAccepter', () => findAccepter.call(cfg, session.bot))
      const room = await setup('Room.create', () => session.bot.Room.create([responder, accepter], 'TCK Meta Room'))
      const topicAc = new AbortController()
      let topicFuture: Promise<unknown> | undefined
      try {
        // Both syncs only refresh the payload; topic() and announce() are what this test certifies.
        await setup('room.sync', () => room.sync())
        topicFuture = room.next('topic', { signal: topicAc.signal })
        await session.act({
          prompt: 'Waiting for room-topic update to "TCK Renamed Room".',
          wait: (async () => {
            await room.topic('TCK Renamed Room')
            return topicFuture
          })(),
        })
        await setup('room.sync', () => room.sync())
        assert.equal(await room.topic(), 'TCK Renamed Room')

        await room.announce('TCK Notice')
        assert.equal(await room.announce(), 'TCK Notice')
      } finally {
        void topicFuture?.catch(() => undefined)
        topicAc.abort()
        if (!session.world) {
          await room.quit().catch(() => undefined)
        }
      }
    })
  })

  test('[ROOM-MOD-01] Room remove() and quit()', async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      const findAccepter = cfg.findAccepter
      if (!findAccepter) {
        notRun(t, 'missing peer', 'findAccepter not configured')
        return
      }
      await using session = await createTCKSession()
      const responder = await setup('findResponder', () => cfg.findResponder(session.bot))
      const accepter = await setup('findAccepter', () => findAccepter.call(cfg, session.bot))
      const room = await setup('Room.create', () => session.bot.Room.create([responder, accepter], 'TCK Mod Room'))

      let quitDone = false
      const removeAc = new AbortController()
      const leaveAc = new AbortController()
      try {
        const removeLeaveFuture = new Promise<void>((resolve) => {
          session.bot.addEventListener('room-leave', ({ detail: { room: leftRoom, leaverList } }) => {
            if (leftRoom.id === room.id && leaverList.some((c) => c.id === accepter.id)) {
              resolve()
            }
          }, { signal: removeAc.signal })
        })
        await session.act({
          prompt: 'Waiting for room-leave after removing accepter.',
          wait: (async () => {
            await room.remove(accepter)
            return removeLeaveFuture
          })(),
        })
        assert.equal(await room.has(accepter), false)

        const selfLeaveFuture = new Promise<void>((resolve) => {
          session.bot.addEventListener('room-leave', ({ detail: { room: leftRoom, leaverList } }) => {
            if (leftRoom.id === room.id && leaverList.some((c) => c.id === session.bot.currentUser.id)) {
              resolve()
            }
          }, { signal: leaveAc.signal })
        })
        await session.act({
          prompt: 'Waiting for room-leave after bot quit().',
          wait: (async () => {
            await room.quit()
            quitDone = true
            return selfLeaveFuture
          })(),
        })
      } finally {
        removeAc.abort()
        leaveAc.abort()
        if (!quitDone) {
          await room.quit().catch(() => undefined)
        }
      }
    })
  })
})
