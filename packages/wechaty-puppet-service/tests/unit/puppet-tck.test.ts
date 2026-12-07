/**
 * Runs the Layer 1 Puppet TCK (`wechaty-puppet/tck`) against `PuppetService`
 * backed by an isolated per-instance `PuppetServer` + `PuppetMock`, plus a
 * silent-TCP `createHangingPuppet` for `C-DEADLOCK-01`.
 */

import { once } from 'node:events'
import fs from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { after, before } from 'node:test'

import * as PUPPET from 'wechaty-puppet'
import { runPuppetTCK } from 'wechaty-puppet/tck'
import PuppetMock from 'wechaty-puppet-mock'

import PuppetService, { PuppetServer } from '../../src/mod.ts'
import { freePort } from '../fixtures/free-port.ts'

const TOKEN = 'insecure_00000000-0000-0000-0000-000000000000'

let tempHome = ''
const origHomedir = os.homedir

before(() => {
  tempHome = fs.mkdtempSync(path.join(os.tmpdir(), 'wechaty-puppet-service-tck-'))
  os.homedir = () => tempHome
})

after(() => {
  os.homedir = origHomedir
  if (tempHome) {
    fs.rmSync(tempHome, { force: true, recursive: true })
  }
})

/**
 * `PuppetService` test wrapper that provisions an isolated loopback `PuppetMock`
 * + `PuppetServer` pair and a unique `PayloadStore` token per instance.
 */
class IsolatedPuppetService extends PuppetService {

  backingMock?: PuppetMock
  #backingServer?: PuppetServer
  readonly #instanceToken: string

  constructor (options: ConstructorParameters<typeof PuppetService>[0]) {
    const instanceToken = `insecure_${crypto.randomUUID()}`
    super({ ...options, token: instanceToken })
    this.#instanceToken = instanceToken
  }

  /**
   * Starts an isolated loopback `PuppetMock` + `PuppetServer` pair on an
   * ephemeral port and connects this `PuppetService` client to it. Stops the
   * backing mock and server if startup fails or `signal` aborts.
   */
  override async onStart (signal?: AbortSignal, scope?: Parameters<PuppetService['onStart']>[1]): Promise<void> {
    signal?.throwIfAborted()
    const port = await freePort()
    signal?.throwIfAborted()
    const endpoint = `127.0.0.1:${port}`
    const mock = new PuppetMock()
    const server = new PuppetServer({
      endpoint,
      puppet: mock,
      token: this.#instanceToken,
    })
    this.backingMock = mock
    this.#backingServer = server
    try {
      await mock.start()
      await server.start()
      this.options = { ...this.options, endpoint, token: this.#instanceToken }
      await super.onStart(signal, scope)
    } catch (err) {
      await server.stop().catch(() => undefined)
      await mock.stop().catch(() => undefined)
      this.#backingServer = undefined
      this.backingMock = undefined
      throw err
    }
  }

  /** Stops the `PuppetService` client and tears down the isolated server and backing mock. */
  override async onStop (): Promise<void> {
    try {
      await super.onStop()
    } finally {
      await this.#backingServer?.stop().catch(() => undefined)
      await this.backingMock?.stop().catch(() => undefined)
      this.#backingServer = undefined
      this.backingMock = undefined
    }
  }

}

runPuppetTCK({
  createHangingPuppet: async () => {
    let resolveEntered!: () => void
    const entered = new Promise<void>((resolve) => {
      resolveEntered = resolve
    })
    const sockets = new Set<net.Socket>()
    const server = net.createServer((socket) => {
      sockets.add(socket)
      socket.once('close', () => sockets.delete(socket))
      resolveEntered()
    })
    server.unref()
    let cleanupTimer: ReturnType<typeof setTimeout> | undefined
    const closeServer = () => {
      if (cleanupTimer !== undefined) {
        clearTimeout(cleanupTimer)
        cleanupTimer = undefined
      }
      for (const s of sockets) s.destroy()
      server.close()
    }
    cleanupTimer = setTimeout(closeServer, 4_500)
    cleanupTimer.unref()
    try {
      server.listen(0, '127.0.0.1')
      await once(server, 'listening')
    } catch (err) {
      closeServer()
      throw err
    }
    const { port } = server.address() as net.AddressInfo
    const puppet = new PuppetService({
      endpoint: `127.0.0.1:${port}`,
      token: TOKEN,
    })
    puppet.addEventListener('stop', closeServer, { once: true })
    return { entered, puppet }
  },
  createPuppet: (options) => new IsolatedPuppetService({
    token: TOKEN,
    ...options,
  }),
  name: 'PuppetService (minimal)',
})

runPuppetTCK({
  authenticated: {
    prepare: async (puppet) => {
      const mock = (puppet as IsolatedPuppetService).backingMock!
      const botUser = mock.mocker.createContact({ name: 'TCK Service Bot' })
      mock.mocker.createContact({ name: 'TCK Service Friend' })
      mock.mocker.createRoom({
        memberIdList: [botUser.id],
        ownerId: botUser.id,
        topic: 'TCK Service Room',
      })
      mock.mocker.login(botUser)
      mock.dispatchEvent(new PUPPET.WechatyEvent('ready', { detail: { data: 'ready' } }))
    },
  },
  createPuppet: (options) => new IsolatedPuppetService({
    token: TOKEN,
    ...options,
  }),
  name: 'PuppetService (authenticated)',
})
