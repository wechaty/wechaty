/**
 * Unit tests for `MockWorld`, `createMockWorld`, `createTCKMockWorld`,
 * post-start `world.use()`, `'room-invite'` events, and `PuppetMockOptions.behaviors`.
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import * as PUPPET from 'wechaty-puppet'

import {
  createMockWorld,
  createTCKMockWorld,
  SimpleWorldBehavior,
} from './mod.ts'
import { PuppetMock } from '../puppet-mock.ts'

describe('MockWorld & WorldBehavior', () => {
  test('createMockWorld(puppet) seeds eagerly, disposes via AsyncDisposable, and guards 1-world-per-puppet', async (t) => {
    const puppet = new PuppetMock()
    t.after(() => puppet.stop().catch(() => undefined))

    let stopped = false
    {
      await using world = await createMockWorld(puppet)
      assert.equal(world.botUser.payload.name, 'Bot User')
      assert.equal(world.alice.payload.name, 'Alice')
      assert.equal(world.bob.payload.name, 'Bob')
      assert.equal(world.room.payload.topic, 'TCK General')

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

    await new Promise<void>((resolve) => setTimeout(resolve, 10))
    assert.equal(stopped, true)
  })

  test('PuppetMockOptions.behaviors registers SimpleWorldBehavior at construction', async (t) => {
    const puppet = new PuppetMock({ behaviors: [SimpleWorldBehavior()] })
    t.after(() => puppet.stop().catch(() => undefined))

    const loginFuture = puppet.next('login')
    await puppet.start()
    await loginFuture
    assert.equal(puppet.isLoggedIn, true)
  })

  test('createTCKMockWorld(puppet) seeds A/D/I/R/S roles and wires responder + room-invite', async (t) => {
    const puppet = new PuppetMock()
    t.after(() => puppet.stop().catch(() => undefined))

    await using world = await createTCKMockWorld(puppet)
    assert.equal(world.accepter.payload.name, 'Anna')
    assert.equal(world.decliner.payload.name, 'Dave')
    assert.equal(world.initiator.payload.name, 'Iris')
    assert.equal(world.responder.payload.name, 'Ryan')
    assert.equal(world.stranger.payload.name, 'Sara')
    assert.equal(world.stranger.payload.friend, false)

    await puppet.start()
    await world.loginReady()
    puppet.mocker.start()

    // Ryan replies 'tck:dong' to 'tck:ding'
    const dongFuture = puppet.next('message')
    await puppet.messageSendText(world.responder.id, 'tck:ding')
    const dongEvent = await dongFuture
    const dongPayload = await puppet.messagePayload(dongEvent.messageId)
    assert.equal(dongPayload.text, 'tck:dong')

    // Anna auto-accepts room invitations via ContactMock 'room-invite'
    const roomId = await puppet.roomCreate([world.responder.id], 'TCK Invite Room')
    const joinFuture = puppet.next('room-join')
    await puppet.roomAdd(roomId, world.accepter.id, true)
    const joined = await joinFuture
    assert.deepEqual(joined.inviteeIdList, [world.accepter.id])

    // Dave ignores room invitations
    const invBefore = (await puppet.roomMemberList(roomId)).length
    await puppet.roomAdd(roomId, world.decliner.id, true)
    await new Promise<void>((resolve) => setTimeout(resolve, 20))
    assert.equal((await puppet.roomMemberList(roomId)).length, invBefore)
    assert.equal(PUPPET.types.Contact.Individual, world.accepter.payload.type)
  })
})
