/**
 * `wechaty-tck` Suite: Media, Cards, Forward & Recall (`MSG-MEDIA-01..02`, `MSG-CARD-01`, `MSG-ACT-01..02`).
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { FileBox } from 'file-box'
import { types } from 'wechaty'

import { getTCKConfig } from '../context.ts'
import { skipIfUnsupported, waitForMessage } from '../helpers.ts'

describe('Wechaty TCK: MSG-MEDIA & ACTIONS', () => {
  test('[MSG-MEDIA-01..02] Send FileBox attachment & image', async (t) => {
    await skipIfUnsupported(t, async () => {
      await using session = await getTCKConfig().createSession()
      const responder = await getTCKConfig().findResponder(session.bot)
      const fileBox = FileBox.fromBase64(btoa('tck-attachment'), 'tck-doc.txt')
      const msg = await responder.say(fileBox)
      if (msg) {
        const roundTrip = await msg.toFileBox()
        assert.equal(roundTrip.name, 'tck-doc.txt')
      }
    })
  })

  test('[MSG-CARD-01] Send UrlLink & Location cards', async (t) => {
    await skipIfUnsupported(t, async () => {
      await using session = await getTCKConfig().createSession()
      const responder = await getTCKConfig().findResponder(session.bot)
      const urlLink = new session.bot.UrlLink({
        description: 'Wechaty TCK',
        thumbnailUrl: 'https://wechaty.js.org/img/wechaty-logo.png',
        title: 'Wechaty',
        url: 'https://wechaty.js.org',
      })
      const urlMsg = await responder.say(urlLink)
      if (urlMsg) {
        const parsed = await urlMsg.toUrlLink()
        assert.equal(parsed.title(), 'Wechaty')
      }

      const location = new session.bot.Location({
        accuracy: 10,
        address: '1 Main St',
        latitude: 37.77,
        longitude: -122.41,
        name: 'TCK HQ',
      })
      const locMsg = await responder.say(location)
      if (locMsg) {
        const parsed = await locMsg.toLocation()
        assert.equal(parsed.name(), 'TCK HQ')
      }
    })
  })

  test('[MSG-ACT-01..02] msg.forward() and msg.recall() + toRecalled()', async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      await using session = await cfg.createSession()
      const responder = await cfg.findResponder(session.bot)
      const accepter = cfg.findAccepter ? await cfg.findAccepter(session.bot) : responder

      const sent = await responder.say('tck:forward-me')
      if (!sent) {
        t.skip('say() did not return a Message')
        return
      }

      const forwardedFuture = waitForMessage(session.bot, { text: 'tck:forward-me' })
      await sent.forward(accepter)
      const forwarded = await forwardedFuture
      assert.equal(forwarded.text(), 'tck:forward-me')

      const ac = new AbortController()
      const recalledFuture = new Promise<typeof sent>((resolve) => {
        session.bot.addEventListener('message', ({ detail: msg }) => {
          if (msg.type() === types.Message.Recalled) {
            resolve(msg)
          }
        }, { signal: ac.signal })
      })
      try {
        const ok = await sent.recall()
        assert.equal(ok, true)
        const recallNotice = await recalledFuture
        const original = await recallNotice.toRecalled()
        assert.equal(original?.id, sent.id)
      } finally {
        ac.abort()
      }
    })
  })
})
