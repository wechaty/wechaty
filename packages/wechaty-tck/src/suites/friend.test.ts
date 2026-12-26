/**
 * `wechaty-tck` Suite: Contact & Friendship (`FRIEND-01..04`).
 *
 * Why this module exists:
 * Verifies stranger search (`FRIEND-01`), outbound friend add + confirm
 * (`FRIEND-02`), inbound acceptance and friendship state (`FRIEND-03`), and unconfirmed
 * outbound requests (`FRIEND-04`) through the Layer 2 `Friendship` API.
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { type Contact, types } from 'wechaty'

import { createTCKSession, getTCKConfig } from '../context.ts'
import { observationWindow, setup, skipIfUnsupported, waitForFriendshipConfirm, withWatchdog } from '../helpers.ts'
import { testName } from '../inventory.ts'
import { notRun } from '../outcomes.ts'

function toSingleSearchQuery (target: { phone?: string; handle?: string }): { phone: string } | { handle: string } {
  if (target.phone) return { phone: target.phone }
  if (target.handle) return { handle: target.handle }
  throw new Error('friendSearchTarget requires phone or handle')
}

describe('Wechaty TCK: FRIEND', () => {
  test(testName('FRIEND-01'), async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      if (!cfg.friendSearchTarget) {
        notRun(t, 'adapter option', 'friendSearchTarget not configured')
        return
      }
      await using handle = await createTCKSession()
      const { session } = handle
      const contact = await session.bot.Friendship.search(toSingleSearchQuery(cfg.friendSearchTarget))
      assert.ok(contact, 'Friendship.search() returns matching contact')
      if (cfg.friendSearchTarget.name) {
        assert.ok(contact.name() === cfg.friendSearchTarget.name, 'search must return the named stranger')
      }
    })
  })

  test(testName('FRIEND-02'), async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      if (!cfg.friendSearchTarget) {
        notRun(t, 'adapter option', 'friendSearchTarget not configured')
        return
      }
      await using handle = await createTCKSession()
      const { session } = handle
      // The search is FRIEND-01's subject; here it only finds whom to add.
      const searchTarget = cfg.friendSearchTarget
      const target = await setup('Friendship.search', async () => {
        const found = await session.bot.Friendship.search(toSingleSearchQuery(searchTarget))
        assert.ok(found, 'Friendship.search() finds the target')
        return found
      }, 'friendship')
      const ac = new AbortController()
      const confirmFuture = waitForFriendshipConfirm(session.bot, {
        contactId: target.id,
        signal: ac.signal,
      })
      try {
        await session.act({
          prompt: 'Accept the incoming friend request with hello "tck:add-friend".',
          wait: (async () => {
            await session.bot.Friendship.add(target, { hello: 'tck:add-friend' })
            return confirmFuture
          })(),
        })
      } finally {
        void confirmFuture.catch(() => undefined)
        ac.abort()
      }
    })
  })

  test(testName('FRIEND-03'), async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      const inboundTarget = cfg.inboundFriendTarget ?? cfg.friendSearchTarget
      if (!inboundTarget?.phone && !inboundTarget?.handle) {
        notRun(t, 'adapter option', 'inboundFriendTarget / friendSearchTarget needs a phone or handle')
        return
      }
      await using handle = await createTCKSession()
      const { session } = handle
      // A shared greeting is insufficient authorization to accept a stranger.
      const expectedId = await setup('Friendship.search', async () => {
        const target = await session.bot.Friendship.search(toSingleSearchQuery(inboundTarget))
        assert.ok(target, 'Friendship.search() finds the inbound peer')
        if (inboundTarget.name) assert.ok(target.name() === inboundTarget.name, 'inbound peer name mismatch')
        return target.id
      }, 'friendship')
      const ac = new AbortController()
      let requester: Contact | undefined
      let acceptance: Promise<void> | undefined
      const confirmDone = new Promise<void>((resolve, reject) => {
        session.bot.addEventListener('friendship', ({ detail: f }) => {
          if (!requester && f.type() === types.Friendship.Receive && f.hello() === 'tck:hello' && f.contact().id === expectedId) {
            requester = f.contact()
            acceptance = f.accept()
            void acceptance.catch(reject)
            return
          }
          if (
            f.type() === types.Friendship.Confirm
            && f.contact().id === requester?.id
          ) {
            resolve()
          }
        }, { signal: ac.signal })
      })
      try {
        await session.act({
          mock: (w) => {
            w.mocker.receiveFriendship(w.stranger, 'tck:hello', types.Friendship.Receive)
          },
          prompt: `${inboundTarget.name ?? 'Stranger'}: send a friend request to the bot with hello "tck:hello".`,
          // Confirmation may arrive before accept() settles.
          wait: confirmDone.then(async () => {
            assert.ok(requester)
            await acceptance
            await setup('contact.sync', () => requester!.sync())
            assert.equal(requester.friend(), true, 'accepted requester must be a friend')
          }),
        })
      } finally {
        ac.abort()
      }
    })
  })

  test(testName('FRIEND-04'), async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      const observationMs = await observationWindow(cfg)
      const findDecliner = cfg.findDecliner
      if (!findDecliner) {
        notRun(t, 'missing peer', 'findDecliner not configured')
        return
      }
      await using handle = await createTCKSession()
      const { session } = handle
      const decliner = await setup('findDecliner', () => findDecliner.call(cfg, session.bot))
      const hello = `tck:decline-me:${crypto.randomUUID()}`
      const observe = await setup('observeFriendRequest', async () => session.observeFriendRequest)
      if (!observe) {
        notRun(t, 'no peer observer', 'observeFriendRequest not configured')
        return
      }
      const received = await setup('observeFriendRequest', async () => observe.call(session, decliner.id, hello))
      let confirmed = false
      const ac = new AbortController()
      session.bot.addEventListener('friendship', ({ detail: f }) => {
        if (f.contact().id !== decliner.id) return
        if (f.type() === types.Friendship.Confirm) confirmed = true
      }, { signal: ac.signal })
      try {
        await session.act({
          prompt: 'Dave (decliner): ignore/decline the incoming friend request.',
          wait: withWatchdog((async () => {
            await session.bot.Friendship.add(decliner, { hello })
            // The existing session hook exposes a synchronous inbox check.
            while (!ac.signal.aborted && !await setup('friend request observation', async () => received())) {
              await new Promise<void>(resolve => setTimeout(resolve, 20))
            }
          })(), cfg.timeoutSeconds * 1000, 'Decliner friend request receipt'),
        })
        t.diagnostic(`Watching for confirmation for ${observationMs} ms after receipt`)
        await new Promise<void>(resolve => setTimeout(resolve, observationMs))
        assert.equal(confirmed, false)
      } finally {
        ac.abort()
      }
    })
  })
})
