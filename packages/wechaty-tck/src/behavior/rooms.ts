/** Separate user-visible room effects from their events. Only disposable rooms
 * may be mutated. Messaging uses an existing, dedicated test conversation. */
import { Code, GError } from 'gerror'
import type { Room, RoomInvitation } from 'wechaty'
import { single } from './accounts.ts'
import { observe, pause, type Trial } from './pilot.ts'
import type { Scenario } from './runner.ts'

/** Create a unique disposable room and always leave it after observation. */
function temporary (ids: string[], run: (t: Trial, room: Room, topic: string) => Promise<void>): Scenario {
  return { ids, async run (t) {
    const bot = t.session.bot
    if (!t.cfg.findAccepter) return
    const people = [await t.cfg.findResponder(bot), await t.cfg.findAccepter(bot)]
    const topic = 'TCK ' + crypto.randomUUID()
    t.signal.throwIfAborted()
    const self = bot.currentUser.id
    const creation = bot.Room.create(people, topic)
    const leave = () => creation.then(async room => {
      if (!ids.includes('ROOM-QUIT') || t.session.peerInRoom?.(room.id, self) !== false) {
        await room.quit()
      }
    }, () => undefined)
    t.defer?.(leave)
    const room = await creation
    try {
      t.signal.throwIfAborted()
      await room.sync()
      t.signal.throwIfAborted()
      await run(t, room, topic)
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
    const wait = new Promise<boolean>((resolve, reject) => {
      s.bot.addEventListener('message', ({ detail: m }) => {
        if (m.room()?.id !== room.id || m.talker().id !== peer.id || !m.text().endsWith(text)) return
        if (mention) void m.mentionSelf().then(resolve, reject)
        else resolve(m.text() === text)
      }, { signal: t.signal })
    })
    return s.act({
      wait, prompt: 'Responder: send ' + text + (mention ? ' mentioning the bot' : '') + ' in the test room',
      mock: w => { w.responder.say(text, mention ? [w.botUser] : []).to(w.mocker.RoomMock.load(room.id)) },
    })
  })
}

export const rooms: Scenario[] = [
  temporary(['ROOM-LIFE-01'], async (t, room, topic) => {
    const { bot } = t.session
    const members = [bot.currentUser, await t.cfg.findResponder(bot), await t.cfg.findAccepter!(bot)]
    const actual = await room.memberAll()
    t.record('ROOM-LIFE-01', await room.topic() === topic && members.every(c => actual.some(a => c.id === a.id)) ? 'PASS' : 'FAIL')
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
    await cfg.inviteToRoom(room, peer)
    if (!await observe(t, 'ROOM-INV-02', () => s.invitationReceived!(peer.id, topic))) return
    await pause(t.window ?? 200)
    signal.throwIfAborted()
    t.record('ROOM-NO-JOIN', joined ? 'FAIL' : 'PASS')
    if (t.selected('ROOM-DECLINE')) {
      await room.sync()
      t.record('ROOM-DECLINE', await room.has(peer) ? 'FAIL' : 'PASS')
    }
  }),
  { ids: ['ROOM-INV-03','ROOM-ACCEPT'], async run (t) {
    const s = t.session
    if (!t.cfg.findInitiator) return
    const iris = await t.cfg.findInitiator(s.bot)
    const invite = await s.act({
      prompt: 'Initiator: invite the bot into the designated test room.',
      mock: w => { w.mocker.receiveRoomInvitation(w.initiatorRoom, w.initiator, w.botUser.id) },
      wait: new Promise<RoomInvitation>((resolve, reject) => {
        s.bot.addEventListener('room-invite', ({ detail }) => {
          void detail.inviter().then(c => { if (c.id === iris.id) resolve(detail) }, reject)
        }, { signal: t.signal })
      }),
    })
    t.record('ROOM-INV-03','PASS')
    if (!t.selected('ROOM-ACCEPT')) return
    const id = s.invitedRoomId?.(invite.id)
    const self = s.bot.currentUser.id
    if (!id || !s.peerInRoom || s.peerInRoom(id, self) !== false || !s.peerInRoom(id, iris.id)) return
    t.signal.throwIfAborted()
    const leave = async () => {
      if (!s.peerInRoom!(id, self)) return
      const end = Date.now() + t.timeout
      let sent = false
      while (Date.now() < end) {
        if (sent && !s.peerInRoom!(id, self)) return
        if (!sent) {
          const room = await s.bot.Room.find({ id })
          if (room?.id === id && Date.now() < end) {
            await room.quit()
            if (!s.peerInRoom!(id, self)) return
            sent = true
          }
        }
        await pause(20)
      }
      throw new GError('Invited room cleanup failed', { code: Code.Internal })
    }
    t.defer?.(leave)
    try {
      await invite.accept()
      await observe(t, 'ROOM-ACCEPT', () => s.peerInRoom!(id, self))
    } finally { if (!t.defer) await leave() }
  } },
  temporary(['ROOM-TOPIC','ROOM-META-01','ROOM-TOPIC-EVENT'], async (t, room, topic) => {
    if (t.selected('ROOM-TOPIC')) t.record('ROOM-TOPIC', await room.topic() === topic ? 'PASS' : 'FAIL')
    if (!t.selected('ROOM-META-01') && !t.selected('ROOM-TOPIC-EVENT')) return
    const next = 'updated-' + crypto.randomUUID()
    let seen = false
    t.session.bot.addEventListener('room-topic', ({ detail: e }) => {
      if (e.room.id === room.id && e.newTopic === next && e.changer.id === t.session.bot.currentUser.id) seen = true
    }, { signal: t.signal })
    t.signal.throwIfAborted()
    await room.topic(next)
    await Promise.all([
      t.selected('ROOM-META-01') && observe(t, 'ROOM-META-01', async () => { await room.sync(); return await room.topic() === next }),
      t.selected('ROOM-TOPIC-EVENT') && observe(t, 'ROOM-TOPIC-EVENT', () => seen),
    ])
  }),
  temporary(['ROOM-NOTICE','ROOM-ANNOUNCE'], async (t, room) => {
    const value = crypto.randomUUID()
    t.signal.throwIfAborted()
    await room.announce(value)
    await Promise.all([
      t.selected('ROOM-NOTICE') && observe(t, 'ROOM-NOTICE', async () => await room.announce() === value),
      t.selected('ROOM-ANNOUNCE') && t.session.peerAnnouncement && observe(t, 'ROOM-ANNOUNCE', () => t.session.peerAnnouncement!(room.id) === value),
    ])
  }),
  temporary(['ROOM-MOD-01','ROOM-LEAVE-EVENT'], async (t, room) => {
    const bot = t.session.bot
    const anna = await t.cfg.findAccepter!(bot)
    const ryan = await t.cfg.findResponder(bot)
    if (!await room.has(anna) || !await room.has(ryan)) return
    let left = false
    bot.addEventListener('room-leave', ({ detail: e }) => {
      if (e.room.id === room.id && e.leaverList.some(c => c.id === anna.id)) left = true
    }, { signal: t.signal })
    t.signal.throwIfAborted()
    await room.remove(anna)
    await Promise.all([
      t.selected('ROOM-MOD-01') && observe(t, 'ROOM-MOD-01', async () => {
        await room.sync()
        return !await room.has(anna) && await room.has(ryan) && await room.has(bot.currentUser)
      }),
      t.selected('ROOM-LEAVE-EVENT') && observe(t, 'ROOM-LEAVE-EVENT', () => left),
    ])
  }),
  temporary(['ROOM-QUIT','ROOM-QUIT-PEER'], async (t, room) => {
    const s = t.session
    const id = s.bot.currentUser.id
    let left = false
    s.bot.addEventListener('room-leave', ({ detail: e }) => {
      if (e.room.id === room.id && e.leaverList.some(c => c.id === id)) left = true
    }, { signal: t.signal })
    const present = s.peerInRoom?.(room.id, id)
    if (!present) return
    t.signal.throwIfAborted()
    await room.quit()
    await Promise.all([
      t.selected('ROOM-QUIT') && observe(t, 'ROOM-QUIT', () => left && s.peerInRoom!(room.id, id) === false),
      present && t.selected('ROOM-QUIT-PEER') && observe(t, 'ROOM-QUIT-PEER', () => s.peerInRoom!(room.id, id) === false),
    ])
  }),
]
