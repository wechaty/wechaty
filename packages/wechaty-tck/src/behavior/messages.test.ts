/** Negative controls exercise the real send and download surfaces separately. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import mock from '../presets/mock.ts'
import { execute } from './runner.ts'
import { messages, recognizable } from './messages.ts'
import { FileBox } from 'file-box'

test('media corruption, lost forwards and silent recalls fail their own observation', async () => {
  const cfg = { ...mock, timeout: 250, async createSession () {
    const session = await mock.createSession()
    const p = session.bot.puppet
    p.messageFile = async () => FileBox.fromBase64(btoa('corrupt'), 'tck-doc.txt')
    p.messageForward = async () => {}
    p.messageRecall = async () => true
    return session
  } }
  const result = await execute(cfg, messages.flatMap(s => s.ids), messages, /MSG-FILE|MSG-ACT/)
  assert.deepEqual(result.results.map(r => [r.id, r.status]), [
    ['MSG-FILE-IN', 'PASS'], ['MSG-FILE-READ', 'FAIL'], ['MSG-ACT-01', 'FAIL'], ['MSG-ACT-02', 'FAIL'],
  ])
})

test('all messaging observations run on the mock and decoded quadrants allow color drift', async () => {
  const result = await execute(mock, messages.flatMap(s => s.ids), messages)
  assert.deepEqual(result.errors, [])
  assert.equal(result.results.filter(r => r.status === 'PASS').length, 16)
  await using session = await mock.createSession()
  const t = { session, cfg: mock, timeout: 200, signal: new AbortController().signal, selected: () => true, record: () => {} }
  session.sampleImage = async () => Uint8Array.of(215,10,5, 0,240,0, 5,10,240, 240,210,15)
  assert.equal(await recognizable(t, Uint8Array.of(1), [240,20,20, 20,240,20, 20,20,240, 240,240,20], ''), true)
  session.sampleImage = async () => new Uint8Array(12)
  assert.equal(await recognizable(t, Uint8Array.of(1), [240,20,20, 20,240,20, 20,20,240, 240,240,20], ''), false)
})

test('a stalled preview cannot hide a working original', async () => {
  const r = await execute({ ...mock, timeout: 150, async createSession () {
    const s = await mock.createSession()
    const image = s.bot.puppet.messageImage.bind(s.bot.puppet)
    let calls = 0
    s.bot.puppet.messageImage = async (...args) => ++calls === 1 ? new Promise(() => {}) : image(...args)
    return s
  } }, messages.flatMap(s => s.ids), messages, /^MSG-IMAGE/)
  assert.deepEqual(r.results.map(c => c.status), ['PASS','FAIL','PASS'])
})

test('mutated card and throwing download cannot pass or disappear', async () => {
  const r = await execute({ ...mock, timeout: 200, async createSession () {
    const s = await mock.createSession()
    const p = s.bot.puppet
    const send = p.messageSendLocation.bind(p)
    p.messageSendLocation = async (id, card) => send(id, Object.assign(card, { latitude: 0 }))
    p.messageFile = async () => { throw new Error('lost') }
    return s
  } }, messages.flatMap(s => s.ids), messages, /MSG-CARD-02|MSG-FILE/)
  assert.deepEqual(r.results.map(c => c.status), ['FAIL','PASS','FAIL'])
})

test('a recall must identify the copy seen by the recipient', async () => {
  const r = await execute({ ...mock, timeout: 200, async createSession () {
    const s = await mock.createSession()
    const source = s.responderMessages!
    s.responderMessages = signal => {
      const stream = source(signal)
      return (async function * () {
        for await (const m of stream) yield { ...m, id: "different-copy" }
      })()
    }
    return s
  } }, messages.flatMap(s => s.ids), messages, /^MSG-ACT-02$/)
  assert.equal(r.results[0]?.status, 'FAIL')
})

test('lost sends cannot reuse a previous attachment, image or card', async () => {
  const saved = new Map<number, import('../types.ts').DirectMessageReceipt>()
  const cfg = { ...mock, timeout: 200, async createSession () {
    const s = await mock.createSession()
    const source = s.responderMessages!
    s.responderMessages = signal => {
      const stream = source(signal)
      return (async function * () {
        for await (const m of stream) {
          const prior = saved.get(m.type())
          saved.set(m.type(), { ...m, fileBytes: await m.download?.() })
          yield prior ?? m
        }
      })()
    }
    return s
  } }
  for (const expected of ['PASS','FAIL']) {
    const r = await execute(cfg, messages.flatMap(s => s.ids), messages, /^MSG-(MEDIA|CARD)/)
    assert.deepEqual(r.results.map(x => x.status), Array(4).fill(expected))
  }
})

test('a stale participant filename cannot establish receipt', async () => {
  const r = await execute({ ...mock, timeout: 120, async createSession () {
    const s = await mock.createSession()
    s.inboundMediaName = () => 'previous.txt'
    return s
  } }, messages.flatMap(s => s.ids), messages, /^MSG-(IMAGE|FILE)-IN$/)
  assert.deepEqual(r.results.map(x => x.status), ['FAIL','FAIL'])
})

test('unmapped inbound media IDs leave receipt unrun', async () => {
  const r = await execute({ ...mock, timeout: 120, async createSession () {
    const s = await mock.createSession()
    const lookup = s.inboundMediaName!
    s.inboundMediaName = id => lookup('participant:' + id)
    return s
  } }, messages.flatMap(s => s.ids), messages, /^MSG-(IMAGE|FILE)-IN$/)
  assert.deepEqual(r.results.map(x => x.status), ['NOT_RUN','NOT_RUN'])
})

test('an unmapped attachment cannot hide a subsequent lookup error', async () => {
  let calls = 0
  const r = await execute({ ...mock, timeout: 300, async createSession () {
    const s = await mock.createSession()
    const act = s.act.bind(s)
    s.act = options => act({ ...options, mock: async w => {
      await options.mock?.(w)
      await options.mock?.(w)
    } })
    s.inboundMediaName = () => {
      if (++calls === 1) return undefined
      throw new Error('lookup failed')
    }
    return s
  } }, messages.flatMap(s => s.ids), messages, /^MSG-FILE-IN$/)
  assert.equal(calls, 2)
  assert.equal(r.results[0]?.status, 'FAIL')
})

test('event-only recall opens one inbox and disposed sessions never decode images', async () => {
  let inboxes = 0
  const r = await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    const source = s.responderMessages!
    s.responderMessages = signal => { inboxes++; return source(signal) }
    return s
  } }, messages.flatMap(s => s.ids), messages, /^MSG-RECALL-EVENT$/)
  assert.equal(r.results[0]?.status, 'PASS')
  assert.equal(inboxes, 1)
  await using session = await mock.createSession()
  let decoded = 0
  session.sampleImage = async () => { decoded++; return new Uint8Array() }
  await recognizable({ session, cfg: mock, timeout: 100, signal: AbortSignal.abort(), selected: () => true, record: () => {} }, Uint8Array.of(1), [], '')
  assert.equal(decoded, 0)
})

test('late attachment resolution cannot start a download after disposal', { timeout: 4000 }, async () => {
  const box = FileBox.fromBase64(btoa('late'), 'late.txt')
  let reads = 0
  Object.assign(box, { toBuffer: async () => { reads++; return new Uint8Array() } })
  const delayed = Promise.withResolvers<typeof box>()
  const r = await execute({ ...mock, timeout: 100, negativeObservationMs: 10, async createSession () {
    const s = await mock.createSession()
    s.bot.puppet.messageFile = async () => delayed.promise
    return s
  } }, messages.flatMap(s => s.ids), messages, /^MSG-FILE-READ$/)
  delayed.resolve(box)
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(r.results[0]?.status, 'FAIL')
  assert.equal(reads, 0)
})

test('event-only recall failure is attributed to the selected observation', async () => {
  const r = await execute({ ...mock, timeout: 300, async createSession () {
    const s = await mock.createSession()
    s.bot.puppet.messageRecall = async () => { throw new Error('refused') }
    return s
  } }, messages.flatMap(s => s.ids), messages, /^MSG-RECALL-EVENT$/)
  assert.equal(r.results[0]?.status, 'FAIL')
  assert.deepEqual(r.errors, [])
})

test('a rejected prerequisite inbox leaves recall unrun with an execution error', async () => {
  const r = await execute({ ...mock, timeout: 200, async createSession () {
    const s = await mock.createSession()
    s.responderMessages = async function * () { throw new Error('closed inbox') }
    return s
  } }, messages.flatMap(s => s.ids), messages, /^MSG-ACT-02$/)
  assert.equal(r.results[0]?.status, 'NOT_RUN')
  assert.equal(r.errors.length, 1)
})

test('a broken second inbox does not block bot recall evidence', async () => {
  let calls = 0
  const r = await execute({ ...mock, timeout: 400, async createSession () {
    const s = await mock.createSession()
    const open = s.responderMessages!
    let opened = false
    s.responderMessages = signal => {
      if (opened) throw new Error('second inbox unavailable')
      opened = true
      return open(signal)
    }
    const p = s.bot.puppet
    const recall = p.messageRecall.bind(p)
    p.messageRecall = async id => { calls++; return recall(id) }
    return s
  } }, messages.flatMap(s => s.ids), messages, /^MSG-(ACT-02|RECALL-.*)$/)
  assert.equal(calls, 1)
  assert.deepEqual(r.results.map(row => row.status), ['FAIL','PASS','PASS'])
})

test('stalled attachment lookup or download leaves later message checks runnable', async () => {
  for (const lookup of [true, false]) {
    const r = await execute({ ...mock, timeout: 200, negativeObservationMs: 10, async createSession () {
      const s = await mock.createSession()
      s.bot.puppet.messageFile = async () => {
        if (lookup) return new Promise<never>(() => {})
        const box = FileBox.fromBase64(btoa('late'), 'late.txt')
        return Object.assign(box, { toBuffer: () => new Promise<never>(() => {}) })
      }
      return s
    } }, messages.flatMap(s => s.ids), messages, /^MSG-(FILE-IN|FILE-READ|LINK-IN)$/)
    assert.deepEqual(r.results.map(row => row.status), ['PASS','FAIL','PASS'])
    assert.deepEqual(r.errors, [])
  }
})

test('one bounded card read proves each inbound link and location', async () => {
  let links = 0
  let locations = 0
  const r = await execute({ ...mock, timeout: 200, negativeObservationMs: 10, async createSession () {
    const s = await mock.createSession()
    const p = s.bot.puppet
    const url = p.messageUrl.bind(p)
    const location = p.messageLocation.bind(p)
    p.messageUrl = id => ++links === 1 ? url(id) : new Promise<never>(() => {})
    p.messageLocation = id => ++locations === 1 ? location(id) : new Promise<never>(() => {})
    return s
  } }, messages.flatMap(c => c.ids), messages, /^MSG-(LINK|LOCATION)-IN$/)
  assert.deepEqual(r.results.map(row => row.status), ['PASS','PASS'])
  assert.deepEqual([links, locations], [1, 1])
})

test('a stalled forward cannot block independent recall checks', async () => {
  const r = await execute({ ...mock, timeout: 200, negativeObservationMs: 10, async createSession () {
    const s = await mock.createSession()
    s.bot.puppet.messageForward = async () => new Promise<never>(() => {})
    return s
  } }, messages.flatMap(c => c.ids), messages, /^MSG-(ACT-0[12]|RECALL-.*)$/)
  assert.deepEqual(r.results.map(row => row.status), ['FAIL','PASS','PASS','PASS'])
})

test('stalled media and forward writes block reuse only on shared bots', async () => {
  for (const sharedBot of [false, true]) {
    for (const media of [true, false]) {
      const r = await execute({ ...mock, sharedBot, timeout: 200, negativeObservationMs: 10, async createSession () {
        const s = await mock.createSession()
        // Contact.say is lifecycle-tracked. Let disposal release the blocked provider.
        const pending = Promise.withResolvers<void>()
        const dispose = s[Symbol.asyncDispose].bind(s)
        s[Symbol.asyncDispose] = async () => { pending.resolve(); await dispose() }
        s.bot.puppet.messageSendFile = async () => pending.promise
        s.bot.puppet.messageForward = async () => new Promise<never>(() => {})
        return s
      } }, messages.flatMap(c => c.ids), messages, media ? /^MSG-(MEDIA-01|FILE-IN)$/ : /^MSG-ACT-0[12]$/)
      assert.deepEqual(r.results.map(row => row.status), ['FAIL', sharedBot ? 'NOT_RUN' : 'PASS'])
      assert.equal(r.errors.length, sharedBot ? 1 : 0)
    }
  }
})

test('filtering to the recalled original preserves the prerequisite time budgets', async () => {
  const delay = () => new Promise(resolve => setTimeout(resolve, 510))
  const r = await execute({ ...mock, timeout: 600, negativeObservationMs: 10, async createSession () {
    const s = await mock.createSession()
    const p = s.bot.puppet
    const send = p.messageSendText.bind(p)
    const recall = p.messageRecall.bind(p)
    const open = s.responderMessages!
    s.responderMessages = signal => {
      const source = open(signal)
      return (async function * () { await delay(); yield * source })()
    }
    p.messageSendText = async (...args) => { await delay(); return send(...args) }
    p.messageRecall = async id => { await delay(); return recall(id) }
    s.bot.addEventListener('message', ({ detail: m }) => {
      const original = m.toRecalled.bind(m)
      m.toRecalled = async () => { await delay(); return original() }
    })
    return s
  } }, messages.flatMap(c => c.ids), messages, /^MSG-RECALL-ORIGINAL$/)
  assert.equal(r.results[0]?.status, 'PASS')
})

test('a delayed accepter cannot start a lookup or forward after disposal', async () => {
  let lookups = 0
  let forwards = 0
  const release = Promise.withResolvers<void>()
  const r = await execute({ ...mock, timeout: 100, negativeObservationMs: 10,
    async findAccepter (bot) {
      const peer = await mock.findAccepter!(bot)
      await release.promise
      return peer
    },
    async findInitiator (bot) { lookups++; return mock.findInitiator!(bot) },
    async createSession () {
      const s = await mock.createSession()
      s.bot.puppet.messageForward = async () => { forwards++ }
      return s
    },
  }, messages.flatMap(c => c.ids), messages, /^MSG-ACT-01$/)
  release.resolve()
  await new Promise(resolve => setTimeout(resolve, 30))
  assert.equal(r.results[0]?.status, 'FAIL')
  assert.deepEqual([lookups, forwards], [0, 0])
})

test('forward setup and three timely operations fit even when recall follows', async () => {
  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
  const r = await execute({ ...mock, timeout: 600, negativeObservationMs: 10,
    async findAccepter (bot) { await delay(245); return mock.findAccepter!(bot) },
    async findInitiator (bot) { await delay(245); return mock.findInitiator!(bot) },
    async createSession () {
      const s = await mock.createSession()
      const act = s.act.bind(s)
      s.act = async options => { await delay(490); return act(options) }
      const forward = s.bot.puppet.messageForward.bind(s.bot.puppet)
      s.bot.puppet.messageForward = async (...args) => { await delay(490); return forward(...args) }
      const open = s.accepterMessages!
      s.accepterMessages = signal => {
        const source = open(signal)
        return (async function * () { await delay(490); yield * source })()
      }
      return s
    },
  }, messages.flatMap(c => c.ids), messages, /^MSG-ACT-0[12]$/)
  assert.deepEqual(r.results.map(row => row.status), ['PASS','PASS'])
})
