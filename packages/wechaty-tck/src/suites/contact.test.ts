/**
 * `wechaty-tck` Suite: Contact & Social Graph (`CONTACT-01..03`).
 *
 * Why this module exists:
 * Verifies contact lookup by ID (`CONTACT-01`), alias & phone mutation with
 * bot-error capture (`CONTACT-02`), and tag CRUD (`CONTACT-03`).
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { createTCKSession, getTCKConfig } from '../context.ts'
import { captureBotError, setup, skipIfUnsupported } from '../helpers.ts'
import { testName } from '../inventory.ts'

describe('Wechaty TCK: CONTACT', () => {
  test(testName('CONTACT-01'), async (t) => {
    await skipIfUnsupported(t, async () => {
      await using handle = await createTCKSession()
      const { session } = handle
      const responder = await setup('findResponder', () => getTCKConfig().findResponder(session.bot))
      const found = await session.bot.Contact.find({ id: responder.id })
      assert.ok(found)
      assert.equal(found.id, responder.id)
      const all = await session.bot.Contact.findAll()
      assert.ok(all.some((c) => c.id === responder.id))
    })
  })

  test(testName('CONTACT-02'), async (t) => {
    await skipIfUnsupported(t, async () => {
      await using handle = await createTCKSession()
      const { session } = handle
      const responder = await setup('findResponder', () => getTCKConfig().findResponder(session.bot))
      const origAlias = await responder.alias()
      const origPhones = await responder.phone()
      const nextPhones = origPhones.includes('+15550105') ? ['+15550106'] : ['+15550105']
      try {
        await captureBotError(session.bot, () => responder.alias('TCK Ryan Alias'))
        assert.equal(await responder.alias(), 'TCK Ryan Alias')
        await captureBotError(session.bot, () => responder.phone(nextPhones))
        assert.deepEqual(await responder.phone(), nextPhones)
      } finally {
        await (origAlias !== undefined ? responder.alias(origAlias) : responder.alias(null)).catch(() => undefined)
        await responder.phone(origPhones).catch(() => undefined)
      }
    })
  })

  test(testName('CONTACT-03'), async (t) => {
    await skipIfUnsupported(t, async () => {
      await using handle = await createTCKSession()
      const { session } = handle
      const responder = await setup('findResponder', () => getTCKConfig().findResponder(session.bot))
      const tag = await session.bot.Tag.get('tck-vip')
      const hadTag = (await captureBotError(session.bot, () => responder.tags())).some((item) => item.id === tag.id)
      await tag.add(responder)
      try {
        const tags = await captureBotError(session.bot, () => responder.tags())
        assert.ok(tags.some((item) => item.id === tag.id))
        if (!hadTag) {
          await tag.remove(responder)
          const updatedTags = await captureBotError(session.bot, () => responder.tags())
          assert.equal(updatedTags.some((item) => item.id === tag.id), false)
        }
      } finally {
        if (!hadTag) {
          await tag.remove(responder).catch(() => undefined)
        }
      }
    })
  })
})
