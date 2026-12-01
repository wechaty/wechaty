/**
 * `WechatyTCKAdapter` backed by `PuppetService` + `PuppetServer` + `PuppetMock`
 * over loopback ConnectRPC.
 *
 * Why this module exists:
 * Verifies the exact same `wechaty-tck` suites over gRPC/ConnectRPC serialization
 * and `PayloadStore` caching, catching RPC/hydration bugs that in-memory
 * `PuppetMock` alone cannot see.
 */

import fs from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'

import { Wechaty } from 'wechaty'
import { PuppetMock, mock } from 'wechaty-puppet-mock'
import PuppetService, { PuppetServer } from 'wechaty-puppet-service'

import { withWatchdog } from './helpers.ts'
import type { WechatyTCKAdapter } from './types.ts'

async function getFreePort (): Promise<number> {
  return new Promise<number>((resolve, reject) => {
    const srv = net.createServer()
    srv.unref()
    srv.on('error', reject)
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address() as net.AddressInfo
      srv.close((err) => (err ? reject(err) : resolve(addr.port)))
    })
  })
}

let tempHome = ''
const origHomedir = os.homedir

const serviceConfig: WechatyTCKAdapter = {
  createSession: async ({ autoLogin = true } = {}) => {
    if (!tempHome) {
      tempHome = fs.mkdtempSync(path.join(os.tmpdir(), 'wechaty-tck-service-'))
      os.homedir = () => tempHome
    }
    const token = `insecure_${crypto.randomUUID()}`
    const endpoint = `127.0.0.1:${await getFreePort()}`

    const backingMock = new PuppetMock()
    const world = await mock.createTCKMockWorld(backingMock)
    const server = new PuppetServer({ endpoint, puppet: backingMock, token })

    const servicePuppet = new PuppetService({ endpoint, token })
    const bot = new Wechaty({ puppet: servicePuppet })

    const dispose = async () => {
      await Promise.resolve(world[Symbol.asyncDispose]()).catch(() => undefined)
      await bot.stop().catch(() => undefined)
      await server.stop().catch(() => undefined)
      await backingMock.stop().catch(() => undefined)
    }

    try {
      await withWatchdog((async () => {
        await backingMock.start()
        await server.start()

        if (autoLogin) {
          await world.loginReady()
          await bot.start()
          await bot.ready()
        }
      })(), 10_000, 'service createSession')
    } catch (err) {
      await dispose()
      throw err
    }

    return {
      act: ({ mock: mockFn, wait }) => withWatchdog(
        Promise.resolve(mockFn?.(world)).then(() => wait),
        10_000,
        'service act',
      ),
      bot,
      world,
      [Symbol.asyncDispose]: dispose,
    }
  },
  findAccepter:  async (bot) => (await bot.Contact.find({ name: 'Anna' }))!,
  findDecliner:  async (bot) => (await bot.Contact.find({ name: 'Dave' }))!,
  findInitiator: async (bot) => (await bot.Contact.find({ name: 'Iris' }))!,
  findResponder: async (bot) => (await bot.Contact.find({ name: 'Ryan' }))!,
  friendSearchTarget: { handle: 'sara_wx', name: 'Sara', phone: '+15550199' },
  name: 'PuppetService (ConnectRPC)',
  teardown: async () => {
    os.homedir = origHomedir
    if (tempHome) {
      fs.rmSync(tempHome, { force: true, recursive: true })
      tempHome = ''
    }
  },
  timeoutSeconds: 10,
}

export default serviceConfig
