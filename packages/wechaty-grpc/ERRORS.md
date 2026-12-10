# Wechaty errors

This is the error contract of the Wechaty ecosystem and the registry of its error reasons. It applies to every package, puppet provider, puppet service and client, in any language. The plan behind it is [wechaty/wechaty#3315](https://github.com/wechaty/wechaty/issues/3315); the registry is [wechaty/wechaty#3318](https://github.com/wechaty/wechaty/issues/3318).

## Status

Accepted. The registry below and the TypeScript API exist. Moving the producers, the puppet-service wire, the Wechaty API and the TCKs onto it is tracked in #3315 (B-3 to B-9).

## The contract

An error has two levels of identity:

- **`code`**: the broad class, one of the 16 canonical `google.rpc.Code` values. It tells the caller *what to do*: fix the input, log in, retry later, give up.
- **`reason`**: the stable, machine-readable *why*, carried as `google.rpc.ErrorInfo { domain, reason, metadata }` ([AIP-193](https://google.aip.dev/193)). TypeScript, Python, Go and JSON consumers can all read it.

The rules:

1. **GError is required.** Every error that ecosystem code creates, or that crosses a package, process or language boundary, is a [`GError`](https://www.npmjs.com/package/gerror) with a specific code. Native errors from foreign code appear only as its `cause`. `Unknown` means "not yet classified".
2. **Identity is data, not class.** Don't create error subclasses to identify errors. Subclasses don't survive JSON, the wire or a second installed copy of gerror. Match on `code` and `reason`, never with `instanceof` or on message text.
3. **Code and reason can't disagree.** The registry maps each reason to exactly one code. Producers pass only the reason. Consumers don't recognise a reason that arrives with a different code.
4. **Actionable information is on the top level.** Causes and stacks stay off the wire by default, so the receiver must be able to act on the top-level `code` and `reason` alone.
5. **Privacy.** Metadata holds ids, method names and option names only, never message text, display names or phone numbers.
6. **Reject or emit, never both.** An operation that has a caller rejects. The `error` event is only for failures that nobody is awaiting. Our own `stop()` or abort is not an error.
7. **One gerror version.** Every ecosystem package depends on the same gerror caret range, and the install tree holds one copy.

## The registry

The source of truth is the `ErrorReason` enum in [`proto/wechaty/error/v1/reason.proto`](proto/wechaty/error/v1/reason.proto). Each value's `(code)` option gives its code. `ErrorInfo.domain` is always `wechaty.js.org`, and `ErrorInfo.reason` is the enum value **name**. Values are never renumbered, renamed or reused.

| Reason | Code | Metadata | Meaning |
| --- | --- | --- | --- |
| `PAYLOAD_NOT_FOUND` | `NOT_FOUND` | `type`, `id` | A contact, room, message or other payload does not exist. |
| `UNSUPPORTED_API` | `UNIMPLEMENTED` | `method` | The puppet or the transport does not implement this API. |
| `NOT_LOGGED_IN` | `FAILED_PRECONDITION` | | The operation needs a logged-in account. |
| `INVALID_ARGUMENT` | `INVALID_ARGUMENT` | `field` | An argument is malformed or out of range. |
| `ALREADY_EXISTS` | `ALREADY_EXISTS` | | The entity to create already exists. |
| `TIMEOUT` | `DEADLINE_EXCEEDED` | `operation`, `timeoutMs` | The operation did not finish in time. |
| `TOKEN_INVALID` | `UNAUTHENTICATED` | | The puppet service token is malformed or unknown. |
| `TOKEN_EXPIRED` | `UNAUTHENTICATED` | | The puppet service token is no longer valid. |
| `SERVICE_UNAVAILABLE` | `UNAVAILABLE` | | The puppet service or the IM backend can't be reached right now. |
| `ACCOUNT_RESTRICTED` | `PERMISSION_DENIED` | | The IM platform restricts this account. |
| `RATE_LIMITED` | `RESOURCE_EXHAUSTED` | | The IM platform or the service throttles this account. Sent with a `google.rpc.RetryInfo` detail when the delay is known. |

Values 20 to 29 are kept for scopelet's lifecycle reasons, which arrive with [wechaty/wechaty#3317](https://github.com/wechaty/wechaty/issues/3317).

## Using it

TypeScript, from `wechaty-puppet` (re-exported by `wechaty`). It needs no protobuf runtime:

```ts
import { Reason, wechatyError, wechatyErrorReason } from 'wechaty-puppet'

// Produce: the code is derived from the reason, and there is no way to pass one.
throw wechatyError(Reason.PayloadNotFound, 'contact not found', {
  metadata: { type: 'contact', id },
})

// Consume: works for a GError from this or another gerror copy, from JSON or from the wire.
if (wechatyErrorReason(err) === Reason.UnsupportedApi) { /* ... */ }
```

Other languages generate `ErrorReason` from `reason.proto`, which imports `google/rpc/code.proto` (vendored here under `proto/google/rpc/`). They send it the standard way: a `google.rpc.Status` whose `code` is the reason's `(code)` and whose `details` hold an `ErrorInfo` with `domain = "wechaty.js.org"` and `reason = ErrorReason.Name(value)`.

## Changing the registry

Add a reason to `reason.proto` and to `packages/wechaty-puppet/src/error-reason.ts` in the same change, and add its row above. Tests in `wechaty-grpc` fail when the proto, the TypeScript registry and this table disagree.
