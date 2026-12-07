/**
 * Default `WechatyTCKAdapter` backed by `PuppetMock` + `createTCKMockWorld(puppet)`.
 *
 * Why this module exists:
 * Provides an isolated, zero-config `PuppetMock` adapter so `npx wechaty-tck`
 * and `node --test` / `deno test` / Chromium runs execute out of the box.
 */

import { types, Wechaty } from 'wechaty'
import { PuppetMock } from 'wechaty-puppet-mock'

import { invokeAdapterPrompt, withWatchdog } from './helpers.ts'
import { createTCKMockWorld } from './mock-world.ts'
import type { WechatyTCKAdapter } from './types.ts'

const mockConfig: WechatyTCKAdapter = {
  createSession: async ({ autoLogin = true } = {}) => {
    const puppet = new PuppetMock()
    const world = await createTCKMockWorld(puppet)
    const bot = new Wechaty({ puppet })
    const ac = new AbortController()

    // Reactive peer handlers so tests only pass when real outbound delivery succeeds.
    bot.addEventListener('message', ({ detail: msg }) => {
      if (msg.talker().id !== world.botUser.id) return
      const room = msg.room()
      if (room && msg.text() === 'tck:squad-ping') {
        const mockRoom = world.mocker.RoomMock.load(room.id)
        world.responder.say('tck:squad-pong').to(mockRoom)
        world.accepter.say('tck:squad-pong').to(mockRoom)
      }
    }, { signal: ac.signal })

    bot.addEventListener('friendship', ({ detail: f }) => {
      if (
        f.type() === types.Friendship.Verify
        && f.contact().id === world.stranger.id
        && f.hello() === 'tck:add-friend'
      ) {
        world.mocker.receiveFriendship(world.stranger, f.hello(), types.Friendship.Confirm)
      }
    }, { signal: ac.signal })

    const cleanup = async () => {
      ac.abort()
      await Promise.resolve(world[Symbol.asyncDispose]()).catch(() => undefined)
      await bot.stop().catch(() => undefined)
    }

    if (autoLogin) {
      try {
        await bot.start()
        await world.loginReady()
      } catch (err) {
        await cleanup()
        throw err
      }
    }

    return {
      act: ({ mock: mockFn, prompt, wait }) => withWatchdog(
        Promise.all([
          Promise.resolve().then(() => (mockFn ? mockFn(world) : invokeAdapterPrompt(mockConfig, prompt, bot))),
          wait,
        ]).then(([, result]) => result),
        mockConfig.timeoutSeconds * 1000,
        'act',
      ),
      bot,
      world,
      [Symbol.asyncDispose]: cleanup,
    }
  },
  findAccepter:  async (bot) => (await bot.Contact.find({ name: 'Anna' }))!,
  findDecliner:  async (bot) => (await bot.Contact.find({ name: 'Dave' }))!,
  findInitiator: async (bot) => (await bot.Contact.find({ name: 'Iris' }))!,
  findResponder: async (bot) => (await bot.Contact.find({ name: 'Ryan' }))!,
  friendSearchTarget: { handle: 'sara_wx', name: 'Sara', phone: '+15550199' },
  name: 'PuppetMock',
  negativeObservationMs: 200,
  timeoutSeconds: 5,
}

export default mockConfig
