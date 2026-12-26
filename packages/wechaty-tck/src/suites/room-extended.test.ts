/**
 * `wechaty-tck` Suite: Extended Room Operations (`ROOM-MSG-01`, `ROOM-META-01`, `ROOM-MOD-01`).
 *
 * Why this module exists:
 * Verifies room `@mention` receipt (`ROOM-MSG-01`), room topic & announcement
 * updates (`ROOM-META-01`), and membership before and after removal and `room.quit()` (`ROOM-MOD-01`).
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { types } from 'wechaty'

import { createTCKSession, getTCKConfig } from '../context.ts'
import { setup, skipIfUnsupported, waitForReceipt } from '../helpers.ts'
import { testName } from '../inventory.ts'
import { notRun } from '../outcomes.ts'

describe('Wechaty TCK: ROOM EXTENDED', () => {
  test(testName('ROOM-MSG-01'), async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      const findAccepter = cfg.findAccepter
      if (!findAccepter) {
        notRun(t, 'missing peer', 'findAccepter not configured')
        return
      }
      await using handle = await createTCKSession()
      const { session } = handle
      const observe = await setup('responderRoomMessages', async () => session.responderRoomMessages)
      if (!observe) {
        notRun(t, 'no peer observer', 'responderRoomMessages not configured')
        return
      }
      const responder = await setup('findResponder', () => cfg.findResponder(session.bot))
      const accepter = await setup('findAccepter', () => findAccepter.call(cfg, session.bot))
      const room = await setup('Room.create', () => session.bot.Room.create([responder, accepter], 'TCK Mention Room'), 'room')
      const ac = new AbortController()
      try {
        const receipts = await setup('responderRoomMessages', async () => observe.call(session, room.id, ac.signal))
        const mentionMsg = await room.say('Hello', responder)
        assert.ok(mentionMsg, 'room.say() returns the sent message')
        const mentions = await mentionMsg.mentionList()
        assert.ok(mentions.some((c) => c.id === responder.id), 'mentionList() must include responder')
        await waitForReceipt(receipts, msg => msg.id === mentionMsg.id, cfg.timeoutSeconds, 'Room mention receipt', received => {
          assert.ok(received.roomId === room.id, 'received.roomId mismatch')
          assert.ok(received.talkerId === session.bot.currentUser.id, 'received.talkerId mismatch')
          assert.ok(received.type === types.Message.Text, 'received.type mismatch')
          assert.ok(received.mentionIdList.includes(responder.id), 'received message must mention responder')
        })
      } finally {
        ac.abort()
        if (!session.world) {
          await room.quit().catch(() => undefined)
        }
      }
    })
  })

  test(testName('ROOM-META-01'), async (t) => {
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
      await using handle = await createTCKSession()
      const { session } = handle
      const responder = await setup('findResponder', () => cfg.findResponder(session.bot))
      const accepter = await setup('findAccepter', () => findAccepter.call(cfg, session.bot))
      const room = await setup('Room.create', () => session.bot.Room.create([responder, accepter], 'TCK Meta Room'), 'room')
      const topicAc = new AbortController()
      try {
        await setup('room.sync', () => room.sync(), 'room')
        const topic = await room.topic() === 'TCK Renamed Room' ? 'TCK Renamed Room 2' : 'TCK Renamed Room'
        const events = room.events('topic', { signal: topicAc.signal })
        await session.act({
          prompt: `Waiting for room-topic update to "${topic}".`,
          wait: (async () => {
            await room.topic(topic)
            for await (const event of events) {
              if (event.topic === topic && event.changer.id === session.bot.currentUser.id) return
            }
            assert.fail('Topic observer closed before the requested change')
          })(),
        })
        await setup('room.sync', () => room.sync(), 'room')
        assert.ok(await room.topic() === topic, 'room topic must change after sync')

        const notice = await room.announce() === 'TCK Notice' ? 'TCK Notice 2' : 'TCK Notice'
        await room.announce(notice)
        assert.ok(await room.announce() === notice, 'announcement must change')
      } finally {
        topicAc.abort()
        if (!session.world) {
          await room.quit().catch(() => undefined)
        }
      }
    })
  })

  test(testName('ROOM-MOD-01'), async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      const findAccepter = cfg.findAccepter
      if (!findAccepter) {
        notRun(t, 'missing peer', 'findAccepter not configured')
        return
      }
      await using handle = await createTCKSession()
      const { session } = handle
      const responder = await setup('findResponder', () => cfg.findResponder(session.bot))
      const accepter = await setup('findAccepter', () => findAccepter.call(cfg, session.bot))
      const room = await setup('Room.create', () => session.bot.Room.create([responder, accepter], 'TCK Mod Room'), 'room')

      let quitAttempted = false
      const removeAc = new AbortController()
      const leaveAc = new AbortController()
      try {
        assert.ok(await room.has(accepter), 'accepter must be a member before remove')
        assert.ok(await room.has(responder), 'responder must be a member before remove')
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
        assert.equal(await room.has(accepter), false, 'accepter must leave after remove')
        assert.ok(await room.has(responder), 'remove must preserve the responder')
        assert.ok(await room.has(session.bot.currentUser), 'bot must be a member before quit')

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
            // A timeout or failed read after the RPC must never trigger a second quit.
            quitAttempted = true
            await room.quit()
            return selfLeaveFuture
          })(),
        })
        assert.equal(await room.has(session.bot.currentUser), false, 'bot must leave after quit')
      } finally {
        removeAc.abort()
        leaveAc.abort()
        if (!quitAttempted) {
          await room.quit().catch(() => undefined)
        }
      }
    })
  })
})
