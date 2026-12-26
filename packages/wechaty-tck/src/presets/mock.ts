/**
 * Preset 1 (`mock`): Direct `Wechaty` + `PuppetMock` + `TCKMockWorld`.
 *
 * Why this module exists:
 * Provides the default zero-config simulated `Wechaty` preset for running the
 * TCK suites across Node.js, Deno, and Chromium.
 */

import { Wechaty } from 'wechaty'
import { PuppetMock } from 'wechaty-puppet-mock'

import { createSimulatedTCKAdapter } from '../mock-adapter.ts'
import { createTCKMockWorld } from '../mock-world.ts'
import type { WechatyTCKAdapter } from '../types.ts'

const mockPreset: WechatyTCKAdapter = createSimulatedTCKAdapter({
  scope: 'SDK behavior against PuppetMock with simulated peers',
  createRuntimeSession: async ({ autoLogin }) => {
    const puppet = new PuppetMock()
    const world = await createTCKMockWorld(puppet)
    const bot = new Wechaty({ puppet })

    const dispose = async () => {
      await Promise.resolve(world[Symbol.asyncDispose]()).catch(() => undefined)
      await bot.stop().catch(() => undefined)
    }

    if (autoLogin) {
      try {
        await bot.start()
        await world.loginReady()
      } catch (err) {
        await dispose()
        throw err
      }
    }

    return { bot, dispose, world }
  },
  name: 'PuppetMock',
  timeoutSeconds: 5,
})

export default mockPreset
