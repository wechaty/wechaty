/**
 * Runs the Layer 1 Puppet TCK (`wechaty-puppet/tck`) against `PuppetService`
 * backed by `PuppetServer` + `PuppetMock`, including a silent-TCP
 * `createHangingPuppet` for `C-DEADLOCK-01`.
 */

import { once } from 'node:events'
import net from 'node:net'
import { after, before } from 'node:test'

import * as PUPPET from 'wechaty-puppet'
import { runPuppetTCK } from 'wechaty-puppet/tck'
import PuppetMock from 'wechaty-puppet-mock'

import PuppetService, { PuppetServer } from '../../src/mod.ts'
import { freePort } from '../fixtures/free-port.ts'

const TOKEN = 'insecure_00000000-0000-0000-0000-000000000000'

let endpoint = ''
let backingMock: PuppetMock
let backingServer: PuppetServer
let seededBotUser: ReturnType<PuppetMock['mocker']['createContact']> | undefined

before(async () => {
  const port = await freePort()
  endpoint = `127.0.0.1:${port}`
  backingMock = new PuppetMock()
  backingServer = new PuppetServer({
    endpoint,
    puppet: backingMock,
    token: TOKEN,
  })
  await backingMock.start()
  await backingServer.start()
})

after(async () => {
  await backingServer.stop().catch(() => undefined)
  await backingMock.stop().catch(() => undefined)
})

runPuppetTCK({
  createHangingPuppet: async () => {
    let resolveEntered!: () => void
    const entered = new Promise<void>((resolve) => {
      resolveEntered = resolve
    })
    const server = net.createServer(() => resolveEntered())
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const { port } = server.address() as net.AddressInfo
    const puppet = new PuppetService({
      endpoint: `127.0.0.1:${port}`,
      token: TOKEN,
    })
    puppet.addEventListener('stop', () => server.close(), { once: true })
    return { entered, puppet }
  },
  createPuppet: (options) => new PuppetService({
    endpoint,
    token: TOKEN,
    ...options,
  }),
  name: 'PuppetService (minimal)',
})

runPuppetTCK({
  authenticated: {
    prepare: async () => {
      if (!seededBotUser) {
        seededBotUser = backingMock.mocker.createContact({ name: 'TCK Service Bot' })
        backingMock.mocker.createContact({ name: 'TCK Service Friend' })
        backingMock.mocker.createRoom({
          memberIdList: [seededBotUser.id],
          ownerId: seededBotUser.id,
          topic: 'TCK Service Room',
        })
      }
      if (!backingMock.isLoggedIn) {
        backingMock.mocker.login(seededBotUser)
      }
      backingMock.dispatchEvent(new PUPPET.WechatyEvent('ready', { detail: { data: 'ready' } }))
    },
  },
  createPuppet: (options) => new PuppetService({
    endpoint,
    token: TOKEN,
    ...options,
  }),
  name: 'PuppetService (authenticated)',
})
