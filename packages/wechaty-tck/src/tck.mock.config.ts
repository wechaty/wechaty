/**
 * Default `WechatyTCKAdapter` backed by `PuppetMock` + `createTCKMockWorld(puppet)`.
 *
 * Why this module exists:
 * Provides an isolated, zero-config `PuppetMock` adapter so `npx wechaty-tck`
 * and `node --test` / `deno test` / Chromium runs execute out of the box.
 */

import { Wechaty } from 'wechaty'
import { PuppetMock, mock } from 'wechaty-puppet-mock'

import { withWatchdog } from './helpers.ts'
import type { WechatyTCKAdapter } from './types.ts'

const mockConfig: WechatyTCKAdapter = {
  createSession: async ({ autoLogin = true } = {}) => {
    const puppet = new PuppetMock()
    const world = await mock.createTCKMockWorld(puppet)
    const bot = new Wechaty({ puppet })
    if (autoLogin) {
      await bot.start()
      await world.loginReady()
    }
    return {
      act: ({ mock: mockFn, wait }) => withWatchdog(
        Promise.resolve(mockFn?.(world)).then(() => wait),
        5_000,
        'act',
      ),
      bot,
      world,
      [Symbol.asyncDispose]: async () => {
        await world[Symbol.asyncDispose]()
        await bot.stop().catch(() => undefined)
      },
    }
  },
  findAccepter:  async (bot) => (await bot.Contact.find({ name: 'Anna' }))!,
  findDecliner:  async (bot) => (await bot.Contact.find({ name: 'Dave' }))!,
  findInitiator: async (bot) => (await bot.Contact.find({ name: 'Iris' }))!,
  findResponder: async (bot) => (await bot.Contact.find({ name: 'Ryan' }))!,
  friendSearchTarget: { handle: 'sara_wx', name: 'Sara', phone: '+15550199' },
  name: 'PuppetMock',
  timeoutSeconds: 5,
}

export default mockConfig
