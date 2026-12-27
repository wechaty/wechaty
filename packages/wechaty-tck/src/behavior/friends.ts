/** Separate search, request delivery, confirmation and refreshed relationship.
 * Only accept the configured participant with this run's greeting. */
import { types, type Contact, type Friendship } from 'wechaty'
import { withWatchdog } from '../helpers.ts'
import { single } from './accounts.ts'
import { observe, type Trial } from './pilot.ts'
import type { Scenario } from './runner.ts'

/** A timed-out operation may still own the shared bot. Drain before reuse. */
function bounded<T> (t: Trial, operation: Promise<T>) {
  t.defer?.(async () => { await operation.catch(() => undefined) })
  return withWatchdog(operation, t.timeout)
}

/** An editable phone book entry is not an account identifier. */
function matches (c: Contact, target: { id?: string, handle?: string, name?: string }) {
  if (target.id) return target.id === c.id
  if (target.handle) return target.handle === c.handle()
  return !target.name || target.name === c.name()
}

/** Only a configured ID or account handle can authorize a friendship write. */
async function stranger (t: Trial) {
  const target = t.cfg.friendSearchTarget
  if (!target?.id && !target?.handle) return
  let failure: { error: unknown } | undefined
  for (const key of ['id', 'phone', 'handle'] as const) {
    const value = target[key]
    if (!value) continue
    t.signal.throwIfAborted()
    try {
      const c = key === 'id' ? await t.session.bot.Contact.find({ id: value })
        : await t.session.bot.Friendship.search({ [key]: value })
      if (!c) continue
      t.signal.throwIfAborted()
      await c.sync()
      if (matches(c, target) && c.friend() === false) return c
    } catch (error) { failure ??= { error } }
  }
  if (failure) throw failure.error
  return undefined
}

/** Match both the channel and the intended account where the fixture supplies a name. */
function search (id: string, key: 'phone' | 'handle') {
  return single(id, async t => {
    const target = t.cfg.friendSearchTarget
    if (!target?.[key]) return
    const found = await t.session.bot.Friendship.search(key === 'phone' ? { phone: target[key] } : { handle: target[key] })
    if (!found) return false
    if (!target.id) await found.sync()
    if (!matches(found, target)) return false
    if (target.id || target.name || target.handle) return true
    return undefined
  })
}

export const friends: Scenario[] = [
  search('FRIEND-01','handle'), search('FRIEND-PHONE','phone'),
  {
    ids: ['FRIEND-02','FRIEND-ADDED','FRIEND-CONFIRM'],
    // Up to three lookup/refresh pairs, send, receipt, prompt and final observation.
    phases: 10,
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
        if (f.type() !== types.Friendship.Confirm || f.contact().id !== c.id) return
        const greeting = f.hello()
        if (greeting === '' || greeting === hello) confirmed = true
      }, { signal: t.signal })
      t.signal.throwIfAborted()
      t.attempting?.(received ? 'FRIEND-02' : t.selected('FRIEND-ADDED') ? 'FRIEND-ADDED' : 'FRIEND-CONFIRM')
      let failed: { error: unknown } | undefined
      try {
        await bounded(t, s.bot.Friendship.add(c, { hello }))
      } catch (error) { failed = { error } } finally {
        // The peer may have received the request before the sender lost its reply.
        if (received) await observe(t, 'FRIEND-02', received)
      }
      if (failed && !accept) throw failed.error
      if (!accept || t.signal.aborted) return
      t.attempting?.(t.selected('FRIEND-ADDED') ? 'FRIEND-ADDED' : 'FRIEND-CONFIRM')
      try {
        // A peer can accept before the sender loses the reply. Never prompt twice.
        if (failed) throw failed.error
        await bounded(t, s.act({
          prompt: 'Designated stranger: accept the request with greeting ' + hello,
          mock: w => w.acceptRequest?.(hello),
          wait: Promise.resolve(),
        }))
      } finally {
        // A prompt failure must remain visible without erasing delivered evidence.
        await Promise.all([
          t.selected('FRIEND-CONFIRM') && observe(t, 'FRIEND-CONFIRM', () => confirmed),
          t.selected('FRIEND-ADDED') && observe(t, 'FRIEND-ADDED', async () => { await c.sync(); return c.friend() === true }),
        ])
      }
    },
  },
  {
    ids: ['FRIEND-03','FRIEND-ACCEPT'],
    phases: 4, // Prompt and receipt share a deadline, then refresh, accept and read back.
    async run (t) {
      const target = t.cfg.inboundFriendTarget ?? t.cfg.friendSearchTarget
      if (!target?.id && !target?.name && !target?.handle) return
      if (!t.selected('FRIEND-03') && !target.id && !target.handle) return
      const hello = 'tck:hello:' + crypto.randomUUID()
      let refreshError: unknown
      const refreshing = new Set<Promise<void>>()
      t.defer?.(async () => { await Promise.all(refreshing) })
      let failure: { error: unknown } | undefined
      let incoming: Friendship | undefined
      const end = Date.now() + t.timeout
      const request = new Promise<Friendship>((resolve, reject) => {
        t.signal.addEventListener('abort', () => reject(t.signal.reason), { once: true })
        // Commit the first match before a synchronous prompt failure can unwind.
        const receive = (f: Friendship) => {
          if (incoming || t.signal.aborted || Date.now() >= end) return
          incoming = f
          t.record('FRIEND-03', 'PASS')
          resolve(f)
        }
        t.session.bot.addEventListener('friendship', ({ detail: f }) => {
          if (incoming || failure || f.type() !== types.Friendship.Receive || f.hello() !== hello) return
          const c = f.contact()
          if (target.id) {
            if (matches(c, target)) receive(f)
          } else {
            const refresh = c.sync().then(() => { if (matches(c, target)) receive(f) }).catch(error => { refreshError = error }).finally(() => {
              refreshing.delete(refresh)
              if (failure && !refreshing.size && !incoming) reject(refreshError ?? failure.error)
            })
            refreshing.add(refresh)
          }
        }, { signal: t.signal })
      })
      t.attempting?.('FRIEND-03')
      const wait = withWatchdog(request, t.timeout)
        .catch(error => { throw refreshError ?? error })
      // A rejected receipt must not short-circuit an adapter's Promise.all
      // while its prompt callback is still running. Score the original wait below.
      const settled = wait.catch(() => undefined)
      try {
        await bounded(t, t.session.act({
          wait: settled, prompt: 'Send a friend request with greeting ' + hello,
          mock: w => { w.mocker.receiveFriendship(w.stranger, hello, types.Friendship.Receive) },
        }))
        await wait
      } catch (error) {
        failure = { error }
        // Finish only candidates received before the prompt failed, within the original deadline.
        if (!incoming && refreshing.size) await wait.catch(() => undefined)
        if (!incoming) throw error
      }
      // Only the correlated event authorizes acceptance, even if the prompt fails.
      if (incoming && t.selected('FRIEND-ACCEPT') && (target.id || target.handle)) {
        t.signal.throwIfAborted()
        t.attempting?.('FRIEND-ACCEPT')
        try {
          const c = incoming.contact()
          await bounded(t, c.sync())
          if (matches(c, target) && c.friend() === false) {
            t.signal.throwIfAborted()
            await bounded(t, incoming.accept())
            await observe(t, 'FRIEND-ACCEPT', async () => { await c.sync(); return c.friend() === true })
          } else if (failure) t.record('FRIEND-ACCEPT', 'NOT_RUN')
        } catch (error) {
          if (!failure) throw error
          t.record('FRIEND-ACCEPT', 'FAIL', error)
        }
      }
      if (failure) throw failure.error
    },
  },
]
