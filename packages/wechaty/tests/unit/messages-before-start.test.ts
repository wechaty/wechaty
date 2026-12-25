/**
 * `messages()` subscribed before `start()` keeps a message that arrives while
 * startup is still settling.
 *
 * Why this module exists:
 * `events()` attaches its listener only when called, so `bot.messages()` after
 * `await bot.start()` can miss a message emitted during startup. This test
 * subscribes first and checks that the one ding from `PuppetMock` is yielded.
 * The mock holds `onStart()` open until the bot has dispatched the ding, so
 * the ding is always gone before `start()` resolves. A control bot that
 * subscribes after `start()` checks that a late subscriber never sees it.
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
 * waits until the bot has dispatched it, then sends nothing else.
 *
 * `PuppetEventBridge` awaits a message lookup before the bot dispatches
 * `message`, so without the wait `start()` could resolve first and a late
 * subscriber could still receive the ding.
 */
class DingOnStartPuppet extends PuppetMock {

  delivered?: Promise<unknown>

  override async onStart (signal?: AbortSignal): Promise<void> {
    await super.onStart(signal)
    const botUser = this.mocker.createContact({ name: 'BotUser' })
    this.mocker.login(botUser)
    const peer = this.mocker.createContact()
    const room = this.mocker.createRoom()
    peer.say('ding').to(room)
    if (this.delivered) await withWatchdog(this.delivered, 'bot message dispatch')
  }

}

/**
 * Starts a bot whose puppet only finishes `onStart()` after the bot itself
 * has dispatched the startup ding.
 */
const startDingBot = async (t: { after: (fn: () => unknown) => void }, subscribeEarly: boolean) => {
  const puppet = new DingOnStartPuppet()
  const bot = new Wechaty({ puppet })
  t.after(() => bot.stop())

  puppet.delivered = bot.next('message')
  const early = subscribeEarly ? bot.messages() : undefined

  await withWatchdog(bot.start(), 'bot.start()')

  // Create the iterator after start(), as the examples do. Only the
  // subscription made by messages() itself happened before start().
  const iterator = (early ?? bot.messages())[Symbol.asyncIterator]()
  t.after(() => iterator.return?.())
  return iterator
}

test('messages() subscribed before start() yields a ding emitted during startup', async t => {
  const iterator = await startDingBot(t, true)

  const first = await withWatchdog(iterator.next(), 'startup ding')
  assert.equal(first.done, false)
  assert.ok(first.value)
  assert.equal(first.value.text(), 'ding')
})

test('messages() subscribed after start() misses the startup ding (control)', async t => {
  const iterator = await startDingBot(t, false)

  const missed = Symbol('missed')
  let timer: ReturnType<typeof setTimeout> | undefined
  const result = await Promise.race([
    iterator.next(),
    new Promise<typeof missed>(resolve => { timer = setTimeout(() => resolve(missed), 100) }),
  ])
  clearTimeout(timer)
  assert.equal(result, missed)
})

test('a caller-owned Puppet releases the bot bridge on disposal and rebinds once per start', async () => {
  const puppet = new PuppetMock()
  const observed: unknown[] = []
  puppet.on('heartbeat', payload => { observed.push(payload.data) })
  const messagesBefore = puppet.listenerCount('message')
  const beatsBefore = puppet.listenerCount('heartbeat')
  const delivered: string[] = []
  const forwarded: unknown[] = []

  {
    await using bot = new Wechaty({ puppet })
    const replies: unknown[] = []
    const logouts: string[] = []
    bot.addEventListener('dong', event => { replies.push(event.detail) })
    bot.addEventListener('puppet', () => bot.ding('first'))
    bot.addEventListener('logout', event => { logouts.push(event.detail.contact.id) })
    bot.addEventListener('message', event => { delivered.push(event.detail.text()) })
    bot.addEventListener('heartbeat', event => { forwarded.push(event.detail) })
    await withWatchdog(bot.start(), 'start')
    assert.deepEqual(replies, ['first'], 'listen before the puppet callback')
    const user = puppet.mocker.createContact({ name: 'BotUser' })
    await puppet.mocker.login(user)
    const first = bot.next('message')
    puppet.mocker.createContact().say('one').to(puppet.mocker.createRoom())
    await withWatchdog(first, 'message delivery')

    const controller = new AbortController()
    const pending = bot.next('message', { signal: controller.signal })
    controller.abort(new Error('cancel pending read'))
    await assert.rejects(withWatchdog(pending, 'abort'), /cancel pending read/)

    const loginId = bot.currentUser.id
    await withWatchdog(bot.restart(), 'restart')
    assert.deepEqual(logouts, [loginId], 'forward the shutdown logout before restarting')
    puppet.emit('heartbeat', { data: 'running' })
    assert.equal(puppet.listenerCount('message'), messagesBefore + 1)
  }

  puppet.emit('heartbeat', { data: 'disposed' })
  assert.deepEqual(delivered, ['one'])
  assert.deepEqual(observed, ['running', 'disposed'], 'keep the caller’s legacy listener')
  assert.deepEqual(forwarded, ['running'], 'never call a disposed bot')
  assert.equal(puppet.listenerCount('message'), messagesBefore)
  assert.equal(puppet.listenerCount('heartbeat'), beatsBefore)
})
