/** Separate user-visible room effects from their events. Only disposable rooms
 * may be mutated. Messaging uses an existing, dedicated test conversation. */
import { Code, GError } from 'gerror'
import { types, type Room, type RoomInvitation } from 'wechaty'
import { withWatchdog } from '../helpers.ts'
import { single } from './accounts.ts'
import { canInvite, disposable, observe, pause, roomWriteRefused, type Trial } from './pilot.ts'
import type { Scenario } from './runner.ts'

/** Keep the action observable even when the receipt times out first. */
async function prompted<T> (t: Trial, receipt: Promise<T>, start: (settled: Promise<void>) => Promise<void>) {
  const settled = receipt.then(() => {}, () => {})
  const action = start(settled)
  t.defer?.(async () => { await action.catch(() => undefined) })
  const [, result] = await withWatchdog(Promise.all([action, receipt]), t.timeout)
  return result
}

/** Wait for participant visibility before authorizing a membership change. */
async function membershipReady (t: Trial, present: () => boolean) {
  const end = Date.now() + t.timeout
  while (!t.signal.aborted && Date.now() < end) {
    if (present()) return true
    await pause(10)
  }
  return false
}

/** Create a unique disposable room and always leave it after observation. */
function temporary (ids: string[], actionPhases: number, run: (t: Trial, room: Room, topic: string, quit: () => Promise<void>, expected: readonly string[]) => Promise<void>): Scenario {
  // Three fixture lookups, creation, peer topic visibility and refresh.
  // Each case then reserves its serial steps. Concurrent checks share a phase.
  return { ids, phases: 6 + actionPhases, async run (t) {
    const bot = t.session.bot
    if (!t.cfg.findAccepter || !t.session.peerInRoom || !t.session.peerTopic) return
    if (ids.includes('ROOM-LIFE-01') && !t.session.initialRoomMembers) return
    if (ids.includes('ROOM-ANNOUNCE') && !t.session.peerAnnouncement) return
    if (ids.includes('ROOM-DECLINE') && (!t.session.initialRoomMembers || !t.cfg.findDecliner || !t.cfg.inviteToRoom || !t.session.invitationReceived)) return
    const responder = await t.cfg.findResponder(bot)
    t.signal.throwIfAborted()
    const people = [responder, await t.cfg.findAccepter(bot)]
    const topic = 'TCK ' + crypto.randomUUID()
    t.signal.throwIfAborted()
    const protectedRoom = await t.cfg.findTestRoom?.(bot)
    if (t.cfg.findTestRoom && !protectedRoom) return
    t.signal.throwIfAborted()
    t.attempting?.(ids.find(t.selected)!)
    const expected = [bot.currentUser.id, ...people.map(c => c.id)]
    const { verified, leave, quit } = disposable(t, bot.Room.create(people, topic), topic, protectedRoom?.id)
    const room = await verified
    try {
      t.signal.throwIfAborted()
      await room.sync()
      t.signal.throwIfAborted()
      await run(t, room, topic, quit, expected)
    }
    finally { if (!t.defer) await leave() }
  } }
}

/** Independent inbound and outbound messages prevent an echo from proving receipt. */
function conversation (id: string, inbound: boolean, mention: boolean) {
  return single(id, async t => {
    const s = t.session
    const room = await t.cfg.findTestRoom?.(s.bot)
    if (!room) return
    t.signal.throwIfAborted()
    const peer = await t.cfg.findResponder(s.bot)
    const text = 'msg-' + crypto.randomUUID()
    t.signal.throwIfAborted()
    if (!inbound) {
      if (!s.roomMessage) return
      if (mention) await room.say(text, peer)
      else await room.say(text)
      await observe(t, id, () => s.roomMessage!(room.id, text, mention ? peer.id : undefined))
      return
    }
    if (mention && !s.structuredMention) return
    let messageId: string | undefined
    const wait = new Promise<boolean>((resolve, reject) => {
      t.signal.addEventListener('abort', () => reject(t.signal.reason), { once: true })
      s.bot.addEventListener('message', ({ detail: m }) => {
        if (m.type() !== types.Message.Text || m.room()?.id !== room.id || m.talker().id !== peer.id || !m.text().includes(text)) return
        // Bind recognition and the independent participant lookup to one message.
        if (messageId !== undefined) return
        messageId = m.id
        if (mention) {
          const read = m.mentionSelf().then(resolve, reject)
          t.defer?.(() => read)
        } else resolve(m.text() === text)
      }, { signal: t.signal })
    })
    const received = await prompted(t, wait, wait => s.act({
      wait, prompt: 'Responder: send ' + text + (mention ? ' mentioning the bot' : '') + ' in the test room',
      mock: w => { t.signal.throwIfAborted(); w.responder.say(text, mention ? [w.botUser] : []).to(w.mocker.RoomMock.load(room.id)) },
    }))
    if (!mention || !received || !messageId) return received
    const copy = messageId
    await observe(t, id, () => s.structuredMention!(copy, s.bot.currentUser.id))
    return undefined
  }, 4) // Room lookup, peer lookup, message action and participant evidence.
}

export const rooms: Scenario[] = [
  temporary(['ROOM-LIFE-01'], 3, async (t, room, topic, _quit, expected) => {
    const actual = new Set((await room.memberAll()).map(c => c.id))
    t.signal.throwIfAborted()
    const local = await room.topic() === topic && new Set(expected).size === expected.length
      && actual.size === expected.length && expected.every(id => actual.has(id))
    if (!local) { t.record('ROOM-LIFE-01', 'FAIL'); return }
    t.signal.throwIfAborted()
    const roster = t.session.initialRoomMembers?.(room.id)
    if (roster === undefined) return
    if (roster.length !== expected.length || !expected.every(id => roster.includes(id))) {
      t.record('ROOM-LIFE-01', 'FAIL')
      return
    }
    await observe(t, 'ROOM-LIFE-01', () => expected.every(id => t.session.peerInRoom!(room.id, id)))
  }),
  single('ROOM-LIST', async t => {
    const room = await t.cfg.findTestRoom?.(t.session.bot)
    if (!room) return
    t.signal.throwIfAborted()
    const peer = await t.cfg.findResponder(t.session.bot)
    t.signal.throwIfAborted()
    const members = await room.memberAll()
    t.signal.throwIfAborted()
    const actual = new Set(members.map(m => m.id))
    if (actual.size !== members.length) return false
    if (!actual.has(peer.id) || !actual.has(t.session.bot.currentUser.id)) return false
    // Existing rooms may grow. Require all known participants, including
    // fixture members beyond the responder and the bot when available.
    if (!t.session.initialRoomMembers) return true
    const expected = t.session.initialRoomMembers(room.id)
    if (!expected?.includes(peer.id) || !expected.includes(t.session.bot.currentUser.id)) return
    return expected.every(id => actual.has(id))
  }),
  conversation('ROOM-TEXT-OUT', false, false), conversation('ROOM-TEXT-IN', true, false),
  conversation('ROOM-MSG-01', false, true), conversation('ROOM-MENTION-IN', true, true),
  temporary(['ROOM-INV-02','ROOM-DECLINE','ROOM-NO-JOIN'], 6, async (t, room, topic, _quit, expected) => {
    const { session: s, signal, cfg } = t
    if (!cfg.findDecliner || !cfg.inviteToRoom || !s.invitationReceived) return
    const peer = await cfg.findDecliner(s.bot)
    if (!await canInvite(t, room, peer, expected)) return
    t.signal.throwIfAborted()
    let joined = false
    s.bot.addEventListener('room-join', ({ detail: e }) => {
      if (e.room.id === room.id && e.inviteeList.some(c => c.id === peer.id)) joined = true
    }, { signal })
    signal.throwIfAborted()
    t.attempting?.(t.selected('ROOM-INV-02') ? 'ROOM-INV-02' : t.selected('ROOM-DECLINE') ? 'ROOM-DECLINE' : 'ROOM-NO-JOIN')
    await cfg.inviteToRoom(room, peer)
    if (!await observe(t, 'ROOM-INV-02', () => s.invitationReceived!(peer.id, topic))) return
    if (!t.selected('ROOM-DECLINE') && !t.selected('ROOM-NO-JOIN')) return
    const until = Date.now() + (t.window ?? 200)
    let member = false
    let readFailed = false
    while (Date.now() < until) {
      signal.throwIfAborted()
      if (t.selected('ROOM-DECLINE') && !member && !readFailed) {
        try { member = s.peerInRoom!(room.id, peer.id) }
        catch (error) { t.record('ROOM-DECLINE', 'FAIL', error); readFailed = true }
      }
      await pause(Math.min(10, Math.max(1, until - Date.now())))
    }
    signal.throwIfAborted()
    t.record('ROOM-NO-JOIN', joined ? 'FAIL' : 'PASS')
    if (t.selected('ROOM-DECLINE') && !readFailed) {
      t.attempting?.('ROOM-DECLINE')
      await room.sync()
      signal.throwIfAborted()
      const present = member || await room.has(peer)
      signal.throwIfAborted()
      t.record('ROOM-DECLINE', present || s.peerInRoom?.(room.id, peer.id) === true ? 'FAIL' : 'PASS')
    }
  }),
  // Initiator lookup, receipt, propagation, protected room, accept and readback.
  { ids: ['ROOM-INV-03','ROOM-ACCEPT'], phases: 6, async run (t) {
    const s = t.session
    if (!t.cfg.findInitiator || !s.invitedRoomId) return
    if (!t.selected('ROOM-INV-03') && (!s.peerInRoom || !s.initialRoomMembers)) return
    const iris = await t.cfg.findInitiator(s.bot)
    t.signal.throwIfAborted()
    t.attempting?.(t.selected('ROOM-INV-03') ? 'ROOM-INV-03' : 'ROOM-ACCEPT')
    const lookups = new Set<Promise<void>>()
    t.defer?.(async () => { await Promise.all(lookups) })
    const wait = withWatchdog(new Promise<RoomInvitation>((resolve, reject) => {
      t.signal.addEventListener('abort', () => reject(t.signal.reason), { once: true })
      s.bot.addEventListener('room-invite', ({ detail }) => {
        const lookup = detail.inviter(t.signal).then(async c => {
          if (c.id !== iris.id) return
          const end = Date.now() + t.timeout
          while (!t.signal.aborted && Date.now() < end) {
            if (s.invitedRoomId?.(detail.id)) return resolve(detail)
            await pause(15)
          }
        }, () => undefined).catch(reject).finally(() => { lookups.delete(lookup) })
        lookups.add(lookup)
      }, { signal: t.signal })
    }), t.timeout, 'authorized room invitation')
    const invite = await prompted(t, wait, wait => s.act({
      prompt: 'Initiator: invite the bot into a disposable room distinct from the existing test conversation.',
      mock: w => { t.signal.throwIfAborted(); w.mocker.receiveRoomInvitation(w.initiatorRoom, w.initiator, w.botUser.id) },
      wait,
    }))
    t.record('ROOM-INV-03','PASS')
    if (!t.selected('ROOM-ACCEPT')) return
    const id = s.invitedRoomId?.(invite.id)
    const self = s.bot.currentUser.id
    if (!id || !s.peerInRoom || !await membershipReady(t, () => s.peerInRoom!(id, iris.id))) return
    t.signal.throwIfAborted()
    if (t.cfg.findTestRoom) {
      const protectedRoom = await t.cfg.findTestRoom(s.bot)
      if (!protectedRoom?.id || protectedRoom.id === id) return
    }
    t.signal.throwIfAborted()
    const initial = s.initialRoomMembers?.(id)
    if (!initial?.includes(iris.id) || initial.includes(self)) return
    if (s.peerInRoom(id, self) !== false) return
    let pending: Promise<void> | undefined
    let refused = false
    const leave = async () => {
      // Stop initiating work early, but allow the last membership check
      // through the actual cleanup deadline when a write settles late.
      const deadline = Date.now() + t.timeout
      const end = deadline - t.timeout * 0.1
      let uncertain = Boolean(pending)
      if (pending) {
        const settle = pending.finally(() => { uncertain = false }).catch(() => undefined)
        try { await withWatchdog(settle, Math.max(1, Math.floor(t.timeout / 2))) }
        catch { /* The write may still settle while we verify membership. */ }
      }
      while (Date.now() < end - 15 && !s.peerInRoom!(id, self)) await pause(10)
      if (Date.now() >= deadline) throw new GError("Invitation cleanup expired", { code: Code.Internal })
      if (refused && !uncertain && !s.peerInRoom!(id, self)) return
      if (!s.peerInRoom!(id, self)) throw new GError('Unverified invitation outcome', { code: Code.Internal })
      let sent = false
      let sentWhilePending = false
      while (Date.now() < end) {
        // Absence after a quit racing acceptance cannot prove the final state.
        // Retry only for a confirmed membership after acceptance settles.
        if (sent && !sentWhilePending && !s.peerInRoom!(id, self)) return
        if (!sent || (sentWhilePending && !uncertain && s.peerInRoom!(id, self))) {
          const room = await s.bot.Room.find({ id })
          if (room?.id === id && Date.now() < end) {
            sentWhilePending = uncertain
            await room.quit()
            if (Date.now() >= deadline) break
            if (!sentWhilePending && !s.peerInRoom!(id, self)) return
            sent = true
          }
        }
        await pause(20)
      }
      throw new GError('Invited room cleanup failed', { code: Code.Internal })
    }
    t.defer?.(leave)
    try {
      t.attempting?.('ROOM-ACCEPT')
      pending = invite.accept().catch(error => { refused = roomWriteRefused(error); throw error })
      await pending
      await observe(t, 'ROOM-ACCEPT', () => s.peerInRoom!(id, self))
    } finally { if (!t.defer) await leave() }
  } },
  single('ROOM-TOPIC', async t => {
    const room = await t.cfg.findTestRoom?.(t.session.bot)
    if (!room) return
    t.signal.throwIfAborted()
    const expected = t.session.peerTopic?.(room.id)
    if (expected === undefined) return
    await room.sync()
    t.signal.throwIfAborted()
    return await room.topic() === expected
  }),
  temporary(['ROOM-META-01','ROOM-TOPIC-EVENT'], 2, async (t, room) => {
    const next = 'updated-' + crypto.randomUUID()
    let seen = false
    t.session.bot.addEventListener('room-topic', ({ detail: e }) => {
      if (e.room.id === room.id && e.newTopic === next && e.changer.id === t.session.bot.currentUser.id) seen = true
    }, { signal: t.signal })
    t.signal.throwIfAborted()
    t.attempting?.(t.selected('ROOM-META-01') && t.session.peerTopic ? 'ROOM-META-01' : 'ROOM-TOPIC-EVENT')
    await room.topic(next)
    await Promise.all([
      t.selected('ROOM-META-01') && t.session.peerTopic && observe(t, 'ROOM-META-01', async () => {
        await room.sync()
        t.signal.throwIfAborted()
        const topic = await room.topic()
        t.signal.throwIfAborted()
        return topic === next && t.session.peerTopic!(room.id) === next
      }),
      t.selected('ROOM-TOPIC-EVENT') && observe(t, 'ROOM-TOPIC-EVENT', () => seen),
    ])
  }),
  single('ROOM-NOTICE', async t => {
    const room = await t.cfg.findTestRoom?.(t.session.bot)
    if (!room) return
    t.signal.throwIfAborted()
    const expected = t.session.peerAnnouncement?.(room.id)
    if (expected === undefined) return
    return await room.announce() === expected
  }),
  temporary(['ROOM-ANNOUNCE'], 2, async (t, room) => {
    if (!t.session.peerAnnouncement) return
    const value = crypto.randomUUID()
    t.signal.throwIfAborted()
    t.attempting?.('ROOM-ANNOUNCE')
    await room.announce(value)
    await observe(t, 'ROOM-ANNOUNCE', async () => {
      const announcement = await room.announce()
      t.signal.throwIfAborted()
      return announcement === value && t.session.peerAnnouncement!(room.id) === value
    })
  }),
  temporary(['ROOM-MOD-01','ROOM-LEAVE-EVENT'], 7, async (t, room) => {
    const bot = t.session.bot
    const anna = await t.cfg.findAccepter!(bot)
    t.signal.throwIfAborted()
    const ryan = await t.cfg.findResponder(bot)
    t.signal.throwIfAborted()
    if (!await membershipReady(t, () => t.session.peerInRoom!(room.id, anna.id) && t.session.peerInRoom!(room.id, ryan.id))) return
    const has = (contact: typeof anna) => {
      t.signal.throwIfAborted()
      return room.has(contact)
    }
    if (!await has(anna) || !await has(ryan)) return
    let left = false
    bot.addEventListener('room-leave', ({ detail: e }) => {
      if (e.room.id === room.id && e.remover?.id === bot.currentUser.id && e.leaverList.length === 1 && e.leaverList[0]?.id === anna.id) left = true
    }, { signal: t.signal })
    t.signal.throwIfAborted()
    t.attempting?.(t.selected('ROOM-MOD-01') ? 'ROOM-MOD-01' : 'ROOM-LEAVE-EVENT')
    await room.remove(anna)
    await Promise.all([
      t.selected('ROOM-MOD-01') && observe(t, 'ROOM-MOD-01', async () => {
        await room.sync()
        t.signal.throwIfAborted()
        return t.session.peerInRoom?.(room.id, anna.id) === false && t.session.peerInRoom(room.id, ryan.id) && t.session.peerInRoom(room.id, bot.currentUser.id)
          && !await has(anna) && await has(ryan) && await has(bot.currentUser)
      }),
      t.selected('ROOM-LEAVE-EVENT') && observe(t, 'ROOM-LEAVE-EVENT', () => left),
    ])
  }),
  temporary(['ROOM-QUIT','ROOM-QUIT-PEER'], 4, async (t, room, _topic, quit) => {
    const s = t.session
    const id = s.bot.currentUser.id
    let left = false
    const witness = await t.cfg.findResponder(s.bot)
    t.signal.throwIfAborted()
    const present = await membershipReady(t, () => s.peerInRoom!(room.id, id) && s.peerInRoom!(room.id, witness.id))
    const departed = () => s.peerInRoom!(room.id, id) === false && s.peerInRoom!(room.id, witness.id)
    if (!present) return
    t.signal.throwIfAborted()
    t.attempting?.(t.selected('ROOM-QUIT') ? 'ROOM-QUIT' : 'ROOM-QUIT-PEER')
    s.bot.addEventListener('room-leave', ({ detail: e }) => {
      if (e.room.id === room.id && e.leaverList.some(c => c.id === id)) left = true
    }, { signal: t.signal })
    await quit()
    await Promise.all([
      t.selected('ROOM-QUIT') && observe(t, 'ROOM-QUIT', () => left && departed()),
      present && t.selected('ROOM-QUIT-PEER') && observe(t, 'ROOM-QUIT-PEER', departed),
    ])
  }),
]
