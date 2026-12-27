/** Verify independent reaction setup and the safety boundary around unrelated posts. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execute } from './runner.ts'
import { posts } from './posts.ts'
import mock from '../presets/mock.ts'

// The SDK can share the Post constructor across successive bot sessions.
// Scope the lookup fault to the session without changing that constructor.
function overrideLookup (s: Awaited<ReturnType<typeof mock.createSession>>, methods: object) {
  const bot = s.bot
  const post = Object.assign(Object.create(bot.Post), methods)
  Object.assign(s, { bot: new Proxy(bot, {
    get (target, key) {
      if (key === 'Post') return post
      const value = Reflect.get(target, key)
      return typeof value === 'function' ? value.bind(target) : value
    },
  }) })
}

const ids = posts.flatMap(s => s.ids)

test('unlike can run alone and unavailable publication leaves other checks intact', async () => {
  const result = await execute(mock, ids, posts, /^POST-UNLIKE$/)
  assert.deepEqual(result.results, [{ id: 'POST-UNLIKE', status: 'PASS' }])
  const other = await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    delete s.visiblePost
    return s
  } }, ids, posts)
  assert.deepEqual(other.results.map(r => r.status), ['NOT_RUN','PASS','PASS','PASS'])
})

test('wrong post lookup never causes a reaction', async () => {
  let writes = 0
  const result = await execute({ ...mock, async createSession () {
    const session = await mock.createSession()
    overrideLookup(session, { find: async () => ({ id: 'other', tap: async () => { writes++ } }) })
    return session
  } }, ids, posts, /POST-READ|POST-LIKE/)
  assert.equal(writes, 0)
  assert.deepEqual(result.results.map(r => r.status), ['FAIL','NOT_RUN'])
})

test('an unobservable rejected like leaves recovery uncertain', async () => {
  const calls: boolean[] = []
  const result = await execute({ ...mock, timeout: 350, async createSession () {
    const s = await mock.createSession()
    s.visibleLike = () => false
    overrideLookup(s, { find: async ({ id }: { id: string }) => ({ id, payload: { id }, tap: async (_type: number, status: boolean) => {
      calls.push(status)
      if (status) throw new Error('lost acknowledgement')
    } }) })
    return s
  } }, ids, posts, /POST-LIKE/)
  assert.deepEqual(calls, [true, false])
  assert.equal(result.errors.length, 1)
  assert.equal(result.results[0]?.status, 'FAIL')
})

test('post cleanup waits for a late write before reversing it', { timeout: 5000 }, async () => {
  const commits: boolean[] = []
  const scenario = posts[0]!
  const r = await execute({ ...mock, timeout: 120, negativeObservationMs: 10 }, ids, [{
    ids,
    async run (t) {
      t.session.visibleLike = () => commits.at(-1) ?? false
      overrideLookup(t.session, { find: async ({ id }: { id: string }) => ({ id, payload: { id }, tap: async (_type: number, status: boolean) => {
        if (status) await new Promise<void>(resolve => t.signal.addEventListener('abort', () => setTimeout(resolve, 5), { once: true }))
        commits.push(status)
      } }) })
      await scenario.run(t)
    },
  }], /^POST-LIKE$/)
  assert.deepEqual(commits, [true, false])
  assert.deepEqual(r.errors, [])
  assert.equal(r.results[0]?.status, 'FAIL')
})

test('publication-only selection never requests a fallback fixture', async () => {
  let requests = 0
  await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    delete s.visiblePost
    s.fixturePostId = () => { requests++; return 'unexpected' }
    return s
  } }, ids, posts, /^POST-01$/)
  assert.equal(requests, 0)
})

test('a stalled publication leaves independent fixture checks runnable', async () => {
  const r = await execute({ ...mock, timeout: 120, negativeObservationMs: 20, async createSession () {
    const s = await mock.createSession()
    s.bot.puppet.postPublish = async () => new Promise<string>(resolve => setTimeout(() => resolve('late'), 1100))
    return s
  } }, ids, posts)
  assert.deepEqual(r.results.map(row => row.status), ['FAIL','PASS','PASS','PASS'])
})

test('a post wrapper with the wrong payload cannot authorize a reaction', async () => {
  let writes = 0
  const r = await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    overrideLookup(s, { find: async ({ id }: { id: string }) => ({
      id, payload: { id: 'other' }, tap: async () => { writes++ },
    }) })
    return s
  }, timeout: 100 }, ids, posts, /POST-READ|POST-LIKE/)
  assert.equal(writes, 0)
  assert.deepEqual(r.results.map(row => row.status), ['FAIL','NOT_RUN'])
})

test('an effect arriving well after rejection is observed and reversed', { timeout: 4000 }, async () => {
  let liked = false
  const calls: boolean[] = []
  const result = await execute({ ...mock, timeout: 1000, async createSession () {
    const s = await mock.createSession()
    s.visibleLike = () => liked
    overrideLookup(s, { find: async ({ id }: { id: string }) => ({ id, payload: { id }, tap: async (_type: number, status: boolean) => {
      calls.push(status)
      if (status) {
        setTimeout(() => { liked = true }, 600)
        throw new Error('lost acknowledgement')
      }
      liked = false
    } }) })
    return s
  } }, ids, posts, /^POST-LIKE$/)
  assert.deepEqual(calls, [true, false, false])
  assert.equal(liked, false)
  assert.equal(result.results[0]?.status, 'FAIL')
  assert.deepEqual(result.errors, [])
})

test('an acknowledged like arriving after the first cleanup is reversed', { timeout: 4000 }, async () => {
  let liked = false
  const calls: boolean[] = []
  const result = await execute({ ...mock, timeout: 1000, async createSession () {
    const s = await mock.createSession()
    s.visibleLike = () => liked
    overrideLookup(s, { find: async ({ id }: { id: string }) => ({ id, payload: { id }, tap: async (_type: number, status: boolean) => {
      calls.push(status)
      if (status) {
        return
      }
      liked = false
      if (calls.length === 2) setTimeout(() => { liked = true }, 600)
    } }) })
    return s
  } }, ids, posts, /^POST-LIKE$/)
  assert.deepEqual(calls, [true, false, false])
  assert.equal(liked, false)
  assert.equal(result.results[0]?.status, 'FAIL')
  assert.deepEqual(result.errors, [])
})

test('a failed audience or an unseen acknowledged like still requires compensation', async () => {
  for (const unavailable of [true, false]) {
    const calls: boolean[] = []
    const result = await execute({ ...mock, timeout: 180, async createSession () {
      const s = await mock.createSession()
      s.visibleLike = () => {
        if (unavailable && calls.length) throw new Error('audience disconnected')
        return false
      }
      overrideLookup(s, { find: async ({ id }: { id: string }) => ({ id, payload: { id }, tap: async (_type: number, status: boolean) => {
        calls.push(status)
      } }) })
      return s
    } }, ids, posts, /^POST-LIKE$/)
    assert.deepEqual(calls, [true, false])
    assert.equal(result.errors.length, 1)
  }
})

test('a transient peer failure or rejected first unlike cannot strand a late like', async () => {
  for (const fault of ['read', 'unlike']) {
    let liked = false
    let failed = false
    let unlikes = 0
    const r = await execute({ ...mock, timeout: 350, async createSession () {
      const s = await mock.createSession()
      s.visibleLike = () => {
        if (fault === 'read' && unlikes && !failed) {
          failed = true
          throw new Error('temporary read failure')
        }
        return liked
      }
      overrideLookup(s, { find: async ({ id }: { id: string }) => ({ id, payload: { id }, tap: async (_type: number, status: boolean) => {
        if (status) throw new Error('lost acknowledgement')
        if (++unlikes === 1) {
          setTimeout(() => { liked = true }, 60)
          if (fault === 'unlike') throw new Error('like missing')
        }
        liked = false
      } }) })
      return s
    } }, ids, posts, /^POST-LIKE$/)
    assert.equal(unlikes, 2)
    assert.equal(liked, false)
    assert.equal(r.results[0]?.status, 'FAIL')
    assert.equal(r.errors.length, 1)
  }
})

test('a lagging audience does not trigger a duplicate unlike', async () => {
  const calls: boolean[] = []
  let liked = false
  const r = await execute({ ...mock, timeout: 350, async createSession () {
    const s = await mock.createSession()
    s.visibleLike = () => liked
    overrideLookup(s, { find: async ({ id }: { id: string }) => ({ id, payload: { id }, tap: async (_type: number, status: boolean) => {
      calls.push(status)
      if (status) liked = true
      else if (calls.length > 2) throw new Error('already removed')
      else setTimeout(() => { liked = false }, 60)
    } }) })
    return s
  } }, ids, posts, /^POST-LIKE$/)
  assert.deepEqual(calls, [true, false])
  assert.deepEqual(r.errors, [])
  assert.equal(liked, false)
})

test('a stalled compensation cannot restart observation after disposal', async () => {
  const settled = Promise.withResolvers<void>()
  let reads = 0
  let writes = 0
  const r = await execute({ ...mock, timeout: 220, async createSession () {
    const s = await mock.createSession()
    s.visibleLike = () => { reads++; return writes > 0 }
    overrideLookup(s, { find: async ({ id }: { id: string }) => ({ id, payload: { id }, tap: async (_type: number, status: boolean) => {
      writes++
      if (!status) await settled.promise
    } }) })
    return s
  } }, ids, posts, /^POST-LIKE$/)
  const before = reads
  settled.resolve()
  await new Promise(resolve => setTimeout(resolve, 30))
  assert.equal(reads, before)
  assert.equal(writes, 2)
  assert.equal(r.errors.length, 1)
})

test('an acknowledged explicit unlike waits for visibility without repeating the write', async () => {
  const calls: boolean[] = []
  let liked = false
  const r = await execute({ ...mock, timeout: 300, async createSession () {
    const s = await mock.createSession()
    s.visibleLike = () => liked
    overrideLookup(s, { find: async ({ id }: { id: string }) => ({ id, payload: { id }, tap: async (_type: number, status: boolean) => {
      calls.push(status)
      if (status) liked = true
      else if (calls.length > 2) throw new Error('duplicate removal')
      else setTimeout(() => { liked = false }, 420)
    } }) })
    return s
  } }, ids, posts, /^POST-UNLIKE$/)
  assert.deepEqual(calls, [true, false])
  assert.equal(r.results[0]?.status, 'FAIL')
  assert.equal(liked, false)
  assert.deepEqual(r.errors, [])
})

test('a rejected unlike requires a matching audience read before retry or exit', async () => {
  for (const applied of [true, false]) for (const outage of ['none', 'once', 'permanent']) {
    const calls: boolean[] = []
    const trace: string[] = []
    let liked = false
    const r = await execute({ ...mock, timeout: 400, async createSession () {
      const s = await mock.createSession()
      overrideLookup(s, { find: async ({ id }: { id: string }) => {
        s.visibleLike = key => {
          if (key === id && calls.length >= 2) {
            if (outage === 'permanent' || (outage === 'once' && trace.at(-1) === 'rejected')) {
              if (trace.at(-1) !== 'unavailable') trace.push('unavailable')
              throw new Error('missed audience read')
            }
            trace.push(liked ? 'present' : 'absent')
          }
          return liked
        }
        return { id, payload: { id }, tap: async (_type: number, status: boolean) => {
          calls.push(status)
          if (calls.length === 2) {
            if (applied) liked = false
            trace.push('rejected')
            throw new Error('unlike rejected')
          }
          if (!status) trace.push('retry')
          liked = status
        } }
      } })
      return s
    } }, ids, posts, /^POST-UNLIKE$/)
    assert.equal(r.results[0]?.status, 'FAIL')
    const prefix = outage === 'none' ? ['rejected'] : ['rejected', 'unavailable']
    if (outage === 'permanent') {
      assert.deepEqual(calls, [true, false])
      assert.deepEqual(trace, prefix)
      assert.equal(r.errors.length, 1)
      continue
    }
    assert.deepEqual(calls, applied ? [true, false] : [true, false, false])
    assert.deepEqual(trace, applied ? [...prefix, 'absent'] : [...prefix, 'present', 'retry', 'absent'])
    assert.equal(liked, false)
    assert.deepEqual(r.errors, [])
  }
})

test('final peer evidence can confirm removal after the write budget closes', async () => {
  const scenario = posts[0]!
  let writes = 0
  const r = await execute({ ...mock, timeout: 800 }, ids, [{
    ids,
    async run (t) {
      let visibleUntil = Infinity
      t.session.visibleLike = () => writes > 0 && Date.now() < visibleUntil
      overrideLookup(t.session, { find: async ({ id }: { id: string }) => ({ id, payload: { id }, tap: async (_type: number, status: boolean) => {
        writes++
        if (!status) visibleUntil = Date.now() + 725
      } }) })
      await scenario.run(t)
    },
  }], /^POST-LIKE$/)
  assert.equal(writes, 2)
  assert.deepEqual(r.errors, [])
})

test('unlike keeps lookup and both audience deadlines under either filter', async () => {
  for (const filter of [/^POST-UNLIKE$/, /^POST-(LIKE|UNLIKE)$/]) {
    const writes: boolean[] = []
    let liked = false
    const delay = () => new Promise(resolve => setTimeout(resolve, 350))
    const r = await execute({ ...mock, testPostId: 'fixture', timeout: 500, negativeObservationMs: 1, async createSession () {
      const s = await mock.createSession()
      s.visibleLike = () => liked
      overrideLookup(s, { find: async ({ id }: { id: string }) => {
        await delay()
        return { id, payload: { id }, tap: async (_type: number, status: boolean) => {
          writes.push(status)
          await delay()
          setTimeout(() => { liked = status }, 350)
        } }
      } })
      return s
    } }, ids, posts, filter)
    assert.deepEqual(writes, [true, false])
    assert.equal(liked, false)
    assert.equal(r.results.find(row => row.id === 'POST-UNLIKE')?.status, 'PASS')
    assert.deepEqual(r.errors, [])
  }
})

test('only explicit absence authorizes a reaction write', async () => {
  for (const baseline of [undefined, true, false]) {
    let liked = baseline
    const writes: boolean[] = []
    const r = await execute({ ...mock, testPostId: 'fixture', async createSession () {
      const s = await mock.createSession()
      // Simulate an untyped adapter with a cold cache.
      Object.assign(s, { visibleLike: () => liked })
      overrideLookup(s, { find: async ({ id }: { id: string }) => ({
        id, payload: { id }, tap: async (_type: number, status: boolean) => {
          writes.push(status)
          liked = status
        },
      }) })
      return s
    } }, ids, posts, /^POST-(LIKE|UNLIKE)$/)
    assert.deepEqual(writes, baseline === false ? [true, false] : [])
    assert.equal(liked, baseline)
    assert.deepEqual(r.results.map(row => row.status), baseline === false ? ['PASS','PASS'] : ['NOT_RUN','NOT_RUN'])
    assert.deepEqual(r.errors, [])
  }
})
