/**
 * `WechatyTCKAdapter` backed by `PuppetService` + `PuppetServer` + `PuppetMock`
 * over loopback ConnectRPC (Node.js-only due to `node:net`, `node:os`, and `PuppetServer`).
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

import { types, Wechaty } from 'wechaty'
import { PuppetMock } from 'wechaty-puppet-mock'
import PuppetService, { PuppetServer } from 'wechaty-puppet-service'

import { invokeAdapterPrompt, withWatchdog } from '../helpers.ts'
import { createTCKMockWorld, type TCKMockWorld } from '../mock-world.ts'
import type { WechatyTCKAdapter } from '../types.ts'

/**
 * Binds an ephemeral TCP port on `127.0.0.1` and immediately closes it to
 * probe an available loopback port for `PuppetServer`.
 */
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

// Invariant: PuppetServer persists LMDB/state under `os.homedir()`; we isolate it to a
// per-run temp directory while `createSession()` is active and restore `origHomedir`
// in `teardown()` (or on failed first-session startup).
let tempHome = ''
const origHomedir = os.homedir

const serviceConfig: WechatyTCKAdapter = {
  createSession: async ({ autoLogin = true } = {}) => {
    const createdTempHome = !tempHome
    if (createdTempHome) {
      tempHome = fs.mkdtempSync(path.join(os.tmpdir(), 'wechaty-tck-service-'))
      os.homedir = () => tempHome
    }

    let world: TCKMockWorld | undefined
    let bot: Wechaty | undefined
    let server: PuppetServer | undefined
    let backingMock: PuppetMock | undefined
    let startupPromise: Promise<void> | undefined
    const ac = new AbortController()

    const dispose = async () => {
      ac.abort()
      await startupPromise?.catch(() => undefined)
      if (world) await Promise.resolve(world[Symbol.asyncDispose]()).catch(() => undefined)
      if (bot) await bot.stop().catch(() => undefined)
      if (server) await server.stop().catch(() => undefined)
      if (backingMock) await backingMock.stop().catch(() => undefined)
    }

    try {
      const token = `insecure_${crypto.randomUUID()}`

      backingMock = new PuppetMock()
      world = await createTCKMockWorld(backingMock)

      const activeWorld = world
      const activeBackingMock = backingMock
      let endpoint = ''

      startupPromise = (async () => {
        await activeBackingMock.start()

        for (let attempt = 0; attempt < 3; attempt++) {
          endpoint = `127.0.0.1:${await getFreePort()}`
          const candidate = new PuppetServer({ endpoint, puppet: activeBackingMock, token })
          server = candidate
          try {
            await candidate.start()
            break
          } catch (err) {
            await candidate.stop().catch(() => undefined)
            server = undefined
            if ((err as NodeJS.ErrnoException)?.code !== 'EADDRINUSE' || attempt === 2) {
              throw err
            }
          }
        }
      })()
      await withWatchdog(startupPromise, 10_000, 'service server start')

      const servicePuppet = new PuppetService({ endpoint, token })
      bot = new Wechaty({ puppet: servicePuppet })
      const activeBot = bot

      // Reactive peer handlers so tests only pass when real outbound delivery succeeds.
      activeBot.addEventListener('message', ({ detail: msg }) => {
        if (msg.talker().id !== activeWorld.botUser.id) return
        const room = msg.room()
        if (room && msg.text() === 'tck:squad-ping') {
          const mockRoom = activeWorld.mocker.RoomMock.load(room.id)
          activeWorld.responder.say('tck:squad-pong').to(mockRoom)
          activeWorld.accepter.say('tck:squad-pong').to(mockRoom)
        }
      }, { signal: ac.signal })

      activeBot.addEventListener('friendship', ({ detail: f }) => {
        if (
          f.type() === types.Friendship.Verify
          && f.contact().id === activeWorld.stranger.id
          && f.hello() === 'tck:add-friend'
        ) {
          activeWorld.mocker.receiveFriendship(activeWorld.stranger, f.hello(), types.Friendship.Confirm)
        }
      }, { signal: ac.signal })

      await withWatchdog((async () => {
        if (autoLogin) {
          await activeWorld.loginReady()
          await activeBot.start()
          await activeBot.ready()
        }
      })(), 10_000, 'service createSession')

      return {
        act: ({ mock: mockFn, prompt, wait }) => withWatchdog(
          Promise.all([
            Promise.resolve().then(() => (
              mockFn ? mockFn(activeWorld) : invokeAdapterPrompt(serviceConfig, prompt, activeBot)
            )),
            wait,
          ]).then(([, result]) => result),
          serviceConfig.timeoutSeconds * 1000,
          'service act',
        ),
        bot: activeBot,
        world: activeWorld,
        [Symbol.asyncDispose]: dispose,
      }
    } catch (err) {
      await dispose()
      if (createdTempHome) {
        os.homedir = origHomedir
        if (tempHome) {
          fs.rmSync(tempHome, { force: true, recursive: true })
          tempHome = ''
        }
      }
      throw err
    }
  },
  findAccepter:  async (bot) => (await bot.Contact.find({ name: 'Anna' }))!,
  findDecliner:  async (bot) => (await bot.Contact.find({ name: 'Dave' }))!,
  findInitiator: async (bot) => (await bot.Contact.find({ name: 'Iris' }))!,
  findResponder: async (bot) => (await bot.Contact.find({ name: 'Ryan' }))!,
  friendSearchTarget: { handle: 'sara_wx', name: 'Sara', phone: '+15550199' },
  name: 'PuppetService (ConnectRPC)',
  negativeObservationMs: 200,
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
