/** Account state is verified through refreshed SDK reads. Write tests restore
 * the exact original value even when verification fails. */
import { GError, Code } from 'gerror'
import { captureBotError } from '../helpers.ts'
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
async function change<T> (read: () => Promise<T>, write: (v: T) => Promise<void>, next: (v: T) => T) {
  const original = await read()
  const target = next(original)
  let changed = false
  try {
    await write(target)
    changed = JSON.stringify(await read()) === JSON.stringify(target)
  } finally {
    await write(original)
    if (JSON.stringify(await read()) !== JSON.stringify(original)) changed = false
  }
  return changed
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
      s.bot.addEventListener('scan', e => { if (!login && e.detail.qrcode) scanned = true }, { signal: t.signal })
      s.bot.addEventListener('login', () => { login = true }, { signal: t.signal })
      const cold = !s.bot.isLoggedIn
      const started = s.bot.start()
      await s.act({
        prompt: 'Authenticate the test account.',
        mock: async w => { await started; w.mocker.scan('tck:scan'); await w.loginReady() },
        wait: started.then(() => t.record('AUTH-01', cold ? 'PASS' : 'FAIL')),
      })
      await Promise.all([
        t.selected('AUTH-LOGIN') && observe(t, 'AUTH-LOGIN', () => s.bot.isLoggedIn),
        t.selected('AUTH-EVENT') && observe(t, 'AUTH-EVENT', () => login),
        t.selected('AUTH-QR') && observe(t, 'AUTH-QR', () => scanned),
        t.selected('AUTH-READY') && observe(t, 'AUTH-READY', async () => { await s.bot.ready(); return true }),
      ])
    },
  },
  single('AUTH-SELF', async ({ session: { bot } }) => Boolean(bot.currentUser.id)),
  single('AUTH-02', async ({ session: { bot } }) => Boolean(bot.currentUser.name())),
  single('AUTH-NAME', async ({ session: { bot }, cfg }) => {
    if (cfg.readOnlyProfile) return
    const self = bot.currentUser
    return change(async () => { await self.sync(); return self.name() },
      async name => { await self.name(name) }, old => old === 'TCK Bot' ? 'TCK Bot 2' : 'TCK Bot')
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
    return t.cfg.expectedAlias === undefined ? typeof value === 'string' : value === t.cfg.expectedAlias
  }),
  single('CONTACT-ALIAS', async t => {
    const c = await peer(t)
    return change(async () => { await c.sync(); return await c.alias() ?? null },
      async v => { await captureBotError(t.session.bot, () => v === null ? c.alias(null) : c.alias(v)) }, () => 'TCK-' + crypto.randomUUID().slice(0, 8))
  }),
  single('CONTACT-PHONE', async t => {
    const c = await peer(t)
    await c.sync()
    const values = await c.phone()
    return t.cfg.expectedPhone === undefined ? values.length > 0 : values.includes(t.cfg.expectedPhone)
  }),
  single('CONTACT-PHONE-WRITE', async t => {
    const c = await peer(t)
    return change(async () => { await c.sync(); return [...await c.phone()] },
      v => captureBotError(t.session.bot, () => c.phone([...v])), old => [old[0] === '+15550199' ? '+15550198' : '+15550199'])
  }),
  {
    ids: ['CONTACT-03', 'TAG-ADD', 'TAG-LIST', 'TAG-REMOVE'],
    async run (t) {
      const c = await peer(t)
      const tag = await t.session.bot.Tag.get('tck-' + crypto.randomUUID().slice(0, 8))
      t.record('CONTACT-03', tag?.id ? 'PASS' : 'FAIL')
      if (!tag || !['TAG-ADD', 'TAG-LIST', 'TAG-REMOVE'].some(t.selected)) return
      const assigned = async () => (await c.tags()).some(item => item.id === tag.id)
      if (await assigned()) return
      let added = false
      try {
        await tag.add(c)
        added = await assigned()
        t.record('TAG-ADD', added ? 'PASS' : 'FAIL')
        if (added && t.selected('TAG-LIST')) t.record('TAG-LIST', await assigned() ? 'PASS' : 'FAIL')
      } finally {
        await tag.remove(c)
        const removed = !await assigned()
        if (added && t.selected('TAG-REMOVE')) t.record('TAG-REMOVE', removed ? 'PASS' : 'FAIL')
        else if (!removed) throw new GError('Tag restoration failed', { code: Code.Internal })
      }
    },
  },
]
