/**
 * Async error-forwarding, timeout, and GError-payload parsing helpers shared
 * across `wechaty-puppet`, `wechaty-puppet-service`, and `wechaty`.
 *
 * Replaces the legacy `timeoutPromise`, `TimeoutPromiseGError`, and
 * `wrapAsyncError` utilities removed from `gerror` v2 core.
 */

import { Code, GError } from 'gerror'

type WrapAsyncCallback = (error: unknown) => void

/**
 * Overloaded signature for wrapping either a `Promise` or an async function
 * so rejections and synchronous throws are forwarded to an error callback
 * without returning a rejected promise.
 */
export interface WrapAsync {
  (promise: Promise<unknown>): void
  <A extends unknown[]>(fn: (...args: A) => Promise<unknown>): (...args: A) => void
}

/**
 * Creates a `WrapAsync` helper that routes promise rejections and synchronous
 * or asynchronous function failures into `onError`, preserving the caller's
 * `this` receiver when wrapping functions.
 */
export function wrapAsyncError (onError: WrapAsyncCallback): WrapAsync {
  function wrap (target: Promise<unknown>): void
  function wrap<A extends unknown[]> (fn: (...args: A) => Promise<unknown>): (...args: A) => void
  function wrap (
    target: Promise<unknown> | ((...args: unknown[]) => Promise<unknown>),
  ): void | ((...args: unknown[]) => void) {
    if (typeof target === 'function') {
      return function (this: unknown, ...args: unknown[]): void {
        try {
          const result = target.apply(this, args)
          if (result !== null && typeof result === 'object' && typeof result.catch === 'function') {
            result.catch(onError)
          }
        } catch (err) {
          onError(err)
        }
      }
    }
    target.catch(onError)
  }
  return wrap as WrapAsync
}

/**
 * Error thrown when `timeoutPromise()` exceeds its timeout budget.
 *
 * `code` is passed through `super()` on purpose: since gerror 2.1.0 `code` is
 * a read-only own property, so a subclass must not redeclare it as a field.
 */
export class TimeoutPromiseGError extends GError {

  constructor (timeoutMs: number) {
    super(`TimeoutPromiseGError: timed out after ${timeoutMs} ms`, {
      code: Code.DeadlineExceeded,
    })
  }

}

/**
 * Races `promise` against a `timeoutMs` timer, clearing the timer on settlement.
 */
export function timeoutPromise<T> (
  promise: Promise<T>,
  timeoutMs: number,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new TimeoutPromiseGError(timeoutMs))
    }, timeoutMs)

    promise.then(
      value => {
        clearTimeout(timer)
        resolve(value)
      },
      err => {
        clearTimeout(timer)
        reject(err)
      },
    )
  })
}

/**
 * Turns an error payload into a `GError`: the same instance for a `GError`,
 * a decoded error for a `GErrorJSON` value (a `JSON.stringify(gerror)` string
 * or a `gerror.toJSON()` object), and `GError.from(raw)` for anything else,
 * so a plain message string or a legacy payload never throws.
 */
export function parseGErrorPayload (raw: unknown): GError {
  if (GError.isGError(raw)) {
    return raw
  }
  if (typeof raw === 'string' || (typeof raw === 'object' && raw !== null)) {
    try {
      return GError.fromJSON(raw)
    } catch {
      // Not a GErrorJSON value: keep it as the message or the cause.
    }
  }
  return GError.from(raw)
}
