/**
 * `wechaty-tck` Suite: Social Feed (`POST-01`).
 *
 * Why this module exists:
 * Verifies publishing a `Post` (`bot.publish()`) and toggling `tap()` on/off
 * (`types.Tap.Like`).
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { types } from 'wechaty'

import { getTCKConfig } from '../context.ts'
import { skipIfUnsupported } from '../helpers.ts'

describe('Wechaty TCK: POST', () => {
  test('[POST-01] bot.publish(post) and post.tap()', async (t) => {
    await skipIfUnsupported(t, async () => {
      await using session = await getTCKConfig().createSession()
      const post = await session.bot.Post.builder()
        .add('TCK Moment Post')
        .type(types.Post.Moment)
        .build()
      const published = await session.bot.publish(post)
      if (!published) {
        t.skip('publish() returned void without a Post reference')
        return
      }
      await published.tap(types.Tap.Like, true)
      assert.equal(await published.tap(types.Tap.Like), true)

      await published.tap(types.Tap.Like, false)
      assert.equal(await published.tap(types.Tap.Like), false)
    })
  })
})
