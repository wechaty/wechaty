/**
 * `wechaty-tck` Suite: Media, Cards, Forward & Recall (`MSG-MEDIA-01..02`, `MSG-CARD-01..02`, `MSG-ACT-01..02`).
 *
 * Why this module exists:
 * Verifies FileBox attachment & image round-trip downloads (`MSG-MEDIA-01..02`),
 * UrlLink & Location cards (`MSG-CARD-01..02`), message forwarding (`MSG-ACT-01`),
 * and message recall + `toRecalled()` (`MSG-ACT-02`).
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { FileBox } from 'file-box'
import { types } from 'wechaty'

import { getTCKConfig } from '../context.ts'
import { skipIfUnsupported } from '../helpers.ts'

const PNG_1X1_BASE64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='

describe('Wechaty TCK: MSG-MEDIA & ACTIONS', () => {
  test('[MSG-MEDIA-01] Send FileBox attachment and verify downloaded bytes', async (t) => {
    await skipIfUnsupported(t, async () => {
      await using session = await getTCKConfig().createSession()
      const responder = await getTCKConfig().findResponder(session.bot)
      const fileBox = FileBox.fromBase64(btoa('tck-attachment'), 'tck-doc.txt')
      const msg = await responder.say(fileBox)
      if (!msg) {
        t.skip('Adapter returned void from say(FileBox); attachment download verification skipped')
        return
      }

      const roundTripBytes = await session.act({
        prompt: 'Waiting for FileBox attachment download.',
        wait: (async () => {
          const roundTrip = await msg.toFileBox()
          assert.equal(roundTrip.name, 'tck-doc.txt')
          return roundTrip.toBuffer()
        })(),
      })
      assert.equal(new TextDecoder().decode(roundTripBytes), 'tck-attachment')
    })
  })

  test('[MSG-MEDIA-02] Send FileBox image and verify non-empty artwork bytes', async (t) => {
    await skipIfUnsupported(t, async () => {
      await using session = await getTCKConfig().createSession()
      const responder = await getTCKConfig().findResponder(session.bot)
      const imageBox = FileBox.fromBase64(PNG_1X1_BASE64, 'tck-pixel.png')
      const imgMsg = await responder.say(imageBox)
      if (!imgMsg) {
        t.skip('Adapter returned void from say(FileBox); image artwork verification skipped')
        return
      }

      const imgBytes = await session.act({
        prompt: 'Waiting for FileBox image artwork download.',
        wait: (async () => {
          const imgRoundTrip = await imgMsg.toImage().artwork()
          assert.equal(imgRoundTrip.name, 'tck-pixel.png')
          return imgRoundTrip.toBuffer()
        })(),
      })
      assert.ok(imgBytes.byteLength > 0, 'downloaded image must contain bytes')
    })
  })

  test('[MSG-CARD-01] Send UrlLink card', async (t) => {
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
        t.skip('Adapter returned void from UrlLink say(); card round-trip verification skipped')
        return
      }
      const parsedUrl = await urlMsg.toUrlLink()
      assert.equal(parsedUrl.title(), 'Wechaty')
    })
  })

  test('[MSG-CARD-02] Send Location card', async (t) => {
    await skipIfUnsupported(t, async () => {
      await using session = await getTCKConfig().createSession()
      const responder = await getTCKConfig().findResponder(session.bot)
      const location = new session.bot.Location({
        accuracy: 10,
        address: '1 Main St',
        latitude: 37.77,
        longitude: -122.41,
        name: 'TCK HQ',
      })
      const locMsg = await responder.say(location)
      if (!locMsg) {
        t.skip('Adapter returned void from Location say(); card round-trip verification skipped')
        return
      }
      const parsedLoc = await locMsg.toLocation()
      assert.equal(parsedLoc.name(), 'TCK HQ')
    })
  })

  test('[MSG-ACT-01] msg.forward() forwards message to target peer', async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      if (!cfg.findAccepter) {
        t.skip('findAccepter not configured')
        return
      }
      await using session = await cfg.createSession()
      const responder = await cfg.findResponder(session.bot)
      const accepter = await cfg.findAccepter(session.bot)

      const sent = await responder.say('tck:forward-me')
      if (!sent) {
        t.skip('Adapter returned void from say(); forward verification skipped')
        return
      }

      const fwdAc = new AbortController()
      const forwardedFuture = new Promise<typeof sent>((resolve) => {
        session.bot.addEventListener('message', ({ detail: msg }) => {
          if (
            msg.id !== sent.id
            && msg.text() === 'tck:forward-me'
            && msg.talker().id === session.bot.currentUser.id
            && msg.listener()?.id === accepter.id
            && !msg.room()
          ) {
            resolve(msg)
          }
        }, { signal: fwdAc.signal })
      })
      try {
        const forwarded = await sent.forward(accepter)
        if (forwarded) {
          assert.notEqual(forwarded.id, sent.id)
          assert.equal(forwarded.text(), 'tck:forward-me')
          assert.equal(forwarded.talker().id, session.bot.currentUser.id)
          assert.equal(forwarded.listener()?.id, accepter.id)
          assert.equal(forwarded.room(), undefined)
          return
        }

        const echoed = await session.act({
          prompt: 'Waiting for forwarded message "tck:forward-me".',
          wait: forwardedFuture,
        })
        assert.notEqual(echoed.id, sent.id)
        assert.equal(echoed.text(), 'tck:forward-me')
        assert.equal(echoed.talker().id, session.bot.currentUser.id)
        assert.equal(echoed.listener()?.id, accepter.id)
        assert.equal(echoed.room(), undefined)
      } finally {
        fwdAc.abort()
      }
    })
  })

  test('[MSG-ACT-02] msg.recall() + toRecalled()', async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      await using session = await cfg.createSession()
      const responder = await cfg.findResponder(session.bot)

      const sent = await responder.say('tck:recall-me')
      if (!sent) {
        t.skip('Adapter returned void from say(); recall verification skipped')
        return
      }

      const ac = new AbortController()
      const recalledFuture = new Promise<typeof sent>((resolve) => {
        session.bot.addEventListener('message', ({ detail: msg }) => {
          if (msg.type() === types.Message.Recalled && msg.text() === sent.id) {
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
