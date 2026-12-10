/**
 * Portable helpers for `wechaty-tck` suites: bounded watchdogs, `UnsupportedError`
 * skipping, and event waiters.
 *
 * Why this module exists:
 * Keeps all TCK suites concise, free of leaked timers, and compatible across
 * Node.js 26, Deno 2.9.8, and Chromium browsers.
 */

import { Code, GError } from 'gerror'
import { types, type Contact, type Message, type Wechaty } from 'wechaty'

import type { WechatyTCKAdapter } from './types.ts'
import { expectingErrors } from './unexpected-errors.ts'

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
        timer = setTimeout(() => {
          void promise.catch(() => undefined)
          reject(new Error(`${label} timed out after ${timeoutMs}ms`))
        }, timeoutMs)
      }),
    ])
  } finally {
    if (timer !== undefined) clearTimeout(timer)
  }
}

/**
 * Runs `fn`; if it throws `UnsupportedError` or a GError with
 * `Code.Unimplemented` (what `throwUnsupportedError()` throws, and what an
 * unimplemented RPC decodes to through puppet-service), marks
 * `t.skip(err.message)` instead of failing. It branches on the code, never on
 * message text, and reads the code through `GError.from()` so a GError from
 * any installed gerror copy counts.
 */
export async function skipIfUnsupported (
  t: { skip: (message?: string) => void },
  fn: () => Promise<void>,
): Promise<void> {
  try {
    await fn()
  } catch (err) {
    // GError.from(), not isGError(): an Unimplemented GError from another
    // installed gerror copy (a provider's own dependency) must skip too.
    const gerror = GError.from(err)
    if (err instanceof UnsupportedError || gerror.code === Code.Unimplemented) {
      t.skip(gerror.message)
      return
    }
    throw err
  }
}

/**
 * Runs `fn` while listening for `bot` `'error'` events and rethrows any
 * captured error (for Wechaty methods like `Contact.alias()`, `Contact.phone()`,
 * or `Contact.tags()` that catch puppet rejections and emit `'error'`).
 *
 * Errors emitted during the capture belong to the test, so the
 * unexpected-error ledger does not count them.
 */
export function captureBotError<T> (
  bot: Wechaty,
  fn: () => Promise<T>,
): Promise<T> {
  return expectingErrors(bot, () => captureFirstBotError(bot, fn))
}

/** {@link captureBotError} without the ledger's capture window. */
async function captureFirstBotError<T> (
  bot: Wechaty,
  fn: () => Promise<T>,
): Promise<T> {
  const ac = new AbortController()
  let emittedError: unknown
  bot.addEventListener('error', ({ detail }) => {
    emittedError ??= detail
  }, { signal: ac.signal })
  try {
    const result = await fn()
    if (emittedError === undefined) {
      // Allow deferred 'error' events emitted on the next tick after a swallowed rejection to surface.
      await new Promise<void>((resolve) => setTimeout(resolve, 0))
    }
    if (emittedError !== undefined) throw emittedError
    return result
  } finally {
    ac.abort()
  }
}

/**
 * Invokes `adapter.onPrompt?.(prompt, bot)` when configured.
 */
export async function invokeAdapterPrompt (
  adapter: Pick<WechatyTCKAdapter, 'onPrompt'>,
  prompt: string,
  bot: Wechaty,
): Promise<void> {
  if (adapter.onPrompt) {
    await adapter.onPrompt(prompt, bot)
  }
}

/**
 * Waits for a `message` event on `bot` matching `from` (optional), `text`,
 * and `room` (`false` requires a direct message without a room).
 * Pass `signal` to clean up the listener if the caller times out or aborts.
 */
export function waitForMessage (
  bot: Wechaty,
  match: { from?: Contact; text: string; room?: boolean; signal?: AbortSignal },
): Promise<Message> {
  return new Promise<Message>((resolve, reject) => {
    if (match.signal?.aborted) {
      reject(match.signal.reason ?? new DOMException('Aborted', 'AbortError'))
      return
    }
    const ac = new AbortController()
    const onAbort = () => {
      ac.abort()
      reject(match.signal?.reason ?? new DOMException('Aborted', 'AbortError'))
    }
    match.signal?.addEventListener('abort', onAbort, { once: true })
    bot.addEventListener('message', ({ detail: msg }) => {
      if (match.from && msg.talker().id !== match.from.id) return
      if (match.room === false && msg.room()) return
      if (match.room === true && !msg.room()) return
      if (msg.text() === match.text) {
        ac.abort()
        match.signal?.removeEventListener('abort', onAbort)
        resolve(msg)
      }
    }, { signal: ac.signal })
  })
}

/**
 * Waits for a `Friendship.Confirm` event on `bot` (optionally matching `contactId`).
 * Pass `signal` to clean up the listener if the caller times out or aborts.
 */
export function waitForFriendshipConfirm (
  bot: Wechaty,
  match: { contactId?: string; signal?: AbortSignal } = {},
): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    if (match.signal?.aborted) {
      reject(match.signal.reason ?? new DOMException('Aborted', 'AbortError'))
      return
    }
    const ac = new AbortController()
    const onAbort = () => {
      ac.abort()
      reject(match.signal?.reason ?? new DOMException('Aborted', 'AbortError'))
    }
    match.signal?.addEventListener('abort', onAbort, { once: true })
    bot.addEventListener('friendship', ({ detail: f }) => {
      if (f.type() !== types.Friendship.Confirm) return
      if (match.contactId !== undefined && f.contact().id !== match.contactId) return
      ac.abort()
      match.signal?.removeEventListener('abort', onAbort)
      resolve()
    }, { signal: ac.signal })
  })
}
