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

import { createTCKSession } from '../context.ts'
import { skipIfUnsupported } from '../helpers.ts'
import { testName } from '../inventory.ts'

describe('Wechaty TCK: POST', () => {
  test(testName('POST-01'), async (t) => {
    await skipIfUnsupported(t, async () => {
      await using handle = await createTCKSession()
      const { session } = handle
      const post = await session.bot.Post.builder()
        .add('TCK Moment Post')
        .type(types.Post.Moment)
        .build()
      const published = await session.bot.publish(post)
      assert.ok(published, 'publish() returns the published Post')
      await published.tap(types.Tap.Like, true)
      assert.equal(await published.tap(types.Tap.Like), true, 'like must be visible after tap')

      await published.tap(types.Tap.Like, false)
      assert.equal(await published.tap(types.Tap.Like), false)
    })
  })
})
