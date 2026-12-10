/**
 * The Wechaty error reason registry for TypeScript: the stable, machine-readable
 * `reason` every ecosystem error carries next to its canonical `code`, and the
 * two functions that produce and read it.
 *
 * The language-neutral source of truth is the `ErrorReason` enum in
 * `wechaty-grpc` (`proto/wechaty/error/v1/reason.proto`), which Python, Go and
 * other puppet services and clients generate from. This module is a plain copy
 * of it because `wechaty-puppet` runs in browsers and has no protobuf runtime;
 * the parity test in `wechaty-grpc` fails CI when the two disagree, so add a
 * reason to both in the same change.
 *
 * Contract (`ERRORS.md` in `wechaty-grpc`, wechaty/wechaty#3315):
 * - A reason always travels as `GError#info` (`google.rpc.ErrorInfo`) with the
 *   domain `wechaty.js.org`, so it survives JSON, the puppet-service wire and a
 *   second installed copy of gerror, unlike an error subclass.
 * - Code and reason can't disagree: `wechatyError()` takes only the reason and
 *   derives the code from `REASON_CODE`, and `wechatyErrorReason()` does not
 *   recognise a reason that arrives with any other code.
 * - Metadata holds ids, method and option names only, never message text,
 *   display names or phone numbers.
 *
 * scopelet's lifecycle reasons are not here yet: they move into scopelet's own
 * registry with wechaty/wechaty#3317.
 */
import { Code, GError } from 'gerror'

/**
 * The `ErrorInfo.domain` of every Wechaty reason.
 */
export const WECHATY_ERROR_DOMAIN = 'wechaty.js.org'

/**
 * Every Wechaty error reason. The keys are for TypeScript callers; the values
 * are the `ErrorInfo.reason` strings on the wire, equal to the `ErrorReason`
 * enum value names in `reason.proto`.
 */
export const Reason = Object.freeze({
  /** A contact, room, message or other payload does not exist. Metadata: `type`, `id`. */
  PayloadNotFound: 'PAYLOAD_NOT_FOUND',
  /** The puppet or the transport does not implement this API. Metadata: `method`. */
  UnsupportedApi: 'UNSUPPORTED_API',
  /** The operation needs a logged-in account. */
  NotLoggedIn: 'NOT_LOGGED_IN',
  /** An argument is malformed or out of range. Metadata: `field`. */
  InvalidArgument: 'INVALID_ARGUMENT',
  /** The entity to create already exists. */
  AlreadyExists: 'ALREADY_EXISTS',
  /** The operation did not finish in time. Metadata: `operation`, `timeoutMs`. */
  Timeout: 'TIMEOUT',
  /** The puppet service token is malformed or unknown. */
  TokenInvalid: 'TOKEN_INVALID',
  /** The puppet service token is no longer valid. */
  TokenExpired: 'TOKEN_EXPIRED',
  /** The puppet service or the IM backend can't be reached right now. */
  ServiceUnavailable: 'SERVICE_UNAVAILABLE',
  /** The IM platform restricts this account. */
  AccountRestricted: 'ACCOUNT_RESTRICTED',
  /** The IM platform or the service throttles this account. */
  RateLimited: 'RATE_LIMITED',
} as const)

/**
 * One Wechaty error reason, as it appears in `ErrorInfo.reason`.
 */
export type Reason = typeof Reason[keyof typeof Reason]

/**
 * The one canonical code each reason is raised with, equal to the `(code)`
 * option of the matching `ErrorReason` value in `reason.proto`.
 */
export const REASON_CODE: Readonly<Record<Reason, Code>> = Object.freeze({
  PAYLOAD_NOT_FOUND: Code.NotFound,
  UNSUPPORTED_API: Code.Unimplemented,
  NOT_LOGGED_IN: Code.FailedPrecondition,
  INVALID_ARGUMENT: Code.InvalidArgument,
  ALREADY_EXISTS: Code.AlreadyExists,
  TIMEOUT: Code.DeadlineExceeded,
  TOKEN_INVALID: Code.Unauthenticated,
  TOKEN_EXPIRED: Code.Unauthenticated,
  SERVICE_UNAVAILABLE: Code.Unavailable,
  ACCOUNT_RESTRICTED: Code.PermissionDenied,
  RATE_LIMITED: Code.ResourceExhausted,
})

/**
 * Options of `wechatyError()`. There is deliberately no `code`: it always
 * comes from `REASON_CODE`.
 */
export interface WechatyErrorOptions {
  /**
   * Machine-readable context for the receiver, such as `{ type, id }` for
   * `PAYLOAD_NOT_FOUND`. Ids, method and option names only: never message
   * text, display names or phone numbers.
   */
  readonly metadata?: Readonly<Record<string, string>>
  /** The underlying failure. gerror keeps it off the wire by default. */
  readonly cause?: unknown
}

/**
 * Creates the GError for a Wechaty reason: its code is `REASON_CODE[reason]`
 * and its `info` is `{ domain: 'wechaty.js.org', reason, metadata }`.
 *
 * @example
 * throw wechatyError(Reason.PayloadNotFound, 'contact not found', {
 *   metadata: { type: 'contact', id },
 * })
 *
 * @throws {TypeError} When `reason` is not a registered reason (possible only
 *   from untyped callers), or when gerror rejects the metadata (non-string
 *   values, or more than gerror's entry or size limits).
 */
export function wechatyError (
  reason: Reason,
  message: string,
  options: WechatyErrorOptions = {},
): GError {
  if (!isReason(reason)) {
    throw new TypeError(`wechatyError(): unknown reason ${JSON.stringify(reason)}`)
  }
  return new GError(message, {
    code: REASON_CODE[reason],
    info: {
      domain: WECHATY_ERROR_DOMAIN,
      reason,
      ...(options.metadata !== undefined ? { metadata: options.metadata } : {}),
    },
    ...('cause' in options ? { cause: options.cause } : {}),
  })
}

/**
 * Reads the Wechaty reason of any thrown value: compare the result with a
 * `Reason` value instead of matching messages or classes.
 *
 * It recognises a GError from this or another installed copy of gerror, and
 * one rebuilt from JSON or the wire. It returns `undefined` when the value has
 * no `ErrorInfo`, when the domain is not `wechaty.js.org`, when the reason is
 * not registered (for example one added by a newer peer), or when the code is
 * not the reason's registered code, because code and reason can't disagree.
 * Only the top-level error counts, never its causes.
 *
 * @example
 * if (wechatyErrorReason(err) === Reason.UnsupportedApi) { ... }
 */
export function wechatyErrorReason (error: unknown): Reason | undefined {
  // from() returns a local GError unchanged and bridges a foreign copy through
  // its JSON, keeping code and info; anything else gets no info.
  const gerror = GError.from(error)
  const info = gerror.info
  if (info?.domain !== WECHATY_ERROR_DOMAIN || !isReason(info.reason)) {
    return undefined
  }
  return REASON_CODE[info.reason] === gerror.code ? info.reason : undefined
}

/**
 * Whether `value` is a registered reason. An own-property check, so names on
 * `Object.prototype` such as `toString` are not reasons.
 */
function isReason (value: unknown): value is Reason {
  return typeof value === 'string' && Object.hasOwn(REASON_CODE, value)
}
