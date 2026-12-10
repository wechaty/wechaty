/**
 * Unit tests for the simulated adapter factory (`mock-adapter.ts`): its
 * `inviteToRoom` hook sends a real invitation that the invitee decides on,
 * rather than adding the contact directly (RFC #3315 C4, `ROOM-INV-01..02`).
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { withWatchdog } from './helpers.ts'
import mockPreset from './presets/mock.ts'

// The whole test is bounded, not only the wait for the invitation: session
// startup, the invite, the acceptance, the sync and the disposal can all stall.
test('inviteToRoom() sends an invitation and leaves joining to the invitee', { timeout: 10_000 }, async () => {
  const inviteToRoom = mockPreset.inviteToRoom
  const findAccepter = mockPreset.findAccepter
  const findDecliner = mockPreset.findDecliner
  assert.ok(inviteToRoom, 'the simulated adapter configures inviteToRoom')
  assert.ok(findAccepter && findDecliner, 'the simulated adapter configures the accepter and decliner')

  await using session = await mockPreset.createSession()
  const world = session.world
  assert.ok(world, 'simulated sessions expose their world')

  const responder = await mockPreset.findResponder(session.bot)
  const accepter = await findAccepter(session.bot)
  const decliner = await findDecliner(session.bot)
  const room = await session.bot.Room.create([responder, accepter], 'TCK Adapter Invite')

  // Dave has no room-invite behavior, so the invitation stays pending until
  // this test accepts it on his behalf.
  const received = new Promise<{ accept: () => Promise<void>, invitation: { inviterId: string, topic: string } }>(
    (resolve) => { world.decliner.once('room-invite', resolve) },
  )
  await inviteToRoom(room, decliner)
  const invite = await withWatchdog(received, 2_000, 'decliner room-invite')

  assert.equal(invite.invitation.inviterId, session.bot.currentUser.id, 'the bot is the inviter')
  assert.equal(invite.invitation.topic, 'TCK Adapter Invite')
  assert.equal(await room.has(decliner), false, 'an invitation does not add the invitee')

  await invite.accept()
  await room.sync()
  assert.equal(await room.has(decliner), true, 'accepting the invitation adds the invitee')
})
