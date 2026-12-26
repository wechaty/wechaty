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

import { createTCKSession, getTCKConfig } from '../context.ts'
import { setup, skipIfUnsupported } from '../helpers.ts'
import { testName } from '../inventory.ts'
import { notRun } from '../outcomes.ts'

const PNG_1X1_BASE64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='

describe('Wechaty TCK: MSG-MEDIA & ACTIONS', () => {
  test(testName('MSG-MEDIA-01'), async (t) => {
    await skipIfUnsupported(t, async () => {
      await using handle = await createTCKSession()
      const { session } = handle
      const responder = await setup('findResponder', () => getTCKConfig().findResponder(session.bot))
      const fileBox = FileBox.fromBase64(btoa('tck-attachment'), 'tck-doc.txt')
      const msg = await responder.say(fileBox)
      assert.ok(msg, 'say(FileBox) returns the sent message')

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

  test(testName('MSG-MEDIA-02'), async (t) => {
    await skipIfUnsupported(t, async () => {
      await using handle = await createTCKSession()
      const { session } = handle
      const responder = await setup('findResponder', () => getTCKConfig().findResponder(session.bot))
      const imageBox = FileBox.fromBase64(PNG_1X1_BASE64, 'tck-pixel.png')
      const imgMsg = await responder.say(imageBox)
      assert.ok(imgMsg, 'say(FileBox) returns the sent message')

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

  test(testName('MSG-CARD-01'), async (t) => {
    await skipIfUnsupported(t, async () => {
      await using handle = await createTCKSession()
      const { session } = handle
      const responder = await setup('findResponder', () => getTCKConfig().findResponder(session.bot))
      const urlLink = new session.bot.UrlLink({
        description: 'Wechaty TCK',
        thumbnailUrl: 'https://wechaty.js.org/img/wechaty-logo.png',
        title: 'Wechaty',
        url: 'https://wechaty.js.org',
      })
      const urlMsg = await responder.say(urlLink)
      assert.ok(urlMsg, 'say(UrlLink) returns the sent message')
      const parsedUrl = await urlMsg.toUrlLink()
      assert.equal(parsedUrl.title(), 'Wechaty')
    })
  })

  test(testName('MSG-CARD-02'), async (t) => {
    await skipIfUnsupported(t, async () => {
      await using handle = await createTCKSession()
      const { session } = handle
      const responder = await setup('findResponder', () => getTCKConfig().findResponder(session.bot))
      const location = new session.bot.Location({
        accuracy: 10,
        address: '1 Main St',
        latitude: 37.77,
        longitude: -122.41,
        name: 'TCK HQ',
      })
      const locMsg = await responder.say(location)
      assert.ok(locMsg, 'say(Location) returns the sent message')
      const parsedLoc = await locMsg.toLocation()
      assert.equal(parsedLoc.name(), 'TCK HQ')
    })
  })

  test(testName('MSG-ACT-01'), async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      const findAccepter = cfg.findAccepter
      if (!findAccepter) {
        notRun(t, 'missing peer', 'findAccepter not configured')
        return
      }
      await using handle = await createTCKSession()
      const { session } = handle
      const responder = await setup('findResponder', () => cfg.findResponder(session.bot))
      const accepter = await setup('findAccepter', () => findAccepter.call(cfg, session.bot))
      const sent = await setup('say', async () => {
        const message = await responder.say('tck:forward-me')
        assert.ok(message, 'say() returns the sent message')
        return message
      })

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

  test(testName('MSG-ACT-02'), async (t) => {
    await skipIfUnsupported(t, async () => {
      const cfg = getTCKConfig()
      await using handle = await createTCKSession()
      const { session } = handle
      const responder = await setup('findResponder', () => cfg.findResponder(session.bot))
      const sent = await setup('say', async () => {
        const message = await responder.say('tck:recall-me')
        assert.ok(message, 'say() returns the sent message')
        return message
      })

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
