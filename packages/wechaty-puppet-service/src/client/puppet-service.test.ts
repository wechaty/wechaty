/**
 * Unit tests for `PuppetService`: its version, and that one client starts
 * and stops three times in a row against a running `PuppetServer`.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as PUPPET from 'wechaty-puppet'
import { freePort } from '../../tests/fixtures/free-port.ts'
import { useTempHome } from '../../tests/fixtures/temp-home.ts'

import { PuppetMock } from 'wechaty-puppet-mock'

import { PuppetService } from './puppet-service.ts'
import { PuppetServer } from '../mod.ts'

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
  useTempHome(t)
  const TOKEN       = 'insecure_token'
  const PORT        = await freePort()
  const ENDPOINT    = '0.0.0.0:' + PORT

  const puppet = new PuppetMock()
  const serverOptions = {
    endpoint: ENDPOINT,
    puppet,
    token: TOKEN,
  } as const

  const puppetServer = new PuppetServer(serverOptions)
  await puppetServer.start()

  /**
   * Puppet Service Client
   */
  const puppetOptions = {
    endpoint: ENDPOINT,
    token: TOKEN,
  } as const

  const puppetService = new PuppetService(puppetOptions)

  try {
    for (let i = 0; i < 3; i++) {
      await puppetService.start()
      await puppetService.stop()
      assert.ok(true, 'start/stop-ed at #' + i)
    }
    assert.ok(true, 'PuppetService() start/restart successed.')
  } catch (e) {
    assert.fail(e as any)
  }

  await puppetServer.stop()
})

test('PuppetService.onDirty() invalidates Room and RoomMember stores and survives delete errors without error listener', async t => {
  useTempHome(t)
  const token = `insecure_${crypto.randomUUID()}`
  const port = await freePort()
  const endpoint = `127.0.0.1:${port}`

  const mock = new PuppetMock()
  const bot = mock.mocker.createContact({ name: 'Dirty Bot' })
  const friend = mock.mocker.createContact({ name: 'Dirty Friend' })
  const room = mock.mocker.createRoom({
    memberIdList: [bot.id],
    ownerId: bot.id,
    topic: 'Before Topic',
  })

  const server = new PuppetServer({ endpoint, puppet: mock, token })
  await mock.start()
  await server.start()
  const service = new PuppetService({ endpoint, token })
  t.after(async () => {
    await service.stop().catch(() => undefined)
    await server.stop().catch(() => undefined)
    await mock.stop().catch(() => undefined)
  })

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
  useTempHome(t)
  const token = `insecure_${crypto.randomUUID()}`
  const port = await freePort()
  const endpoint = `127.0.0.1:${port}`

  const mock = new PuppetMock()
  const bot1 = mock.mocker.createContact({ name: 'Bot One' })
  const bot2 = mock.mocker.createContact({ name: 'Bot Two' })
  const server = new PuppetServer({ endpoint, puppet: mock, token })
  await mock.start()
  await server.start()
  const service = new PuppetService({ endpoint, token })
  t.after(async () => {
    await service.stop().catch(() => undefined)
    await server.stop().catch(() => undefined)
    await mock.stop().catch(() => undefined)
  })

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

  service.onDirty({ payloadId: bot1.id, payloadType: PUPPET.types.Dirty.Contact })
  await service.logout('re-login')
  service.login(bot2.id)

  releaseDelete()
  await (service as unknown as { authQueue: Promise<void> }).authQueue.catch(() => undefined)
  // Allow queued #payloadStoreQueue transitions to settle, then verify store is open and isolated for bot2
  await new Promise<void>((resolve) => setTimeout(resolve, 20))
  const currentStore = (service as unknown as {
    _payloadStore: {
      accountId?: string
      contact?: {
        get: (id: string) => Promise<{ name?: string } | undefined>
      }
    }
  })._payloadStore
  assert.notEqual(currentStore, store)
  assert.equal(currentStore.accountId, bot2.id)
  assert.ok(currentStore.contact, 'PayloadStore.contact should be open for bot2')
  assert.equal((await service.contactPayload(bot2.id)).name, 'Bot Two')
  assert.equal((await currentStore.contact.get(bot2.id))?.name, 'Bot Two')
  assert.equal(await currentStore.contact.get(bot1.id), undefined)
})
