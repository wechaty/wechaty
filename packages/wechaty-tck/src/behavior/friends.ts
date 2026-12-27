/** Separate search, request delivery, confirmation and refreshed relationship.
 * Only accept the configured participant with this run's greeting. */
import { types, type Friendship } from 'wechaty'
import { single } from './accounts.ts'
import { observe, type Trial } from './pilot.ts'
import type { Scenario } from './runner.ts'

/** Resolve only the configured stranger before a write. */
async function stranger (t: Trial) {
  const target = t.cfg.friendSearchTarget
  if (target?.id) {
    const known = await t.session.bot.Contact.find({ id: target.id })
    if (known?.id !== target.id) return
    await known.sync()
    return known.friend() === false ? known : undefined
  }
  if (!target || (!target.handle && !target.phone)) return
  for (const key of ['phone', 'handle'] as const) {
    if (!target[key]) continue
    t.signal.throwIfAborted()
    const c = await t.session.bot.Friendship.search({ [key]: target[key] }).catch(() => undefined)
    if (!c) continue
    await c.sync()
    if (c.friend() !== false || (target.name && c.name() !== target.name)) continue
    if (key === 'phone' ? (await c.phone()).includes(target[key]) : c.handle() === target[key]) return c
  }
  return undefined
}

/** Match both the channel and the intended account where the fixture supplies a name. */
function search (id: string, key: 'phone' | 'handle') {
  return single(id, async t => {
    const target = t.cfg.friendSearchTarget
    if (!target?.[key]) return
    const found = await t.session.bot.Friendship.search(key === 'phone' ? { phone: target[key] } : { handle: target[key] })
    if (!found || (target.id && found.id !== target.id) || (target.name && found.name() !== target.name)) return false
    if (target.id || target.name) return true
    return key === 'phone' ? (await found.phone()).includes(target[key]) : found.handle() === target[key]
  })
}

export const friends: Scenario[] = [
  search('FRIEND-01','handle'), search('FRIEND-PHONE','phone'),
  {
    ids: ['FRIEND-02','FRIEND-ADDED','FRIEND-CONFIRM'],
    async run (t) {
      const s = t.session
      const c = await stranger(t)
      if (!c) return
      const accept = t.selected('FRIEND-ADDED') || t.selected('FRIEND-CONFIRM')
      const hello = (accept ? 'tck:add-friend:' : 'tck:delivery-only:') + crypto.randomUUID()
      let received
      try { received = t.selected('FRIEND-02') && s.observeFriendRequest?.(c.id, hello) }
      catch (error) { t.record('FRIEND-02', 'FAIL', error) }
      if (!received && !accept) return
      let confirmed = false
      s.bot.addEventListener('friendship', ({ detail: f }) => {
        if (f.type() === types.Friendship.Confirm && f.contact().id === c.id) confirmed = true
      }, { signal: t.signal })
      t.signal.throwIfAborted()
      t.attempting?.(received ? 'FRIEND-02' : t.selected('FRIEND-ADDED') ? 'FRIEND-ADDED' : 'FRIEND-CONFIRM')
      const wait = s.bot.Friendship.add(c, { hello })
      if (accept) await s.act({ prompt: 'Designated stranger: accept the request with greeting ' + hello, wait })
      else await wait
      await Promise.all([
        received && observe(t, 'FRIEND-02', received),
        t.selected('FRIEND-CONFIRM') && observe(t, 'FRIEND-CONFIRM', () => confirmed),
        t.selected('FRIEND-ADDED') && observe(t, 'FRIEND-ADDED', async () => { await c.sync(); return c.friend() === true }),
      ])
    },
  },
  {
    ids: ['FRIEND-03','FRIEND-ACCEPT'],
    async run (t) {
      const target = t.cfg.inboundFriendTarget ?? t.cfg.friendSearchTarget
      if (!target?.id && !target?.name && !target?.handle && !target?.phone) return
      const hello = 'tck:hello:' + crypto.randomUUID()
      const request = new Promise<Friendship>(resolve => {
        t.session.bot.addEventListener('friendship', ({ detail: f }) => {
          if (f.type() !== types.Friendship.Receive || f.hello() !== hello) return
          const c = f.contact()
          if (c.friend()) return
          if (target.id) {
            if (c.id === target.id) resolve(f)
          } else if (target.handle) {
            if (c.handle() === target.handle) resolve(f)
          } else if (target.phone) {
            const phone = target.phone
            void c.phone().then(numbers => {
              if (numbers.includes(phone)) resolve(f)
            }).catch(() => undefined)
          } else if (c.name() === target.name) resolve(f)
        }, { signal: t.signal })
      })
      t.attempting?.('FRIEND-03')
      const incoming = await t.session.act({
        wait: request, prompt: 'Send a friend request with greeting ' + hello,
        mock: w => { w.mocker.receiveFriendship(w.stranger, hello, types.Friendship.Receive) },
      })
      t.record('FRIEND-03', 'PASS')
      if (!t.selected('FRIEND-ACCEPT')) return
      t.signal.throwIfAborted()
      t.attempting?.('FRIEND-ACCEPT')
      const c = incoming.contact()
      await c.sync()
      if (c.friend() !== false) return
      t.signal.throwIfAborted()
      await incoming.accept()
      await observe(t, 'FRIEND-ACCEPT', async () => { await c.sync(); return c.friend() === true })
    },
  },
]
