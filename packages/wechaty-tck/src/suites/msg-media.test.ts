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

/** Compare a small fixture byte for byte without decoding or logging its contents. */
function matchesBytes (bytes: Uint8Array | undefined, expected: string): boolean {
  return bytes?.length === expected.length && bytes.every((byte, i) => byte === expected.charCodeAt(i))
}

/** Reject unrelated conversations and local copies even if their content matches. */
function checkDirect (msg: DirectMessageReceipt, sender: string, recipient: string, type: types.Message) {
  assert.ok(msg.talker().id === sender, 'msg.talker().id mismatch')
  assert.ok(msg.listener()?.id === recipient, 'msg.listener()?.id mismatch')
  assert.ok(msg.room() === undefined, 'msg.room() mismatch')
  assert.ok(msg.type() === type, 'received message type')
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
  const observe = await setup('responderMessages', async () => session.responderMessages)
  if (!observe) {
    notRun(t, 'no peer observer', 'responderMessages not configured')
    return
  }
  const cfg = getTCKConfig()
  const responder = await setup('findResponder', () => cfg.findResponder(session.bot))
  const ac = new AbortController()
  try {
    const receipts = await setup('responderMessages', async () => observe.call(session, ac.signal))
    const sent = await withWatchdog(responder.say(content), cfg.timeoutSeconds * 1000, 'Responder send')
    assert.ok(sent, 'say() returns the sent message')
    await waitForReceipt(receipts, receipt => receipt.id === sent.id, cfg.timeoutSeconds, 'Responder message receipt', msg => {
      checkDirect(msg, session.bot.currentUser.id, responder.id, expected)
      if (typeof content === 'string') {
        assert.ok(sent.listener()?.id === responder.id, 'sent.listener()?.id mismatch')
        assert.ok(msg.text() === content, 'msg.text() mismatch')
      }
      if (expected === types.Message.Attachment) {
        assert.ok(matchesBytes(msg.fileBytes, 'tck-attachment'), 'received file content')
      } else if (expected === types.Message.Image) {
        assert.ok(matchesBytes(msg.fileBytes, atob(PNG_1X1_BASE64)), 'received image content')
      } else if (expected === types.Message.Url) {
        assert.ok(msg.link?.url === 'https://wechaty.js.org', 'received URL')
        assert.ok(msg.link.title === 'Wechaty', 'msg.link.title mismatch')
      } else if (expected === types.Message.Location) {
        assert.ok(msg.location?.name === 'TCK HQ', 'received location')
        assert.ok(msg.location.latitude === 37.77, 'msg.location.latitude mismatch')
        assert.ok(msg.location.longitude === -122.41, 'msg.location.longitude mismatch')
      }
    })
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
          assert.ok(roundTrip.name === 'tck-doc.txt', 'roundTrip.name mismatch')
          return roundTrip.toBuffer()
        })(),
      })
      assert.ok(matchesBytes(roundTripBytes, 'tck-attachment'), 'downloaded file content')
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
          assert.ok(imgRoundTrip.name === 'tck-pixel.png', 'imgRoundTrip.name mismatch')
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
      assert.ok(parsedUrl.title() === 'Wechaty', 'parsedUrl.title() mismatch')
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
      assert.ok(parsedLoc.name() === 'TCK HQ', 'parsedLoc.name() mismatch')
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
      const observe = await setup('accepterMessages', async () => session.accepterMessages)
      if (!observe) {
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
        const receipts = await setup('accepterMessages', async () => observe.call(session, fwdAc.signal))
        const forwarded = await withWatchdog(sent.forward(accepter), cfg.timeoutSeconds * 1000, 'Forward')
        if (forwarded) {
          assert.ok(forwarded.id !== sent.id, 'forward must have its own ID')
          assert.ok(forwarded.text() === text, 'forwarded.text() mismatch')
          checkDirect(forwarded, session.bot.currentUser.id, accepter.id, types.Message.Text)
        }
        await waitForReceipt(
          receipts,
          msg => forwarded ? msg.id === forwarded.id : msg.id !== sent.id && msg.text() === text,
          cfg.timeoutSeconds,
          'Forward receipt',
          received => {
            checkDirect(received, session.bot.currentUser.id, accepter.id, types.Message.Text)
            assert.ok(received.text() === text, 'received.text() mismatch')
          },
        )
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
      const observe = await setup('responderMessages', async () => session.responderMessages)
      if (!observe) {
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
        const receipts = await setup('responderMessages', async () => observe.call(session, ac.signal))
        const recallNotice = await session.act({
          prompt: 'Waiting for recalled message event.',
          wait: (async () => {
            const ok = await sent.recall()
            assert.equal(ok, true)
            return recalledFuture
          })(),
        })
        await waitForReceipt(receipts, receipt => receipt.id === recallNotice.id, cfg.timeoutSeconds, 'Recall receipt', notice => {
          checkDirect(notice, session.bot.currentUser.id, responder.id, types.Message.Recalled)
          assert.ok(notice.text() === sent.id, 'notice.text() mismatch')
        })
        const original = await recallNotice.toRecalled()
        assert.ok(original?.id === sent.id, 'original?.id mismatch')
      } finally {
        ac.abort()
      }
    })
  })
})
