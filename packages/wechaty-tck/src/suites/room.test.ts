/**
 * `wechaty-tck` Suite: Group / Room Lifecycle & Invitations (`ROOM-LIFE-01`, `ROOM-INV-01..03`).
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { getTCKConfig } from '../context.ts'
import { skipIfUnsupported } from '../helpers.ts'

describe('Wechaty TCK: ROOM', () => {
  test('[ROOM-LIFE-01] Room.create() creates room and squad replies tck:squad-pong', async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      if (!cfg.findAccepter) {
        t.skip('findAccepter not configured')
        return
      }
      await using session = await cfg.createSession()
      const responder = await cfg.findResponder(session.bot)
      const accepter = await cfg.findAccepter(session.bot)
      const room = await session.bot.Room.create([responder, accepter], 'TCK Squad')
      assert.ok(room, 'Room.create() returns room')

      const ac = new AbortController()
      const seen = new Set<string>()
      const bothReplied = new Promise<void>((resolve) => {
        session.bot.addEventListener('message', ({ detail: msg }) => {
          if (msg.room()?.id === room.id && msg.text() === 'tck:squad-pong') {
            seen.add(msg.talker().id)
            if (seen.has(responder.id) && seen.has(accepter.id)) {
              resolve()
            }
          }
        }, { signal: ac.signal })
      })
      try {
        await session.act({
          mock: (w) => {
            const mockRoom = w.mocker.RoomMock.load(room.id)
            w.responder.say('tck:squad-pong').to(mockRoom)
            w.accepter.say('tck:squad-pong').to(mockRoom)
          },
          prompt: 'Ryan & Anna: reply "tck:squad-pong" in room "TCK Squad" to "tck:squad-ping".',
          wait: (async () => {
            await room.say('tck:squad-ping')
            return bothReplied
          })(),
        })
      } finally {
        ac.abort()
      }
    })
  })

  test('[ROOM-INV-01] Room invite -> accepter (Anna) joins room', async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      if (!cfg.findAccepter || !cfg.findInitiator) {
        t.skip('findAccepter and findInitiator required')
        return
      }
      await using session = await cfg.createSession()
      const responder = await cfg.findResponder(session.bot)
      const accepter = await cfg.findAccepter(session.bot)
      const initiator = await cfg.findInitiator(session.bot)
      const room = await session.bot.Room.create([responder, initiator], 'TCK Invite Accept')
      const joinFuture = session.bot.next('room-join')
      await session.act({
        prompt: 'Anna (accepter): accept the room invitation to "TCK Invite Accept".',
        wait: (async () => {
          await room.add(accepter)
          return joinFuture
        })(),
      })
      assert.equal(await room.has(accepter), true)
    })
  })

  test('[ROOM-INV-02] Room invite -> decliner (Dave) does not join', async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      if (!cfg.findDecliner) {
        t.skip('findDecliner not configured')
        return
      }
      await using session = await cfg.createSession()
      const responder = await cfg.findResponder(session.bot)
      const decliner = await cfg.findDecliner(session.bot)
      const initiator = cfg.findInitiator ? await cfg.findInitiator(session.bot) : responder
      const room = await session.bot.Room.create([responder, initiator], 'TCK Invite Decline')
      await session.act({
        prompt: 'Dave (decliner): decline/ignore the room invitation to "TCK Invite Decline".',
        wait: (async () => {
          await session.bot.puppet.roomAdd(room.id, decliner.id, true)
          await new Promise<void>((resolve) => setTimeout(resolve, 20))
        })(),
      })
      assert.equal(await room.has(decliner), false)
    })
  })

  test('[ROOM-INV-03] Initiator invites bot -> bot accepts room-invite', async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      if (!cfg.findInitiator) {
        t.skip('findInitiator not configured')
        return
      }
      await using session = await cfg.createSession()
      const ac = new AbortController()
      const joinFuture = new Promise<void>((resolve) => {
        session.bot.addEventListener('room-join', ({ detail: { inviteeList } }) => {
          if (inviteeList.some((c) => c.id === session.bot.currentUser.id)) {
            resolve()
          }
        }, { signal: ac.signal })
      })
      session.bot.addEventListener('room-invite', async ({ detail: inv }) => {
        await inv.accept()
      }, { signal: ac.signal })
      try {
        await session.act({
          mock: (w) => {
            w.mocker.receiveRoomInvitation(w.initiatorRoom, w.initiator, w.botUser.id)
          },
          prompt: 'Iris (initiator): invite the bot to your group.',
          wait: joinFuture,
        })
      } finally {
        ac.abort()
      }
    })
  })
})
