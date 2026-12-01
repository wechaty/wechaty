/**
 * `wechaty-tck` Suite: Contact & Social Graph (`CONTACT-01..03`).
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { getTCKConfig } from '../context.ts'
import { skipIfUnsupported } from '../helpers.ts'

describe('Wechaty TCK: CONTACT', () => {
  test('[CONTACT-01] Contact.find() & Contact.findAll() locate responder', async () => {
    await using session = await getTCKConfig().createSession()
    const responder = await getTCKConfig().findResponder(session.bot)
    const found = await session.bot.Contact.find({ name: responder.name() })
    assert.ok(found)
    assert.equal(found.id, responder.id)
    const all = await session.bot.Contact.findAll()
    assert.ok(all.some((c) => c.id === responder.id))
  })

  test('[CONTACT-02] Contact alias & phone read/write', async (t) => {
    await skipIfUnsupported(t, async () => {
      await using session = await getTCKConfig().createSession()
      const responder = await getTCKConfig().findResponder(session.bot)
      const origAlias = await responder.alias()
      const origPhones = await responder.phone()
      try {
        await responder.alias('TCK Ryan Alias')
        assert.equal(await responder.alias(), 'TCK Ryan Alias')
        await responder.phone(['+15550104'])
        assert.deepEqual(await responder.phone(), ['+15550104'])
      } finally {
        await responder.alias(origAlias ?? '').catch(() => undefined)
        await responder.phone(origPhones).catch(() => undefined)
      }
    })
  })

  test('[CONTACT-03] Tag CRUD (get, add, tags, remove)', async (t) => {
    await skipIfUnsupported(t, async () => {
      await using session = await getTCKConfig().createSession()
      const responder = await getTCKConfig().findResponder(session.bot)
      const tag = await session.bot.Tag.get('tck-vip')
      const hadTag = (await responder.tags()).some((item) => item.id === 'tck-vip')
      await tag.add(responder)
      try {
        const tags = await responder.tags()
        assert.ok(tags.some((item) => item.id === 'tck-vip'))
        if (!hadTag) {
          await tag.remove(responder)
          assert.equal((await responder.tags()).some((item) => item.id === 'tck-vip'), false)
        }
      } finally {
        if (!hadTag) {
          await tag.remove(responder).catch(() => undefined)
        }
      }
    })
  })
})
