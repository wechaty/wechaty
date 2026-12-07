/**
 * Unit tests for `MockWorld`, `createMockWorld`, post-start `world.use()`,
 * user-land contact/room seeding, `'room-invite'` events, and `PuppetMockOptions.behaviors`.
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import {
  createMockWorld,
  SimpleWorldBehavior,
} from './mod.ts'
import { PuppetMock } from '../puppet-mock.ts'

describe('MockWorld & WorldBehavior', () => {
  test('createMockWorld(puppet) seeds user-land contacts/rooms, disposes via AsyncDisposable, and guards 1-world-per-puppet', { timeout: 5_000 }, async (t) => {
    const puppet = new PuppetMock()
    t.after(() => puppet.stop().catch(() => undefined))

    let stopped = false
    {
      await using world = await createMockWorld(puppet)
      assert.equal(world.botUser.payload.name, 'Bot User')

      const peer = world.ensureContact({ id: 'peer-1', name: 'Peer One' })
      const room = world.ensureRoom({
        adminIdList: [world.botUser.id],
        id: 'room-1@chatroom',
        memberIdList: [world.botUser.id, peer.id],
        ownerId: world.botUser.id,
        topic: 'User Room',
      })
      assert.equal(peer.payload.name, 'Peer One')
      assert.equal(room.payload.topic, 'User Room')
      assert.equal(world.ensureContact({ id: 'peer-1' }), peer)
      assert.equal(world.ensureRoom({ id: 'room-1@chatroom' }), room)

      await assert.rejects(() => createMockWorld(puppet), /already has an active MockWorld/)

      await puppet.start()
      await world.loginReady()
      // Idempotent when already logged in
      await world.loginReady()
      assert.equal(puppet.isLoggedIn, true)

      // Post-start world.use() starts immediately when mocker is already running
      puppet.mocker.start()
      let startedLate = false
      world.use(() => {
        startedLate = true
        return () => {
          stopped = true
        }
      })
      assert.equal(startedLate, true)
    }

    assert.equal(stopped, true)
  })

  test('PuppetMockOptions.behaviors registers SimpleWorldBehavior at construction', { timeout: 5_000 }, async (t) => {
    const puppet = new PuppetMock({ behaviors: [SimpleWorldBehavior()] })
    t.after(() => puppet.stop().catch(() => undefined))

    const loginFuture = puppet.next('login')
    await puppet.start()
    await loginFuture
    assert.equal(puppet.isLoggedIn, true)
  })

  test('user-land behaviors on MockWorld handle message and room-invite events', { timeout: 5_000 }, async (t) => {
    const puppet = new PuppetMock()
    t.after(() => puppet.stop().catch(() => undefined))

    await using world = await createMockWorld(puppet)
    const peer = world.ensureContact({ id: 'peer-1', name: 'Peer One' })
    const invitee = world.ensureContact({ id: 'invitee-1', name: 'Invitee One' })

    world.use(() => {
      const onMessage = (msg: Parameters<Parameters<typeof peer.on>[1]>[0]) => {
        if (msg.talker().id === world.botUser.id && msg.text() === 'ping') {
          peer.say('pong').to(world.botUser)
        }
      }
      const onInvite = async (detail: { accept: () => Promise<void> }) => {
        await detail.accept()
      }
      peer.on('message', onMessage)
      invitee.on('room-invite', onInvite)
      return () => {
        peer.off('message', onMessage)
        invitee.off('room-invite', onInvite)
      }
    })

    await puppet.start()
    await world.loginReady()

    const pongFuture = puppet.next('message')
    await puppet.messageSendText(peer.id, 'ping')
    const pongEvent = await pongFuture
    const pongPayload = await puppet.messagePayload(pongEvent.messageId)
    assert.equal(pongPayload.text, 'pong')

    const roomId = await puppet.roomCreate([peer.id], 'Invite Room')
    const joinFuture = puppet.next('room-join')
    await puppet.roomAdd(roomId, invitee.id, true)
    const joinEvent = await joinFuture
    assert.ok(joinEvent.inviteeIdList.includes(invitee.id))
  })
})
