/**
 * RFC 3344 pilot. Observe one interaction from several perspectives without
 * requiring a sent Message or conflating a member list with a join event.
 */
import { withWatchdog } from '../helpers.ts'
import { types } from 'wechaty'
import type { WechatyTCKAdapter, WechatyTCKSession } from '../types.ts'

export type Status = 'PASS' | 'FAIL' | 'SKIPPED' | 'NOT_RUN'
export interface Trial {
  cfg: WechatyTCKAdapter
  session: WechatyTCKSession
  signal: AbortSignal
  /** Attribute action failures only to the operation already attempted. */
  attempting?: (id: string) => void
  /** A timed-out provider call may still be using the shared bot. */
  unsafe?: () => void
  window?: number
  /** Register restoration before a write. Runner executes it once before disposal even on timeout. */
  defer?: (operation: () => Promise<void>) => void
  cleanup?: (operation: () => Promise<void>) => Promise<void>
  timeout: number
  record: (id: string, status: Status, error?: unknown) => void
  selected: (id: string) => boolean
}

/** Poll fresh evidence only until the local deadline or scenario disposal. */
export async function observe (t: Trial, id: string, check: () => boolean | Promise<boolean>) {
  const end = Date.now() + t.timeout
  do {
    if (t.signal.aborted) return false
    let matched = false
    try {
      let settled = false
      const pending = Promise.resolve(check()).finally(() => { settled = true })
      try { matched = await withWatchdog(pending, Math.max(1, end - Date.now()), id) }
      finally {
        // Keep the evidence deadline strict. Allow a final slow read to drain
        // before deciding that the shared session is unsafe to reuse.
        if (!settled) {
          try { await withWatchdog(pending.catch(() => undefined), t.timeout, 'drain') }
          catch { t.unsafe?.() }
        }
      }
    } catch {
      break
    }
    if (matched && !t.signal.aborted && Date.now() <= end) {
      t.record(id, 'PASS')
      return true
    }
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

/** Keep the room alive until all three independent membership signals settle. */
export async function invite (t: Trial) {
  const { cfg, session: s, signal } = t
  if (!cfg.findAccepter || !cfg.findInitiator || !cfg.inviteToRoom) return
  const anna = await cfg.findAccepter(s.bot)
  const topic = 'TCK ' + crypto.randomUUID()
  const members = [await cfg.findResponder(s.bot), await cfg.findInitiator(s.bot)]
  signal.throwIfAborted()
  const protectedRoom = await cfg.findTestRoom?.(s.bot)
  if (cfg.findTestRoom && !protectedRoom) return
  signal.throwIfAborted()
  const creating = s.bot.Room.create(members, topic).then(room => {
    if (room.id === protectedRoom?.id) throw new Error('Protected room collision')
    return room
  })
  // Attach cleanup to the pending creation itself before awaiting it.
  t.defer?.(() => creating.then(room => room.quit(), () => undefined))
  const room = await creating
  try {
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
        return room.has(anna)
      }),
      t.selected('ROOM-JOIN-EVENT-01') && observe(t, 'ROOM-JOIN-EVENT-01', () => joined),
    ])
  } finally {
    if (!t.defer) await room.quit()
  }
}

/** Silence counts only after the decliner actually received the request. */
export async function decline (t: Trial) {
  const { cfg, session: s, signal } = t
  if (!cfg.findDecliner || !s.observeFriendRequest) return
  const dave = await cfg.findDecliner(s.bot)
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
    if (t.selected('FRIEND-DELIVERY-04')) t.record('FRIEND-DELIVERY-04', 'FAIL')
    else {
      t.record('FRIEND-04', 'NOT_RUN')
      t.record('FRIEND-STATE-04', 'NOT_RUN')
      throw error
    }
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
    })
  }
}
