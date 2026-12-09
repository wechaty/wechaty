/**
 * Client-side error boundary of the puppet service (wechaty/wechaty#3320).
 *
 * `createGErrorClient()` is `createClient()` whose calls reject with `GError`s:
 * every `ConnectError` a call fails with, unary or during a streaming
 * response, is decoded with `fromConnectError()`. Wechaty then sees the
 * server's code, message and details, instead of a `ConnectError` that
 * `GError.from()` would turn into `Code.Unknown` with a `"[not_found] …"`
 * message. It is the inverse of `server/grpc-error.ts`.
 *
 * It wraps the client, not the transport: Connect re-wraps whatever a
 * transport interceptor throws into a `ConnectError` (`ConnectError.from()`
 * in its call runner), so an interceptor cannot change what a call rejects
 * with.
 *
 * Caller aborts keep their identity: when a call failed *because* the `signal`
 * in its options aborted, it rejects with that signal's `reason`, never a
 * decoded error. A call that failed for another reason keeps its decoded
 * error even if the caller aborts later, before the failure is handled.
 */
import type { DescService } from '@bufbuild/protobuf'
import {
  type CallOptions,
  type Client,
  Code as ConnectCode,
  ConnectError,
  createClient,
  type Transport,
} from '@connectrpc/connect'
import { fromConnectError } from 'gerror-connect'

/**
 * Whether `error` is how Connect surfaces an abort of `signal`
 * (`ConnectError.from(reason, Code.Canceled)` in its call runner): the reason
 * itself when it is a `ConnectError`, a `Canceled` `ConnectError` whose
 * `cause` is the reason, or a bare `Canceled` one for an `AbortError` /
 * `TimeoutError` reason, which Connect re-creates without a cause.
 * A failure that merely happened before a late abort matches none of these.
 */
function causedByAbort (signal: AbortSignal | undefined, error: unknown): boolean {
  if (!signal?.aborted) {
    return false
  }
  const reason: unknown = signal.reason
  if (error === reason) {
    return true
  }
  return error instanceof ConnectError
    && error.code === ConnectCode.Canceled
    && (error.cause === reason || error.cause === undefined)
}

/**
 * Maps one call failure: the caller's abort reason as is when the abort
 * caused it (see `causedByAbort`), a `ConnectError` decoded into a `GError`,
 * anything else unchanged.
 *
 * Decoding uses `onInvalid: 'fallback'`, so a malformed error from a server
 * (an oversized message, invalid details) becomes a bounded `GError` that keeps
 * a valid code, instead of a `RangeError` or `TypeError`. A call deadline
 * (`timeoutMs`) is not a caller abort and decodes to `DeadlineExceeded`.
 */
function decodeFailure (options: CallOptions | undefined, error: unknown): unknown {
  if (causedByAbort(options?.signal, error)) {
    return options!.signal!.reason
  }
  if (error instanceof ConnectError) {
    return fromConnectError(error, { onInvalid: 'fallback' })
  }
  return error
}

type AnyCall = (request: unknown, options?: CallOptions) => unknown

/**
 * Creates a Connect client for `service` over `transport` whose calls reject
 * with `GError`s (see the module comment). It has the same methods and types
 * as `createClient(service, transport)`.
 *
 * Unary and client-streaming calls return a promise as before. Server- and
 * bidi-streaming calls return an async iterable that starts the call on its
 * first `next()`; ending the iteration early ends the call as before.
 */
export function createGErrorClient<T extends DescService> (service: T, transport: Transport): Client<T> {
  const client = createClient(service, transport) as unknown as Record<string, AnyCall>
  const wrapped: Record<string, AnyCall> = {}

  for (const method of service.methods) {
    const call = client[method.localName]!
    switch (method.methodKind) {
      case 'unary':
      case 'client_streaming':
        wrapped[method.localName] = (request, options) =>
          (call(request, options) as Promise<unknown>).catch((error: unknown) => {
            throw decodeFailure(options, error)
          })
        break
      case 'server_streaming':
      case 'bidi_streaming':
        wrapped[method.localName] = async function * (request, options) {
          try {
            yield * (call(request, options) as AsyncIterable<unknown>)
          } catch (error) {
            throw decodeFailure(options, error)
          }
        }
        break
    }
  }
  return wrapped as unknown as Client<T>
}
