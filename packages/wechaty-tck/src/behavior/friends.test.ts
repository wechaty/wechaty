/** An unobservable delivery must not block independent state or confirmation.
 * Known participant IDs also keep search faults out of incoming requests. */
import { types } from 'wechaty'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import mock from '../presets/mock.ts'
import { execute } from './runner.ts'
import { friends } from './friends.ts'

const ids = friends.flatMap(s => s.ids)

test('independent search, delivery, confirmation, acceptance and state', async () => {
  const full = await execute(mock, ids, friends)
  assert.deepEqual(full.errors, [])
  assert.equal(full.results.filter(r => r.status === 'PASS').length, 7)
  const r = await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    delete s.observeFriendRequest
    s.bot.puppet.friendshipSearchHandle = async () => null
    s.bot.puppet.friendshipSearchPhone = async () => null
    return s
  } }, ids, friends)
  assert.deepEqual(r.results.map(v => v.status), ['FAIL','FAIL','NOT_RUN','PASS','PASS','PASS','PASS'])
})

test('handle fallback and inbound events work without phone search or a fixture ID', async () => {
  const r = await execute({ ...mock,
    friendSearchTarget: { handle: 'sara_wx', name: 'Sara', phone: '+15550199' },
    inboundFriendTarget: { name: 'Sara' },
    async createSession () {
      const s = await mock.createSession()
      s.bot.puppet.friendshipSearchPhone = async () => { throw new Error('unavailable') }
      return s
    },
  }, ids, friends, /^FRIEND-(02|03)$/)
  assert.deepEqual(r.results.map(x => x.status), ['PASS','PASS'])
})

test('delivery alone does not prompt for acceptance', async () => {
  const r = await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    s.act = async () => { throw new Error('unexpected prompt') }
    return s
  } }, ids, friends, /^FRIEND-02$/)
  assert.equal(r.results[0]?.status, 'PASS')
})

test('failed observer setup leaves confirmation and state independent', async () => {
  const r = await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    s.observeFriendRequest = () => { throw new Error('lost') }
    return s
  } }, ids, friends, /FRIEND-(02|ADDED|CONFIRM)/)
  assert.deepEqual(r.results.map(x => x.status), ['FAIL','PASS','PASS'])
})

test('a wrong phone search result never receives a request', async () => {
  let attempts = 0
  const r = await execute({ ...mock, friendSearchTarget: { phone: '+15550199' }, timeout: 100, async createSession () {
    const s = await mock.createSession()
    s.bot.puppet.friendshipSearchPhone = async () => 'dave'
    s.bot.puppet.friendshipAdd = async () => { attempts++ }
    return s
  } }, ids, friends, /FRIEND-(PHONE|02)/)
  assert.equal(attempts, 0)
  assert.deepEqual(r.results.map(x => x.status), ['NOT_RUN','NOT_RUN'])
})

test('a known phone-search result needs no address book phone and filtered add failures are attributed', async () => {
  const r = await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    const c = await s.bot.Contact.find({ id: "sara" })
    if (c) Object.assign(c, { phone: async () => [] })
    s.bot.puppet.friendshipAdd = async () => { throw new Error('denied') }
    return s
  } }, ids, friends, /FRIEND-(PHONE|ADDED)/)
  assert.deepEqual(r.results.map(x => x.status), ['PASS','FAIL'])
})

test('a display name can identify a greeting but cannot authorize accepting it', async () => {
  const r = await execute({ ...mock, inboundFriendTarget: { name: 'Sara', phone: 'missing' }, timeout: 100, negativeObservationMs: 10 }, ids, friends, /FRIEND-(03|ACCEPT)/)
  assert.deepEqual(r.results.map(x => x.status), ['PASS','NOT_RUN'])
})

test('a failed acceptance prompt cannot erase delivery', async () => {
  const r = await execute({ ...mock, timeout: 200, async createSession () {
    const s = await mock.createSession()
    s.act = async () => { throw new Error('unavailable') }
    return s
  } }, ids, friends, /FRIEND-(02|ADDED)/)
  assert.equal(r.results[0]?.status, 'PASS')
})

test('a stable contact ID survives a changed display name', async () => {
  const r = await execute({ ...mock, timeout: 100, negativeObservationMs: 20,
    inboundFriendTarget: { id: 'sara', name: 'Former name' },
  }, ids, friends, /^FRIEND-03$/)
  assert.equal(r.results[0]?.status, 'PASS')
})

test('stale requests and confirmations cannot stand in for the current greeting', async () => {
  const r = await execute({ ...mock, timeout: 150, async createSession () {
    const s = await mock.createSession()
    const w = s.world!
    const hello = 'tck:add-friend:' + crypto.randomUUID()
    s.bot.puppet.friendshipAdd = async () => {
      w.stranger.emit('friend-request', { hello, receiverId: w.stranger.id, senderId: w.botUser.id })
      w.mocker.receiveFriendship(w.stranger, hello, types.Friendship.Confirm)
    }
    return s
  } }, ids, friends, /FRIEND-(ADDED|CONFIRM)/)
  assert.deepEqual(r.results.map(row => row.status), ['FAIL','FAIL'])
})

test('confirmation already received survives a failed acceptance prompt', async () => {
  const r = await execute({ ...mock, timeout: 300, async createSession () {
    const s = await mock.createSession()
    const act = s.act.bind(s)
    s.act = async options => { await act(options); throw new Error('prompt unavailable') }
    return s
  } }, ids, friends, /FRIEND-(02|ADDED|CONFIRM)/)
  assert.deepEqual(r.results.map(row => row.status), ['PASS','PASS','PASS'])
  assert.equal(r.errors.length, 1)
})

test('incoming receipt survives a failed prompt', async () => {
  const r = await execute({ ...mock, timeout: 300, async createSession () {
    const s = await mock.createSession()
    const act = s.act.bind(s)
    s.act = async options => { await act(options); throw new Error('prompt unavailable') }
    return s
  } }, ids, friends, /FRIEND-03/)
  assert.deepEqual(r.results.map(row => row.status), ['PASS'])
  assert.equal(r.errors.length, 1)
})

test('name-only acceptance never prompts and a late receipt cannot pass', async () => {
  let prompts = 0
  const cfg = { ...mock, timeout: 120, inboundFriendTarget: { name: 'Sara' }, async createSession () {
    const s = await mock.createSession()
    const act = s.act.bind(s)
    s.act = async options => {
      prompts++
      return act({ ...options, mock: async w => {
        await new Promise(resolve => setTimeout(resolve, 240))
        await options.mock?.(w)
      } })
    }
    return s
  } }
  const r = await execute(cfg, ids, friends, /^FRIEND-ACCEPT$/)
  assert.equal(r.results[0]?.status, 'NOT_RUN')
  assert.equal(prompts, 0)
  const late = await execute(cfg, ids, friends, /^FRIEND-03$/)
  assert.equal(late.results[0]?.status, 'FAIL')
})

test('a prompt must drain before session reuse in either direction', async () => {
  for (const id of ['FRIEND-CONFIRM', 'FRIEND-03']) {
    for (const stalled of [true, false]) {
      let settled = false
      const r = await execute({ ...mock, timeout: 300, async createSession () {
        const s = await mock.createSession()
        const act = s.act.bind(s)
        s.act = async options => {
          const result = await act(options)
          if (stalled) return new Promise<never>(() => {})
          await new Promise(resolve => setTimeout(resolve, 400))
          settled = true
          return result
        }
        return s
      } }, [...ids, 'NEXT'], [...friends, { ids: ['NEXT'], async run (t) { t.record('NEXT', settled ? 'PASS' : 'FAIL') } }], new RegExp('^(' + id + '|NEXT)

test('an unrelated refresh failure cannot suppress a later genuine greeting', async () => {
  for (const genuine of [true, false]) {
    let refreshes = 0
    let accepts = 0
    const r = await execute({ ...mock, timeout: 300, inboundFriendTarget: { handle: 'sara_wx' }, async createSession () {
      const s = await mock.createSession()
      const act = s.act.bind(s)
      const accept = s.bot.puppet.friendshipAccept.bind(s.bot.puppet)
      s.bot.puppet.friendshipAccept = async id => { accepts++; await accept(id) }
      s.bot.addEventListener('friendship', ({ detail: f }) => {
        if (f.contact().id === 'dave') f.contact().sync = async () => { refreshes++; throw new Error('unavailable') }
      })
      s.act = opts => act({ ...opts, mock: async w => {
        const hello = opts.prompt.split(' ').at(-1)!
        w.mocker.receiveFriendship(w.decliner, hello, types.Friendship.Receive)
        await new Promise(resolve => setTimeout(resolve, 30))
        if (genuine) await opts.mock?.(w)
      } })
      return s
    } }, ids, friends, /^FRIEND-(03|ACCEPT)$/)
    assert.equal(refreshes, 1)
    assert.deepEqual(r.results.map(row => row.status), genuine ? ['PASS','PASS'] : ['FAIL','NOT_RUN'])
    assert.equal(accepts, genuine ? 1 : 0)
  }
})

test('a verified greeting remains actionable after the prompt fails or stalls', async () => {
  for (const stall of [false, true]) {
    const r = await execute({ ...mock, timeout: 300, async createSession () {
      const s = await mock.createSession()
      const act = s.act.bind(s)
      s.act = async options => {
        await act(options)
        if (stall) return new Promise<never>(() => {})
        throw new Error('prompt unavailable')
      }
      return s
    } }, ids, friends, /^FRIEND-(03|ACCEPT)$/)
    assert.deepEqual(r.results.map(row => row.status), ['PASS','PASS'])
    assert.equal(r.errors.length, stall ? 2 : 1)
  }
})

test('unknown friendship does not authorize a write or prove a transition', async () => {
  let writes = 0
  const r = await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    const p = s.bot.puppet
    const payload = p.contactPayload.bind(p)
    p.contactPayload = async id => {
      const value = await payload(id)
      if (id !== 'sara') return value
      const copy = { ...value }
      delete copy.friend
      return copy
    }
    p.friendshipAdd = async () => { writes++ }
    p.friendshipAccept = async () => { writes++ }
    return s
  } }, ids, friends, /^FRIEND-(ADDED|03|ACCEPT)$/)
  assert.equal(writes, 0)
  assert.deepEqual(r.results.map(row => row.status), ['NOT_RUN','PASS','NOT_RUN'])
})

test('a synchronous verified receipt survives immediate prompt rejection', async () => {
  const r = await execute({ ...mock, timeout: 250, inboundFriendTarget: { id: 'sara' }, async createSession () {
    const s = await mock.createSession()
    s.act = options => {
      let accepted = false
      const detail = {
        type: () => types.Friendship.Receive,
        hello: () => options.prompt.split(' ').at(-1),
        contact: () => ({ id: "sara", sync: async () => {}, friend: () => accepted }),
        accept: async () => { accepted = true },
      }
      s.bot.dispatchEvent(new CustomEvent('friendship', { detail }) as never)
      throw new Error('prompt unavailable')
    }
    return s
  } }, ids, friends, /^FRIEND-(03|ACCEPT)$/)
  assert.deepEqual(r.results.map(row => row.status), ["PASS","PASS"])
  assert.equal(r.errors.length, 1)
})

test('failed acceptance does not erase a separate prompt error', async () => {
  const r = await execute({ ...mock, timeout: 350, async createSession () {
    const s = await mock.createSession()
    const act = s.act.bind(s)
    s.act = async options => { await act(options); throw new Error('prompt unavailable') }
    s.bot.puppet.friendshipAccept = async () => { throw new Error('accept refused') }
    return s
  } }, ids, friends, /^FRIEND-(03|ACCEPT)$/)
  assert.deepEqual(r.results.map(row => row.status), ['PASS','FAIL'])
  assert.equal(r.errors.length, 1)
})

test('an in-flight handle verification survives prompt rejection', async () => {
  const r = await execute({ ...mock, timeout: 250, inboundFriendTarget: { handle: 'sara_wx' }, async createSession () {
    const s = await mock.createSession()
    s.act = options => {
      let accepted = false
      const detail = {
        type: () => types.Friendship.Receive,
        hello: () => options.prompt.split(' ').at(-1),
        contact: () => ({ id: "sara", handle: () => 'sara_wx', sync: async () => { await new Promise(resolve => setTimeout(resolve, 20)) }, friend: () => accepted }),
        accept: async () => { accepted = true },
      }
      s.bot.dispatchEvent(new CustomEvent('friendship', { detail }) as never)
      throw new Error('prompt unavailable')
    }
    return s
  } }, ids, friends, /^FRIEND-(03|ACCEPT)$/)
  assert.deepEqual(r.results.map(row => row.status), ["PASS","PASS"])
  assert.equal(r.errors.length, 1)
})

test('a failed prompt ends when its last unmatched refresh settles', { timeout: 2000 }, async () => {
  const r = await execute({ ...mock, timeout: 3000, inboundFriendTarget: { handle: 'sara_wx' }, async createSession () {
    const s = await mock.createSession()
    s.act = options => {
      const detail = {
        type: () => types.Friendship.Receive,
        hello: () => options.prompt.split(' ').at(-1),
        contact: () => ({ handle: () => 'other', sync: async () => new Promise(resolve => setTimeout(resolve, 20)) }),
      }
      s.bot.dispatchEvent(new CustomEvent('friendship', { detail }) as never)
      throw new Error('prompt unavailable')
    }
    return s
  } }, ids, friends, /^FRIEND-03$/)
  assert.equal(r.results[0]?.status, 'FAIL')
})

test('a duplicate verified greeting does not refresh identity twice', async () => {
  let reads = 0
  const r = await execute({ ...mock, timeout: 500, inboundFriendTarget: { handle: 'sara_wx' }, async createSession () {
    const s = await mock.createSession()
    s.act = async options => {
      const detail = {
        type: () => types.Friendship.Receive,
        hello: () => options.prompt.split(' ').at(-1),
        contact: () => ({ handle: () => 'sara_wx', sync: async () => { reads++ } }),
      }
      s.bot.dispatchEvent(new CustomEvent('friendship', { detail }) as never)
      const receipt = await options.wait
      s.bot.dispatchEvent(new CustomEvent('friendship', { detail }) as never)
      return receipt
    }
    return s
  } }, ids, friends, /^FRIEND-03$/)
  assert.equal(r.results[0]?.status, 'PASS')
  assert.equal(reads, 1)
})

test('a supplied confirmation greeting must match the current request', async () => {
  for (const mode of ['mismatch', 'exact', 'missing']) {
    const r = await execute({ ...mock, timeout: 300, async createSession () {
      const s = await mock.createSession()
      const w = s.world!
      s.bot.puppet.friendshipAdd = async (_, options) => {
        const confirm = (hello: string) => w.mocker.receiveFriendship(w.stranger, hello, types.Friendship.Confirm)
        if (mode === 'missing') confirm('')
        else {
          confirm('met at the conference')
          if (mode === 'exact') {
            const hello = typeof options === 'string' ? options : options?.hello
            assert.ok(hello)
            confirm(hello)
          }
        }
      }
      return s
    } }, ids, friends, /^FRIEND-CONFIRM$/)
    assert.equal(r.results[0]?.status, mode === 'mismatch' ? 'FAIL' : 'PASS', mode)
  }
})

test('failed stranger refresh is surfaced after configured fallbacks run out', async () => {
  const r = await execute({ ...mock, friendSearchTarget: { id: 'sara' }, async createSession () {
    const s = await mock.createSession()
    const c = await s.bot.Contact.find({ id: 'sara' })
    assert.ok(c)
    c.sync = async () => { throw new Error('private lookup failure') }
    return s
  } }, ids, friends, /^FRIEND-(02|ADDED|CONFIRM)$/)
  assert.deepEqual(r.results.map(row => row.status), ['NOT_RUN', 'NOT_RUN', 'NOT_RUN'])
  assert.equal(r.errors.length, 1)
  assert.equal(r.errors[0]?.includes('private'), false)
})

test('filtered outbound confirmation retains lookup, refresh, submission and prompt time', async () => {
  const delay = () => new Promise(resolve => setTimeout(resolve, 170))
  const r = await execute({ ...mock, friendSearchTarget: { id: 'sara' }, timeout: 200, negativeObservationMs: 1, async createSession () {
    const s = await mock.createSession()
    const c = await s.bot.Contact.find({ id: 'sara' })
    assert.ok(c)
    const sync = c.sync.bind(c)
    c.sync = async () => { await delay(); await sync() }
    const add = s.bot.puppet.friendshipAdd.bind(s.bot.puppet)
    s.bot.puppet.friendshipAdd = async (...args) => { await delay(); return add(...args) }
    const act = s.act.bind(s)
    s.act = async options => { await delay(); return act(options) }
    const contact = new Proxy(s.bot.Contact, { get: (target, key) => key === 'find'
      ? async () => { await delay(); return c } : Reflect.get(target, key) })
    Object.defineProperty(s.bot, 'Contact', { value: contact })
    return s
  } }, ids, friends, /^FRIEND-CONFIRM$/)
  assert.equal(r.results[0]?.status, 'PASS')
  assert.deepEqual(r.errors, [])
})

test('filtered inbound acceptance has time for prompt, refresh, accept and readback', async () => {
  // 1.6 s exceeds three 500 ms phases but leaves 100 ms per stage for scheduling.
  const delay = () => new Promise(resolve => setTimeout(resolve, 400))
  const r = await execute({ ...mock, timeout: 500, negativeObservationMs: 1, inboundFriendTarget: { id: 'sara' }, async createSession () {
    const s = await mock.createSession()
    s.act = async options => {
      let accepted = false
      const detail = {
        type: () => types.Friendship.Receive,
        hello: () => options.prompt.split(' ').at(-1),
        contact: () => ({ id: 'sara', sync: delay, friend: () => accepted }),
        accept: async () => { await delay(); accepted = true },
      }
      s.bot.dispatchEvent(new CustomEvent('friendship', { detail }) as never)
      await delay()
      return options.wait
    }
    return s
  } }, ids, friends, /^FRIEND-ACCEPT$/)
  assert.deepEqual(r.results.map(row => row.status), ['PASS'])
  assert.deepEqual(r.errors, [])
})

test('a lost submission acknowledgement cannot erase peer receipt', async () => {
  const r = await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    const add = s.bot.puppet.friendshipAdd.bind(s.bot.puppet)
    s.bot.puppet.friendshipAdd = async (...args) => {
      await add(...args)
      throw new Error('lost acknowledgement')
    }
    return s
  } }, ids, friends, /^FRIEND-02$/)
  assert.equal(r.results[0]?.status, 'PASS')
  assert.equal(r.errors.length, 1)
})

test('a stalled submission preserves receipt and prevents session reuse', async () => {
  let sessions = 0
  const r = await execute({ ...mock, timeout: 150, negativeObservationMs: 1, async createSession () {
    sessions++
    const s = await mock.createSession()
    const add = s.bot.puppet.friendshipAdd.bind(s.bot.puppet)
    s.bot.puppet.friendshipAdd = async (...args) => {
      await add(...args)
      return new Promise<never>(() => {})
    }
    return s
  } }, ids, friends, /^FRIEND-(02|03)$/)
  assert.deepEqual(r.results.map(row => row.status), ['PASS', 'NOT_RUN'])
  assert.equal(sessions, 1)
  assert.ok(r.errors.some(error => error.includes('cleanup')))
})

test('early confirmation survives a lost acknowledgement under both filters', async () => {
  for (const mode of ['reject', 'stall', 'wrong', 'silent', 'delayed']) {
    for (const filter of [/^FRIEND-02$/, /^FRIEND-CONFIRM$/, /^FRIEND-ADDED$/, /^FRIEND-(02|ADDED|CONFIRM)$/]) {
      let prompts = 0
      const r = await execute({ ...mock, timeout: 300, negativeObservationMs: 1, async createSession () {
        const s = await mock.createSession()
        const act = s.act
        s.act = options => { prompts++; return act(options) }
        const add = s.bot.puppet.friendshipAdd.bind(s.bot.puppet)
        s.bot.puppet.friendshipAdd = async (id, options) => {
          const hello = typeof options === 'string' ? options : options?.hello ?? ''
          const greeting = mode === 'wrong' ? 'stale' : hello
          const wait = new Promise<void>(resolve => {
            s.bot.addEventListener('friendship', ({ detail }) => {
              if (detail.type() === types.Friendship.Confirm && detail.hello() === greeting) resolve()
            })
          })
          await add(id, options)
          await act({ prompt: 'peer accepts independently', wait: mode === 'silent' || mode === 'delayed' ? Promise.resolve() : wait, mock: w => {
            if (mode === 'silent') { w.mocker.contactPayload(w.stranger.id).friend = true; return }
            if (mode === 'delayed' && filter.test('FRIEND-02') && !filter.test('FRIEND-ADDED')) return
            if (mode === 'delayed') { setTimeout(() => w.acceptRequest?.(hello), 40); return }
            if (mode === 'wrong') w.mocker.receiveFriendship(w.stranger, greeting, types.Friendship.Confirm)
            else w.acceptRequest?.(hello)
          } })
          if (mode === 'stall') return new Promise<never>(() => {})
          throw new Error('lost acknowledgement')
        }
        return s
      } }, ids, friends, filter)
      for (const row of r.results) {
        const missing = row.id === 'FRIEND-CONFIRM' && (mode === 'wrong' || mode === 'silent')
          || row.id === 'FRIEND-ADDED' && mode === 'wrong'
        assert.equal(row.status, missing ? 'FAIL' : 'PASS', mode + ' ' + row.id)
      }
      assert.equal(r.errors.length, mode === 'stall' ? 2 : 1)
      assert.equal(prompts, 0)
    }
  }
})

test('a competing identity refresh must drain before the next scenario', async () => {
  for (const stalled of [true, false]) {
    let drained = false
    let sessions = 0
    const r = await execute({ ...mock, timeout: 250, inboundFriendTarget: { handle: 'sara_wx' }, async createSession () {
      sessions++
      const s = await mock.createSession()
      s.act = async options => {
        for (const handle of ['dave_wx', 'sara_wx']) {
          const detail = {
            type: () => types.Friendship.Receive,
            hello: () => options.prompt.split(' ').at(-1),
            contact: () => ({ handle: () => handle, sync: async () => {
              if (handle === 'sara_wx') return
              if (stalled) return new Promise<void>(() => {})
              await new Promise(resolve => setTimeout(resolve, 50))
              drained = true
            } }),
          }
          s.bot.dispatchEvent(new CustomEvent('friendship', { detail }) as never)
        }
        return options.wait
      }
      return s
    } }, [...ids, 'NEXT'], [...friends, { ids: ['NEXT'], async run (t) { t.record('NEXT', drained ? 'PASS' : 'FAIL') } }], /^(FRIEND-03|NEXT)$/)
    assert.deepEqual(r.results.map(row => row.status), ['PASS', stalled ? 'NOT_RUN' : 'PASS'])
    assert.equal(sessions, stalled ? 1 : 2)
    assert.equal(r.errors.length, stalled ? 1 : 0)
  }
})
))
      assert.deepEqual(r.results.map(row => row.status), ['PASS', stalled ? 'NOT_RUN' : 'PASS'])
      assert.equal(r.errors.length, stalled ? 2 : 1)
    }
  }
})

test('an unrelated refresh failure cannot suppress a later genuine greeting', async () => {
  for (const genuine of [true, false]) {
    let refreshes = 0
    let accepts = 0
    const r = await execute({ ...mock, timeout: 300, inboundFriendTarget: { handle: 'sara_wx' }, async createSession () {
      const s = await mock.createSession()
      const act = s.act.bind(s)
      const accept = s.bot.puppet.friendshipAccept.bind(s.bot.puppet)
      s.bot.puppet.friendshipAccept = async id => { accepts++; await accept(id) }
      s.bot.addEventListener('friendship', ({ detail: f }) => {
        if (f.contact().id === 'dave') f.contact().sync = async () => { refreshes++; throw new Error('unavailable') }
      })
      s.act = opts => act({ ...opts, mock: async w => {
        const hello = opts.prompt.split(' ').at(-1)!
        w.mocker.receiveFriendship(w.decliner, hello, types.Friendship.Receive)
        await new Promise(resolve => setTimeout(resolve, 30))
        if (genuine) await opts.mock?.(w)
      } })
      return s
    } }, ids, friends, /^FRIEND-(03|ACCEPT)$/)
    assert.equal(refreshes, 1)
    assert.deepEqual(r.results.map(row => row.status), genuine ? ['PASS','PASS'] : ['FAIL','NOT_RUN'])
    assert.equal(accepts, genuine ? 1 : 0)
  }
})

test('a verified greeting remains actionable after the prompt fails or stalls', async () => {
  for (const stall of [false, true]) {
    const r = await execute({ ...mock, timeout: 300, async createSession () {
      const s = await mock.createSession()
      const act = s.act.bind(s)
      s.act = async options => {
        await act(options)
        if (stall) return new Promise<never>(() => {})
        throw new Error('prompt unavailable')
      }
      return s
    } }, ids, friends, /^FRIEND-(03|ACCEPT)$/)
    assert.deepEqual(r.results.map(row => row.status), ['PASS','PASS'])
    assert.equal(r.errors.length, 1)
  }
})

test('unknown friendship does not authorize a write or prove a transition', async () => {
  let writes = 0
  const r = await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    const p = s.bot.puppet
    const payload = p.contactPayload.bind(p)
    p.contactPayload = async id => {
      const value = await payload(id)
      if (id !== 'sara') return value
      const copy = { ...value }
      delete copy.friend
      return copy
    }
    p.friendshipAdd = async () => { writes++ }
    p.friendshipAccept = async () => { writes++ }
    return s
  } }, ids, friends, /^FRIEND-(ADDED|03|ACCEPT)$/)
  assert.equal(writes, 0)
  assert.deepEqual(r.results.map(row => row.status), ['NOT_RUN','PASS','NOT_RUN'])
})

test('a synchronous verified receipt survives immediate prompt rejection', async () => {
  const r = await execute({ ...mock, timeout: 250, inboundFriendTarget: { id: 'sara' }, async createSession () {
    const s = await mock.createSession()
    s.act = options => {
      let accepted = false
      const detail = {
        type: () => types.Friendship.Receive,
        hello: () => options.prompt.split(' ').at(-1),
        contact: () => ({ id: "sara", sync: async () => {}, friend: () => accepted }),
        accept: async () => { accepted = true },
      }
      s.bot.dispatchEvent(new CustomEvent('friendship', { detail }) as never)
      throw new Error('prompt unavailable')
    }
    return s
  } }, ids, friends, /^FRIEND-(03|ACCEPT)$/)
  assert.deepEqual(r.results.map(row => row.status), ["PASS","PASS"])
  assert.equal(r.errors.length, 1)
})

test('failed acceptance does not erase a separate prompt error', async () => {
  const r = await execute({ ...mock, timeout: 350, async createSession () {
    const s = await mock.createSession()
    const act = s.act.bind(s)
    s.act = async options => { await act(options); throw new Error('prompt unavailable') }
    s.bot.puppet.friendshipAccept = async () => { throw new Error('accept refused') }
    return s
  } }, ids, friends, /^FRIEND-(03|ACCEPT)$/)
  assert.deepEqual(r.results.map(row => row.status), ['PASS','FAIL'])
  assert.equal(r.errors.length, 1)
})

test('an in-flight handle verification survives prompt rejection', async () => {
  const r = await execute({ ...mock, timeout: 250, inboundFriendTarget: { handle: 'sara_wx' }, async createSession () {
    const s = await mock.createSession()
    s.act = options => {
      let accepted = false
      const detail = {
        type: () => types.Friendship.Receive,
        hello: () => options.prompt.split(' ').at(-1),
        contact: () => ({ id: "sara", handle: () => 'sara_wx', sync: async () => { await new Promise(resolve => setTimeout(resolve, 20)) }, friend: () => accepted }),
        accept: async () => { accepted = true },
      }
      s.bot.dispatchEvent(new CustomEvent('friendship', { detail }) as never)
      throw new Error('prompt unavailable')
    }
    return s
  } }, ids, friends, /^FRIEND-(03|ACCEPT)$/)
  assert.deepEqual(r.results.map(row => row.status), ["PASS","PASS"])
  assert.equal(r.errors.length, 1)
})

test('a failed prompt ends when its last unmatched refresh settles', { timeout: 2000 }, async () => {
  const r = await execute({ ...mock, timeout: 3000, inboundFriendTarget: { handle: 'sara_wx' }, async createSession () {
    const s = await mock.createSession()
    s.act = options => {
      const detail = {
        type: () => types.Friendship.Receive,
        hello: () => options.prompt.split(' ').at(-1),
        contact: () => ({ handle: () => 'other', sync: async () => new Promise(resolve => setTimeout(resolve, 20)) }),
      }
      s.bot.dispatchEvent(new CustomEvent('friendship', { detail }) as never)
      throw new Error('prompt unavailable')
    }
    return s
  } }, ids, friends, /^FRIEND-03$/)
  assert.equal(r.results[0]?.status, 'FAIL')
})

test('a duplicate verified greeting does not refresh identity twice', async () => {
  let reads = 0
  const r = await execute({ ...mock, timeout: 500, inboundFriendTarget: { handle: 'sara_wx' }, async createSession () {
    const s = await mock.createSession()
    s.act = async options => {
      const detail = {
        type: () => types.Friendship.Receive,
        hello: () => options.prompt.split(' ').at(-1),
        contact: () => ({ handle: () => 'sara_wx', sync: async () => { reads++ } }),
      }
      s.bot.dispatchEvent(new CustomEvent('friendship', { detail }) as never)
      const receipt = await options.wait
      s.bot.dispatchEvent(new CustomEvent('friendship', { detail }) as never)
      return receipt
    }
    return s
  } }, ids, friends, /^FRIEND-03$/)
  assert.equal(r.results[0]?.status, 'PASS')
  assert.equal(reads, 1)
})

test('a supplied confirmation greeting must match the current request', async () => {
  for (const mode of ['mismatch', 'exact', 'missing']) {
    const r = await execute({ ...mock, timeout: 300, async createSession () {
      const s = await mock.createSession()
      const w = s.world!
      s.bot.puppet.friendshipAdd = async (_, options) => {
        const confirm = (hello: string) => w.mocker.receiveFriendship(w.stranger, hello, types.Friendship.Confirm)
        if (mode === 'missing') confirm('')
        else {
          confirm('met at the conference')
          if (mode === 'exact') {
            const hello = typeof options === 'string' ? options : options?.hello
            assert.ok(hello)
            confirm(hello)
          }
        }
      }
      return s
    } }, ids, friends, /^FRIEND-CONFIRM$/)
    assert.equal(r.results[0]?.status, mode === 'mismatch' ? 'FAIL' : 'PASS', mode)
  }
})

test('failed stranger refresh is surfaced after configured fallbacks run out', async () => {
  const r = await execute({ ...mock, friendSearchTarget: { id: 'sara' }, async createSession () {
    const s = await mock.createSession()
    const c = await s.bot.Contact.find({ id: 'sara' })
    assert.ok(c)
    c.sync = async () => { throw new Error('private lookup failure') }
    return s
  } }, ids, friends, /^FRIEND-(02|ADDED|CONFIRM)$/)
  assert.deepEqual(r.results.map(row => row.status), ['NOT_RUN', 'NOT_RUN', 'NOT_RUN'])
  assert.equal(r.errors.length, 1)
  assert.equal(r.errors[0]?.includes('private'), false)
})

test('filtered outbound confirmation retains lookup, refresh, submission and prompt time', async () => {
  const delay = () => new Promise(resolve => setTimeout(resolve, 170))
  const r = await execute({ ...mock, friendSearchTarget: { id: 'sara' }, timeout: 200, negativeObservationMs: 1, async createSession () {
    const s = await mock.createSession()
    const c = await s.bot.Contact.find({ id: 'sara' })
    assert.ok(c)
    const sync = c.sync.bind(c)
    c.sync = async () => { await delay(); await sync() }
    const add = s.bot.puppet.friendshipAdd.bind(s.bot.puppet)
    s.bot.puppet.friendshipAdd = async (...args) => { await delay(); return add(...args) }
    const act = s.act.bind(s)
    s.act = async options => { await delay(); return act(options) }
    const contact = new Proxy(s.bot.Contact, { get: (target, key) => key === 'find'
      ? async () => { await delay(); return c } : Reflect.get(target, key) })
    Object.defineProperty(s.bot, 'Contact', { value: contact })
    return s
  } }, ids, friends, /^FRIEND-CONFIRM$/)
  assert.equal(r.results[0]?.status, 'PASS')
  assert.deepEqual(r.errors, [])
})

test('filtered inbound acceptance has time for prompt, refresh, accept and readback', async () => {
  // 1.6 s exceeds three 500 ms phases but leaves 100 ms per stage for scheduling.
  const delay = () => new Promise(resolve => setTimeout(resolve, 400))
  const r = await execute({ ...mock, timeout: 500, negativeObservationMs: 1, inboundFriendTarget: { id: 'sara' }, async createSession () {
    const s = await mock.createSession()
    s.act = async options => {
      let accepted = false
      const detail = {
        type: () => types.Friendship.Receive,
        hello: () => options.prompt.split(' ').at(-1),
        contact: () => ({ id: 'sara', sync: delay, friend: () => accepted }),
        accept: async () => { await delay(); accepted = true },
      }
      s.bot.dispatchEvent(new CustomEvent('friendship', { detail }) as never)
      await delay()
      return options.wait
    }
    return s
  } }, ids, friends, /^FRIEND-ACCEPT$/)
  assert.deepEqual(r.results.map(row => row.status), ['PASS'])
  assert.deepEqual(r.errors, [])
})

test('a lost submission acknowledgement cannot erase peer receipt', async () => {
  const r = await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    const add = s.bot.puppet.friendshipAdd.bind(s.bot.puppet)
    s.bot.puppet.friendshipAdd = async (...args) => {
      await add(...args)
      throw new Error('lost acknowledgement')
    }
    return s
  } }, ids, friends, /^FRIEND-02$/)
  assert.equal(r.results[0]?.status, 'PASS')
  assert.equal(r.errors.length, 1)
})

test('a stalled submission preserves receipt and prevents session reuse', async () => {
  let sessions = 0
  const r = await execute({ ...mock, timeout: 150, negativeObservationMs: 1, async createSession () {
    sessions++
    const s = await mock.createSession()
    const add = s.bot.puppet.friendshipAdd.bind(s.bot.puppet)
    s.bot.puppet.friendshipAdd = async (...args) => {
      await add(...args)
      return new Promise<never>(() => {})
    }
    return s
  } }, ids, friends, /^FRIEND-(02|03)$/)
  assert.deepEqual(r.results.map(row => row.status), ['PASS', 'NOT_RUN'])
  assert.equal(sessions, 1)
  assert.ok(r.errors.some(error => error.includes('cleanup')))
})

test('early confirmation survives a lost acknowledgement under both filters', async () => {
  for (const mode of ['reject', 'stall', 'wrong']) {
    for (const filter of [/^FRIEND-CONFIRM$/, /^FRIEND-(02|ADDED|CONFIRM)$/]) {
      let prompts = 0
      const r = await execute({ ...mock, timeout: 300, negativeObservationMs: 1, async createSession () {
        const s = await mock.createSession()
        const act = s.act
        s.act = options => { prompts++; return act(options) }
        const add = s.bot.puppet.friendshipAdd.bind(s.bot.puppet)
        s.bot.puppet.friendshipAdd = async (id, options) => {
          const hello = typeof options === 'string' ? options : options?.hello ?? ''
          const greeting = mode === 'wrong' ? 'stale' : hello
          const wait = new Promise<void>(resolve => {
            s.bot.addEventListener('friendship', ({ detail }) => {
              if (detail.type() === types.Friendship.Confirm && detail.hello() === greeting) resolve()
            })
          })
          await add(id, options)
          await act({ prompt: 'peer accepts independently', wait, mock: w => {
            if (mode === 'wrong') w.mocker.receiveFriendship(w.stranger, greeting, types.Friendship.Confirm)
            else w.acceptRequest?.(hello)
          } })
          if (mode === 'stall') return new Promise<never>(() => {})
          throw new Error('lost acknowledgement')
        }
        return s
      } }, ids, friends, filter)
      if (mode === 'wrong') assert.notEqual(r.results.find(row => row.id === 'FRIEND-CONFIRM')?.status, 'PASS')
      else {
        assert.deepEqual(r.results.map(row => row.status), filter.test('FRIEND-02') ? ['PASS','PASS','PASS'] : ['PASS'])
        assert.equal(r.errors.length, mode === 'stall' ? 2 : 1)
      }
      assert.equal(prompts, 0)
    }
  }
})

test('a competing identity refresh must drain before the next scenario', async () => {
  for (const stalled of [true, false]) {
    let drained = false
    let sessions = 0
    const r = await execute({ ...mock, timeout: 250, inboundFriendTarget: { handle: 'sara_wx' }, async createSession () {
      sessions++
      const s = await mock.createSession()
      s.act = async options => {
        for (const handle of ['dave_wx', 'sara_wx']) {
          const detail = {
            type: () => types.Friendship.Receive,
            hello: () => options.prompt.split(' ').at(-1),
            contact: () => ({ handle: () => handle, sync: async () => {
              if (handle === 'sara_wx') return
              if (stalled) return new Promise<void>(() => {})
              await new Promise(resolve => setTimeout(resolve, 50))
              drained = true
            } }),
          }
          s.bot.dispatchEvent(new CustomEvent('friendship', { detail }) as never)
        }
        return options.wait
      }
      return s
    } }, [...ids, 'NEXT'], [...friends, { ids: ['NEXT'], async run (t) { t.record('NEXT', drained ? 'PASS' : 'FAIL') } }], /^(FRIEND-03|NEXT)$/)
    assert.deepEqual(r.results.map(row => row.status), ['PASS', stalled ? 'NOT_RUN' : 'PASS'])
    assert.equal(sessions, stalled ? 1 : 2)
    assert.equal(r.errors.length, stalled ? 1 : 0)
  }
})
