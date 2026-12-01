/**
 * `wechaty-tck` Suite: Media, Cards, Forward & Recall (`MSG-MEDIA-01..02`, `MSG-CARD-01`, `MSG-ACT-01..02`).
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { FileBox } from 'file-box'
import { types } from 'wechaty'

import { getTCKConfig } from '../context.ts'
import { skipIfUnsupported } from '../helpers.ts'

const PNG_1X1_BASE64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='

describe('Wechaty TCK: MSG-MEDIA & ACTIONS', () => {
  test('[MSG-MEDIA-01..02] Send FileBox attachment & image', async (t) => {
    await skipIfUnsupported(t, async () => {
      await using session = await getTCKConfig().createSession()
      const responder = await getTCKConfig().findResponder(session.bot)
      const fileBox = FileBox.fromBase64(btoa('tck-attachment'), 'tck-doc.txt')
      const msg = await responder.say(fileBox)
      if (!msg) {
        t.skip('say() did not return a Message')
        return
      }
      const roundTrip = await msg.toFileBox()
      assert.equal(roundTrip.name, 'tck-doc.txt')

      const imageBox = FileBox.fromBase64(PNG_1X1_BASE64, 'tck-pixel.png')
      const imgMsg = await responder.say(imageBox)
      if (!imgMsg) {
        t.skip('say(image) did not return a Message')
        return
      }
      const imgRoundTrip = await imgMsg.toImage().artwork()
      assert.equal(imgRoundTrip.name, 'tck-pixel.png')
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
      if (!urlMsg) {
        t.skip('say(urlLink) did not return a Message')
        return
      }
      const parsedUrl = await urlMsg.toUrlLink()
      assert.equal(parsedUrl.title(), 'Wechaty')

      const location = new session.bot.Location({
        accuracy: 10,
        address: '1 Main St',
        latitude: 37.77,
        longitude: -122.41,
        name: 'TCK HQ',
      })
      const locMsg = await responder.say(location)
      if (!locMsg) {
        t.skip('say(location) did not return a Message')
        return
      }
      const parsedLoc = await locMsg.toLocation()
      assert.equal(parsedLoc.name(), 'TCK HQ')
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

      const fwdAc = new AbortController()
      const forwardedFuture = new Promise<typeof sent>((resolve) => {
        session.bot.addEventListener('message', ({ detail: msg }) => {
          if (msg.id !== sent.id && msg.text() === 'tck:forward-me') {
            resolve(msg)
          }
        }, { signal: fwdAc.signal })
      })
      try {
        const forwarded = await session.act({
          prompt: 'Waiting for forwarded message "tck:forward-me".',
          wait: (async () => {
            await sent.forward(accepter)
            return forwardedFuture
          })(),
        })
        assert.notEqual(forwarded.id, sent.id)
        assert.equal(forwarded.text(), 'tck:forward-me')
      } finally {
        fwdAc.abort()
      }

      const ac = new AbortController()
      const recalledFuture = new Promise<typeof sent>((resolve) => {
        session.bot.addEventListener('message', ({ detail: msg }) => {
          if (msg.type() === types.Message.Recalled) {
            resolve(msg)
          }
        }, { signal: ac.signal })
      })
      try {
        const recallNotice = await session.act({
          prompt: 'Waiting for recalled message event.',
          wait: (async () => {
            const ok = await sent.recall()
            assert.equal(ok, true)
            return recalledFuture
          })(),
        })
        const original = await recallNotice.toRecalled()
        assert.equal(original?.id, sent.id)
      } finally {
        ac.abort()
      }
    })
  })
})
