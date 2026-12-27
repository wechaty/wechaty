/** Exercise all account contracts in each runtime, including the restoration path. */
import { ScanStatus } from 'wechaty'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import mock from '../presets/mock.ts'
import { execute } from './runner.ts'
import { accounts } from './accounts.ts'

const ids = accounts.flatMap(s => s.ids)

test('account and contact scenarios produce 19 independent successes', async () => {
  const r = await execute(mock, ids, accounts)
  assert.deepEqual(r.errors, [])
  assert.equal(r.results.filter(c => c.status === 'PASS').length, 19)
})

test('silent alias writes fail while restoration failures remain visible separately', async () => {
  for (const fail of [1,2]) {
    const cfg = { ...mock, async createSession () {
      const s = await mock.createSession()
      const p = s.bot.puppet
      const original = p.contactAlias.bind(p)
      let writes = 0
      Object.assign(p, { contactAlias: async (id: string, value?: string | null) => {
        if (value === undefined) return original(id)
        if (++writes !== fail) return original(id, value)
      } })
      return s
    } }
    const r = await execute(cfg, ids, accounts, /CONTACT-ALIAS/)
    assert.equal(r.errors.length, fail === 1 ? 0 : 1)
    assert.equal(r.results[0]?.status, fail === 1 ? 'FAIL' : 'PASS')
  }
})

test('a name write that applies then stalls is rolled back before disposal', { timeout: 5000 }, async () => {
  const calls: string[] = []
  const r = await execute({ ...mock, timeout: 600, negativeObservationMs: 20, async createSession () {
    const s = await mock.createSession()
    const p = s.bot.puppet
    const write = p.contactSelfName.bind(p)
    p.contactSelfName = async value => {
      await write(value)
      if (value === 'TCK Bot') {
        calls.push('applied')
        await new Promise<void>(() => {})
      }
      calls.push('restored')
    }
    const dispose = s[Symbol.asyncDispose].bind(s)
    s[Symbol.asyncDispose] = async () => { calls.push('dispose'); await dispose() }
    return s
  } }, ids, accounts, /^AUTH-NAME$/)
  assert.equal(r.results[0]?.status, 'FAIL')
  assert.equal(r.errors.length, 1, 'unsettled remote write makes recovery uncertain')
  assert.deepEqual(calls, ['applied','restored','dispose'])
})

test('stalled assignment still removes the tag and deletes the fixture', { timeout: 5000 }, async () => {
  const calls: string[] = []
  const r = await execute({ ...mock, timeout: 800, negativeObservationMs: 10, async createSession () {
    const s = await mock.createSession()
    const p = s.bot.puppet
    const add = p.tagContactAdd.bind(p)
    const remove = p.tagContactRemove.bind(p)
    const drop = p.tagContactDelete.bind(p)
    p.tagContactAdd = async (...args) => { await add(...args); calls.push('add'); await new Promise<void>(() => {}) }
    p.tagContactRemove = async (...args) => { await remove(...args); calls.push('remove') }
    p.tagContactDelete = async (...args) => { await drop(...args); calls.push('delete') }
    return s
  } }, ids, accounts, /^TAG-ADD$/)
  assert.equal(r.results[0]?.status, 'FAIL')
  assert.deepEqual(calls, ['add','remove','delete'])
})

test('a tag committed after abort is removed before deletion', { timeout: 5000 }, async () => {
  const calls: string[] = []
  const tag = accounts.find(s => s.ids.includes('TAG-ADD'))!
  const r = await execute({ ...mock, timeout: 400, negativeObservationMs: 10 }, tag.ids, [{
    ids: tag.ids,
    async run (t) {
      const p = t.session.bot.puppet
      const add = p.tagContactAdd.bind(p)
      const remove = p.tagContactRemove.bind(p)
      const drop = p.tagContactDelete.bind(p)
      p.tagContactAdd = async (...args) => {
        await new Promise<void>(resolve => t.signal.addEventListener('abort', () => setTimeout(resolve, 5), { once: true }))
        await add(...args)
        calls.push('add')
      }
      p.tagContactRemove = async (...args) => { await remove(...args); calls.push('remove') }
      p.tagContactDelete = async (...args) => { await drop(...args); calls.push('delete') }
      await tag.run(t)
    },
  }], /^TAG-ADD$/)
  assert.equal(r.results[0]?.status, 'FAIL')
  assert.deepEqual(r.errors, [])
  assert.deepEqual(calls, ['add','remove','delete'])
})

test('rejected unchanged profile write leaves other checks runnable', async () => {
  const r = await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    s.bot.puppet.contactSelfName = async () => { throw new Error('denied') }
    return s
  } }, ids, accounts, /^AUTH-NAME$|^CONTACT-01$/)
  assert.deepEqual(r.results.map(x => x.status), ['FAIL','PASS'])
  assert.deepEqual(r.errors, [])
})

test('startup and known contact lookup require neither login prompts nor enumeration', async () => {
  const r = await execute({ ...mock, async createSession (options) {
    const s = await mock.createSession(options)
    s.act = async () => { throw new Error('unexpected prompt') }
    s.bot.puppet.contactList = async () => { throw new Error('no list') }
    return s
  } }, ids, accounts, /^AUTH-01$|^CONTACT-01$/)
  assert.deepEqual(r.results.map(x => x.status), ['PASS','PASS'])
  assert.deepEqual(r.errors, [])
})

test('contradictory rollback values prevent contact writes', async () => {
  const r = await execute({ ...mock, expectedAlias: 'other', expectedPhone: 'missing' }, ids, accounts, /^CONTACT-(ALIAS|PHONE-WRITE)$/)
  assert.deepEqual(r.results.map(x => x.status), ['FAIL','FAIL'])
})

test('failed tag listing does not prevent removal', async () => {
  const r = await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    const list = s.bot.puppet.tagContactList.bind(s.bot.puppet)
    let reads = 0
    s.bot.puppet.tagContactList = async id => {
      if (id && ++reads === 3) throw new Error('list unavailable')
      return list(id)
    }
    return s
  } }, ids, accounts, /^TAG-/)
  assert.deepEqual(r.results.map(x => x.status), ['PASS','FAIL','PASS'])
})

test('lost listing still attempts tag removal and deletion', async () => {
  const calls: string[] = []
  const r = await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    const p = s.bot.puppet
    const list = p.tagContactList.bind(p)
    let reads = 0
    p.tagContactList = async id => {
      if (id && ++reads > 1) throw new Error('lost listing')
      return list(id)
    }
    p.tagContactRemove = async () => { calls.push('remove') }
    p.tagContactDelete = async () => { calls.push('delete') }
    return s
  } }, ids, accounts, /^TAG-ADD$/)
  assert.deepEqual(calls, ['remove','delete'])
  assert.equal(r.errors.length, 1)
})

test('acknowledged writes always restore even while reads show the old value', async () => {
  const calls: string[] = []
  const r = await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    s.bot.puppet.contactSelfName = async name => { calls.push(name) }
    return s
  } }, ids, accounts, /^AUTH-NAME$/)
  assert.equal(r.results[0]?.status, 'FAIL')
  assert.equal(calls.length, 2)
})

test('a hanging tag list fails independently and a broken baseline blocks assignment', async () => {
  for (const failAt of [1, 3]) {
    const r = await execute({ ...mock, timeout: 80, negativeObservationMs: 10, async createSession () {
      const s = await mock.createSession()
      const list = s.bot.puppet.tagContactList.bind(s.bot.puppet)
      let reads = 0
      s.bot.puppet.tagContactList = async id => {
        if (id && ++reads === failAt) return new Promise<string[]>(() => {})
        return list(id)
      }
      return s
    } }, ids, accounts, /^TAG-/)
    assert.deepEqual(r.results.map(x => x.status), failAt === 1 ? ['NOT_RUN','NOT_RUN','NOT_RUN'] : ['PASS','FAIL','PASS'])
  }
})

test('missing original name prevents writes and hanging removal still deletes the fixture', async () => {
  let writes = 0
  let deletes = 0
  const r = await execute({ ...mock, timeout: 150, async createSession () {
    const s = await mock.createSession()
    const self = s.bot.currentUser
    Object.assign(self, { name: (value?: string) => { if (value !== undefined) writes++; return '' } })
    const p = s.bot.puppet
    const remove = p.tagContactRemove.bind(p)
    const drop = p.tagContactDelete.bind(p)
    p.tagContactRemove = async (...args) => { await remove(...args); await new Promise<void>(() => {}) }
    p.tagContactDelete = async (...args) => { deletes++; await drop(...args) }
    return s
  } }, ids, accounts, /^AUTH-NAME$|^TAG-ADD$/)
  assert.equal(writes, 0)
  assert.equal(deletes, 1)
  assert.deepEqual(r.results.map(row => row.status), ['FAIL','PASS'])
  assert.equal(r.errors.length, 1)
})

test('a cancelled scan cannot earn QR credit and silent tag deletion leaves a cleanup error', async () => {
  const r = await execute({ ...mock, timeout: 200, async createSession (options) {
    const s = await mock.createSession(options)
    const world = s.world!
    const scan = world.mocker.scan.bind(world.mocker)
    world.mocker.scan = code => scan(code, ScanStatus.Cancel)
    s.bot.puppet.tagContactDelete = async () => {}
    return s
  } }, ids, accounts, /^AUTH-(LOGIN|QR|READY)$|^TAG-ADD$/)
  assert.deepEqual(r.results.map(x => x.status), ['PASS','PASS','FAIL','PASS'])
  assert.equal(r.errors.length, 1)
})

test('a late authentication helper error preserves login evidence', async () => {
  const r = await execute({ ...mock, async createSession (options) {
    const s = await mock.createSession(options)
    const act = s.act.bind(s)
    const loggedIn = new Promise<void>(resolve => s.bot.addEventListener('login', () => resolve(), { once: true }))
    s.act = async action => { await act(action); await loggedIn; throw new Error('late helper failure') }
    return s
  } }, ids, accounts, /^AUTH-(01|LOGIN|EVENT)$/)
  assert.deepEqual(r.results.map(row => row.status), ['PASS', 'PASS', 'PASS'])
  assert.equal(r.errors.length, 1)
})

test('a late helper error cannot hide a missing scan or lost readiness', async () => {
  const r = await execute({ ...mock, timeout: 300, async createSession (options) {
    const s = await mock.createSession(options)
    s.world!.mocker.scan = () => {}
    const act = s.act.bind(s)
    const ready = new Promise<void>(resolve => s.bot.addEventListener('ready', () => resolve(), { once: true }))
    s.act = async action => {
      await act(action)
      await ready
      s.bot.ready = async () => { throw new Error('no longer ready') }
      throw new Error('late helper failure')
    }
    return s
  } }, ids, accounts, /^AUTH-(LOGIN|READY|QR)$/)
  assert.deepEqual(r.results.map(row => row.status), ['PASS', 'FAIL', 'FAIL'])
  assert.equal(r.errors.length, 1)
})

test('late scans earn no credit and readiness timeout releases later sessions', async () => {
  const r = await execute({ ...mock, timeout: 250, async createSession (options) {
    const s = await mock.createSession(options)
    if (options?.autoLogin === false) {
      const w = s.world!
      const scan = w.mocker.scan.bind(w.mocker)
      w.mocker.scan = () => { w.mocker.login(w.botUser); scan('late') }
      s.bot.ready = async options => new Promise<void>((_, reject) => {
        options?.signal?.addEventListener('abort', () => reject(options.signal?.reason), { once: true })
      })
    }
    return s
  } }, ids, accounts, /^AUTH-(READY|QR|SELF)$/)
  assert.deepEqual(r.results.map(row => row.status), ['FAIL','FAIL','PASS'])
  assert.deepEqual(r.errors, [])
})

test('a silent deletion cannot hide behind an incomplete account tag list', async () => {
  for (const fault of ['healthy', 'healthy-members', 'truthful', 'empty', 'members', 'after', 'observer error']) {
    let deletes = 0
    let kept = false
    const r = await execute({ ...mock, timeout: 500, async createSession () {
      const s = await mock.createSession()
      if (fault === 'observer error') s.accountHasTag = () => { throw new Error('observer failed') }
      if (fault === 'healthy') s.accountHasTag = function (this: typeof s, id) {
        return this.world!.mocker.cacheTagContacts.has(id)
      }
      const p = s.bot.puppet
      const list = p.tagContactList.bind(p)
      const remove = p.tagContactDelete.bind(p)
      p.tagContactDelete = async id => {
        deletes++
        if (fault.startsWith('healthy')) await remove(id)
        kept = (await list()).includes(id)
      }
      p.tagContactList = async id => {
        if (id) return list(id)
        if (fault === 'empty' || (fault === 'after' && deletes)) return []
        const tags = await list()
        return fault.endsWith('members') ? tags.filter(t => s.world!.mocker.cacheTagContacts.get(t)?.size) : tags
      }
      return s
    } }, ids, accounts, /^TAG-/)
    assert.equal(deletes, 1)
    assert.equal(kept, !fault.startsWith('healthy'))
    assert.deepEqual(r.results.map(row => row.status), ['PASS', 'PASS', 'PASS'])
    assert.equal(r.errors.length, fault.startsWith('healthy') ? 0 : 1, fault)
  }
})

test('an untrusted account list cannot certify tag cleanup or authorize another session', async () => {
  for (const mode of ['reference only', 'members after deletion', 'no reference', 'working delete']) {
    let deletes = 0
    let kept = false
    let opened = 0
    const r = await execute({ ...mock, async createSession () {
      opened++
      const s = await mock.createSession()
      delete s.accountHasTag
      const tags = s.world!.mocker.cacheTagContacts
      if (mode !== 'no reference') tags.set('reference', new Set(['ryan']))
      const p = s.bot.puppet
      const list = p.tagContactList.bind(p)
      const drop = p.tagContactDelete.bind(p)
      p.tagContactList = async contact => {
        if (contact) return list(contact)
        if (mode === 'reference only') return ['reference']
        if (mode === 'members after deletion' && deletes) return (await list()).filter(key => tags.get(key)?.size)
        return list()
      }
      p.tagContactDelete = async id => {
        deletes++
        if (mode === 'working delete') await drop(id)
        kept = tags.has(id)
      }
      return s
    } }, [...ids, 'later'], [...accounts, { ids: ['later'], async run (t) { t.record('later', 'PASS') } }], /^(TAG-ADD|later)$/)
    assert.equal(deletes, 1)
    assert.equal(kept, mode !== 'working delete')
    assert.equal(opened, 1, mode)
    assert.deepEqual(r.results.map(row => row.status), ['PASS', 'NOT_RUN'])
    assert.equal(r.errors.length, 1)
  }
})

test('healthy tag deletion and final listing share the remaining cleanup time', async () => {
  const r = await execute({ ...mock, timeout: 1000, async createSession () {
    const s = await mock.createSession()
    const p = s.bot.puppet
    const list = p.tagContactList.bind(p)
    const drop = p.tagContactDelete.bind(p)
    p.tagContactList = async contact => {
      if (!contact) await new Promise(resolve => setTimeout(resolve, 200))
      return list(contact)
    }
    p.tagContactDelete = async id => {
      await new Promise(resolve => setTimeout(resolve, 300))
      await drop(id)
    }
    return s
  } }, ids, accounts, /^TAG-ADD$/)
  assert.equal(r.results[0]?.status, 'PASS')
  assert.deepEqual(r.errors, [])
})
