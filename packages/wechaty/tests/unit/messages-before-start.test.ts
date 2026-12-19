/**
 * `messages()` subscribed before `start()` keeps a message that arrives while
 * startup is still settling.
 *
 * Why this module exists:
 * `events()` attaches its listener only when called, so `bot.messages()` after
 * `await bot.start()` can miss a message emitted during startup. This test
 * subscribes first and checks that the one ding from `PuppetMock` is yielded.
 *
 * Architectural boundaries:
 * Unit test of `Wechaty` over `PuppetMock`. No production code.
 *
 * Key relationships:
 * - `wechaty.ts`: `messages()` delegates to `events('message')`.
 * - `event-target.ts`: the iterator queue that buffers events before `next()`.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { PuppetMock } from 'wechaty-puppet-mock'

import { Wechaty } from '../../src/wechaty/mod.ts'

/**
 * Rejects when `promise` does not settle within `timeoutMs`, and always clears
 * the timer so a finished test does not stay alive until the deadline.
 */
const withWatchdog = async <T>(promise: Promise<T>, label: string, timeoutMs = 5_000): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${timeoutMs}ms`)), timeoutMs)
      }),
    ])
  } finally {
    if (timer !== undefined) clearTimeout(timer)
  }
}

/**
 * Emits exactly one `ding` from the mocker while `onStart()` is still running,
 * then sends nothing else.
 */
class DingOnStartPuppet extends PuppetMock {

  override async onStart (signal?: AbortSignal): Promise<void> {
    await super.onStart(signal)
    const botUser = this.mocker.createContact({ name: 'BotUser' })
    this.mocker.login(botUser)
    const peer = this.mocker.createContact()
    const room = this.mocker.createRoom()
    peer.say('ding').to(room)
  }

}

test('messages() subscribed before start() yields a ding emitted during startup', async t => {
  const puppet = new DingOnStartPuppet()
  const bot = new Wechaty({ puppet })
  t.after(() => bot.stop())

  // Subscribe before start() so the ding is queued instead of dropped.
  const messages = bot.messages()
  const iterator = messages[Symbol.asyncIterator]()
  t.after(() => iterator.return?.())

  await withWatchdog(bot.start(), 'bot.start()')

  const first = await withWatchdog(iterator.next(), 'startup ding')
  assert.equal(first.done, false)
  assert.ok(first.value)
  assert.equal(first.value.text(), 'ding')
})
