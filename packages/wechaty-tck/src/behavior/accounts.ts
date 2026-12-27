import { ScanStatus } from 'wechaty'
/** Account state is verified through refreshed SDK reads. Write tests restore
 * the exact original value even when verification fails. */
import { GError, Code } from 'gerror'
import { captureBotError, withWatchdog } from '../helpers.ts'
import type { Scenario } from './runner.ts'
import { observe, type Trial } from './pilot.ts'

/** A fresh session isolates independent reads and opt-in changes. */
export function single (id: string, check: (t: Trial) => Promise<boolean | undefined>): Scenario {
  return { ids: [id], async run (t) {
    const result = await check(t)
    if (result !== undefined) t.record(id, result ? 'PASS' : 'FAIL')
  } }
}

/** Avoid tests passing on the initial value. Re-read after both writes. */
async function change<T> (t: Trial, read: () => Promise<T>, write: (v: T) => Promise<void>, next: (v: T) => T, valid?: (v: T) => boolean) {
  const original = await read()
  if (valid && !valid(original)) return false
  const target = next(original)
  t.signal.throwIfAborted()
  let pending: Promise<void> | undefined
  let unchanged = false
  const restore = async () => {
    // Allow a delayed commit to settle before rolling it back. A provider
    // without cancellation cannot guarantee recovery beyond this budget.
    let uncertain = false
    if (pending) {
      try { await withWatchdog(pending.catch(() => undefined), Math.max(1, Math.floor(t.timeout / 2))) }
      catch { uncertain = true }
    }
    if (unchanged) return
    await write(original)
    if (JSON.stringify(await read()) !== JSON.stringify(original) || uncertain) {
      throw new GError('Account restoration failed', { code: Code.Internal })
    }
  }
  // Register before mutation. A write may take effect and then never resolve.
  t.defer?.(restore)
  try {
    pending = write(target)
    try { await pending }
    catch (error) {
      if (!t.signal.aborted) {
        try { unchanged = JSON.stringify(await withWatchdog(read(), t.timeout)) === JSON.stringify(original) }
        catch { /* Unknown state requires compensation. */ }
      }
      throw error
    }
    t.signal.throwIfAborted()
    return JSON.stringify(await read()) === JSON.stringify(target)
  } finally {
    if (!t.defer) await restore()
  }
}

const peer = (t: Trial) => t.cfg.findResponder(t.session.bot)

export const accounts: Scenario[] = [
  {
    ids: ['AUTH-01', 'AUTH-LOGIN', 'AUTH-READY', 'AUTH-EVENT', 'AUTH-QR'],
    autoLogin: false,
    async run (t) {
      const s = t.session
      let scanned = false
      let login = false
      s.bot.addEventListener('scan', e => { if (!login && !s.bot.isLoggedIn && e.detail.status === ScanStatus.Waiting && e.detail.qrcode?.trim()) scanned = true }, { signal: t.signal })
      s.bot.addEventListener('login', () => { login = true }, { signal: t.signal })
      const cold = !s.bot.isLoggedIn
      t.attempting?.('AUTH-01')
      const started = s.bot.start()
      if (!['AUTH-LOGIN', 'AUTH-READY', 'AUTH-EVENT', 'AUTH-QR'].some(t.selected)) {
        await started
        t.record('AUTH-01', cold ? 'PASS' : 'FAIL')
        return
      }
      let failure: { error: unknown } | undefined
      try {
        await s.act({
          prompt: 'Authenticate the test account.',
          mock: async w => { await started; w.mocker.scan('tck:scan'); await w.loginReady() },
          wait: started.then(() => t.record('AUTH-01', cold ? 'PASS' : 'FAIL')),
        })
      } catch (error) {
        if (!login && !s.bot.isLoggedIn) {
          if (scanned) t.record('AUTH-QR', 'PASS')
          throw error
        }
        failure = { error }
      }
      await Promise.all([
        t.selected('AUTH-LOGIN') && observe(t, 'AUTH-LOGIN', () => s.bot.isLoggedIn),
        t.selected('AUTH-EVENT') && observe(t, 'AUTH-EVENT', () => login),
        t.selected('AUTH-QR') && observe(t, 'AUTH-QR', () => scanned),
        t.selected('AUTH-READY') && observe(t, 'AUTH-READY', async () => { await s.bot.ready({ signal: t.signal }); return true }),
      ])
      if (failure) throw failure.error
    },
  },
  single('AUTH-SELF', async ({ session: { bot } }) => Boolean(bot.currentUser.id)),
  single('AUTH-02', async ({ session: { bot } }) => { await bot.currentUser.sync(); return Boolean(bot.currentUser.name()) }),
  single('AUTH-NAME', async t => {
    const { session: { bot }, cfg } = t
    if (cfg.readOnlyProfile) return
    const self = bot.currentUser
    return change(t, async () => { await self.sync(); return self.name() },
      async name => { await self.name(name) }, old => old === 'TCK Bot' ? 'TCK Bot 2' : 'TCK Bot', old => Boolean(old.trim()))
  }),
  single('AUTH-03', async ({ cfg, session: { bot } }) => {
    if (cfg.sharedBot) return
    const active = bot.isLoggedIn
    await bot.stop()
    return active && !bot.isLoggedIn
  }),
  single('CONTACT-01', async t => {
    const id = (await peer(t)).id
    return (await t.session.bot.Contact.find({ id }))?.id === id
  }),
  single('CONTACT-LIST', async t => {
    const id = (await peer(t)).id
    return (await t.session.bot.Contact.findAll()).some(c => c.id === id)
  }),
  single('CONTACT-02', async t => {
    const c = await peer(t)
    await c.sync()
    const value = await c.alias()
    return t.cfg.expectedAlias === undefined ? value === null || value === undefined || typeof value === 'string' : value === t.cfg.expectedAlias
  }),
  single('CONTACT-ALIAS', async t => {
    const c = await peer(t)
    return change(t, async () => { await c.sync(); return await c.alias() ?? null },
      async v => { await captureBotError(t.session.bot, () => v === null ? c.alias(null) : c.alias(v)) }, () => 'TCK-' + crypto.randomUUID().slice(0, 8),
      v => t.cfg.expectedAlias === undefined || v === t.cfg.expectedAlias)
  }),
  single('CONTACT-PHONE', async t => {
    const c = await peer(t)
    await c.sync()
    const values = await c.phone()
    return t.cfg.expectedPhone === undefined ? Array.isArray(values) : values.includes(t.cfg.expectedPhone)
  }),
  single('CONTACT-PHONE-WRITE', async t => {
    const c = await peer(t)
    return change(t, async () => { await c.sync(); return [...await c.phone()] },
      v => captureBotError(t.session.bot, () => c.phone([...v])), old => [...old, old.includes('+15550105') ? '+15550106' : '+15550105'],
      v => t.cfg.expectedPhone === undefined || v.includes(t.cfg.expectedPhone))
  }),
  {
    ids: ['CONTACT-03', 'TAG-ADD', 'TAG-LIST', 'TAG-REMOVE'],
    async run (t) {
      const c = await peer(t)
      const tag = await t.session.bot.Tag.get('tck-' + crypto.randomUUID().slice(0, 8))
      if (!tag) { t.record('CONTACT-03', 'FAIL'); return }
      const assigned = async () => (await c.tags()).some(item => item.id === tag.id)
      if (await assigned()) return
      t.signal.throwIfAborted()
      let pending: Promise<unknown> | undefined
      const restore = async () => {
        let uncertain = false
        if (pending) {
          try { await withWatchdog(pending.catch(() => undefined), Math.max(1, Math.floor(t.timeout / 2))) }
          catch { uncertain = true }
        }
        try {
          const check = () => withWatchdog(assigned(), Math.max(1, Math.floor(t.timeout / 8)))
          if (await check().catch(() => true)) await withWatchdog(tag.remove(c), Math.max(1, Math.floor(t.timeout / 8)))
          if (await check()) throw new GError("Tag restoration failed", { code: Code.Internal })
        } finally {
          // Reserve time for deletion even if the pre-delete account view stalls.
          const list = () => t.session.bot.Contact.tags().then(tags => tags.map(item => item.id))
          const independent = t.session.accountHasTag
          let before: string[]
          let seen: boolean
          try {
            before = await withWatchdog(list(), Math.max(1, Math.floor(t.timeout / 8)))
            // A members-only account list hides detached tags. Use the same
            // independent observer on both sides of deletion when available.
            seen = independent ? independent(tag.id) === true : before.includes(tag.id)
          } finally {
            await withWatchdog(t.session.bot.Tag.delete(tag), Math.max(1, Math.floor(t.timeout / 4)))
          }
          const after = await list()
          const verified = independent ? independent(tag.id) === false
            : before.some(id => id !== tag.id && after.includes(id))
          if (!seen || after.includes(tag.id) || !verified) {
            throw new GError('Temporary tag deletion unverified', { code: Code.Internal })
          }
        }
        if (uncertain) throw new GError('Tag assignment still pending', { code: Code.Internal })
      }
      t.defer?.(restore)
      try {
        t.attempting?.(t.selected('TAG-ADD') ? 'TAG-ADD' : 'CONTACT-03')
        pending = tag.add(c)
        await pending
        t.signal.throwIfAborted()
        const added = await assigned()
        t.record('CONTACT-03', added ? 'PASS' : 'FAIL')
        t.record('TAG-ADD', added ? 'PASS' : 'FAIL')
        if (added && t.selected('TAG-LIST')) {
          await observe(t, 'TAG-LIST', assigned, true)
        }
        if (added && t.selected('TAG-REMOVE')) {
          t.attempting?.('TAG-REMOVE')
          await tag.remove(c)
          t.record('TAG-REMOVE', await assigned() ? 'FAIL' : 'PASS')
        }
      } finally {
        if (!t.defer) await restore()
      }
    },
  },
]
