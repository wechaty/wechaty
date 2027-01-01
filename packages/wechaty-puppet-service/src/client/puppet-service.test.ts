/**
 * Unit tests for `PuppetService`: its version, and that one client starts
 * and stops three times in a row against a running `PuppetServer`.
 */
import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import * as PUPPET from 'wechaty-puppet'
import { Code, GError } from 'gerror'
import { freePort } from '../../tests/fixtures/free-port.ts'
import { useTempHome } from '../../tests/fixtures/temp-home.ts'

import { PuppetMock } from 'wechaty-puppet-mock'
import { FileBox } from 'file-box'

import type { PayloadStore } from './payload-store.ts'
import { PuppetService } from './puppet-service.ts'
import { PuppetServer } from '../mod.ts'

/** Give the client, server, and mock one ordered teardown before deleting their temporary home. */
function useServiceFixture (t: TestContext, endpoint: string, token: string, options: { callTimeoutMs?: number } = {}) {
  const stops: (() => Promise<void>)[] = []
  useTempHome(t, async () => {
    const errors: unknown[] = []
    for (const stop of stops.reverse()) {
      try {
        await stop()
      } catch (error) {
        errors.push(error)
      }
    }
    if (errors.length) throw new AggregateError(errors, 'PuppetService fixture shutdown failed')
  })
  const mock = new PuppetMock()
  stops.push(() => mock.stop())
  const server = new PuppetServer({ endpoint, puppet: mock, token })
  stops.push(() => server.stop())
  const service = new PuppetService({ endpoint, token, ...options })
  stops.push(() => service.stop())
  return { mock, server, service }
}

test('version()', async t => {
  useTempHome(t)
  const puppet = new PuppetService({
    token: 'test',
  })
  assert.ok(puppet.version())
})

/**
 * Huan(202003):
 *  need to setup a test server to provide test token for Puppet Service
 */
test('PuppetService restart without problem', async t => {
  const endpoint = '0.0.0.0:' + await freePort()
  const { server, service } = useServiceFixture(t, endpoint, 'insecure_token')
  await server.start()

  for (let i = 0; i < 3; i++) {
    await service.start()
    await service.stop()
  }
})

test('PuppetService.onDirty() invalidates Room and RoomMember stores and survives delete errors without error listener', async t => {
  const token = `insecure_${crypto.randomUUID()}`
  const port = await freePort()
  const endpoint = `127.0.0.1:${port}`

  const { mock, server, service } = useServiceFixture(t, endpoint, token)
  const bot = mock.mocker.createContact({ name: 'Dirty Bot' })
  const friend = mock.mocker.createContact({ name: 'Dirty Friend' })
  const room = mock.mocker.createRoom({
    memberIdList: [bot.id],
    ownerId: bot.id,
    topic: 'Before Topic',
  })

  await mock.start()
  await server.start()

  await service.start()
  mock.mocker.login(bot)
  mock.dispatchEvent(new PUPPET.WechatyEvent('ready', { detail: { data: 'ready' } }))
  await service.ready()

  // Populate Room and RoomMember caches (including friend)
  await mock.roomAdd(room.id, friend.id)
  assert.equal((await service.roomPayload(room.id)).topic, 'Before Topic')
  assert.equal((await service.roomMemberPayload(room.id, friend.id)).name, 'Dirty Friend')

  // Mutate underlying mock room topic and remove friend, then emit dirty
  await mock.roomTopic(room.id, 'After Topic')
  await mock.roomDel(room.id, friend.id)
  service.onDirty({ payloadId: room.id, payloadType: PUPPET.types.Dirty.Room })
  service.onDirty({ payloadId: room.id, payloadType: PUPPET.types.Dirty.RoomMember })

  assert.equal((await service.roomPayload(room.id)).topic, 'After Topic')
  await assert.rejects(async () => service.roomMemberPayload(room.id, friend.id))

  // Failing store delete with 0 'error' listeners must not reject or fail reads
  const store = (service as unknown as {
    _payloadStore: {
      accountId?: string
      contact?: {
        delete: (id: string) => Promise<void>
        get: (id: string) => Promise<{ name?: string } | undefined>
      }
    }
  })._payloadStore
  if (store.contact) {
    store.contact.delete = async () => {
      throw new Error('simulated LMDB delete failure')
    }
  }
  assert.equal(service.listenerCount('error'), 0)
  service.onDirty({ payloadId: friend.id, payloadType: PUPPET.types.Dirty.Contact })
  assert.equal((await service.contactPayload(friend.id)).name, 'Dirty Friend')
})

test('PuppetService serializes dirty -> logout -> login PayloadStore transitions', async t => {
  const token = `insecure_${crypto.randomUUID()}`
  const port = await freePort()
  const endpoint = `127.0.0.1:${port}`

  const { mock, server, service } = useServiceFixture(t, endpoint, token)
  const bot1 = mock.mocker.createContact({ name: 'Bot One' })
  const bot2 = mock.mocker.createContact({ name: 'Bot Two' })
  await mock.start()
  await server.start()

  await service.start()
  mock.mocker.login(bot1)
  mock.dispatchEvent(new PUPPET.WechatyEvent('ready', { detail: { data: 'ready' } }))
  await service.ready()
  await service.contactPayload(bot1.id)

  let releaseDelete!: () => void
  const deleteGate = new Promise<void>((resolve) => {
    releaseDelete = resolve
  })
  const store = (service as unknown as {
    _payloadStore: {
      accountId?: string
      contact?: {
        delete: (id: string) => Promise<void>
        get: (id: string) => Promise<{ name?: string } | undefined>
      }
    }
  })._payloadStore
  const origDelete = store.contact!.delete.bind(store.contact)
  store.contact!.delete = async (id: string) => {
    await deleteGate
    return origDelete(id)
  }

  try {
    service.onDirty({ payloadId: bot1.id, payloadType: PUPPET.types.Dirty.Contact })
    await service.logout('re-login')
    service.login(bot2.id)
  } finally {
    releaseDelete()
  }
  await (service as unknown as { authQueue: Promise<void> }).authQueue.catch(() => undefined)
  // Wait (bounded) for queued #payloadStoreQueue transitions (LMDB close + reopen) to open bot2's store.
  const deadline = Date.now() + 5000
  let currentStore: {
    accountId?: string
    contact?: {
      get: (id: string) => Promise<{ name?: string } | undefined>
    }
  }
  while (true) {
    currentStore = (service as unknown as { _payloadStore: typeof currentStore })._payloadStore
    if (currentStore !== store && currentStore.accountId === bot2.id && currentStore.contact) {
      break
    }
    assert.ok(Date.now() < deadline, 'Timed out waiting for PayloadStore to open for bot2')
    await new Promise<void>((resolve) => setTimeout(resolve, 20))
  }
  assert.notEqual(currentStore, store)
  assert.equal(currentStore.accountId, bot2.id)
  assert.ok(currentStore.contact, 'PayloadStore.contact should be open for bot2')
  assert.equal((await service.contactPayload(bot2.id)).name, 'Bot Two')
  assert.equal((await currentStore.contact.get(bot2.id))?.name, 'Bot Two')
  assert.equal(await currentStore.contact.get(bot1.id), undefined)
})

test('PuppetService.ding() emits the service rejection with its code on error', { timeout: 10_000 }, async t => {
  const token = `insecure_${crypto.randomUUID()}`
  const endpoint = `127.0.0.1:${await freePort()}`
  const { mock, server, service } = useServiceFixture(t, endpoint, token)
  await server.start()
  await service.start()

  mock.ding = () => { throw new GError('backend down', { code: Code.Unavailable }) }
  const emitted = new Promise<unknown>(resolve => service.once('error', resolve))
  service.ding('data')
  // The puppet `error` event carries the GError serialized as `{ gerror }`.
  const payload = await emitted as PUPPET.payloads.EventError
  assert.ok(GError.hasCode(GError.fromJSON(payload.gerror), Code.Unavailable))
})

test('PuppetService.ding() never emits CANCELLED, and still emits the next real failure', { timeout: 10_000 }, async t => {
  const token = `insecure_${crypto.randomUUID()}`
  const endpoint = `127.0.0.1:${await freePort()}`
  const { mock, server, service } = useServiceFixture(t, endpoint, token)
  await server.start()
  await service.start()

  const codes: Code[] = []
  service.on('error', payload => { codes.push(GError.fromJSON(payload.gerror).code) })
  let cancelledHandled!: () => void
  const cancelled = new Promise<void>(resolve => { cancelledHandled = resolve })
  mock.ding = (data?: string) => {
    if (data === 'cancel') {
      cancelledHandled()
      throw new GError('stopped', { code: Code.Cancelled })
    }
    throw new GError('backend down', { code: Code.Unavailable })
  }

  service.ding('cancel')
  await cancelled
  // Positive control: the UNAVAILABLE reply travels on the same connection
  // after the CANCELLED one, so a CANCELLED emit would be recorded first.
  const failed = new Promise<unknown>(resolve => service.once('error', resolve))
  service.ding('fail')
  await failed
  assert.deepEqual(codes, [ Code.Unavailable ])
})

test('PuppetService.ding() throws FAILED_PRECONDITION before start()', { timeout: 10_000 }, t => {
  useTempHome(t)
  const service = new PuppetService({ token: 'test' })
  assert.throws(() => service.ding('data'), (e: unknown) => GError.hasCode(e, Code.FailedPrecondition))
})

test('PuppetService: a call past callTimeoutMs rejects DEADLINE_EXCEEDED, while the event stream and file calls outlive it', { timeout: 10_000 }, async t => {
  const token = `insecure_${crypto.randomUUID()}`
  const endpoint = `127.0.0.1:${await freePort()}`
  const { mock, server, service } = useServiceFixture(t, endpoint, token, { callTimeoutMs: 200 })
  await server.start()
  await service.start()

  // The provider never answers until released, as a hung backend would.
  let release = () => {}
  mock.messageSendText = () => new Promise(resolve => { release = () => resolve(undefined) })
  try {
    const started = Date.now()
    await assert.rejects(service.messageSendText('room-id', 'hi'), (e: unknown) => GError.hasCode(e, Code.DeadlineExceeded), 'a hung call rejects with DEADLINE_EXCEEDED')
    assert.ok(Date.now() - started < 5_000, 'at the deadline, not at the test timeout')
  } finally {
    release()
  }

  // A call that carries a file may outlast the deadline: its time follows the file.
  mock.messageFile = async () => {
    await new Promise(resolve => setTimeout(resolve, 400))
    return FileBox.fromBase64(btoa('hello'), 'hello.txt')
  }
  assert.equal((await service.messageFile('message-id')).name, 'hello.txt', 'a file call has no call deadline')

  // The stream has now been open far longer than 200 ms and still delivers.
  await new Promise(resolve => setTimeout(resolve, 300))
  const dong = new Promise(resolve => service.once('dong', resolve))
  service.ding('after-deadline')
  assert.equal(((await dong) as PUPPET.payloads.EventDong).data, 'after-deadline', 'the event stream has no call deadline')
})

test('PuppetService: callTimeoutMs 0 disables the deadline; a negative, non-finite or overflowing value is refused at construction', { timeout: 10_000 }, async t => {
  for (const callTimeoutMs of [ -1, Number.NaN, Number.POSITIVE_INFINITY, 2 ** 31 ]) {
    assert.throws(() => new PuppetService({ callTimeoutMs, token: 'test' }), (e: unknown) => GError.hasCode(e, Code.InvalidArgument), `callTimeoutMs ${callTimeoutMs}`)
  }

  const token = `insecure_${crypto.randomUUID()}`
  const endpoint = `127.0.0.1:${await freePort()}`
  const { mock, server, service } = useServiceFixture(t, endpoint, token, { callTimeoutMs: 0 })
  await server.start()
  await service.start()
  mock.messageSendText = async () => 'message-id'
  // Connect aborts at once for a deadline of 0; the option maps it to "none".
  assert.equal(await service.messageSendText('room-id', 'hi'), 'message-id', 'a call succeeds with no deadline')
})

test('member eviction fences late RPCs and writes, and surfaces a failed delete', { timeout: 20_000 }, async t => {
  const endpoint = `127.0.0.1:${await freePort()}`
  const { mock, server, service } = useServiceFixture(t, endpoint, `insecure_${crypto.randomUUID()}`)
  const bot = mock.mocker.createContact({ name: 'Bot' })
  await mock.start()
  await server.start()
  await service.start()
  mock.mocker.login(bot)
  mock.dispatchEvent(new PUPPET.WechatyEvent('ready', { detail: { data: 'ready' } }))
  await service.ready()

  let alias = 'initial'
  let hold: (() => Promise<void>) | undefined
  mock.roomMemberPayload = async (_roomId, id) => {
    const observed = alias
    await hold?.()
    return { avatar: '', id, name: id, roomAlias: observed }
  }
  const read = async (id: string) => (await service.roomMemberPayload('team', id)).roomAlias
  const refresh = () => service.roomMemberPayloadDirty('team', 'alice')
  for (const id of [ 'bob', 'alice' ]) {
    await refresh()
    if (id === 'bob') assert.equal(await read('alice'), alias)
    const started = Promise.withResolvers<void>()
    const release = Promise.withResolvers<void>()
    hold = async () => {
      started.resolve()
      await release.promise
    }
    const pending = read(id)
    try {
      await Promise.race([ started.promise, pending.then(() => assert.fail('expected an RPC')) ])
      alias = 'after-' + id
      await refresh()
    } finally {
      hold = undefined
      release.resolve()
      await pending
    }
    assert.equal(await read('alice'), alias)
  }

  const store = (service as unknown as { _payloadStore: PayloadStore })._payloadStore.roomMember
  assert.ok(store)
  const writing = Promise.withResolvers<void>()
  const finish = Promise.withResolvers<void>()
  const set = store.set.bind(store)
  store.set = async (key, value) => {
    writing.resolve()
    await finish.promise
    return set(key, value)
  }
  const writingBob = read('bob')
  try {
    await Promise.race([ writing.promise, writingBob.then(() => assert.fail('expected a store write')) ])
    alias = 'after-write'
    service.onDirty({ payloadId: 'team', payloadType: PUPPET.types.Dirty.RoomMember })
  } finally {
    finish.resolve()
    await writingBob
    store.set = set
  }
  assert.equal(await read('alice'), alias)
  const remove = store.delete.bind(store)
  const reported = new Promise<unknown>(resolve => service.once('error', resolve))
  store.delete = async () => { throw new Error('delete failed') }
  try {
    alias = 'after-failure'
    await assert.rejects(refresh(), /delete failed/)
    assert.ok(await reported)
    assert.equal(await read('alice'), alias)
  } finally {
    store.delete = remove
  }
  // The store hook queues its close first. This second listener must
  // never make that close wait for a delete against the next store.
  service.once('logout', () => {
    service.onDirty({ payloadId: 'team', payloadType: PUPPET.types.Dirty.RoomMember })
  })
  await service.logout('re-login')
  await refresh()
  service.login(bot.id)
  alias = 'after-login'
  assert.equal((await service.roomMemberRawPayload('team', 'alice')).roomAlias, alias)
  await refresh()
  assert.equal(await read('alice'), alias)

  // Start a new session with a healthy alias on disk, but fail to open
  // that account's cache once. The missed eviction must survive re-login.
  await service.logout('simulate transient storage failure')
  const unopened = (service as unknown as { _payloadStore: PayloadStore })._payloadStore
  unopened.start = async () => { throw new Error('open failed') }
  service.login(bot.id)
  const unavailable = new Promise<unknown>(resolve => service.once('error', resolve))
  await assert.rejects(refresh(), /room member store unavailable/)
  assert.ok(await unavailable)
  await service.logout('reopen storage')
  service.login(bot.id)
  alias = 'after-reopen'
  assert.equal(await read('alice'), alias)
  await service.stop()
})
