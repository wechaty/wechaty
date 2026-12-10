/**
 * Regression for wechaty/wechaty#3315 A1: room membership changes (create,
 * add, remove, quit) and post taps on `PuppetMock` must not surface as bot
 * `error` events.
 *
 * Before the fix the event bridge treated a `RoomMember` dirty event (which
 * carries a room id) as a contact id, so every membership change failed a
 * contact lookup, and a `Post` dirty event (from `post.tap()`) hit the
 * `default` branch and threw `unknown payload type: 6`. Both were emitted as
 * bot errors that the TCK did not count.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import * as PUPPET from 'wechaty-puppet'
import { PuppetMock, mock } from 'wechaty-puppet-mock'

import { Wechaty } from '../../src/wechaty/mod.ts'

/**
 * Lets dirty events dispatched on a timer reach the bridge's async handlers.
 *
 * This test asserts an absence, so it needs a quiet window: no event marks
 * "every dirty handler has finished". A slow runner can only make a late error
 * fall outside the window (a missed failure), never fail a correct bridge.
 */
const settle = () => new Promise<void>(resolve => setTimeout(resolve, 50))

test('room membership changes and post taps emit no bot error events', { timeout: 10_000 }, async t => {
  const mocker  = new mock.Mocker()
  const puppet  = new PuppetMock({ mocker })
  const wechaty = new Wechaty({ puppet })
  const errors: unknown[] = []
  wechaty.addEventListener('error', event => { errors.push(event.detail) })

  // Registered before start() so a start that fails partway is still stopped.
  t.after(() => wechaty.stop())
  await wechaty.start()

  const [ user, mike, jane, tom ] = mocker.createContacts(4) as [ mock.ContactMock, mock.ContactMock, mock.ContactMock, mock.ContactMock ]
  mocker.login(user)
  await settle()

  const [ mikeContact, janeContact, tomContact ] = await Promise.all(
    [ mike, jane, tom ].map(contact => wechaty.Contact.find({ id: contact.id })),
  )
  assert.ok(mikeContact && janeContact && tomContact, 'should find the mocker contacts')

  const room = await wechaty.Room.create([ mikeContact, janeContact ], 'dirty-events')
  await room.add(tomContact)
  await room.remove(tomContact)
  await room.quit()
  await settle()

  const post = await wechaty.Post.builder()
    .add('hello')
    .type(PUPPET.types.Post.Moment)
    .build()
  const published = await wechaty.publish(post)
  assert.ok(published, 'publish() should return the published post')
  await published.tap(PUPPET.types.Tap.Like, true)
  await published.tap(PUPPET.types.Tap.Like, false)
  await settle()

  assert.deepEqual(
    errors.map(error => String((error as Error)?.message ?? error)),
    [],
    'no bot error events should be emitted',
  )
})
