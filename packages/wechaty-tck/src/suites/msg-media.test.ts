/**
 * `wechaty-tck` Suite: Media, Cards, Forward & Recall (`MSG-MEDIA-01..02`, `MSG-CARD-01..02`, `MSG-ACT-01..02`).
 *
 * Why this module exists:
 * Requires responder receipt for media and cards. Verifies FileBox attachment & image round-trip downloads (`MSG-MEDIA-01..02`),
 * UrlLink & Location cards (`MSG-CARD-01..02`), peer delivery of forwarded messages (`MSG-ACT-01`),
 * and recall receipt + `toRecalled()` (`MSG-ACT-02`).
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { FileBox } from 'file-box'
import { type Contact, types } from 'wechaty'

import { createTCKSession, getTCKConfig } from '../context.ts'
import { setup, skipIfUnsupported, waitForReceipt, withWatchdog } from '../helpers.ts'
import { testName } from '../inventory.ts'
import { notRun } from '../outcomes.ts'
import type { DirectMessageReceipt, WechatyTCKSession } from '../types.ts'

const PNG_1X1_BASE64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='

/** Reject unrelated conversations and local copies even if their content matches. */
function checkDirect (msg: DirectMessageReceipt, sender: string, recipient: string, type: types.Message) {
  assert.equal(msg.talker().id, sender)
  assert.equal(msg.listener()?.id, recipient)
  assert.equal(msg.room(), undefined)
  assert.equal(msg.type(), type, 'received message type')
}

/**
 * The sender can read its own copy even when delivery fails. Subscribe first
 * because the peer may receive the message before say() returns its ID.
 */
async function sendToResponder (
  t: Parameters<typeof notRun>[0],
  session: WechatyTCKSession,
  content: Parameters<Contact['say']>[0],
  expected: types.Message,
) {
  if (!session.responderMessages) {
    notRun(t, 'no peer observer', 'responderMessages not configured')
    return
  }
  const cfg = getTCKConfig()
  const responder = await setup('findResponder', () => cfg.findResponder(session.bot))
  const ac = new AbortController()
  try {
    const receipts = session.responderMessages(ac.signal)
    const sent = await withWatchdog(responder.say(content), cfg.timeoutSeconds * 1000, 'Responder send')
    assert.ok(sent, 'say() returns the sent message')
    const msg = await waitForReceipt(receipts, receipt => receipt.id === sent.id, cfg.timeoutSeconds, 'Responder message receipt')
    checkDirect(msg, session.bot.currentUser.id, responder.id, expected)
    if (typeof content === 'string') {
      assert.equal(sent.listener()?.id, responder.id)
      assert.equal(msg.text(), content)
    }
    if (expected === types.Message.Attachment) {
      assert.equal(new TextDecoder().decode(msg.fileBytes), 'tck-attachment', 'received file content')
    } else if (expected === types.Message.Image) {
      assert.deepEqual(Array.from(msg.fileBytes ?? []), Array.from(atob(PNG_1X1_BASE64), c => c.charCodeAt(0)), 'received image content')
    } else if (expected === types.Message.Url) {
      assert.equal(msg.link?.url, 'https://wechaty.js.org', 'received URL')
      assert.equal(msg.link.title, 'Wechaty')
    } else if (expected === types.Message.Location) {
      assert.equal(msg.location?.name, 'TCK HQ', 'received location')
      assert.equal(msg.location.latitude, 37.77)
      assert.equal(msg.location.longitude, -122.41)
    }
    return sent
  } finally {
    ac.abort()
  }
}

describe('Wechaty TCK: MSG-MEDIA & ACTIONS', () => {
  test(testName('MSG-MEDIA-01'), async (t) => {
    await skipIfUnsupported(t, async () => {
      await using handle = await createTCKSession()
      const { session } = handle
      const fileBox = FileBox.fromBase64(btoa('tck-attachment'), 'tck-doc.txt')
      const msg = await sendToResponder(t, session, fileBox, types.Message.Attachment)
      if (!msg) return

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
      const imageBox = FileBox.fromBase64(PNG_1X1_BASE64, 'tck-pixel.png')
      const imgMsg = await sendToResponder(t, session, imageBox, types.Message.Image)
      if (!imgMsg) return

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
      const urlLink = new session.bot.UrlLink({
        description: 'Wechaty TCK',
        thumbnailUrl: 'https://wechaty.js.org/img/wechaty-logo.png',
        title: 'Wechaty',
        url: 'https://wechaty.js.org',
      })
      const urlMsg = await sendToResponder(t, session, urlLink, types.Message.Url)
      if (!urlMsg) return
      const parsedUrl = await urlMsg.toUrlLink()
      assert.equal(parsedUrl.title(), 'Wechaty')
    })
  })

  test(testName('MSG-CARD-02'), async (t) => {
    await skipIfUnsupported(t, async () => {
      await using handle = await createTCKSession()
      const { session } = handle
      const location = new session.bot.Location({
        accuracy: 10,
        address: '1 Main St',
        latitude: 37.77,
        longitude: -122.41,
        name: 'TCK HQ',
      })
      const locMsg = await sendToResponder(t, session, location, types.Message.Location)
      if (!locMsg) return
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
      if (!session.accepterMessages) {
        notRun(t, 'no peer observer', 'accepterMessages not configured')
        return
      }
      const responder = await setup('findResponder', () => cfg.findResponder(session.bot))
      const accepter = await setup('findAccepter', () => findAccepter.call(cfg, session.bot))
      // A provider may return void, so give this forward a unique correlation value.
      const text = 'tck:forward-me:' + crypto.randomUUID()
      const sent = await setup('say', async () => {
        const message = await responder.say(text)
        assert.ok(message, 'say() returns the sent message')
        return message
      })

      const fwdAc = new AbortController()
      try {
        const receipts = session.accepterMessages(fwdAc.signal)
        const forwarded = await withWatchdog(sent.forward(accepter), cfg.timeoutSeconds * 1000, 'Forward')
        if (forwarded) {
          assert.notEqual(forwarded.id, sent.id)
          assert.equal(forwarded.text(), text)
          checkDirect(forwarded, session.bot.currentUser.id, accepter.id, types.Message.Text)
        }
        const received = await waitForReceipt(
          receipts,
          msg => forwarded ? msg.id === forwarded.id : msg.id !== sent.id && msg.text() === text,
          cfg.timeoutSeconds,
          'Forward receipt',
        )
        checkDirect(received, session.bot.currentUser.id, accepter.id, types.Message.Text)
        assert.equal(received.text(), text)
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
      if (!session.responderMessages) {
        notRun(t, 'no peer observer', 'responderMessages not configured')
        return
      }
      const sent = await setup('say', () => sendToResponder(t, session, 'tck:recall-me', types.Message.Text))
      assert.ok(sent)
      const responder = sent.listener()
      assert.ok(responder)

      const ac = new AbortController()
      const recalledFuture = new Promise<typeof sent>((resolve) => {
        session.bot.addEventListener('message', ({ detail: msg }) => {
          if (msg.type() === types.Message.Recalled && msg.text() === sent.id) {
            resolve(msg)
          }
        }, { signal: ac.signal })
      })
      try {
        const receipts = session.responderMessages(ac.signal)
        const recallNotice = await session.act({
          prompt: 'Waiting for recalled message event.',
          wait: (async () => {
            const ok = await sent.recall()
            assert.equal(ok, true)
            return recalledFuture
          })(),
        })
        const notice = await waitForReceipt(receipts, receipt => receipt.id === recallNotice.id, cfg.timeoutSeconds, 'Recall receipt')
        checkDirect(notice, session.bot.currentUser.id, responder.id, types.Message.Recalled)
        assert.equal(notice.text(), sent.id)
        const original = await recallNotice.toRecalled()
        assert.equal(original?.id, sent.id)
      } finally {
        ac.abort()
      }
    })
  })
})
