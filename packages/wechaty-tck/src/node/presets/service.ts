/**
 * Preset 2 (`service`): `Wechaty` + `PuppetService` connected over loopback
 * ConnectRPC to a background `PuppetServer` running `PuppetMock` + `TCKMockWorld`.
 *
 * Why this module exists:
 * Exercises the exact same `wechaty-tck` suites over gRPC/ConnectRPC
 * serialization and `PayloadStore` caching (Node.js/Deno-only due to
 * `node:net`, `node:os`, and `PuppetServer`).
 */

import fs from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'

import { Wechaty } from 'wechaty'
import { PuppetMock } from 'wechaty-puppet-mock'
import PuppetService, { PuppetServer } from 'wechaty-puppet-service'

import { withWatchdog } from '../../helpers.ts'
import { createSimulatedTCKAdapter } from '../../mock-adapter.ts'
import { createTCKMockWorld, type TCKMockWorld } from '../../mock-world.ts'
import type { WechatyTCKAdapter } from '../../types.ts'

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

const servicePreset: WechatyTCKAdapter = createSimulatedTCKAdapter({
  createRuntimeSession: async ({ autoLogin }) => {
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

    const dispose = async () => {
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

      await withWatchdog((async () => {
        if (autoLogin) {
          await activeWorld.loginReady()
          await activeBot.start()
          await activeBot.ready()
        }
      })(), 10_000, 'service createSession')

      return { bot: activeBot, dispose, world: activeWorld }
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
  name: 'PuppetService (ConnectRPC)',
  teardown: async () => {
    os.homedir = origHomedir
    if (tempHome) {
      fs.rmSync(tempHome, { force: true, recursive: true })
      tempHome = ''
    }
  },
  timeoutSeconds: 10,
})

export default servicePreset
