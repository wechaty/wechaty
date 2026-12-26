/**
 * `wechaty-tck` Suite: Group / Room Lifecycle & Invitations (`ROOM-LIFE-01`, `ROOM-INV-01..03`).
 *
 * Why this module exists:
 * Verifies room creation and squad messaging (`ROOM-LIFE-01`), outbound room
 * invitation acceptance and peer receipt without joining (`ROOM-INV-01..02`),
 * and membership after inbound room invitation acceptance (`ROOM-INV-03`).
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { createTCKSession, getTCKConfig } from '../context.ts'
import { observationWindow, setup, skipIfUnsupported, waitForReceipt } from '../helpers.ts'
import { testName } from '../inventory.ts'
import { listenForSquadPing } from '../mock-world.ts'
import { notRun } from '../outcomes.ts'

describe('Wechaty TCK: ROOM', () => {
  test(testName('ROOM-LIFE-01'), async (t) => {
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
        if (session.world) listenForSquadPing(session.world, room.id, ac.signal)
        await session.act({
          prompt: 'Ryan & Anna: reply "tck:squad-pong" in room "TCK Squad" to "tck:squad-ping".',
          wait: (async () => {
            assert.ok(await room.say('tck:squad-ping'), 'say() returns the sent room message')
            return bothReplied
          })(),
        })
      } finally {
        ac.abort()
      }
    })
  })

  test(testName('ROOM-INV-01'), async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      const { findAccepter, findInitiator, inviteToRoom } = cfg
      if (!inviteToRoom) {
        notRun(t, 'adapter option', 'inviteToRoom not configured')
        return
      }
      if (!findAccepter || !findInitiator) {
        notRun(t, 'missing peer', 'findAccepter and findInitiator required')
        return
      }
      await using handle = await createTCKSession()
      const { session } = handle
      const observe = await setup('accepterInvitations', async () => session.accepterInvitations)
      if (!observe) {
        notRun(t, 'no peer observer', 'accepterInvitations not configured')
        return
      }
      const topic = `TCK Accept ${crypto.randomUUID()}`
      const responder = await setup('findResponder', () => cfg.findResponder(session.bot))
      const accepter = await setup('findAccepter', () => findAccepter.call(cfg, session.bot))
      const initiator = await setup('findInitiator', () => findInitiator.call(cfg, session.bot))
      const room = await setup('Room.create', () => session.bot.Room.create([responder, initiator], topic), 'room')
      const ac = new AbortController()
      const joinFuture = new Promise<void>((resolve) => {
        session.bot.addEventListener('room-join', ({ detail: { room: joinedRoom, inviteeList } }) => {
          if (joinedRoom.id === room.id && inviteeList.some((c) => c.id === accepter.id)) {
            resolve()
          }
        }, { signal: ac.signal })
      })
      try {
        await session.act({
          prompt: `Anna (accepter): accept the room invitation to "${topic}".`,
          wait: Promise.all([
            waitForReceipt(
              await setup('accepterInvitations', async () => observe.call(session, ac.signal)),
              ({ invitation }) => invitation.receiverId === accepter.id
                && invitation.inviterId === session.bot.currentUser.id && invitation.topic === topic,
              cfg.timeoutSeconds,
              'Accepter room invitation receipt',
            ),
            joinFuture,
            Promise.resolve().then(() => inviteToRoom.call(cfg, room, accepter)),
          ]),
        })
        assert.equal(await setup('room.has', () => room.has(accepter), 'room'), true, 'accepter must belong to the invited room')
      } finally {
        ac.abort()
      }
    })
  })

  test(testName('ROOM-INV-02'), async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      const observationMs = await observationWindow(cfg)
      const { findDecliner, inviteToRoom } = cfg
      if (!inviteToRoom) {
        notRun(t, 'adapter option', 'inviteToRoom not configured')
        return
      }
      if (!findDecliner) {
        notRun(t, 'missing peer', 'findDecliner not configured')
        return
      }
      await using handle = await createTCKSession()
      const { session } = handle
      const observe = await setup('declinerInvitations', async () => session.declinerInvitations)
      if (!observe) {
        notRun(t, 'no peer observer', 'declinerInvitations not configured')
        return
      }
      const responder = await setup('findResponder', () => cfg.findResponder(session.bot))
      const decliner = await setup('findDecliner', () => findDecliner.call(cfg, session.bot))
      const findSecondPeer = cfg.findInitiator ?? cfg.findAccepter
      const secondPeer = findSecondPeer
        ? await setup('findInitiator or findAccepter', () => findSecondPeer.call(cfg, session.bot))
        : undefined
      if (!secondPeer || secondPeer.id === responder.id) {
        notRun(t, 'missing peer', 'a second peer distinct from the responder (findInitiator or findAccepter)')
        return
      }
      // Invitations expose a topic but no room ID. A fresh topic prevents
      // a delayed invitation from a previous run satisfying this one.
      const topic = `TCK Decline ${crypto.randomUUID()}`
      const room = await setup('Room.create', () => session.bot.Room.create([responder, secondPeer], topic), 'room')
      let declinerJoined = false
      const ac = new AbortController()
      session.bot.addEventListener('room-join', ({ detail: { room: joinedRoom, inviteeList } }) => {
        if (joinedRoom.id === room.id && inviteeList.some((c) => c.id === decliner.id)) {
          declinerJoined = true
        }
      }, { signal: ac.signal })
      try {
        await session.act({
          prompt: `Dave (decliner): decline/ignore the room invitation to "${topic}".`,
          wait: Promise.all([
            waitForReceipt(
              await setup('declinerInvitations', async () => observe.call(session, ac.signal)),
              ({ invitation }) => invitation.receiverId === decliner.id
                && invitation.inviterId === session.bot.currentUser.id && invitation.topic === topic,
              cfg.timeoutSeconds,
              'Decliner room invitation receipt',
            ),
            Promise.resolve().then(() => inviteToRoom.call(cfg, room, decliner)),
          ]),
        })
        // Only silence after delivery is evidence of an ignored invitation.
        t.diagnostic(`Watching for a decliner join for ${observationMs} ms after receipt`)
        await new Promise<void>((resolve) => setTimeout(resolve, observationMs))
        assert.equal(declinerJoined, false)
        assert.equal(await setup('room.has', () => room.has(decliner), 'room'), false)
      } finally {
        ac.abort()
      }
    })
  })

  test(testName('ROOM-INV-03'), async (t) => {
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
      let claimed = false
      let invitedTopic: string | undefined
      let acceptance: Promise<void> | undefined
      const joinFuture = new Promise<void>((resolve, reject) => {
        session.bot.addEventListener('room-invite', ({ detail: inv }) => {
          void (async () => {
            const inviter = await inv.inviter()
            if (inviter.id !== initiator.id || claimed || ac.signal.aborted) return
            claimed = true
            invitedTopic = await inv.topic()
            if (ac.signal.aborted) return
            acceptance = inv.accept()
            await acceptance
          })().catch(reject)
        }, { signal: ac.signal })

        session.bot.addEventListener('room-join', ({ detail: { room, inviteeList } }) => {
          void (async () => {
            if (!inviteeList.some((c) => c.id === session.bot.currentUser.id)) return
            if (invitedTopic === undefined || (await setup('room.topic', () => room.topic(), 'room')) !== invitedTopic) return
            await acceptance
            assert.ok(await setup('room.has', () => room.has(session.bot.currentUser), 'room'), 'bot must belong to the invited room')
            resolve()
          })().catch(reject)
        }, { signal: ac.signal })
      })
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
