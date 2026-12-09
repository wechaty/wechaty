/**
 * Server-side error boundary of the puppet service (wechaty/wechaty#3320).
 *
 * Every handler failure leaves the server through `serverErrorInterceptor()`,
 * which turns it into a `ConnectError` with `toConnectError()`. The wire keeps
 * the GError's own code, message and details, so the client can decode it with
 * `fromConnectError()` (see `client/gerror-client.ts`); this module never
 * re-maps codes or reads foreign `.code` properties (Node `'ECONNRESET'`,
 * scopelet `'ERR_LIFECYCLE_*'`).
 *
 * Producers should throw GErrors. A non-GError is wrapped with `GError.from()`
 * first, which keeps its message (as `Code.Unknown`) instead of gerror-connect's
 * fail-closed `Internal` / `"internal error"` for non-GError input.
 *
 * Logging is by error class, so expected caller errors do not flood the server
 * log: see `logLevelOf()`.
 */
import type { Interceptor } from '@connectrpc/connect'
import { ConnectError, Code } from '@connectrpc/connect'
import { log } from 'wechaty-puppet'
import { GError } from 'gerror'
import { toConnectError as gerrorToConnectError } from 'gerror-connect'

/** A `log` method name used for one error class. */
type LogLevel = 'verbose' | 'warn' | 'error'

/**
 * Caller-class codes: the request or the caller's state is the cause, and the
 * server is healthy. Logged at `verbose` without a stack.
 */
const CALLER_CODES: ReadonlySet<Code> = new Set([
  Code.Canceled,
  Code.InvalidArgument,
  Code.NotFound,
  Code.AlreadyExists,
  Code.PermissionDenied,
  Code.FailedPrecondition,
  Code.OutOfRange,
  Code.Unimplemented,
  Code.Unauthenticated,
])

/**
 * Transient-class codes: a limit or a race, worth seeing but not a fault.
 * Logged at `warn` without a stack.
 */
const TRANSIENT_CODES: ReadonlySet<Code> = new Set([
  Code.DeadlineExceeded,
  Code.ResourceExhausted,
  Code.Aborted,
])

/**
 * The log level for an outgoing error code: `verbose` for caller errors,
 * `warn` for transient ones, and `error` (with the stack) for server faults
 * (`Unknown`, `Internal`, `Unavailable`, `DataLoss`) and anything unlisted.
 */
export function logLevelOf (code: Code): LogLevel {
  if (CALLER_CODES.has(code)) {
    return 'verbose'
  }
  if (TRANSIENT_CODES.has(code)) {
    return 'warn'
  }
  return 'error'
}

/**
 * Converts a handler failure of `method` into the `ConnectError` sent to the
 * client, and logs it once at the level of its class (`logLevelOf()`).
 *
 * - A `ConnectError` is returned as is (handlers and the auth interceptor
 *   throw them with deliberate codes).
 * - A `GError` keeps its code, message and details on the wire; its `cause`
 *   stays local (gerror-connect redacts it by default).
 * - Anything else is wrapped with `GError.from()`: its message survives and
 *   its code is `Unknown`. A `.code` property on it is ignored.
 *
 * It does not throw for any input: if the conversion itself fails (for
 * example a GError subclass that overrides `code` with an invalid value, which
 * gerror-connect rejects with a `TypeError`), it fails closed to `Internal` /
 * `"internal error"` and logs both errors at `error`.
 */
export function toConnectError (
  method : string,
  error  : unknown,
): ConnectError {
  let connectError: ConnectError
  try {
    connectError = error instanceof ConnectError
      ? error
      : gerrorToConnectError(GError.from(error))
  } catch (conversionError) {
    log.error('PuppetServiceImpl', 'toConnectError() %s() failed and could not be converted: %s\n%s',
      method,
      conversionError,
      error instanceof Error ? error.stack : String(error),
    )
    return new ConnectError('internal error', Code.Internal)
  }

  const level = logLevelOf(connectError.code)
  if (level === 'error') {
    log.error('PuppetServiceImpl', 'toConnectError() %s() failed: [%s] %s\n%s',
      method,
      Code[connectError.code],
      connectError.rawMessage,
      // The original stack, not the wrapper's: it points at the producer.
      (error instanceof Error ? error.stack : undefined) ?? connectError.stack,
    )
  } else {
    log[level]('PuppetServiceImpl', 'toConnectError() %s() rejected: [%s] %s',
      method,
      Code[connectError.code],
      connectError.rawMessage,
    )
  }
  return connectError
}

/**
 * The server interceptor that sends every handler failure, unary or during a
 * streaming response, through `toConnectError()`. Register it after
 * `authImplToken()`, so authentication failures keep their own code.
 */
export function serverErrorInterceptor (): Interceptor {
  return (next) => async (req) => {
    try {
      const res = await next(req)
      if (!res.stream) {
        return res
      }
      const stream = res.message
      async function * wrapMessage () {
        try {
          yield * stream
        } catch (err) {
          throw toConnectError(req.method.name, err)
        }
      }
      return {
        ...res,
        message: wrapMessage(),
      }
    } catch (err) {
      throw toConnectError(req.method.name, err)
    }
  }
}
