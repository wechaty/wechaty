/**
 * `wechaty-tck` Suite: Contact & Friendship (`FRIEND-01..04`).
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { types } from 'wechaty'

import { getTCKConfig } from '../context.ts'
import { skipIfUnsupported, waitForFriendshipConfirm } from '../helpers.ts'

function toSingleSearchQuery (target: { phone?: string; handle?: string }): { phone: string } | { handle: string } {
  if (target.phone) return { phone: target.phone }
  if (target.handle) return { handle: target.handle }
  throw new Error('friendSearchTarget requires phone or handle')
}

describe('Wechaty TCK: FRIEND', () => {
  test('[FRIEND-01] Friendship.search() finds target stranger', async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      if (!cfg.friendSearchTarget) {
        t.skip('friendSearchTarget not configured')
        return
      }
      await using session = await cfg.createSession()
      const contact = await session.bot.Friendship.search(toSingleSearchQuery(cfg.friendSearchTarget))
      assert.ok(contact, 'Friendship.search() returns matching contact')
    })
  })

  test('[FRIEND-02] Bot adds stranger -> Confirm', async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      if (!cfg.friendSearchTarget) {
        t.skip('friendSearchTarget not configured')
        return
      }
      await using session = await cfg.createSession()
      const target = await session.bot.Friendship.search(toSingleSearchQuery(cfg.friendSearchTarget))
      assert.ok(target)
      const confirmFuture = waitForFriendshipConfirm(session.bot, 'tck:add-friend')
      await session.act({
        mock: (w) => {
          w.mocker.receiveFriendship(w.stranger, 'tck:add-friend', types.Friendship.Confirm)
        },
        prompt: 'Accept the incoming friend request with hello "tck:add-friend".',
        wait: (async () => {
          await session.bot.Friendship.add(target, 'tck:add-friend')
          return confirmFuture
        })(),
      })
    })
  })

  test('[FRIEND-03] Stranger sends friend request -> bot accepts', async (t) => {
    await skipIfUnsupported(t, async () => {
      await using session = await getTCKConfig().createSession()
      const confirmFuture = waitForFriendshipConfirm(session.bot, 'tck:hello')
      const ac = new AbortController()
      session.bot.addEventListener('friendship', async ({ detail: f }) => {
        if (f.type() === types.Friendship.Receive && f.hello() === 'tck:hello') {
          await f.accept()
        }
      }, { signal: ac.signal })
      try {
        await session.act({
          mock: (w) => {
            w.mocker.receiveFriendship(w.stranger, 'tck:hello', types.Friendship.Receive)
          },
          prompt: 'Sara (stranger): send a friend request to the bot with hello "tck:hello".',
          wait: confirmFuture,
        })
      } finally {
        ac.abort()
      }
    })
  })

  test('[FRIEND-04] Decliner ignores/declines friend request without Confirm', async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      if (!cfg.findDecliner) {
        t.skip('findDecliner not configured')
        return
      }
      await using session = await cfg.createSession()
      const decliner = await cfg.findDecliner(session.bot)
      let confirmed = false
      const ac = new AbortController()
      session.bot.addEventListener('friendship', ({ detail: f }) => {
        if (f.type() === types.Friendship.Confirm && f.contact().id === decliner.id) {
          confirmed = true
        }
      }, { signal: ac.signal })
      try {
        await session.act({
          prompt: 'Dave (decliner): ignore/decline the incoming friend request.',
          wait: (async () => {
            await session.bot.Friendship.add(decliner, 'tck:decline-me')
            await new Promise<void>((resolve) => setTimeout(resolve, 20))
          })(),
        })
        assert.equal(confirmed, false)
      } finally {
        ac.abort()
      }
    })
  })
})
