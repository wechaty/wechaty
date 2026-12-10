/**
 * Unit tests for `MockWorld`, `createMockWorld`, post-start `world.use()`,
 * `Mocker.unuse()` / rollback / restart, user-land contact/room seeding,
 * `'room-invite'` events, and `PuppetMockOptions.behaviors`.
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import {
  createMockWorld,
  Mocker,
  SimpleWorldBehavior,
} from './mod.ts'
import { Code, GError } from 'gerror'
import type { Puppet } from 'wechaty-puppet'

import { PuppetMock } from '../puppet-mock.ts'

describe('MockWorld & WorldBehavior', () => {
  test('createMockWorld(puppet) seeds user-land contacts/rooms, guards 1-world-per-puppet, and enforces lifecycle contracts', { timeout: 5_000 }, async (t) => {
    const puppet = new PuppetMock()
    t.after(() => puppet.stop().catch(() => undefined))

    let stopped = false
    let disposedWorld: Awaited<ReturnType<typeof createMockWorld>>
    {
      await using world = await createMockWorld(puppet)
      disposedWorld = world
      assert.equal(world.botUser.payload.name, 'Bot User')

      // Rejects loginReady() before puppet.start()
      await assert.rejects(() => world.loginReady(), /must be started/)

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
      let readyCount = 0
      puppet.addEventListener('ready', () => {
        readyCount++
      })
      await world.loginReady()
      // Idempotent when already logged in (no duplicate ready events)
      await world.loginReady()
      assert.equal(puppet.isLoggedIn, true)
      assert.equal(readyCount, 1)

      // Post-start world.use() starts immediately when mocker is already running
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
    await assert.rejects(() => disposedWorld.loginReady(), /disposed/)
    assert.throws(() => disposedWorld.use(() => () => undefined), /disposed/)
  })

  test('loginReady() interrupted by a failure that is still draining rejects FAILED_PRECONDITION, not CANCELLED', { timeout: 5_000 }, async (t) => {
    // A failed run drains in `stopping` before `failed` is committed: the held
    // onStop() keeps it there while loginReady() resumes after its logout wait.
    // PuppetMock.onStart() ignores the scope; the base class still passes it.
    type Scope = Parameters<Puppet['onStart']>[1]
    class DrainingPuppetMock extends PuppetMock {
      scope?: Scope
      readonly logoutGate = Promise.withResolvers<void>()
      readonly stopGate = Promise.withResolvers<void>()
      override get pendingLogout (): Promise<void> { return this.logoutGate.promise }
      override async onStart (signal?: AbortSignal, scope?: Scope): Promise<void> {
        this.scope = scope
        return super.onStart(signal)
      }

      override async onStop (): Promise<void> {
        await this.stopGate.promise
        return super.onStop()
      }
    }
    const puppet = new DrainingPuppetMock()
    t.after(() => {
      puppet.stopGate.resolve()
      return puppet.stop().catch(() => undefined)
    })
    await using world = await createMockWorld(puppet)
    await puppet.start()

    const pending = world.loginReady()
    const runFailure = new GError('provider lost', { code: Code.Unavailable })
    puppet.scope!.fail(runFailure)
    for (let turn = 0; turn < 100 && puppet.state.kind !== 'stopping'; turn++) {
      await new Promise(resolve => setTimeout(resolve, 0))
    }
    assert.equal(puppet.state.kind, 'stopping', 'the failure is still draining')
    puppet.logoutGate.resolve()

    await assert.rejects(pending, (err: unknown) => {
      assert.equal(GError.from(err).code, Code.FailedPrecondition)
      return true
    })
    puppet.stopGate.resolve()
  })

  test('Mocker.use()/start() rollback failed batches and Mocker.unuse() scopes cleanup', { timeout: 5_000 }, async () => {
    const mocker = new Mocker()
    let extStops = 0
    const extBehavior = () => () => { extStops++ }
    mocker.use(extBehavior)
    mocker.start()

    // Failed use() rolls back both first behavior and reentrant child without stopping extBehavior
    let childStops = 0
    let firstStops = 0
    const childBehavior = () => () => { childStops++ }
    const firstBehavior = (m: Mocker) => {
      m.use(childBehavior)
      return () => { firstStops++ }
    }
    const failingBehavior = () => {
      throw new Error('boom')
    }
    assert.throws(() => mocker.use(firstBehavior, failingBehavior), /boom/)
    assert.equal(firstStops, 1)
    assert.equal(childStops, 1)
    assert.equal(extStops, 0)

    // unuse() stops only the removed behavior and preserves start()/stop()/start() for remaining behaviors
    mocker.unuse(extBehavior)
    assert.equal(extStops, 1)

    let keptStarts = 0
    mocker.use(() => {
      keptStarts++
      return () => undefined
    })
    assert.equal(keptStarts, 1)
    mocker.stop()
    mocker.start()
    assert.equal(keptStarts, 2)
    mocker.stop()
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

    const ac = new AbortController()
    const pongFuture = new Promise<string>((resolve) => {
      puppet.addEventListener('message', ({ detail }) => {
        void puppet.messagePayload(detail.messageId).then((payload) => {
          if (payload.text === 'pong') {
            ac.abort()
            resolve(payload.text)
          }
        })
      }, { signal: ac.signal })
    })
    try {
      await puppet.messageSendText(peer.id, 'ping')
      assert.equal(await pongFuture, 'pong')
    } finally {
      ac.abort()
    }

    const roomId = await puppet.roomCreate([peer.id], 'Invite Room')
    const joinFuture = puppet.next('room-join')
    await puppet.roomAdd(roomId, invitee.id, true)
    const joinEvent = await joinFuture
    assert.ok(joinEvent.inviteeIdList.includes(invitee.id))
  })
})
