/**
 * `wechaty-tck` Suite: Contact & Social Graph (`CONTACT-01..03`).
 *
 * Why this module exists:
 * Verifies contact lookup by ID (`CONTACT-01`), alias & phone mutation with
 * fresh reads and restoration (`CONTACT-02`), and tag CRUD (`CONTACT-03`).
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { createTCKSession, getTCKConfig } from '../context.ts'
import { captureBotError, setup, skipIfUnsupported, withRestoration } from '../helpers.ts'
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
      assert.ok(all.some((c) => c.id === responder.id), 'contact list must include responder')
    })
  })

  test(testName('CONTACT-02'), async (t) => {
    await skipIfUnsupported(t, async () => {
      await using handle = await createTCKSession()
      const { session } = handle
      const responder = await setup('findResponder', () => getTCKConfig().findResponder(session.bot))
      await setup('contact.sync', () => responder.sync())
      // Node prints assertion operands on failure. Compare personal data privately.
      const matchesPhones = async (expected: string[]) => {
        const current = await responder.phone()
        return current.length === expected.length && current.every((phone, index) => phone === expected[index])
      }
      const origAlias = await responder.alias()
      const origPhones = [...await responder.phone()]
      const nextAlias = origAlias === 'TCK Ryan Alias' ? 'TCK Ryan Alias 2' : 'TCK Ryan Alias'
      const nextPhones = origPhones.includes('+15550105') ? ['+15550106'] : ['+15550105']
      // Even a rejected write may have changed state. Check both fields after
      // both cleanup attempts and keep the earlier failure in the report.
      const failures: unknown[] = []
      await withRestoration('alias', async () => {
        await captureBotError(session.bot, () => responder.alias(nextAlias))
        await setup('contact.sync', () => responder.sync())
        assert.ok(await responder.alias() === nextAlias, 'alias must change after sync')
        await withRestoration('phone', async () => {
          await captureBotError(session.bot, () => responder.phone([...nextPhones]))
          await setup('contact.sync', () => responder.sync())
          assert.ok(await matchesPhones(nextPhones), 'phones must change after sync')
        }, () => responder.phone([...origPhones]))
      }, () => origAlias === undefined ? responder.alias(null) : responder.alias(origAlias)).catch(error => { failures.push(error) })
      try {
        await setup('contact.sync', () => responder.sync())
        const mismatches: string[] = []
        if (await responder.alias() !== origAlias) mismatches.push('original alias must be restored')
        if (!await matchesPhones(origPhones)) mismatches.push('original phones must be restored')
        assert.ok(mismatches.length === 0, mismatches.join(', '))
      } catch (error) {
        if (failures.length) throw new AggregateError([...failures, error], 'contact check and restoration verification failed')
        throw error
      }
      if (failures.length) throw failures[0]
    })
  })

  test(testName('CONTACT-03'), async (t) => {
    await skipIfUnsupported(t, async () => {
      await using handle = await createTCKSession()
      const { session } = handle
      const responder = await setup('findResponder', () => getTCKConfig().findResponder(session.bot))
      // A pre-existing tag proves neither add nor remove. Leave it untouched.
      const tags = () => captureBotError(session.bot, () => responder.tags())
      const existing = new Set((await tags()).map(item => item.id))
      let name = 'tck-vip'
      for (let n = 2; existing.has(name); n++) name = 'tck-vip-' + n
      const tag = await session.bot.Tag.get(name)
      try {
        await tag.add(responder)
        assert.ok((await tags()).some(item => item.id === tag.id), 'tag must appear after add')
      } catch (err) {
        // A cleanup rejection must not replace the add or read-back failure.
        await tag.remove(responder).catch(() => undefined)
        throw err
      }
      await tag.remove(responder)
      assert.equal((await tags()).some(item => item.id === tag.id), false, 'tag must disappear after remove')
    })
  })
})
