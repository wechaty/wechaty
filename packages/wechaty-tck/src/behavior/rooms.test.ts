/** Faults must be observable even with successful room setup and local echoes. */
import { Code, GError } from 'gerror'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import mock from '../presets/mock.ts'
import { execute, pilots } from './runner.ts'
import { rooms } from './rooms.ts'

test('silent invitations, mentions, removal and topic writes fail independently', async () => {
  const called = new Set<string>()
  const cfg = { ...mock, timeout: 250, async createSession () {
    const s = await mock.createSession()
    const p = s.bot.puppet
    p.roomAdd = async () => { called.add('roomAdd') }
    p.messageSendText = async () => { called.add('messageSendText') }
    const remove = p.roomDel.bind(p)
    p.roomDel = async (room, who) => {
      if (who === s.bot.currentUser.id) return remove(room, who)
      called.add('roomDel')
    }
    const read = p.roomTopic.bind(p)
    Object.assign(p, { roomTopic: async (id: string, topic?: string) => { if (topic) called.add('topic'); return read(id) } })
    return s
  } }
  // Run each fault in isolation. A refresh still in flight at its deadline
  // must not cause another control to be skipped by the session guard.
  const runs = []
  for (const pattern of [/ROOM-(INV-02|DECLINE|NO-JOIN)/, /ROOM-MSG-01/, /ROOM-MOD-01/, /ROOM-META-01/]) {
    runs.push(await execute(cfg, rooms.flatMap(s => s.ids), rooms, pattern))
  }
  const result = { errors: runs.flatMap(r => r.errors), results: runs.flatMap(r => r.results) }
  assert.deepEqual([...called].sort(), ['messageSendText','roomAdd','roomDel','topic'])
  assert.deepEqual(result.errors, [])
  assert.equal(result.results.filter(r => r.status === 'FAIL').length, 4)
  assert.deepEqual(result.results.filter(r => r.status === 'NOT_RUN').map(r => r.id), ['ROOM-DECLINE','ROOM-NO-JOIN'])
})

test('all 20 room checks run on disposable mock fixtures', async () => {
  const r = await execute(mock, rooms.flatMap(s => s.ids), rooms)
  assert.deepEqual(r.errors, [])
  assert.deepEqual(r.results.filter(c => c.status !== 'PASS'), [])
  assert.equal(r.results.length, 20)
})

test('silent quit is a cleanup failure even when creation passed', async () => {
  const r = await execute({ ...mock, timeout: 100, async createSession () {
    const s = await mock.createSession()
    s.bot.puppet.roomQuit = async () => {}
    return s
  } }, rooms.flatMap(s => s.ids), rooms, /^ROOM-LIFE-01$/)
  assert.equal(r.results[0]?.status, 'PASS')
  assert.equal(r.errors.length, 1)
})

test('peer evidence contradicting local absence prevents false passes', async () => {
  const r = await execute({ ...mock, timeout: 100, async createSession () {
    const s = await mock.createSession()
    const inside = s.peerInRoom!
    const received = s.invitationReceived!
    let delivered = false
    s.invitationReceived = (id, topic) => { delivered = received(id, topic); return delivered }
    s.peerInRoom = (id, who) => who === 'anna' || (delivered && who === 'dave') || inside(id, who)
    return s
  } }, rooms.flatMap(s => s.ids), rooms, /^ROOM-(MOD-01|DECLINE)$/)
  assert.deepEqual(r.results.map(x => x.status), ['FAIL','FAIL'])
})

test('late acceptance is reversed before disposal', { timeout: 6500 }, async () => {
  let quits = 0
  const scenario = rooms.find(r => r.ids.includes('ROOM-ACCEPT'))!
  const r = await execute({ ...mock, timeout: 700, negativeObservationMs: 10 }, scenario.ids, [{
    ids: scenario.ids,
    async run (t) {
      const p = t.session.bot.puppet
      const accept = p.roomInvitationAccept.bind(p)
      const quit = p.roomQuit.bind(p)
      p.roomInvitationAccept = async id => {
        await new Promise<void>(resolve => t.signal.addEventListener('abort', () => setTimeout(resolve, 455), { once: true }))
        await accept(id)
      }
      p.roomQuit = async id => { quits++; await quit(id) }
      await scenario.run(t)
    },
  }], /^ROOM-ACCEPT$/)
  assert.equal(r.results[0]?.status, 'FAIL')
  assert.equal(quits, 1)
  assert.deepEqual(r.errors, [])
})

test('a protected room returned by creation is never modified or quit', async () => {
  const calls: string[] = []
  const r = await execute({ ...mock, timeout: 100, async createSession () {
    const s = await mock.createSession()
    s.bot.puppet.roomCreate = async () => 'existing@chatroom'
    s.bot.puppet.roomDel = async () => { calls.push('remove') }
    s.bot.puppet.roomQuit = async () => { calls.push('quit') }
    return s
  } }, rooms.flatMap(s => s.ids), rooms, /^ROOM-MOD-01$/)
  assert.deepEqual(calls, [])
  assert.deepEqual(r.errors, [])
  assert.equal(r.results[0]?.status, 'FAIL')
})

test('announcement read succeeds without publishing and unrelated invitations do not qualify', async () => {
  const r = await execute({ ...mock, timeout: 100, negativeObservationMs: 10, async createSession () {
    const s = await mock.createSession()
    const room = await mock.findTestRoom!(s.bot)
    if (room) room.owner = () => undefined
    const p = s.bot.puppet
    const read = p.roomAnnounce.bind(p)
    Object.assign(p, { roomAnnounce: async (id: string, value?: string) => {
      if (value !== undefined) throw new Error('write forbidden')
      return read(id)
    } })
    s.invitedRoomId = () => undefined
    return s
  } }, rooms.flatMap(s => s.ids), [...rooms].reverse(), /^ROOM-(INV-03|NOTICE)$/)
  assert.deepEqual(r.results.map(x => x.status), ['PASS','FAIL'])
})

test('mention text alone cannot prove structured delivery', async () => {
  const r = await execute({ ...mock, timeout: 150, async createSession () {
    const s = await mock.createSession()
    s.structuredMention = () => false
    return s
  } }, rooms.flatMap(s => s.ids), rooms, /^ROOM-MENTION-IN$/)
  assert.equal(r.results[0]?.status, 'FAIL')
})

test('a rejected acceptance without membership does not block later checks', async () => {
  const r = await execute({ ...mock, timeout: 150, async createSession () {
    const s = await mock.createSession()
    s.bot.puppet.roomInvitationAccept = async () => { throw new GError('refused', { code: Code.PermissionDenied }) }
    return s
  } }, rooms.flatMap(s => s.ids), rooms, /^ROOM-(ACCEPT|NOTICE)$/)
  assert.deepEqual(r.results.map(x => x.status), ['FAIL','PASS'])
  assert.deepEqual(r.errors, [])
})

test('rejected announcement write fails publication alone', async () => {
  const r = await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    s.bot.puppet.roomAnnounce = async () => { throw new Error('refused') }
    return s
  } }, rooms.flatMap(s => s.ids), rooms, /^ROOM-ANNOUNCE$/)
  assert.equal(r.results[0]?.status, 'FAIL')
  assert.deepEqual(r.errors, [])
})

test('topic read avoids creation and membership writes require a witness', async () => {
  let writes = 0
  const r = await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    delete s.peerInRoom
    s.bot.puppet.roomCreate = async () => { writes++; throw new Error('denied') }
    return s
  } }, rooms.flatMap(s => s.ids), rooms, /^ROOM-(TOPIC|MOD-01|DECLINE)$/)
  assert.equal(writes, 0)
  assert.deepEqual(r.results.map(x => x.status), ['NOT_RUN','PASS','NOT_RUN'])
})

test('an invitation mapping can arrive after the event', async () => {
  let reads = 0
  const r = await execute({ ...mock, timeout: 200, negativeObservationMs: 10, async createSession () {
    const s = await mock.createSession()
    const map = s.invitedRoomId!
    s.invitedRoomId = id => ++reads === 1 ? undefined : map(id)
    return s
  } }, rooms.flatMap(s => s.ids), rooms, /^ROOM-INV-03$/)
  assert.equal(r.results[0]?.status, 'PASS')
})

test('mention evidence may lag behind the message event', async () => {
  let reads = 0
  const r = await execute({ ...mock, timeout: 250, async createSession () {
    const s = await mock.createSession()
    const check = s.structuredMention!
    s.structuredMention = (id, who) => ++reads > 1 && check(id, who)
    return s
  } }, rooms.flatMap(s => s.ids), rooms, /^ROOM-MENTION-IN$/)
  assert.equal(r.results[0]?.status, 'PASS')
})

test('creation cannot pass when an invitee is absent in the peer view', async () => {
  const r = await execute({ ...mock, timeout: 200, async createSession () {
    const s = await mock.createSession()
    const member = s.peerInRoom!
    s.peerInRoom = (room, who) => who !== 'anna' && member(room, who)
    return s
  } }, rooms.flatMap(s => s.ids), rooms, /^ROOM-LIFE-01$/)
  assert.equal(r.results[0]?.status, 'FAIL')
})

test('missing observers prevent creation and missing invitation mapping leaves later reads runnable', async () => {
  let creations = 0
  const r = await execute({ ...mock, timeout: 160, negativeObservationMs: 10, async createSession () {
    const s = await mock.createSession()
    delete s.peerAnnouncement
    delete s.invitationReceived
    s.invitedRoomId = () => undefined
    s.bot.puppet.roomCreate = async () => { creations++; throw new Error('unwanted creation') }
    return s
  } }, rooms.flatMap(s => s.ids), rooms, /^ROOM-(DECLINE|INV-03|TOPIC|ANNOUNCE)$/)
  assert.equal(creations, 0)
  assert.deepEqual(r.results.map(x => x.status), ['NOT_RUN','FAIL','PASS','NOT_RUN'])
})

test('early exit before quit still cleans up and moderation must retain the bot', async () => {
  let quits = 0
  const cfg = { ...mock, timeout: 500, async createSession () {
    const s = await mock.createSession()
    const quit = s.bot.puppet.roomQuit.bind(s.bot.puppet)
    const member = s.peerInRoom!
    s.peerInRoom = (id, who) => who !== s.bot.currentUser.id && member(id, who)
    s.bot.puppet.roomQuit = async id => { quits++; await quit(id) }
    return s
  } }
  for (const [pattern, status] of [[/^ROOM-MOD-01$/, 'FAIL'], [/^ROOM-QUIT-PEER$/, 'NOT_RUN']] as const) {
    const r = await execute(cfg, rooms.flatMap(s => s.ids), rooms, pattern)
    assert.equal(r.results[0]?.status, status)
    assert.equal(r.errors.length, 1, 'missing presence leaves cleanup uncertain')
  }
  assert.equal(quits, 2)
})

test('a bot-only topic update cannot prove a participant saw the rename', async () => {
  const r = await execute({ ...mock, timeout: 300, async createSession () {
    const s = await mock.createSession()
    const p = s.bot.puppet
    const read = p.roomTopic.bind(p)
    const local = new Map<string, string>()
    const payload = p.roomPayload.bind(p)
    p.roomPayload = async id => {
      const room = await payload(id)
      return { ...room, topic: local.get(id) ?? room.topic }
    }
    Object.assign(p, { roomTopic: async (id: string, value?: string) => {
      if (value !== undefined) local.set(id, value)
      return local.get(id) ?? read(id)
    } })
    return s
  } }, rooms.flatMap(s => s.ids), rooms, /^ROOM-META-01$/)
  assert.equal(r.results[0]?.status, 'FAIL')
})

test('an unrelated second group is never quit or used to invite a participant', async () => {
  let creates = 0
  const writes: string[] = []
  const cfg = { ...mock, timeout: 200, async createSession () {
    const s = await mock.createSession()
    const w = s.world!
    w.ensureRoom({ id: 'other@chatroom', topic: 'Other', ownerId: w.botUser.id, memberIdList: [w.botUser.id, w.responder.id] })
    s.bot.puppet.roomCreate = async () => { creates++; return 'other@chatroom' }
    s.bot.puppet.roomQuit = async () => { writes.push('quit') }
    return s
  }, async inviteToRoom () { writes.push('invite') } }
  for (const cases of [pilots, rooms]) {
    creates = 0
    const r = await execute(cfg, cases.flatMap(s => s.ids), cases, /^ROOM-(LIFE-01|INV-01)$/)
    assert.equal(creates, 1)
    assert.ok(r.errors.some(error => error.includes("cleanup failed")))
    assert.deepEqual(writes, [])
  }
})

test('room cards, late text and missing acceptance witnesses cannot qualify', async () => {
  let prompts = 0
  let sends = 0
  const release = Promise.withResolvers<void>()
  const r = await execute({ ...mock, timeout: 150, negativeObservationMs: 10, async createSession () {
    const s = await mock.createSession()
    delete s.peerInRoom
    const p = s.bot.puppet
    p.messageSendText = async (id, text) => { await p.messageSendUrl(id, { title: text, url: 'https://example.org' }) }
    const act = s.act.bind(s)
    s.act = async options => {
      prompts++
      await release.promise
      const responder = s.world!.responder
      const say = responder.say.bind(responder)
      responder.say = (...args) => { sends++; return say(...args) }
      return act(options)
    }
    return s
  } }, rooms.flatMap(s => s.ids), rooms, /^ROOM-(TEXT-OUT|TEXT-IN|ACCEPT)$/)
  assert.deepEqual(r.results.map(x => x.status), ['FAIL','FAIL','NOT_RUN'])
  assert.equal(prompts, 1)
  release.resolve()
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(sends, 0)
})

test('both room creators tolerate propagation and report unverifiable cleanup', async () => {
  for (const pattern of [/^ROOM-INV-01$/, /^ROOM-LIFE-01$/]) {
    for (const missing of [false, true]) {
      let quits = 0
      const cases = [...pilots, ...rooms]
      const result = await execute({ ...mock, timeout: 250, async createSession () {
        const s = await mock.createSession()
        const topic = s.peerTopic!
        let reads = 0
        s.peerTopic = id => missing || !reads++ ? undefined : topic(id)
        const p = s.bot.puppet
        const quit = p.roomQuit.bind(p)
        p.roomQuit = async id => { quits++; await quit(id) }
        return s
      } }, cases.flatMap(c => c.ids), cases, pattern)
      assert.equal(quits, missing ? 0 : 1)
      assert.equal(result.errors.filter(e => e.includes('cleanup')).length, missing ? 1 : 0)
      if (!missing) assert.equal(result.results[0]?.status, 'PASS')
    }
  }
})

test('a silent pilot quit leaves receipt intact and reports cleanup failure', async () => {
  const r = await execute({ ...mock, timeout: 250, async createSession () {
    const s = await mock.createSession()
    s.bot.puppet.roomQuit = async () => {}
    return s
  } }, pilots.flatMap(c => c.ids), pilots, /^ROOM-INV-01$/)
  assert.equal(r.results[0]?.status, 'PASS')
  assert.equal(r.errors.length, 1)
})

test('invitation prompt rejection cannot leak an unhandled waiter', async () => {
  const r = await execute({ ...mock, timeout: 150, async createSession () {
    const s = await mock.createSession()
    s.act = async () => { throw new Error('prompt unavailable') }
    return s
  } }, rooms.flatMap(c => c.ids), rooms, /^ROOM-INV-03$/)
  assert.equal(r.results[0]?.status, 'FAIL')
  await new Promise(resolve => setTimeout(resolve, 10))
})

test('the invitation pilot never creates a room without a departure witness', async () => {
  let writes = 0
  const r = await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    delete s.peerInRoom
    s.bot.puppet.roomCreate = async () => { writes++; throw new Error('unexpected create') }
    return s
  } }, pilots.flatMap(c => c.ids), pilots, /^ROOM-INV-01$/)
  assert.equal(writes, 0)
  assert.equal(r.results[0]?.status, 'NOT_RUN')
})

test('matching text on a second message cannot supply the first mention', async () => {
  const r = await execute({ ...mock, timeout: 300, async createSession () {
    const s = await mock.createSession()
    let first: string | undefined
    s.bot.addEventListener('message', ({ detail: m }) => {
      first ??= m.id
      m.mentionSelf = async () => {
        if (m.id !== first) return true
        await new Promise(resolve => setTimeout(resolve, 30))
        return false
      }
    })
    s.structuredMention = id => id === first
    const act = s.act.bind(s)
    s.act = opts => act({ ...opts, mock: async w => { await opts.mock?.(w); await opts.mock?.(w) } })
    return s
  } }, rooms.flatMap(c => c.ids), rooms, /^ROOM-MENTION-IN$/)
  assert.equal(r.results[0]?.status, 'FAIL')
})

test('a stalled quit is never overlapped by a cleanup quit', async () => {
  let calls = 0
  const r = await execute({ ...mock, timeout: 120, negativeObservationMs: 10, async createSession () {
    const s = await mock.createSession()
    s.bot.puppet.roomQuit = async () => { calls++; return new Promise<never>(() => {}) }
    return s
  } }, rooms.flatMap(c => c.ids), rooms, /^ROOM-QUIT$/)
  assert.equal(calls, 1)
  assert.equal(r.errors.length, 1)
})

test('receipt-only selection without a witness creates no room or invitation', async () => {
  let writes = 0
  const r = await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    delete s.invitationReceived
    s.bot.puppet.roomCreate = async () => { writes++; throw new Error('unexpected creation') }
    return s
  }, async inviteToRoom () { writes++ } }, pilots.flatMap(c => c.ids), pilots, /^ROOM-INV-01$/)
  assert.equal(writes, 0)
  assert.equal(r.results[0]?.status, 'NOT_RUN')
})

test('delayed participant visibility permits moderation and quit', async () => {
  const r = await execute({ ...mock, timeout: 350, async createSession () {
    const s = await mock.createSession()
    const member = s.peerInRoom!
    let first = true
    s.peerInRoom = (id, who) => {
      if (first) { first = false; return false }
      return member(id, who)
    }
    return s
  } }, rooms.flatMap(c => c.ids), rooms, /^ROOM-(MOD-01|QUIT)$/)
  assert.deepEqual(r.results.map(row => row.status), ['PASS','PASS'])
})

test('a creation resolving after disposal cannot start peer checks or cleanup', async () => {
  const pending = Promise.withResolvers<string>()
  let calls = 0
  const r = await execute({ ...mock, timeout: 100, negativeObservationMs: 10, async createSession () {
    const s = await mock.createSession()
    const create = s.bot.puppet.roomCreate.bind(s.bot.puppet)
    s.bot.puppet.roomCreate = async (...args) => { await pending.promise; return create(...args) }
    s.peerTopic = () => { calls++; return undefined }
    s.bot.puppet.roomQuit = async () => { calls++ }
    return s
  } }, rooms.flatMap(c => c.ids), rooms, /^ROOM-LIFE-01$/)
  pending.resolve('released')
  await new Promise(resolve => setTimeout(resolve, 40))
  assert.equal(calls, 0)
  assert.ok(r.errors.length)
})

test('an adapter ignoring its mention waiter cannot leak a rejection', async () => {
  const r = await execute({ ...mock, timeout: 250, async createSession () {
    const s = await mock.createSession()
    s.bot.addEventListener('message', ({ detail: m }) => {
      m.mentionSelf = async () => { throw new Error('mention unavailable') }
    })
    s.act = async opts => {
      await opts.mock?.(s.world!)
      await new Promise(resolve => setTimeout(resolve, 40))
      throw new Error('prompt failed')
    }
    return s
  } }, rooms.flatMap(c => c.ids), rooms, /^ROOM-MENTION-IN$/)
  assert.equal(r.results[0]?.status, 'FAIL')
})

test('draining an earlier read does not consume the room departure budget', async () => {
  let quits = 0
  const scenario = rooms.find(c => c.ids.includes('ROOM-LIFE-01'))!
  const r = await execute({ ...mock, timeout: 600 }, scenario.ids, [{
    ids: scenario.ids,
    async run (t) {
      const p = t.session.bot.puppet
      const quit = p.roomQuit.bind(p)
      p.roomQuit = async id => { quits++; await quit(id) }
      await scenario.run(t)
      t.defer?.(() => new Promise<void>(() => {}))
    },
  }])
  assert.equal(quits, 1)
  assert.equal(r.errors.length, 1, "only the stalled drain fails")
})

test('a delayed invitation quit cannot read membership after disposal', async () => {
  let reads = 0
  let quits = 0
  const release = Promise.withResolvers<void>()
  const r = await execute({ ...mock, timeout: 220, async createSession () {
    const s = await mock.createSession()
    const member = s.peerInRoom!
    s.peerInRoom = (id, who) => { reads++; return member(id, who) }
    s.bot.puppet.roomQuit = async () => { quits++; await release.promise }
    return s
  } }, rooms.flatMap(c => c.ids), rooms, /^ROOM-ACCEPT$/)
  const before = reads
  release.resolve()
  await new Promise(resolve => setTimeout(resolve, 30))
  assert.equal(quits, 1)
  assert.equal(r.errors.length, 1)
  assert.equal(reads, before)
})

test('initial absence cannot prove departure from a disposable room', async () => {
  for (const cases of [pilots, rooms]) {
    for (const silent of [true, false]) {
      const answers = new Map<string, boolean[]>()
      let beforeQuit: boolean[] | undefined
      const r = await execute({ ...mock, timeout: 350, async createSession () {
        const s = await mock.createSession()
        const member = s.peerInRoom!
        s.peerInRoom = (id, who) => {
          if (who !== s.bot.currentUser.id) return member(id, who)
          const reads = answers.get(id) ?? []
          const answer = reads.length > 0 && member(id, who)
          reads.push(answer)
          answers.set(id, reads)
          return answer
        }
        const quit = s.bot.puppet.roomQuit.bind(s.bot.puppet)
        s.bot.puppet.roomQuit = async id => {
          beforeQuit ??= [...(answers.get(id) ?? [])]
          if (!silent) await quit(id)
        }
        return s
      } }, cases.flatMap(c => c.ids), cases, /^ROOM-(INV-01|ANNOUNCE)$/)
      assert.equal(r.results[0]?.status, 'PASS')
      assert.equal(beforeQuit?.[0], false)
      assert.equal(beforeQuit?.at(-1), true)
      assert.equal(r.errors.length, silent ? 1 : 0)
    }
  }
})

test('a transient member without a join event fails only decline', async () => {
  const r = await execute({ ...mock, timeout: 400, negativeObservationMs: 200, async createSession () {
    const s = await mock.createSession()
    const member = s.peerInRoom!
    const delivered = s.invitationReceived!
    let start = 0
    s.invitationReceived = (id, topic) => {
      if (!delivered(id, topic)) return false
      start = Date.now()
      return true
    }
    s.peerInRoom = (id, who) => who === 'dave' ? Date.now() - start >= 20 && Date.now() - start < 180 : member(id, who)
    return s
  } }, rooms.flatMap(c => c.ids), rooms, /^ROOM-(DECLINE|NO-JOIN)$/)
  assert.deepEqual(r.results.map(row => row.status), ['FAIL','PASS'])
})

test('invitation receipt alone never reads the negative observation window', async () => {
  const scenario = rooms.find(c => c.ids.includes('ROOM-INV-02'))!
  const r = await execute(mock, scenario.ids, [{
    ids: scenario.ids,
    async run (t) {
      Object.defineProperty(t, 'window', { get () { throw new Error('unselected observation') } })
      await scenario.run(t)
    },
  }], /^ROOM-INV-02$/)
  assert.equal(r.results[0]?.status, 'PASS')
  assert.deepEqual(r.errors, [])
})

test('a lost room creation response stops later writes while a refusal does not', async () => {
  for (const lost of [true, false]) {
    let calls = 0
    const r = await execute({ ...mock, timeout: 500, async createSession () {
      const s = await mock.createSession()
      const p = s.bot.puppet
      const create = p.roomCreate.bind(p)
      p.roomCreate = async (...args) => {
        if (++calls > 1) return create(...args)
        if (!lost) throw new GError('denied', { code: Code.PermissionDenied })
        await create(...args)
        throw new GError('response lost', { code: Code.DeadlineExceeded })
      }
      return s
    } }, rooms.flatMap(c => c.ids), rooms, /^ROOM-(LIFE-01|ANNOUNCE)$/)
    assert.equal(calls, lost ? 1 : 2)
    assert.equal(r.errors.length, lost ? 1 : 0)
    assert.deepEqual(r.results.map(row => row.status), ['FAIL', lost ? 'NOT_RUN' : 'PASS'])
  }
})

test('a lost invitation response with hidden membership stops later room writes', async () => {
  let joined = false
  let sessions = 0
  const r = await execute({ ...mock, timeout: 300, async createSession () {
    sessions++
    const s = await mock.createSession()
    const p = s.bot.puppet
    const accept = p.roomInvitationAccept.bind(p)
    const inside = s.peerInRoom!
    s.peerInRoom = (id, who) => who !== s.bot.currentUser.id && inside(id, who)
    p.roomInvitationAccept = async id => {
      await accept(id)
      joined = inside(s.world!.initiatorRoom.id, s.bot.currentUser.id)
      throw new GError('lost acknowledgement', { code: Code.DeadlineExceeded })
    }
    return s
  } }, rooms.flatMap(c => c.ids), rooms, /^ROOM-(ACCEPT|ANNOUNCE)$/)
  assert.equal(joined, true)
  assert.equal(sessions, 1)
  assert.deepEqual(r.results.map(row => row.status), ['FAIL','NOT_RUN'])
  assert.equal(r.errors.length, 1)
})

for (const view of ['visible', 'hidden', 'missing witness']) {
  test(`an extra member fails creation (${view})`, async () => {
    let quits = 0
    const r = await execute({ ...mock, timeout: 400, async createSession () {
      const s = await mock.createSession()
      const p = s.bot.puppet
      const create = p.roomCreate.bind(p)
      const list = p.roomMemberList.bind(p)
      const dave = s.world!.decliner.id
      if (view === 'missing witness') s.initialRoomMembers = () => undefined
      if (view === 'hidden') p.roomMemberList = async id => (await list(id)).filter(who => who !== dave)
      const quit = p.roomQuit.bind(p)
      p.roomCreate = (ids, topic) => create([...ids, s.world!.decliner.id], topic)
      p.roomQuit = async id => { quits++; await quit(id) }
      return s
    } }, rooms.flatMap(c => c.ids), rooms, /^ROOM-LIFE-01$/)
    assert.equal(quits, 1)
    assert.deepEqual(r.errors, [])
    assert.equal(r.results[0]?.status, 'FAIL')
  })
}

test('a participant-visible rename with stale bot reads fails only persistence', async () => {
  const r = await execute({ ...mock, timeout: 300, async createSession () {
    const s = await mock.createSession()
    const p = s.bot.puppet
    const payload = p.roomPayload.bind(p)
    p.roomPayload = async id => {
      const room = await payload(id)
      return room.topic.startsWith('updated-') ? { ...room, topic: 'stale' } : room
    }
    return s
  } }, rooms.flatMap(s => s.ids), rooms, /^ROOM-(META-01|TOPIC-EVENT)$/)
  assert.deepEqual(r.results.map(row => row.status), ['FAIL', 'PASS'])
})

// Intercept creation on this bot only. Room's static methods are shared.
function onCreatedRoom (bot: import('wechaty').Wechaty, inspect: (room: import('wechaty').Room) => void) {
  const Room = bot.Room
  const create: typeof Room.create = async (...args) => {
    const room = await Room.create(...args)
    inspect(room)
    return room
  }
  Object.defineProperty(bot, 'Room', {
    value: new Proxy(Room, { get: (target, key) => key === 'create' ? create : Reflect.get(target, key) }),
  })
}

test('bot topic read-back can start while the participant view is pending', async () => {
  const r = await execute({ ...mock, timeout: 400, async createSession () {
    const s = await mock.createSession()
    const topic = s.peerTopic!
    let read = false
    onCreatedRoom(s.bot, room => {
      const original = room.topic.bind(room)
      Object.assign(room, { topic: async (value?: string) => {
        if (value !== undefined) return original(value)
        read = true
        return original()
      } })
    })
    s.peerTopic = id => {
      const value = topic(id)
      return value?.startsWith('updated-') && !read ? undefined : value
    }
    return s
  } }, rooms.flatMap(s => s.ids), rooms, /^ROOM-META-01$/)
  assert.equal(r.results[0]?.status, 'PASS')
})

test('a peer-visible announcement cannot mask a stale bot getter', async () => {
  const r = await execute({ ...mock, timeout: 300, async createSession () {
    const s = await mock.createSession()
    const p = s.bot.puppet
    const announce = p.roomAnnounce.bind(p)
    Object.assign(p, { roomAnnounce: async (id: string, value?: string) =>
      value === undefined ? 'stale' : announce(id, value) })
    return s
  } }, rooms.flatMap(c => c.ids), rooms, /^ROOM-ANNOUNCE$/)
  assert.equal(r.results[0]?.status, 'FAIL')
})

test('a late rename read cannot start another read after disposal', async () => {
  for (const stall of ['sync', 'getter']) {
    const release = Promise.withResolvers<void>()
    const reads: string[] = []
    const r = await execute({ ...mock, timeout: 300, async createSession () {
      const s = await mock.createSession()
      const peer = s.peerTopic!
      let next = ''
      onCreatedRoom(s.bot, room => {
        const sync = room.sync.bind(room)
        room.sync = async () => {
          if (!next || reads.length) return sync()
          reads.push('sync')
          if (stall === 'sync') await release.promise
        }
        Object.assign(room, { topic: async (value?: string) => {
          if (value !== undefined) { next = value; return }
          reads.push('getter')
          if (stall === 'getter') await release.promise
          return next
        } })
      })
      s.peerTopic = id => {
        if (!next) return peer(id)
        reads.push('peer')
        return next
      }
      return s
    } }, rooms.flatMap(c => c.ids), rooms, /^ROOM-META-01$/)
    release.resolve()
    await new Promise(resolve => setTimeout(resolve, 10))
    assert.equal(r.results[0]?.status, 'FAIL')
    assert.deepEqual(reads, stall === 'sync' ? ['sync'] : ['sync', 'getter'])
  }
})

test('acceptance and cleanup require a distinct room when a fixture is configured', async () => {
  for (const fixture of ['protected', 'missing', 'distinct']) {
    const calls: string[] = []
    let id = ''
    const r = await execute({ ...mock, timeout: 400,
      async findTestRoom (bot) {
        if (fixture === 'distinct') return mock.findTestRoom!(bot)
        if (fixture === 'missing') return
        const room = await bot.Room.find({ id })
        assert.equal(room?.id, id)
        return room
      },
      async createSession () {
        const s = await mock.createSession()
        id = s.world!.initiatorRoom.id
        const p = s.bot.puppet
        const accept = p.roomInvitationAccept.bind(p)
        const quit = p.roomQuit.bind(p)
        p.roomInvitationAccept = async invitation => { calls.push('accept'); await accept(invitation) }
        p.roomQuit = async room => { calls.push('quit'); await quit(room) }
        return s
      },
    }, rooms.flatMap(c => c.ids), rooms, /^ROOM-(INV-03|ACCEPT)$/)
    assert.deepEqual(calls, fixture === 'distinct' ? ['accept', 'quit'] : [])
    assert.deepEqual(r.results.map(row => row.status), ['PASS', fixture === 'distinct' ? 'PASS' : 'NOT_RUN'])
    assert.deepEqual(r.errors, [])
  }
})

test('a late moderation check cannot trigger another read after disposal', async () => {
  const release = Promise.withResolvers<void>()
  let reads = 0
  const r = await execute({ ...mock, timeout: 300, async createSession () {
    const s = await mock.createSession()
    onCreatedRoom(s.bot, room => {
      const has = room.has.bind(room)
      room.has = async contact => {
        if (reads) { reads++; return true }
        if (await has(contact)) return true
        reads++
        await release.promise
        return false
      }
    })
    return s
  } }, rooms.flatMap(c => c.ids), rooms, /^ROOM-MOD-01$/)
  release.resolve()
  await new Promise(resolve => setTimeout(resolve, 30))
  assert.equal(r.results[0]?.status, 'FAIL')
  assert.equal(reads, 1)
})

test('an existing member cannot prove a new join', async () => {
  let quits = 0
  let invites = 0
  const r = await execute({ ...mock, timeout: 400, async createSession () {
    const s = await mock.createSession()
    const p = s.bot.puppet
    const create = p.roomCreate.bind(p)
    const quit = p.roomQuit.bind(p)
    p.roomCreate = (ids, topic) => create([...ids, s.world!.accepter.id], topic)
    p.roomQuit = async id => { quits++; await quit(id) }
    return s
  }, async inviteToRoom () { invites++ } }, pilots.flatMap(c => c.ids), pilots, /^ROOM-(JOIN|MEMBER)-01$/)
  assert.deepEqual(r.results.map(row => row.status), ['NOT_RUN', 'NOT_RUN'])
  assert.equal(invites, 0)
  assert.equal(quits, 1)
  assert.deepEqual(r.errors, [])
})

test('late decline membership cannot trigger another peer read after disposal', async () => {
  const release = Promise.withResolvers<void>()
  let held = false
  let reads = 0
  const r = await execute({ ...mock, timeout: 200, negativeObservationMs: 20, async createSession () {
    const s = await mock.createSession()
    const member = s.peerInRoom!
    s.peerInRoom = (id, who) => { reads++; return member(id, who) }
    return s
  }, async inviteToRoom (room, peer) {
    await mock.inviteToRoom!(room, peer)
    room.has = async () => { held = true; await release.promise; return false }
  } }, rooms.flatMap(c => c.ids), rooms, /^ROOM-DECLINE$/)
  const before = reads
  release.resolve()
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(held, true)
  assert.equal(r.results[0]?.status, 'FAIL')
  assert.equal(reads, before)
})

test('a late topic refresh cannot start a getter after disposal', async () => {
  const release = Promise.withResolvers<void>()
  let refreshes = 0
  let getters = 0
  const r = await execute({ ...mock, timeout: 200, negativeObservationMs: 10, async findTestRoom (bot) {
    const room = await mock.findTestRoom!(bot)
    if (!room) return
    room.sync = async () => { refreshes++; await release.promise }
    Object.assign(room, { topic: async () => { getters++; return '' } })
    return room
  } }, rooms.flatMap(c => c.ids), rooms, /^ROOM-TOPIC$/)
  release.resolve()
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.equal(r.results[0]?.status, 'FAIL')
  assert.equal(refreshes, 1)
  assert.equal(getters, 0)
})

test('two lagging membership views cannot credit a silent invitation', async () => {
  let invites = 0
  let quits = 0
  let botLag = false
  let peerLag = false
  const r = await execute({ ...mock, timeout: 500, async createSession () {
    const s = await mock.createSession()
    const p = s.bot.puppet
    const anna = s.world!.accepter.id
    const create = p.roomCreate.bind(p)
    const list = p.roomMemberList.bind(p)
    const peer = s.peerInRoom!
    const quit = p.roomQuit.bind(p)
    p.roomCreate = (ids, topic) => create([...ids, anna], topic)
    // Release existing membership only when the silent invitation is attempted.
    p.roomMemberList = async id => {
      const ids = await list(id)
      if (invites || !ids.includes(anna)) return ids
      botLag = true
      return ids.filter(who => who !== anna)
    }
    s.peerInRoom = (id, who) => {
      if (invites || who !== anna) return peer(id, who)
      peerLag = peer(id, who)
      return false
    }
    p.roomQuit = async id => { quits++; await quit(id) }
    return s
  }, async inviteToRoom () { invites++ } }, pilots.flatMap(c => c.ids), pilots, /^ROOM-(JOIN|MEMBER)-01$/)
  assert.ok(botLag && peerLag)
  assert.deepEqual(r.results.map(row => row.status), ['NOT_RUN', 'NOT_RUN'])
  assert.equal(invites, 0)
  assert.equal(quits, 1)
  assert.deepEqual(r.errors, [])
})

test('an unavailable room baseline never authorizes an invitation', async () => {
  for (const configured of [true, false]) {
    let creates = 0
    let quits = 0
    let invites = 0
    const r = await execute({ ...mock, timeout: 500, async createSession () {
      const s = await mock.createSession()
      if (configured) s.initialRoomMembers = () => undefined
      else delete s.initialRoomMembers
      const p = s.bot.puppet
      const create = p.roomCreate.bind(p)
      const quit = p.roomQuit.bind(p)
      p.roomCreate = (ids, topic) => { creates++; return create(ids, topic) }
      p.roomQuit = async id => { quits++; await quit(id) }
      return s
    }, async inviteToRoom () { invites++ } }, pilots.flatMap(c => c.ids), pilots, /^ROOM-(JOIN|MEMBER)-01$/)
    assert.deepEqual(r.results.map(row => row.status), ['NOT_RUN', 'NOT_RUN'])
    assert.deepEqual([creates, invites, quits], configured ? [1, 0, 1] : [0, 0, 0])
    assert.deepEqual(r.errors, [])
  }
})

test('declining invitee also requires a known roster without the invitee', async () => {
  for (const fault of ['unknown', 'lagging']) {
    let invites = 0
    let quits = 0
    const r = await execute({ ...mock, timeout: 350, async createSession () {
      const s = await mock.createSession()
      const p = s.bot.puppet
      const quit = p.roomQuit.bind(p)
      p.roomQuit = async id => { quits++; await quit(id) }
      if (fault === 'unknown') s.initialRoomMembers = () => undefined
      else {
        const dave = s.world!.decliner.id
        const create = p.roomCreate.bind(p)
        const list = p.roomMemberList.bind(p)
        const peer = s.peerInRoom!
        p.roomCreate = (ids, topic) => create([...ids, dave], topic)
        p.roomMemberList = async id => (await list(id)).filter(who => who !== dave)
        s.peerInRoom = (id, who) => who !== dave && peer(id, who)
      }
      return s
    }, async inviteToRoom () { invites++ } }, rooms.flatMap(c => c.ids), rooms, /^ROOM-(INV-02|DECLINE|NO-JOIN)$/)
    assert.equal(invites, 0)
    assert.equal(quits, 1)
    assert.deepEqual(r.results.map(row => row.status), ['NOT_RUN', 'NOT_RUN', 'NOT_RUN'])
    assert.deepEqual(r.errors, [])
  }
})

test('a stale invitation cannot revoke existing bot membership', { timeout: 10000 }, async () => {
  let accepts = 0
  let quits = 0
  const r = await execute({ ...mock, timeout: 500, async createSession () {
    const s = await mock.createSession()
    const w = s.world!
    const room = w.initiatorRoom.id
    const bot = s.bot.currentUser.id
    w.mocker.roomPayload(room).memberIdList.push(bot)
    const member = s.peerInRoom!
    s.peerInRoom = (id, who) =>
      id === room && who === bot && !accepts ? false : member(id, who)
    const p = s.bot.puppet
    p.roomInvitationAccept = async () => { accepts++ }
    const quit = p.roomQuit.bind(p)
    p.roomQuit = async id => { quits++; await quit(id) }
    return s
  } }, rooms.flatMap(c => c.ids), rooms, /^ROOM-(INV-03|ACCEPT)$/)
  assert.deepEqual([accepts, quits], [0, 0])
  assert.deepEqual(r.results.map(row => row.status), ['PASS', 'NOT_RUN'])
})

test('an unknown incoming roster preserves receipt and blocks acceptance', async () => {
  const writes: string[] = []
  const r = await execute({ ...mock, timeout: 500, async createSession () {
    const s = await mock.createSession()
    s.initialRoomMembers = () => undefined
    s.bot.puppet.roomInvitationAccept = async () => { writes.push('accept') }
    s.bot.puppet.roomQuit = async () => { writes.push('quit') }
    return s
  } }, rooms.flatMap(c => c.ids), rooms, /^ROOM-(INV-03|ACCEPT)$/)
  assert.deepEqual(writes, [])
  assert.deepEqual(r.results.map(row => row.status), ['PASS', 'NOT_RUN'])
  assert.deepEqual(r.errors, [])
})

test('a missing creation witness blocks scoring and still cleans up any created room', async () => {
  for (const configured of [false, true]) {
    let quits = 0
    const r = await execute({ ...mock, async createSession () {
      const s = await mock.createSession()
      if (configured) s.initialRoomMembers = () => undefined
      else delete s.initialRoomMembers
      const p = s.bot.puppet
      const quit = p.roomQuit.bind(p)
      p.roomQuit = async id => { quits++; await quit(id) }
      return s
    } }, rooms.flatMap(c => c.ids), rooms, /^ROOM-LIFE-01$/)
    assert.equal(quits, configured ? 1 : 0)
    assert.deepEqual(r.errors, [])
    assert.equal(r.results[0]?.status, 'NOT_RUN')
  }
})

test('room enumeration requires every fixture participant, including Anna', async () => {
  for (const fault of ['none', 'omitted', 'unknown', 'additional', 'no hook', 'duplicate', 'empty']) {
    const r = await execute({ ...mock, async createSession () {
      const s = await mock.createSession()
      const p = s.bot.puppet
      const list = p.roomMemberList.bind(p)
      if (fault === 'empty') s.initialRoomMembers = () => []
      if (fault === 'duplicate') p.roomMemberList = async id => [...await list(id), s.bot.currentUser.id]
      if (fault === 'no hook') delete s.initialRoomMembers
      if (fault === 'additional') p.roomMemberList = async id => [...await list(id), s.world!.decliner.id]
      if (fault === 'omitted') p.roomMemberList = async id => (await list(id)).filter(who => who !== s.world!.accepter.id)
      if (fault === 'unknown') s.initialRoomMembers = () => undefined
      return s
    } }, rooms.flatMap(c => c.ids), rooms, /^ROOM-LIST$/)
    assert.equal(r.results[0]?.status, ['unknown', 'empty'].includes(fault) ? 'NOT_RUN' : ['omitted', 'duplicate'].includes(fault) ? 'FAIL' : 'PASS')
  }
})

test('an empty room notice is observable and differs from an unavailable witness', async () => {
  for (const value of ['', 'stale', undefined]) {
    const r = await execute({ ...mock, async createSession () {
      const s = await mock.createSession()
      s.peerAnnouncement = () => value === undefined ? undefined : ''
      Object.assign(s.bot.puppet, { roomAnnounce: async () => value })
      return s
    } }, rooms.flatMap(c => c.ids), rooms, /^ROOM-NOTICE$/)
    assert.equal(r.results[0]?.status, value === undefined ? 'NOT_RUN' : value === '' ? 'PASS' : 'FAIL')
  }
})

test('inbound room prompts drain independently of missing receipts', async () => {
  for (const id of ['ROOM-TEXT-IN', 'ROOM-MENTION-IN', 'ROOM-INV-03']) {
    for (const mode of ['done', 'late', 'stalled']) {
      let finished = false
      const r = await execute({ ...mock, timeout: 250, async createSession () {
        const s = await mock.createSession()
        s.act = async options => {
          const prompt = async () => {
            if (mode === 'stalled') return new Promise<never>(() => {})
            if (mode === 'late') await new Promise(resolve => setTimeout(resolve, 350))
            finished = true
          }
          const [, result] = await Promise.all([prompt(), options.wait])
          return result
        }
        return s
      } }, [...rooms.flatMap(c => c.ids), 'NEXT'], [...rooms, {
        ids: ['NEXT'], async run (t) { t.record('NEXT', finished ? 'PASS' : 'FAIL') },
      }], new RegExp('^(' + id + '|NEXT)$'))
      assert.deepEqual(r.results.map(row => row.status), ['FAIL', mode === 'stalled' ? 'NOT_RUN' : 'PASS'], id + ' ' + mode)
      assert.equal(r.errors.length, mode === 'stalled' ? 1 : 0)
    }
  }
})

test('a successful invitation does not release an unrelated inviter lookup', async () => {
  for (const stalled of [false, true]) {
    let finished = false
    let signal: AbortSignal | undefined
    const r = await execute({ ...mock, timeout: 300, async createSession () {
      const s = await mock.createSession()
      const act = s.act.bind(s)
      s.act = options => {
        const detail = { inviter: async (admitted: AbortSignal) => {
          signal = admitted
          if (stalled) return new Promise<never>(() => {})
          await new Promise(resolve => setTimeout(resolve, 100))
          finished = true
          return { id: 'unrelated' }
        } }
        s.bot.dispatchEvent(new CustomEvent('room-invite', { detail }) as never)
        return act(options)
      }
      return s
    } }, [...rooms.flatMap(c => c.ids), 'NEXT'], [...rooms, {
      ids: ['NEXT'], async run (t) { t.record('NEXT', finished ? 'PASS' : 'FAIL') },
    }], /^(ROOM-INV-03|NEXT)$/)
    assert.equal(signal?.aborted, true)
    assert.deepEqual(r.results.map(row => row.status), ['PASS', stalled ? 'NOT_RUN' : 'PASS'])
    assert.equal(r.errors.length, stalled ? 1 : 0)
  }
})

test('mention recognition must drain independently of its prompt', async () => {
  for (const stalled of [false, true]) {
    let finished = false
    const r = await execute({ ...mock, timeout: 300, async createSession () {
      const s = await mock.createSession()
      s.bot.addEventListener('message', ({ detail }) => {
        detail.mentionSelf = async () => {
          if (stalled) return new Promise<never>(() => {})
          await new Promise(resolve => setTimeout(resolve, 420))
          finished = true
          return true
        }
      })
      return s
    } }, [...rooms.flatMap(c => c.ids), 'NEXT'], [...rooms, {
      ids: ['NEXT'], async run (t) { t.record('NEXT', finished ? 'PASS' : 'FAIL') },
    }], /^(ROOM-MENTION-IN|NEXT)$/)
    assert.deepEqual(r.results.map(row => row.status), ['FAIL', stalled ? 'NOT_RUN' : 'PASS'])
    assert.equal(r.errors.length, stalled ? 1 : 0)
  }
})

test('a filtered departure retains the setup, membership and write budgets', async () => {
  const delay = async () => { await new Promise(resolve => setTimeout(resolve, 200)) }
  const r = await execute({ ...mock, timeout: 300, negativeObservationMs: 1,
    async findResponder (bot) { await delay(); return mock.findResponder(bot) },
    async findAccepter (bot) { await delay(); return mock.findAccepter!(bot) },
    async findTestRoom (bot) { await delay(); return mock.findTestRoom!(bot) },
    async createSession () {
      const s = await mock.createSession()
      const p = s.bot.puppet
      const create = p.roomCreate.bind(p)
      p.roomCreate = async (...args) => { await delay(); return create(...args) }
      return s
    },
  }, rooms.flatMap(c => c.ids), rooms, /^ROOM-QUIT-PEER$/)
  assert.deepEqual(r.results.map(row => row.status), ['PASS'])
  assert.deepEqual(r.errors, [])
})

test('filtering invitation receipt preserves time for four successful stages', async () => {
  for (const filter of [/^ROOM-ACCEPT$/, /^ROOM-(INV-03|ACCEPT)$/]) {
    let quits = 0
    const delay = () => new Promise(resolve => setTimeout(resolve, 400))
    const r = await execute({ ...mock, timeout: 500, negativeObservationMs: 1, async createSession () {
      const s = await mock.createSession()
      const p = s.bot.puppet
      const act = s.act.bind(s)
      const accept = p.roomInvitationAccept.bind(p)
      const quit = p.roomQuit.bind(p)
      const inside = s.peerInRoom!
      const self = s.bot.currentUser.id
      let irisVisible = 0
      let selfVisible = 0
      s.act = async options => {
        await delay()
        irisVisible = Date.now() + 400
        return act(options)
      }
      p.roomInvitationAccept = async id => {
        await delay()
        await accept(id)
        selfVisible = Date.now() + 400
      }
      s.peerInRoom = (room, who) => Date.now() >= (who === self ? selfVisible : irisVisible) && inside(room, who)
      p.roomQuit = async id => { quits++; await quit(id) }
      return s
    } }, rooms.flatMap(c => c.ids), rooms, filter)
    assert.deepEqual(r.results.map(row => row.status), filter.test('ROOM-INV-03') ? ['PASS','PASS'] : ['PASS'])
    assert.deepEqual(r.errors, [])
    assert.equal(quits, 1)
  }
})

test('filtering the outbound invitation preserves all four setup lookups', async () => {
  const pilot = pilots.find(c => c.ids.includes('ROOM-INV-01'))!
  for (const filter of [/^(ROOM-INV-01|NEXT)$/, /^(ROOM-.*|NEXT)$/]) {
    let invitations = 0
    let quits = 0
    const delay = () => new Promise(resolve => setTimeout(resolve, 250))
    const r = await execute({ ...mock, timeout: 300, negativeObservationMs: 1,
      async findAccepter (bot) { await delay(); return mock.findAccepter!(bot) },
      async findResponder (bot) { await delay(); return mock.findResponder(bot) },
      async findInitiator (bot) { await delay(); return mock.findInitiator!(bot) },
      async findTestRoom (bot) { await delay(); return mock.findTestRoom!(bot) },
      async inviteToRoom (room, contact) { invitations++; await mock.inviteToRoom!(room, contact) },
      async createSession () {
        const s = await mock.createSession()
        const p = s.bot.puppet
        const quit = p.roomQuit.bind(p)
        p.roomQuit = async id => { quits++; await quit(id) }
        return s
      },
    }, [...pilot.ids, 'NEXT'], [pilot, { ids: ['NEXT'], async run (t) { t.record('NEXT', 'PASS') } }], filter)
    assert.equal(invitations, 1)
    assert.equal(quits, 1)
    assert.deepEqual(r.results.map(row => row.status), r.results.map(() => 'PASS'))
    assert.deepEqual(r.errors, [])
  }
})

test('participant evidence has its own deadline after mention recognition', async () => {
  const delay = () => new Promise(resolve => setTimeout(resolve, 400))
  const r = await execute({ ...mock, timeout: 500, negativeObservationMs: 1,
    async findTestRoom (bot) { await delay(); return mock.findTestRoom!(bot) },
    async findResponder (bot) { await delay(); return mock.findResponder(bot) },
    async createSession () {
      const s = await mock.createSession()
      const act = s.act.bind(s)
      const check = s.structuredMention!
      let visible = 0
      s.act = async opts => { await delay(); return act(opts) }
      s.structuredMention = (...args) => {
        visible ||= Date.now() + 400
        return Date.now() >= visible && check(...args)
      }
      return s
    },
  }, [...rooms.flatMap(c => c.ids), 'NEXT'], [...rooms, {
    ids: ['NEXT'], async run (t) { t.record('NEXT', 'PASS') },
  }], /^(ROOM-MENTION-IN|NEXT)$/)
  assert.deepEqual(r.results.map(row => row.status), ['PASS', 'PASS'])
  assert.deepEqual(r.errors, [])
})

test('a quit racing acceptance cannot certify transient absence', { timeout: 6000 }, async () => {
  const scenario = rooms.find(c => c.ids.includes('ROOM-ACCEPT'))!
  const firstQuit = Promise.withResolvers<void>()
  let quits = 0
  let present = false
  const r = await execute({ ...mock, timeout: 600, negativeObservationMs: 1 }, scenario.ids, [{
    ids: scenario.ids,
    async run (t) {
      const s = t.session
      const p = s.bot.puppet
      const self = s.bot.currentUser.id
      const id = s.world!.initiatorRoom.id
      const inside = s.peerInRoom!
      const accept = p.roomInvitationAccept.bind(p)
      s.peerInRoom = (room, who) => room === id && who === self ? present : inside(room, who)
      p.roomInvitationAccept = async invitation => {
        await accept(invitation)
        present = true
        await firstQuit.promise
        setTimeout(() => { present = true }, 50)
      }
      p.roomQuit = async room => {
        assert.equal(room, id)
        quits++
        present = false
        firstQuit.resolve()
      }
      await scenario.run(t)
    },
  }], /^ROOM-ACCEPT$/)
  assert.equal(r.results[0]?.status, 'FAIL')
  assert.equal(quits, 2)
  assert.equal(present, false)
  assert.deepEqual(r.errors, [])
})

test('moderation retains setup time before removal and independent observation', async () => {
  let removals = 0
  const delay = () => new Promise(resolve => setTimeout(resolve, 290))
  const r = await execute({ ...mock, timeout: 300, negativeObservationMs: 1,
    async findAccepter (bot) { await delay(); return mock.findAccepter!(bot) },
    async findResponder (bot) { await delay(); return mock.findResponder(bot) },
    async findTestRoom (bot) { await delay(); return mock.findTestRoom!(bot) },
    async createSession () {
      const s = await mock.createSession()
      const p = s.bot.puppet
      const create = p.roomCreate.bind(p)
      const remove = p.roomDel.bind(p)
      const topic = s.peerTopic!
      let visible = 0
      p.roomCreate = async (...args) => {
        await delay()
        const id = await create(...args)
        visible = Date.now() + 180
        return id
      }
      s.peerTopic = id => Date.now() >= visible ? topic(id) : undefined
      p.roomDel = async (room, who) => {
        // The mock also uses roomDel to implement the bot's own cleanup quit.
        if (who === s.world!.accepter.id) { removals++; await delay() }
        return remove(room, who)
      }
      return s
    },
  }, [...rooms.flatMap(c => c.ids), 'NEXT'], [...rooms, {
    ids: ['NEXT'], async run (t) { t.record('NEXT', 'PASS') },
  }], /^(ROOM-MOD-01|NEXT)$/)
  assert.deepEqual(r.results.map(row => row.status), ['PASS', 'PASS'])
  assert.equal(removals, 1)
  assert.deepEqual(r.errors, [])
})

test('decline keeps the receipt and negative window with either filter', async () => {
  const scenario = rooms.find(s => s.ids.includes('ROOM-DECLINE'))!
  for (const filter of [/^(ROOM-DECLINE|NEXT)$/, /^(ROOM-.*|NEXT)$/]) {
    let quits = 0
    let visible = 0
    const delay = () => new Promise(resolve => setTimeout(resolve, 240))
    const r = await execute({ ...mock, timeout: 250, negativeObservationMs: 10,
      async findAccepter (bot) { await delay(); return mock.findAccepter!(bot) },
      async findResponder (bot) { await delay(); return mock.findResponder(bot) },
      async findTestRoom (bot) { await delay(); return mock.findTestRoom!(bot) },
      async findDecliner (bot) { await delay(); return mock.findDecliner!(bot) },
      async inviteToRoom (room, contact) {
        await delay()
        await mock.inviteToRoom!(room, contact)
        visible = Date.now() + 175
      },
      async createSession () {
        const s = await mock.createSession()
        const p = s.bot.puppet
        const create = p.roomCreate.bind(p)
        const quit = p.roomQuit.bind(p)
        const topic = s.peerTopic!
        const received = s.invitationReceived!
        let ready = 0
        p.roomCreate = async (...args) => {
          await delay()
          const id = await create(...args)
          ready = Date.now() + 175
          return id
        }
        s.peerTopic = id => Date.now() >= ready ? topic(id) : undefined
        s.invitationReceived = (...args) => Date.now() >= visible && received(...args)
        p.roomQuit = async id => { quits++; await quit(id) }
        return s
      },
    }, [...scenario.ids, 'NEXT'], [scenario, { ids: ['NEXT'], async run (t) { t.record('NEXT', 'PASS') } }], filter)
    assert.equal(quits, 1)
    assert.deepEqual(r.results.map(row => row.status), filter.test('ROOM-INV-02') ? ['PASS','PASS','PASS','PASS'] : ['PASS','PASS'])
    assert.deepEqual(r.errors, [])
  }
})
