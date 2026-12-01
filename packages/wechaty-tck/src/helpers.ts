/**
 * Portable helpers for `wechaty-tck` suites: bounded watchdogs, `UnsupportedError`
 * skipping, and event waiters.
 *
 * Why this module exists:
 * Keeps all TCK suites concise, free of leaked timers, and compatible across
 * Node.js 26, Deno 2.9.8, and Chromium browsers.
 */

import { types, type Contact, type Message, type Wechaty } from 'wechaty'

/**
 * Thrown by adapters or role lookups when a capability or role is unsupported;
 * caught by `skipIfUnsupported()` to call `t.skip()`.
 */
export class UnsupportedError extends Error {

  constructor (message = 'unsupported') {
    super(message)
    this.name = 'UnsupportedError'
  }

}

/**
 * Bounds `promise` with a `setTimeout` watchdog that is always cleared in `finally`.
 */
export async function withWatchdog<T> (
  promise: Promise<T>,
  timeoutMs: number,
  label = 'operation',
): Promise<T> {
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
 * Runs `fn`; if it throws `UnsupportedError`, marks `t.skip(err.message)` instead of failing.
 */
export async function skipIfUnsupported (
  t: { skip: (message?: string) => void },
  fn: () => Promise<void>,
): Promise<void> {
  try {
    await fn()
  } catch (err) {
    if (
      err instanceof UnsupportedError ||
      (err instanceof Error && err.message.includes('Unsupported API Error'))
    ) {
      t.skip(err.message)
      return
    }
    throw err
  }
}

/**
 * Waits for a `message` event on `bot` matching `from` (optional) and `text`.
 */
export function waitForMessage (
  bot: Wechaty,
  match: { from?: Contact; text: string },
): Promise<Message> {
  return new Promise<Message>((resolve) => {
    const ac = new AbortController()
    bot.addEventListener('message', ({ detail: msg }) => {
      if (match.from && msg.talker().id !== match.from.id) return
      if (msg.text() === match.text) {
        ac.abort()
        resolve(msg)
      }
    }, { signal: ac.signal })
  })
}

/**
 * Waits for a `Friendship.Confirm` event on `bot` (optionally matching `hello`).
 */
export function waitForFriendshipConfirm (
  bot: Wechaty,
  hello?: string,
): Promise<void> {
  return new Promise<void>((resolve) => {
    const ac = new AbortController()
    bot.addEventListener('friendship', ({ detail: f }) => {
      if (f.type() !== types.Friendship.Confirm) return
      if (hello !== undefined && f.hello() !== hello) return
      ac.abort()
      resolve()
    }, { signal: ac.signal })
  })
}
