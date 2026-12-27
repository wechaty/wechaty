/**
 * RFC 3344 pilot. Observe one interaction from several perspectives without
 * requiring a sent Message or conflating a member list with a join event.
 */
import { Code, GError } from 'gerror'
import { withWatchdog } from '../helpers.ts'
import { types, type Contact, type Room } from 'wechaty'
import type { WechatyTCKAdapter, WechatyTCKSession } from '../types.ts'

export type Status = 'PASS' | 'FAIL' | 'SKIPPED' | 'NOT_RUN'
export interface Trial {
  cfg: WechatyTCKAdapter
  session: WechatyTCKSession
  signal: AbortSignal
  /** Attribute action failures only to the operation already attempted. */
  attempting?: (id: string) => void
  window?: number
  /** Register restoration before a write. Runner executes it once before disposal even on timeout. */
  defer?: (operation: () => Promise<void>) => void
  cleanup?: (operation: () => Promise<void>) => Promise<void>
  timeout: number
  record: (id: string, status: Status, error?: unknown) => void
  selected: (id: string) => boolean
}

/** Poll fresh evidence only until the local deadline or scenario disposal. */
export async function observe (t: Trial, id: string, check: () => boolean | Promise<boolean>, once = false) {
  const end = Date.now() + t.timeout
  let pending: Promise<boolean> | undefined
  // Drain the last read separately from the evidence deadline, before reuse.
  t.defer?.(async () => { await pending?.catch(() => undefined) })
  do {
    if (t.signal.aborted) return false
    let matched = false
    let expired = false
    try {
      pending = Promise.resolve(check())
      const outcome = await withWatchdog(pending.then(value => ({ value }), error => ({ error })), Math.max(1, end - Date.now()), id)
        .catch(error => { expired = true; throw error })
      if ('error' in outcome) throw outcome.error
      matched = outcome.value
    } catch (error) {
      if (!t.signal.aborted) {
        if (!t.selected(id)) {
          if (expired) return false
          throw error
        }
        t.record(id, 'FAIL', expired ? undefined : error)
      }
      return false
    }
    if (matched && !t.signal.aborted && Date.now() <= end) {
      t.record(id, 'PASS')
      return true
    }
    if (once) break
    await pause(Math.min(15, Math.max(0, end - Date.now())))
  } while (Date.now() < end)
  if (t.signal.aborted) return false
  t.record(id, 'FAIL')
  return false
}

/** Yield between observations, including during negative evidence windows. */
export const pause = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

/** A matching reply by itself cannot prove delivery when the transport is faulty. */
export async function text (t: Trial) {
  const { cfg, session: s, signal } = t
  const peer = await cfg.findResponder(s.bot)
  const token = crypto.randomUUID()
  const content = 'tck:ding:' + token
  let reply = false
  s.bot.addEventListener('message', ({ detail: m }) => {
    if (!m.room() && m.talker().id === peer.id && m.listener()?.id === s.bot.currentUser.id
      && m.text() === 'tck:dong:' + token) reply = true
  }, { signal })
  signal.throwIfAborted()
  t.attempting?.('MSG-TEXT-01')
  await peer.say(content)
  await Promise.all([
    t.selected('MSG-TEXT-01') && s.textReceived && observe(t, 'MSG-TEXT-01', () => s.textReceived!(peer.id, content)),
    t.selected('MSG-REPLY-01') && observe(t, 'MSG-REPLY-01', () => reply),
  ])
}

/** Only a definitive refusal rules out an unacknowledged room write. */
export function roomWriteRefused (error: unknown) {
  const code = GError.from(error).code
  return [Code.PermissionDenied, Code.Unauthenticated, Code.InvalidArgument, Code.Unimplemented].some(value => value === code)
}

/**
 * Keep cleanup attached to the raw creation even while participant evidence
 * propagates. An unverified group must be reported and left untouched.
 */
export function disposable (t: Trial, created: Promise<Room>, topic: string, protectedId?: string) {
  const self = t.session.bot.currentUser.id
  let quitting: Promise<void> | undefined
  // A late creation or quit can settle after the runner has disposed the session.
  let cutoff = Infinity
  const remaining = () => {
    if (Date.now() >= cutoff) throw new GError('Room cleanup deadline exceeded', { code: Code.Internal })
  }
  const verified = created.then(async room => {
    if (room.id === protectedId) throw new GError('Protected room collision', { code: Code.Internal })
    const end = Date.now() + t.timeout
    while (Date.now() < end) {
      remaining()
      if (t.session.peerTopic?.(room.id) === topic) return room
      await pause(10)
    }
    throw new GError('Unverified disposable room', { code: Code.Internal })
  })
  const leave = () => {
    // Each deferred read has its own drain budget before this operation starts.
    cutoff = Date.now() + t.timeout * 0.9
    return created.then(async room => {
      // A known fixture collision fails creation but has no disposable membership.
      if (room.id === protectedId) return
      await verified
      // The explicit quit scenario already verified presence before its write.
      let present = Boolean(quitting)
      if (quitting) {
        await quitting.catch(() => undefined)
        remaining()
        if (t.session.peerInRoom?.(room.id, self) === false) return
      }
      // Reserve time to leave even if the membership witness never catches up.
      const until = Date.now() + Math.max(0, (cutoff - Date.now()) / 3)
      while (!present && Date.now() < until) {
        remaining()
        try { present = t.session.peerInRoom?.(room.id, self) === true }
        catch { break }
        if (!present) await pause(10)
      }
      remaining()
      await room.quit()
      if (!present) throw new GError('Room membership was never verified', { code: Code.Internal })
      const end = Date.now() + t.timeout / 2
      while (true) {
        remaining()
        if (t.session.peerInRoom?.(room.id, self) === false) return
        if (Date.now() >= end) throw new GError('Disposable room still joined', { code: Code.Internal })
        await pause(10)
      }
    }, error => {
      if (!roomWriteRefused(error)) throw error
    })
  }
  t.defer?.(leave)
  return { verified, leave, quit: async () => {
    const room = await verified
    t.signal.throwIfAborted()
    quitting = room.quit()
    await quitting
  } }
}

/** Require a refreshed room and a trusted baseline before either outbound invitation.
 * Both public membership views can lag the same creation. */
export async function canInvite (t: Trial, room: Room, peer: Contact, expected: readonly string[]) {
  t.signal.throwIfAborted()
  if (expected.includes(peer.id) || new Set(expected).size !== expected.length || await room.has(peer)) return false
  t.signal.throwIfAborted()
  if (t.session.peerInRoom?.(room.id, peer.id) !== false) return false
  const roster = t.session.initialRoomMembers?.(room.id)
  return roster !== undefined && roster.length === expected.length && expected.every(id => roster.includes(id))
}

/** Keep the room alive until all three independent membership signals settle. */
export async function invite (t: Trial) {
  const { cfg, session: s, signal } = t
  if (!s.initialRoomMembers || !s.peerInRoom || !s.peerTopic || !cfg.findAccepter || !cfg.findInitiator || !cfg.inviteToRoom) return
  if (!s.invitationReceived && !['ROOM-JOIN-01', 'ROOM-MEMBER-01', 'ROOM-JOIN-EVENT-01'].some(t.selected)) return
  const anna = await cfg.findAccepter(s.bot)
  const topic = 'TCK ' + crypto.randomUUID()
  signal.throwIfAborted()
  const responder = await cfg.findResponder(s.bot)
  signal.throwIfAborted()
  const members = [responder, await cfg.findInitiator(s.bot)]
  signal.throwIfAborted()
  const protectedRoom = await cfg.findTestRoom?.(s.bot)
  if (cfg.findTestRoom && !protectedRoom) return
  signal.throwIfAborted()
  const expected = [s.bot.currentUser.id, ...members.map(c => c.id)]
  if (expected.includes(anna.id)) return
  const { verified, leave } = disposable(t, s.bot.Room.create(members, topic), topic, protectedRoom?.id)
  const room = await verified
  try {
    signal.throwIfAborted()
    await room.sync()
    if (!await canInvite(t, room, anna, expected)) return
    signal.throwIfAborted()
    let joined = false
    s.bot.addEventListener('room-join', ({ detail }) => {
      if (detail.room.id === room.id && detail.inviter.id === s.bot.currentUser.id && detail.inviteeList.some(c => c.id === anna.id)) joined = true
    }, { signal })
    signal.throwIfAborted()
    t.attempting?.('ROOM-INV-01')
    await cfg.inviteToRoom(room, anna)
    await Promise.all([
      t.selected('ROOM-INV-01') && s.invitationReceived && observe(t, 'ROOM-INV-01', () => s.invitationReceived!(anna.id, topic)),
      s.peerInRoom && t.selected('ROOM-JOIN-01') && observe(t, 'ROOM-JOIN-01', () => s.peerInRoom!(room.id, anna.id)),
      t.selected('ROOM-MEMBER-01') && observe(t, 'ROOM-MEMBER-01', async () => {
        await room.sync()
        signal.throwIfAborted()
        return room.has(anna)
      }),
      t.selected('ROOM-JOIN-EVENT-01') && observe(t, 'ROOM-JOIN-EVENT-01', () => joined),
    ])
  } finally {
    if (!t.defer) await leave()
  }
}

/** Silence counts only after the decliner actually received the request. */
export async function decline (t: Trial) {
  const { cfg, session: s, signal } = t
  if (!cfg.findDecliner || !s.observeFriendRequest) return
  const dave = await cfg.findDecliner(s.bot)
  signal.throwIfAborted()
  const hello = 'tck:decline:' + crypto.randomUUID()
  const received = s.observeFriendRequest(dave.id, hello)
  let confirmed = false
  s.bot.addEventListener('friendship', ({ detail: f }) => {
    if (f.contact().id === dave.id && f.type() === types.Friendship.Confirm) confirmed = true
  }, { signal })
  signal.throwIfAborted()
  t.attempting?.('FRIEND-DELIVERY-04')
  try { await s.bot.Friendship.add(dave, { hello }) }
  catch (error) {
    if (!t.selected('FRIEND-DELIVERY-04')) throw error
    t.record('FRIEND-DELIVERY-04', 'FAIL', error)
    return
  }
  if (!await observe(t, 'FRIEND-DELIVERY-04', received)) return
  if (!t.selected('FRIEND-04') && !t.selected('FRIEND-STATE-04')) return
  const window = t.window ?? cfg.negativeObservationMs ?? 200
  if (signal.aborted) return
  if (!Number.isSafeInteger(window) || window <= 0 || window > 86_400_000) {
    if (t.selected('FRIEND-04')) t.record('FRIEND-04', 'NOT_RUN')
    if (t.selected('FRIEND-STATE-04')) t.record('FRIEND-STATE-04', 'NOT_RUN')
    return
  }
  await pause(window)
  if (signal.aborted) return
  if (t.selected('FRIEND-04')) t.record('FRIEND-04', confirmed ? 'FAIL' : 'PASS')
  if (t.selected('FRIEND-STATE-04')) {
    t.attempting?.('FRIEND-STATE-04')
    await observe(t, 'FRIEND-STATE-04', async () => {
      await dave.sync()
      return dave.friend() === false
    }, true)
  }
}
