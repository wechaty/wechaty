/** Measure delivery through the recipient and retrieval through independent
 * inbound fixtures. Sender-side hydration is never sufficient evidence. */
import { Code, GError } from 'gerror'
import { FileBox } from 'file-box'
import { types, type Message } from 'wechaty'
import { single } from './accounts.ts'
import { observe, type Trial } from './pilot.ts'
import type { Scenario } from './runner.ts'
import type { DirectMessageReceipt } from '../types.ts'
import { withWatchdog } from '../helpers.ts'

// A 32×32 indexed PNG with four solid quadrants. Only the palette and its
// checksum vary. A platform decoder may still verify a recompressed copy.
function picture () {
  // Use all 96 random bits for exact copies. Apply tolerance only after decoding.
  const colors = Array.from(crypto.getRandomValues(new Uint8Array(12)))
  const palette = 'PLTE' + String.fromCharCode(...colors)
  let crc = -1
  for (const byte of palette) {
    crc ^= byte.charCodeAt(0)
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0)
  }
  const checksum = String.fromCharCode(...[24,16,8,0].map(bit => (~crc >>> bit) & 255))
  return { colors, png: btoa(atob('iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAADA==') + palette + checksum + atob('AAAAH0lEQVR4nGNgQAOMaABdflTB8FbAhAaY0cCoghGlAAA0mAYBkv7C2AAAAABJRU5ErkJggg==')) }
}

/** Keep expected values private to this attempt, including when sessions overlap. */
function fixture () {
  const token = crypto.randomUUID()
  const contents = 'tck-attachment-' + token
  const { colors, png } = picture()
  return {
    colors, contents, png, token,
    url: { title: 'Wechaty ' + token, description: 'Wechaty TCK', url: 'https://wechaty.js.org/#' + token, thumbnailUrl: 'https://wechaty.js.org/img/wechaty-logo.png' },
    place: { accuracy: 10, address: '1 Main St', name: 'TCK HQ ' + token, latitude: 37.77, longitude: -122.41 },
    file: () => FileBox.fromBase64(btoa(contents), token + '.txt'),
    image: () => FileBox.fromBase64(png, token + '.png'),
  }
}
type Fixture = ReturnType<typeof fixture>
const matches = (bytes: Uint8Array | undefined, expected: string) =>
  bytes?.length === expected.length && bytes.every((b, i) => b === expected.charCodeAt(i))
const nearby = (latitude: number, longitude: number) =>
  Math.abs(latitude - 37.77) < 0.0001 && Math.abs(longitude + 122.41) < 0.0001

/**
 * Accept a lossless copy directly. Adapters handling transcoded media can
 * sample the four quadrant centers with a platform decoder. Keep color
 * tolerances in the TCK so a decoder cannot simply report success.
 */
export async function recognizable (t: Trial, data: Uint8Array | undefined, expected: number[], png: string) {
  if (t.signal.aborted || !data?.length) return false
  if (matches(data, atob(png))) return true
  if (!t.session.sampleImage) return false
  const pixels = await t.session.sampleImage(data)
  return pixels.length === expected.length && expected.every((v,i) => Math.abs(v - pixels[i]!) < 36)
}

/** Ignore unrelated inbox traffic and bound async iteration even if the peer is silent. */
async function receipt (t: Trial, source: AsyncIterable<DirectMessageReceipt>, peer: string, type: types.Message, match: (m: DirectMessageReceipt, trial: Trial) => boolean | Promise<boolean>, prerequisite = false) {
  const reading = (async () => {
    for await (const msg of source) {
      if (t.signal.aborted) return false
      if (!msg.room() && msg.listener()?.id === peer && msg.talker().id === t.session.bot.currentUser.id
          && msg.type() === type
        && await match(msg, t)) return true
    }
    return false
  })()
  if (!prerequisite) return withWatchdog(reading, t.timeout, 'receipt')
  // Silence blocks recall. A broken inbox must surface as an execution error.
  const outcome = await withWatchdog(reading.then(value => ({ value }), error => ({ error })), t.timeout)
    .catch(() => ({ value: false }))
  if ('error' in outcome) throw outcome.error
  return outcome.value
}

/** Isolate stalled writes on disposable bots. Shared bots must drain before reuse. */
function write<T> (t: Trial, pending: Promise<T>) {
  if (t.cfg.sharedBot) t.defer?.(async () => { await pending.catch(() => undefined) })
  return withWatchdog(pending, t.timeout, 'message write')
}

/** Each outbound case arms its own subscription before the write. */
function outbound (id: string, type: types.Message, match: (m: DirectMessageReceipt, trial: Trial, f: Fixture) => boolean | Promise<boolean>) {
  return single(id, async t => {
    const s = t.session
    if (!s.responderMessages) return
    const target = await t.cfg.findResponder(s.bot)
    t.signal.throwIfAborted()
    const source = s.responderMessages(t.signal)
    t.signal.throwIfAborted()
    const f = fixture()
    const { image, file, url, place } = f
    switch (type) {
      case types.Message.Attachment: await write(t, target.say(file())); break
      case types.Message.Image: await write(t, target.say(image())); break
      case types.Message.Url: await write(t, target.say(new s.bot.UrlLink({ ...url }))); break
      case types.Message.Location: await write(t, target.say(new s.bot.Location({ ...place }))); break
    }
    return receipt(t, source, target.id, type, m => match(m, t, f))
  })
}

/** The initiator acts independently. Match direct addressing and expected type. */
async function incoming (t: Trial, type: types.Message, text = '', f = fixture()) {
  const { session: s, signal } = t
  if (!t.cfg.findInitiator) return
  const { url, place, file, image, png, token, contents } = f
  const media = type === types.Message.Image || type === types.Message.Attachment
  if (media && !s.inboundMediaName) return
  const iris = await t.cfg.findInitiator(s.bot)
  signal.throwIfAborted()
  let unmapped = false
  let mapped = false
  const wait = new Promise<Message>((resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true })
    s.bot.addEventListener('message', ({ detail: msg }) => {
      if (msg.talker().id !== iris.id || msg.room() || msg.listener()?.id !== s.bot.currentUser.id
        || msg.type() !== type || (text && msg.text() !== text)) return
      if (media) {
        try {
          const name = s.inboundMediaName!(msg.id)
          if (name === undefined) { unmapped = true; return }
          mapped = true
          if (name !== token + (type === types.Message.Image ? '.png' : '.txt')) return
        } catch (error) { reject(error); return }
      }
      if (type === types.Message.Url) {
        void msg.toUrlLink().then(link => {
          if (link.url() !== url.url) return
          if (link.title() === url.title) resolve(msg)
          else reject(new GError('Incorrect link title', { code: Code.InvalidArgument }))
        }).catch(() => undefined)
      } else if (type === types.Message.Location) {
        void msg.toLocation().then(loc => {
          if (loc.name() !== place.name) return
          if (nearby(loc.latitude(), loc.longitude())) resolve(msg)
          else reject(new GError('Incorrect location coordinates', { code: Code.InvalidArgument }))
        }).catch(() => undefined)
      } else resolve(msg)
    }, { signal })
  })
  signal.throwIfAborted()
  // Arm the evidence deadline before the adapter starts its own timer.
  // A lookup rejection is an actual failure even after an unmapped arrival.
  const evidence = withWatchdog(wait.then(message => ({ message }), error => ({ error })), Math.min(t.timeout, t.cfg.timeoutSeconds * 1000))
    .catch(error => {
      if (unmapped && !mapped) return undefined
      throw error
    }).then(outcome => {
      if (outcome && 'error' in outcome) throw outcome.error
      return outcome?.message
    })
  // An adapter may reject its prompt before subscribing to the waiter.
  void evidence.catch(() => undefined)
  const action = s.act({
    prompt: 'Iris: send a direct message to the bot. ' + (text || (
      type === types.Message.Url ? 'URL card ' + JSON.stringify(url)
        : type === types.Message.Location ? 'Location card ' + JSON.stringify(place)
          : type === types.Message.Image ? 'Use ' + token + '.png from data:image/png;base64,' + png
            : 'Attach ' + token + '.txt containing exactly ' + contents + ' without a newline'
    )),
    mock: w => {
      if (text) w.initiator.say(text).to(w.botUser)
      else if (type === types.Message.Image || type === types.Message.Attachment) {
        w.initiator.say(type === types.Message.Image ? image() : file()).to(w.botUser)
      } else {
        w.mocker.createAndEmitMessage({ type, talkerId: iris.id, listenerId: w.botUser.id }, id => {
          if (type === types.Message.Url) w.mocker.cacheMessageUrlPayload.set(id, { ...url })
          else w.mocker.cacheMessageLocationPayload.set(id, { ...place })
        })
      }
    }, wait: evidence,
  })
  return withWatchdog(action, t.timeout)
}

/** Recall requires a delivered source. Obtain it via the public API or outbound event. */
async function recall (t: Trial) {
  const s = t.session
  if (!s.responderMessages) return
  const peer = await t.cfg.findResponder(s.bot)
  t.signal.throwIfAborted()
  const text = 'recall-' + crypto.randomUUID()
  const echoed = Promise.withResolvers<Message>()
  let original: Message | undefined
  let recalling = false
  let notice: Message | undefined
  s.bot.addEventListener('message', ({ detail: m }) => {
    if (m.room() || m.talker().id !== s.bot.currentUser.id || m.listener()?.id !== peer.id) return
    if (m.text() === text) { original ??= m; echoed.resolve(m) }
    if (recalling && original && m.type() === types.Message.Recalled && m.text() === original.id) notice = m
  }, { signal: t.signal })
  const received = s.responderMessages(t.signal)
  t.signal.throwIfAborted()
  const sent = await write(t, peer.say(text))
  let copy: string | undefined
  if (!await receipt(t, received, peer.id, types.Message.Text, m => {
    if (m.text() !== text || !m.id) return false
    copy = m.id
    return true
  }, true)) return
  if (!original && sent && sent.text() === text && !sent.room() && sent.listener()?.id === peer.id
      && sent.talker().id === s.bot.currentUser.id) original = sent
  if (!original) {
    try { original = await withWatchdog(echoed.promise, t.timeout, 'outbound recall source') }
    catch { return }
  }
  t.signal.throwIfAborted()
  let source: AsyncIterable<DirectMessageReceipt> | undefined
  if (t.selected('MSG-ACT-02')) {
    try { source = s.responderMessages(t.signal) }
    catch (error) {
      t.record('MSG-ACT-02', 'FAIL', error)
      if (!t.selected('MSG-RECALL-EVENT') && !t.selected('MSG-RECALL-ORIGINAL')) return
    }
  }
  t.attempting?.(source ? 'MSG-ACT-02' : t.selected('MSG-RECALL-EVENT') ? 'MSG-RECALL-EVENT' : 'MSG-RECALL-ORIGINAL')
  recalling = true
  await write(t, original.recall())
  await Promise.all([
    source && receipt(t, source, peer.id, types.Message.Recalled, m => m.text() === copy)
      .then(ok => t.record('MSG-ACT-02', ok ? 'PASS' : 'FAIL'), () => t.record('MSG-ACT-02', 'FAIL')),
    (t.selected('MSG-RECALL-EVENT') || t.selected('MSG-RECALL-ORIGINAL')) && observe(t, 'MSG-RECALL-EVENT', () => Boolean(notice)),
  ])
  if (notice && t.selected('MSG-RECALL-ORIGINAL')) {
    t.attempting?.('MSG-RECALL-ORIGINAL')
    const recalled = await withWatchdog((notice as Message).toRecalled(), t.timeout, 'recall lookup')
    t.record('MSG-RECALL-ORIGINAL', recalled?.id === original.id && recalled.text() === text ? 'PASS' : 'FAIL')
  }
}

export const messages: Scenario[] = [
  single('MSG-TEXT-02', async t => {
    if (!t.cfg.findInitiator) return
    const text = 'tck:inbound-dm:' + crypto.randomUUID()
    return (await incoming(t, types.Message.Text, text))?.text() === text
  }),
  outbound('MSG-MEDIA-01', types.Message.Attachment, async (m, _t, f) => matches(m.fileBytes ?? await m.download?.(), f.contents)),
  outbound('MSG-MEDIA-02', types.Message.Image, async (m,t,f) => recognizable(t, m.fileBytes ?? await m.download?.(), f.colors, f.png)),
  outbound('MSG-CARD-01', types.Message.Url, (m, _t, { url }) => m.link?.title === url.title && m.link.url === url.url),
  outbound('MSG-CARD-02', types.Message.Location, (m, _t, { place }) => m.location?.name === place.name && nearby(m.location.latitude, m.location.longitude)),
  { ids: ['MSG-FILE-IN', 'MSG-FILE-READ'], async run (t) {
    t.attempting?.('MSG-FILE-IN')
    const f = fixture()
    const m = await incoming(t, types.Message.Attachment, '', f)
    if (!m) return
    t.record('MSG-FILE-IN', 'PASS')
    t.attempting?.('MSG-FILE-READ')
    if (t.selected('MSG-FILE-READ')) {
      const end = Date.now() + t.timeout
      const valid = await withWatchdog((async () => {
        const box = await m.toFileBox()
        if (t.signal.aborted || Date.now() >= end) return false
        return matches(await box.toBuffer(), f.contents)
      })(), t.timeout, 'attachment read')
      t.record('MSG-FILE-READ', valid ? 'PASS' : 'FAIL')
    }
  } },
  { ids: ['MSG-IMAGE-IN', 'MSG-IMAGE-READ', 'MSG-IMAGE-ORIGINAL'], async run (t) {
    t.attempting?.('MSG-IMAGE-IN')
    const f = fixture()
    const m = await incoming(t, types.Message.Image, '', f)
    if (!m) return
    t.record('MSG-IMAGE-IN', 'PASS')
    for (const id of ['MSG-IMAGE-READ','MSG-IMAGE-ORIGINAL']) {
      if (!t.selected(id)) continue
      try {
        const end = Date.now() + t.timeout
        const valid = await withWatchdog((async () => {
          const box = await (id === 'MSG-IMAGE-READ' ? m.toImage().hd() : m.toImage().artwork())
          if (t.signal.aborted || Date.now() >= end) return false
          const data = await box.toBuffer()
          if (t.signal.aborted || Date.now() >= end) return false
          return id === 'MSG-IMAGE-READ' ? recognizable(t, data, f.colors, f.png) : matches(data, atob(f.png))
        })(), t.timeout, id)
        t.record(id, valid ? 'PASS' : 'FAIL')
      } catch { t.record(id, 'FAIL') }
    }
  } },
  single('MSG-LINK-IN', async t => {
    return t.cfg.findInitiator ? Boolean(await incoming(t, types.Message.Url)) : undefined
  }),
  single('MSG-LOCATION-IN', async t => {
    return t.cfg.findInitiator ? Boolean(await incoming(t, types.Message.Location)) : undefined
  }),
  single('MSG-ACT-01', async t => {
    const s = t.session
    if (!s.accepterMessages || !t.cfg.findAccepter) return
    const peer = await t.cfg.findAccepter(s.bot)
    t.signal.throwIfAborted()
    const text = 'forward-' + crypto.randomUUID()
    const m = await incoming(t, types.Message.Text, text)
    if (!m) return
    t.signal.throwIfAborted()
    const source = s.accepterMessages(t.signal)
    t.signal.throwIfAborted()
    await write(t, m.forward(peer))
    return receipt(t, source, peer.id, types.Message.Text, msg => msg.text() === text)
  }, 5), // Two sequential lookups, inbound delivery, forward and recipient observation.
  // Allow setup, send, receipt, echo, recall, notice and original lookup.
  { ids: ['MSG-ACT-02', 'MSG-RECALL-EVENT', 'MSG-RECALL-ORIGINAL'], phases: 7, run: recall },
]
