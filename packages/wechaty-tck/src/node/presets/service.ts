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

// Invariant: PuppetService's PayloadStore persists LMDB/state under `os.homedir()`.
// We isolate it to a per-run temp directory while sessions are active and restore
// `origHomedir` when the last active session disposes or `teardown()` runs.
// Sessions must not run concurrently with `teardown()`.
let tempHome = ''
let activeSessions = 0
const origHomedir = os.homedir

function cleanupTempHome (): void {
  os.homedir = origHomedir
  if (tempHome) {
    fs.rmSync(tempHome, { force: true, recursive: true })
    tempHome = ''
  }
}

const servicePreset: WechatyTCKAdapter = createSimulatedTCKAdapter({
  scope: 'ConnectRPC wire fidelity over PuppetMock. Post/Tap absent. Base *Search filters and contactValidate run locally.',
  unsupportedCapabilities: ['post', 'tap'],
  negativeObservationMs: 2_000,
  createRuntimeSession: async ({ autoLogin }) => {
    if (!tempHome) {
      tempHome = fs.mkdtempSync(path.join(os.tmpdir(), 'wechaty-tck-service-'))
      os.homedir = () => tempHome
    }
    activeSessions++

    let world: TCKMockWorld | undefined
    let bot: Wechaty | undefined
    let server: PuppetServer | undefined
    let backingMock: PuppetMock | undefined
    let startupPromise: Promise<void> | undefined
    let disposed = false

    const dispose = async () => {
      if (disposed) return
      disposed = true
      if (world) await Promise.resolve(world[Symbol.asyncDispose]()).catch(() => undefined)
      if (bot) await bot.stop().catch(() => undefined)
      if (server) await server.stop().catch(() => undefined)
      if (backingMock) await backingMock.stop().catch(() => undefined)
      if (startupPromise) {
        let timer: ReturnType<typeof setTimeout> | undefined
        try {
          await Promise.race([
            startupPromise.catch(() => undefined),
            new Promise<void>((resolve) => { timer = setTimeout(resolve, 1_000) }),
          ])
        } finally {
          if (timer !== undefined) clearTimeout(timer)
        }
      }
      activeSessions = Math.max(0, activeSessions - 1)
      if (activeSessions === 0) {
        cleanupTempHome()
      }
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
        if (disposed) {
          await activeBackingMock.stop().catch(() => undefined)
          return
        }

        for (let attempt = 0; attempt < 3; attempt++) {
          if (disposed) return
          endpoint = `127.0.0.1:${await getFreePort()}`
          if (disposed) return
          const candidate = new PuppetServer({ endpoint, puppet: activeBackingMock, token })
          server = candidate
          try {
            await candidate.start()
            if (disposed) {
              await candidate.stop().catch(() => undefined)
              server = undefined
            }
            break
          } catch (err) {
            await candidate.stop().catch(() => undefined)
            server = undefined
            if (disposed || (err as NodeJS.ErrnoException)?.code !== 'EADDRINUSE' || attempt === 2) {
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
          if (disposed) return
          await activeBot.start()
          if (disposed) {
            await activeBot.stop().catch(() => undefined)
            return
          }
          await activeBot.ready()
          if (disposed) {
            await activeBot.stop().catch(() => undefined)
          }
        }
      })(), 10_000, 'service createSession')

      return { bot: activeBot, dispose, world: activeWorld }
    } catch (err) {
      await dispose()
      throw err
    }
  },
  name: 'PuppetService (ConnectRPC)',
  teardown: async () => {
    activeSessions = 0
    cleanupTempHome()
  },
  timeoutSeconds: 10,
})

export default servicePreset
