/** Measure delivery through the recipient and retrieval through independent
 * inbound fixtures. Sender-side hydration is never sufficient evidence. */
import { FileBox } from 'file-box'
import { types, type Message } from 'wechaty'
import { single } from './accounts.ts'
import { observe, type Trial } from './pilot.ts'
import type { Scenario } from './runner.ts'
import type { DirectMessageReceipt } from '../types.ts'
import { withWatchdog } from '../helpers.ts'

const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='
const url = { title: 'Wechaty', description: 'Wechaty TCK', url: 'https://wechaty.js.org', thumbnailUrl: 'https://wechaty.js.org/img/wechaty-logo.png' }
const place = { accuracy: 10, address: '1 Main St', name: 'TCK HQ', latitude: 37.77, longitude: -122.41 }
const file = () => FileBox.fromBase64(btoa('tck-attachment'), 'tck-doc.txt')
const image = () => FileBox.fromBase64(png, 'tck-pixel.png')
const matches = (bytes: Uint8Array | undefined, expected: string) =>
  bytes?.length === expected.length && bytes.every((b, i) => b === expected.charCodeAt(i))
const nearby = (latitude: number, longitude: number) =>
  Math.abs(latitude - place.latitude) < 0.0001 && Math.abs(longitude - place.longitude) < 0.0001

/** Ignore unrelated inbox traffic and bound async iteration even if the peer is silent. */
async function receipt (t: Trial, source: AsyncIterable<DirectMessageReceipt>, peer: string, type: types.Message, match: (m: DirectMessageReceipt) => boolean) {
  return withWatchdog((async () => {
    for await (const msg of source) {
      if (!msg.room() && msg.listener()?.id === peer && msg.talker().id === t.session.bot.currentUser.id
          && msg.type() === type && match(msg)) return true
    }
    return false
  })(), t.timeout, 'receipt')
}

/** Each outbound case arms its own subscription before the write. */
function outbound (id: string, type: types.Message, match: (m: DirectMessageReceipt) => boolean) {
  return single(id, async t => {
    const s = t.session
    if (!s.responderMessages) return
    const target = await t.cfg.findResponder(s.bot)
    const source = s.responderMessages(t.signal)
    t.signal.throwIfAborted()
    switch (type) {
      case types.Message.Attachment: await target.say(file()); break
      case types.Message.Image: await target.say(image()); break
      case types.Message.Url: await target.say(new s.bot.UrlLink(url)); break
      case types.Message.Location: await target.say(new s.bot.Location(place)); break
    }
    return receipt(t, source, target.id, type, match)
  })
}

/** The initiator acts independently. Match direct addressing and expected type. */
async function incoming (t: Trial, type: types.Message, text = '') {
  const { session: s, signal } = t
  if (!t.cfg.findInitiator) return
  const iris = await t.cfg.findInitiator(s.bot)
  const wait = new Promise<Message>(resolve => {
    s.bot.addEventListener('message', ({ detail: msg }) => {
      if (msg.talker().id === iris.id && !msg.room() && msg.listener()?.id === s.bot.currentUser.id
        && msg.type() === type && (!text || msg.text() === text)) resolve(msg)
    }, { signal })
  })
  signal.throwIfAborted()
  return withWatchdog(s.act({
    prompt: 'Iris: send fixture ' + Object.keys(types.Message).find(key => types.Message[key as keyof typeof types.Message] === type) + ' ' + text,
    mock: w => {
      if (text) w.initiator.say(text).to(w.botUser)
      else if (type === types.Message.Image || type === types.Message.Attachment) {
        w.initiator.say(type === types.Message.Image ? image() : file()).to(w.botUser)
      } else {
        w.mocker.createAndEmitMessage({ type, talkerId: iris.id, listenerId: w.botUser.id }, id => {
          if (type === types.Message.Url) w.mocker.cacheMessageUrlPayload.set(id, url)
          else w.mocker.cacheMessageLocationPayload.set(id, place)
        })
      }
    }, wait,
  }), t.timeout)
}

/** Recall requires a delivered source. Obtain it via the public API or outbound event. */
async function recall (t: Trial) {
  const s = t.session
  if (!s.responderMessages) return
  const peer = await t.cfg.findResponder(s.bot)
  const text = 'recall-' + crypto.randomUUID()
  let original: Message | undefined
  let notice: Message | undefined
  s.bot.addEventListener('message', ({ detail: m }) => {
    if (m.room() || m.talker().id !== s.bot.currentUser.id || m.listener()?.id !== peer.id) return
    if (m.text() === text) original = m
    if (original && m.type() === types.Message.Recalled && m.text() === original.id) notice = m
  }, { signal: t.signal })
  const received = s.responderMessages(t.signal)
  t.signal.throwIfAborted()
  const sent = await peer.say(text)
  if (!await receipt(t, received, peer.id, types.Message.Text, m => m.text() === text)) return
  original ??= sent || undefined
  if (!original) return
  const source = s.responderMessages(t.signal)
  t.signal.throwIfAborted()
  await original.recall()
  await Promise.all([
    t.selected('MSG-ACT-02') && receipt(t, source, peer.id, types.Message.Recalled, m => m.text() === original?.id)
      .then(ok => t.record('MSG-ACT-02', ok ? 'PASS' : 'FAIL'), () => t.record('MSG-ACT-02', 'FAIL')),
    observe(t, 'MSG-RECALL-EVENT', () => Boolean(notice)),
  ])
  if (notice && t.selected('MSG-RECALL-ORIGINAL')) {
    const recalled = await (notice as Message).toRecalled()
    t.record('MSG-RECALL-ORIGINAL', recalled?.id === original.id && recalled.text() === text ? 'PASS' : 'FAIL')
  }
}

export const messages: Scenario[] = [
  single('MSG-TEXT-02', async t => (await incoming(t, types.Message.Text, 'tck:inbound-dm'))?.text() === 'tck:inbound-dm' || (t.cfg.findInitiator ? false : undefined)),
  outbound('MSG-MEDIA-01', types.Message.Attachment, m => matches(m.fileBytes, 'tck-attachment')),
  outbound('MSG-MEDIA-02', types.Message.Image, m => matches(m.fileBytes, atob(png))),
  outbound('MSG-CARD-01', types.Message.Url, m => m.link?.title === url.title && m.link.url === url.url),
  outbound('MSG-CARD-02', types.Message.Location, m => m.location?.name === place.name && nearby(m.location.latitude, m.location.longitude)),
  { ids: ['MSG-FILE-IN', 'MSG-FILE-READ'], async run (t) {
    const m = await incoming(t, types.Message.Attachment)
    if (!m) return
    t.record('MSG-FILE-IN', 'PASS')
    if (t.selected('MSG-FILE-READ')) t.record('MSG-FILE-READ', matches(await (await m.toFileBox()).toBuffer(), 'tck-attachment') ? 'PASS' : 'FAIL')
  } },
  { ids: ['MSG-IMAGE-IN', 'MSG-IMAGE-READ', 'MSG-IMAGE-ORIGINAL'], async run (t) {
    const m = await incoming(t, types.Message.Image)
    if (!m) return
    t.record('MSG-IMAGE-IN', 'PASS')
    for (const id of ['MSG-IMAGE-READ','MSG-IMAGE-ORIGINAL']) {
      if (!t.selected(id)) continue
      try {
        const box = await (id === 'MSG-IMAGE-READ' ? m.toImage().hd() : m.toImage().artwork())
        t.record(id, matches(await box.toBuffer(), atob(png)) ? 'PASS' : 'FAIL')
      } catch { t.record(id, 'FAIL') }
    }
  } },
  single('MSG-LINK-IN', async t => {
    const link = await (await incoming(t, types.Message.Url))?.toUrlLink()
    return link && link.url() === url.url && link.title() === url.title
  }),
  single('MSG-LOCATION-IN', async t => {
    const loc = await (await incoming(t, types.Message.Location))?.toLocation()
    return loc && loc.name() === place.name && nearby(loc.latitude(), loc.longitude())
  }),
  single('MSG-ACT-01', async t => {
    const s = t.session
    if (!s.accepterMessages || !t.cfg.findAccepter) return
    const peer = await t.cfg.findAccepter(s.bot)
    const text = 'forward-' + crypto.randomUUID()
    const m = await incoming(t, types.Message.Text, text)
    if (!m) return
    const source = s.accepterMessages(t.signal)
    t.signal.throwIfAborted()
    await m.forward(peer)
    return receipt(t, source, peer.id, types.Message.Text, msg => msg.text() === text)
  }),
  { ids: ['MSG-ACT-02', 'MSG-RECALL-EVENT', 'MSG-RECALL-ORIGINAL'], run: recall },
]
