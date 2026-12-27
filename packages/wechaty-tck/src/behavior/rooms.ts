/** Separate user-visible room effects from their events. Only disposable rooms
 * may be mutated. Messaging uses an existing, dedicated test conversation. */
import { Code, GError } from 'gerror'
import { types, type Room, type RoomInvitation } from 'wechaty'
import { withWatchdog } from '../helpers.ts'
import { single } from './accounts.ts'
import { observe, pause, type Trial } from './pilot.ts'
import type { Scenario } from './runner.ts'

/** Create a unique disposable room and always leave it after observation. */
function temporary (ids: string[], run: (t: Trial, room: Room, topic: string, quit: () => Promise<void>) => Promise<void>): Scenario {
  return { ids, async run (t) {
    const bot = t.session.bot
    if (!t.cfg.findAccepter || !t.session.peerInRoom || !t.session.peerTopic) return
    if (ids.includes('ROOM-ANNOUNCE') && !t.session.peerAnnouncement) return
    if (ids.includes('ROOM-DECLINE') && (!t.cfg.findDecliner || !t.cfg.inviteToRoom || !t.session.invitationReceived)) return
    const people = [await t.cfg.findResponder(bot), await t.cfg.findAccepter(bot)]
    const topic = 'TCK ' + crypto.randomUUID()
    t.signal.throwIfAborted()
    const self = bot.currentUser.id
    const protectedRoom = await t.cfg.findTestRoom?.(bot)
    if (t.cfg.findTestRoom && !protectedRoom) return
    t.signal.throwIfAborted()
    t.attempting?.(ids.find(t.selected)!)
    const creation = bot.Room.create(people, topic).then(room => {
      if (room.id === protectedRoom?.id) throw new GError('Protected room collision', { code: Code.Internal })
      if (t.session.peerTopic?.(room.id) !== topic) throw new GError('Unverified disposable room', { code: Code.Internal })
      return room
    })
    let attemptedQuit = false
    const leave = () => creation.then(async room => {
      if (!attemptedQuit || t.session.peerInRoom?.(room.id, self) !== false) {
        await room.quit()
        const deadline = Date.now() + t.timeout / 2
        while (t.session.peerInRoom?.(room.id, self) !== false) {
          if (Date.now() >= deadline) throw new GError('Disposable room still joined', { code: Code.Internal })
          await pause(10)
        }
      }
    }, () => undefined)
    t.defer?.(leave)
    const room = await creation
    try {
      t.signal.throwIfAborted()
      await room.sync()
      t.signal.throwIfAborted()
      await run(t, room, topic, async () => { attemptedQuit = true; await room.quit() })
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
      s.bot.addEventListener('message', ({ detail: m }) => {
        if (m.type() !== types.Message.Text || m.room()?.id !== room.id || m.talker().id !== peer.id || !m.text().includes(text)) return
        messageId ??= m.id
        if (mention) void m.mentionSelf().then(resolve, reject)
        else resolve(m.text() === text)
      }, { signal: t.signal })
    })
    const received = await withWatchdog(s.act({
      wait, prompt: 'Responder: send ' + text + (mention ? ' mentioning the bot' : '') + ' in the test room',
      mock: w => { w.responder.say(text, mention ? [w.botUser] : []).to(w.mocker.RoomMock.load(room.id)) },
    }), t.timeout)
    if (!mention || !received || !messageId) return received
    const copy = messageId
    await observe(t, id, () => s.structuredMention!(copy, s.bot.currentUser.id))
    return undefined
  })
}

export const rooms: Scenario[] = [
  temporary(['ROOM-LIFE-01'], async (t, room, topic) => {
    const { bot } = t.session
    const members = [bot.currentUser, await t.cfg.findResponder(bot), await t.cfg.findAccepter!(bot)]
    const actual = await room.memberAll()
    const local = await room.topic() === topic && members.every(c => actual.some(a => c.id === a.id))
    if (!local) { t.record('ROOM-LIFE-01', 'FAIL'); return }
    await observe(t, 'ROOM-LIFE-01', () => members.every(c => t.session.peerInRoom!(room.id, c.id)))
  }),
  single('ROOM-LIST', async t => {
    const room = await t.cfg.findTestRoom?.(t.session.bot)
    if (!room) return
    const peer = await t.cfg.findResponder(t.session.bot)
    const members = await room.memberAll()
    return [peer, t.session.bot.currentUser].every(c => members.some(m => m.id === c.id))
  }),
  conversation('ROOM-TEXT-OUT', false, false), conversation('ROOM-TEXT-IN', true, false),
  conversation('ROOM-MSG-01', false, true), conversation('ROOM-MENTION-IN', true, true),
  temporary(['ROOM-INV-02','ROOM-DECLINE','ROOM-NO-JOIN'], async (t, room, topic) => {
    const { session: s, signal, cfg } = t
    if (!cfg.findDecliner || !cfg.inviteToRoom || !s.invitationReceived) return
    const peer = await cfg.findDecliner(s.bot)
    let joined = false
    s.bot.addEventListener('room-join', ({ detail: e }) => {
      if (e.room.id === room.id && e.inviteeList.some(c => c.id === peer.id)) joined = true
    }, { signal })
    signal.throwIfAborted()
    t.attempting?.(t.selected('ROOM-INV-02') ? 'ROOM-INV-02' : t.selected('ROOM-DECLINE') ? 'ROOM-DECLINE' : 'ROOM-NO-JOIN')
    await cfg.inviteToRoom(room, peer)
    if (!await observe(t, 'ROOM-INV-02', () => s.invitationReceived!(peer.id, topic))) return
    await pause(t.window ?? 200)
    signal.throwIfAborted()
    t.record('ROOM-NO-JOIN', joined ? 'FAIL' : 'PASS')
    if (t.selected('ROOM-DECLINE')) {
      t.attempting?.('ROOM-DECLINE')
      await room.sync()
      signal.throwIfAborted()
      t.record('ROOM-DECLINE', await room.has(peer) || s.peerInRoom?.(room.id, peer.id) === true ? 'FAIL' : 'PASS')
    }
  }),
  { ids: ['ROOM-INV-03','ROOM-ACCEPT'], async run (t) {
    const s = t.session
    if (!t.cfg.findInitiator || !s.invitedRoomId) return
    if (!t.selected('ROOM-INV-03') && !s.peerInRoom) return
    const iris = await t.cfg.findInitiator(s.bot)
    t.signal.throwIfAborted()
    t.attempting?.(t.selected('ROOM-INV-03') ? 'ROOM-INV-03' : 'ROOM-ACCEPT')
    const invite = await s.act({
      prompt: 'Initiator: invite the bot into the designated test room.',
      mock: w => { w.mocker.receiveRoomInvitation(w.initiatorRoom, w.initiator, w.botUser.id) },
      wait: withWatchdog(new Promise<RoomInvitation>((resolve, reject) => {
        t.signal.addEventListener('abort', () => reject(t.signal.reason), { once: true })
        s.bot.addEventListener('room-invite', ({ detail }) => {
          void detail.inviter().then(async c => {
            if (c.id !== iris.id) return
            const end = Date.now() + t.timeout
            while (!t.signal.aborted && Date.now() < end) {
              if (s.invitedRoomId?.(detail.id)) return resolve(detail)
              await pause(15)
            }
          }, () => undefined).catch(reject)
        }, { signal: t.signal })
      }), t.timeout, 'authorized room invitation'),
    })
    t.record('ROOM-INV-03','PASS')
    if (!t.selected('ROOM-ACCEPT')) return
    const id = s.invitedRoomId?.(invite.id)
    const self = s.bot.currentUser.id
    if (!id || !s.peerInRoom || s.peerInRoom(id, self) !== false || !s.peerInRoom(id, iris.id)) return
    t.signal.throwIfAborted()
    let pending: Promise<void> | undefined
    let rejected = false
    const leave = async () => {
      const end = Date.now() + t.timeout * 0.9
      let uncertain = Boolean(pending)
      if (pending) {
        const settle = pending.finally(() => { uncertain = false }).catch(() => undefined)
        try { await withWatchdog(settle, Math.max(1, Math.floor(t.timeout / 2))) }
        catch { /* The write may still settle while we verify membership. */ }
      }
      while (!s.peerInRoom!(id, self) && Date.now() < end - t.timeout / 3) await pause(10)
      if (rejected && !uncertain && !s.peerInRoom!(id, self)) return
      if (!s.peerInRoom!(id, self)) throw new GError('Unverified invitation outcome', { code: Code.Internal })
      let sent = false
      let sentWhilePending = false
      while (Date.now() < end) {
        if (sent && !uncertain && !s.peerInRoom!(id, self)) return
        if (!sent || (sentWhilePending && !uncertain && s.peerInRoom!(id, self))) {
          const room = await s.bot.Room.find({ id })
          if (room?.id === id && Date.now() < end) {
            sentWhilePending = uncertain
            await room.quit()
            if (!uncertain && !s.peerInRoom!(id, self)) return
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
      pending = invite.accept().catch(error => { rejected = true; throw error })
      await pending
      await observe(t, 'ROOM-ACCEPT', () => s.peerInRoom!(id, self))
    } finally { if (!t.defer) await leave() }
  } },
  single('ROOM-TOPIC', async t => {
    const room = await t.cfg.findTestRoom?.(t.session.bot)
    if (!room) return
    const expected = t.session.peerTopic?.(room.id)
    if (expected === undefined) return
    await room.sync()
    return await room.topic() === expected
  }),
  temporary(['ROOM-META-01','ROOM-TOPIC-EVENT'], async (t, room) => {
    const next = 'updated-' + crypto.randomUUID()
    let seen = false
    t.session.bot.addEventListener('room-topic', ({ detail: e }) => {
      if (e.room.id === room.id && e.newTopic === next && e.changer.id === t.session.bot.currentUser.id) seen = true
    }, { signal: t.signal })
    t.signal.throwIfAborted()
    t.attempting?.(t.selected('ROOM-META-01') && t.session.peerTopic ? 'ROOM-META-01' : 'ROOM-TOPIC-EVENT')
    await room.topic(next)
    await Promise.all([
      t.selected('ROOM-META-01') && t.session.peerTopic && observe(t, 'ROOM-META-01', () => t.session.peerTopic!(room.id) === next),
      t.selected('ROOM-TOPIC-EVENT') && observe(t, 'ROOM-TOPIC-EVENT', () => seen),
    ])
  }),
  single('ROOM-NOTICE', async t => {
    const room = await t.cfg.findTestRoom?.(t.session.bot)
    if (!room) return
    if (room.owner()?.id !== t.session.bot.currentUser.id) return
    const expected = t.session.peerAnnouncement?.(room.id)
    if (!expected) return
    return await room.announce() === expected
  }),
  temporary(['ROOM-ANNOUNCE'], async (t, room) => {
    if (!t.session.peerAnnouncement) return
    const value = crypto.randomUUID()
    t.signal.throwIfAborted()
    t.attempting?.('ROOM-ANNOUNCE')
    await room.announce(value)
    await observe(t, 'ROOM-ANNOUNCE', () => t.session.peerAnnouncement!(room.id) === value)
  }),
  temporary(['ROOM-MOD-01','ROOM-LEAVE-EVENT'], async (t, room) => {
    const bot = t.session.bot
    const anna = await t.cfg.findAccepter!(bot)
    const ryan = await t.cfg.findResponder(bot)
    if (!t.session.peerInRoom?.(room.id, anna.id) || !t.session.peerInRoom(room.id, ryan.id)) return
    if (!await room.has(anna) || !await room.has(ryan)) return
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
        return t.session.peerInRoom?.(room.id, anna.id) === false && t.session.peerInRoom(room.id, ryan.id) && t.session.peerInRoom(room.id, bot.currentUser.id) && !await room.has(anna) && await room.has(ryan) && await room.has(bot.currentUser)
      }),
      t.selected('ROOM-LEAVE-EVENT') && observe(t, 'ROOM-LEAVE-EVENT', () => left),
    ])
  }),
  temporary(['ROOM-QUIT','ROOM-QUIT-PEER'], async (t, room, _topic, quit) => {
    const s = t.session
    const id = s.bot.currentUser.id
    let left = false
    const witness = await t.cfg.findResponder(s.bot)
    const present = s.peerInRoom?.(room.id, id) && s.peerInRoom(room.id, witness.id)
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
