/** Separate search, request delivery, confirmation and refreshed relationship.
 * Only accept the configured participant with this run's greeting. */
import { types, type Friendship } from 'wechaty'
import { single } from './accounts.ts'
import { observe, type Trial } from './pilot.ts'
import type { Scenario } from './runner.ts'

/** Resolve only the configured stranger before a write. */
async function stranger (t: Trial, inbound = false) {
  const target = (inbound && t.cfg.inboundFriendTarget) || t.cfg.friendSearchTarget
  if (!target || (!target.handle && !target.phone)) return
  const c = await t.session.bot.Friendship.search(target.handle ? { handle: target.handle } : { phone: target.phone! })
  if (!c || (target.name && c.name() !== target.name) || c.friend()) return
  return c
}

/** Match both the channel and the intended account where the fixture supplies a name. */
function search (id: string, key: 'phone' | 'handle') {
  return single(id, async t => {
    const target = t.cfg.friendSearchTarget
    if (!target?.[key]) return
    const found = await t.session.bot.Friendship.search(key === 'phone' ? { phone: target[key] } : { handle: target[key] })
    return Boolean(found && (!target.name || found.name() === target.name))
  })
}

export const friends: Scenario[] = [
  search('FRIEND-01','handle'), search('FRIEND-PHONE','phone'),
  {
    ids: ['FRIEND-02','FRIEND-ADDED','FRIEND-CONFIRM'],
    async run (t) {
      const s = t.session
      const c = await stranger(t)
      if (!c || !s.observeFriendRequest) return
      const hello = 'tck:add-friend:' + crypto.randomUUID()
      const received = s.observeFriendRequest(c.id, hello)
      let confirmed = false
      s.bot.addEventListener('friendship', ({ detail: f }) => {
        if (f.type() === types.Friendship.Confirm && f.contact().id === c.id) confirmed = true
      }, { signal: t.signal })
      t.signal.throwIfAborted()
      await s.bot.Friendship.add(c, { hello })
      await Promise.all([
        observe(t, 'FRIEND-02', received),
        t.selected('FRIEND-CONFIRM') && observe(t, 'FRIEND-CONFIRM', () => confirmed),
        t.selected('FRIEND-ADDED') && observe(t, 'FRIEND-ADDED', async () => { await c.sync(); return c.friend() === true }),
      ])
    },
  },
  {
    ids: ['FRIEND-03','FRIEND-ACCEPT'],
    async run (t) {
      const c = await stranger(t, true)
      if (!c) return
      const hello = 'tck:hello:' + crypto.randomUUID()
      const request = new Promise<Friendship>(resolve => {
        t.session.bot.addEventListener('friendship', ({ detail: f }) => {
          if (f.type() === types.Friendship.Receive && f.contact().id === c.id && f.hello() === hello) resolve(f)
        }, { signal: t.signal })
      })
      const incoming = await t.session.act({
        wait: request, prompt: 'Send a friend request with greeting ' + hello,
        mock: w => { w.mocker.receiveFriendship(w.stranger, hello, types.Friendship.Receive) },
      })
      t.record('FRIEND-03', 'PASS')
      if (!t.selected('FRIEND-ACCEPT')) return
      await incoming.accept()
      await observe(t, 'FRIEND-ACCEPT', async () => { await c.sync(); return c.friend() === true })
    },
  },
]
