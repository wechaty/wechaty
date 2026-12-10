# Wechaty errors

This is the error contract of the Wechaty ecosystem. It applies to every package, puppet provider, puppet service and client, in any language. The decision behind it is [wechaty/wechaty#3338](https://github.com/wechaty/wechaty/issues/3338). The plan that adopts it across the ecosystem is [wechaty/wechaty#3315](https://github.com/wechaty/wechaty/issues/3315).

## Status

Accepted. Moving the producers, the puppet-service wire, the Wechaty API and the TCKs onto it is tracked in #3315.

## The contract

An error's identity is its **code**: one of the 16 canonical [`google.rpc.Code`](https://github.com/googleapis/googleapis/blob/master/google/rpc/code.proto) values. The code tells the caller what to do: fix the input, log in, retry later, give up. Every language and every gRPC stack already carries it. There is no Wechaty reason registry and no Wechaty error enum.

1. **GError is required.** Every error that ecosystem code creates, or that crosses a package, process or language boundary, is a [`GError`](https://www.npmjs.com/package/gerror). Native errors from foreign code appear only as its `cause`.
2. **The code is the identity.** Producers pick the most specific code from the table below. `UNKNOWN` means "not yet classified", and that is a bug to fix. Consumers branch on the code. They never branch on `instanceof`, message text or `info.reason`, because none of those survive JSON, the wire, another language or a second installed copy of gerror.
3. **Everything else is optional and secondary:**
   - `message` is for people, and may change at any time.
   - `info` (`google.rpc.ErrorInfo`) is optional and free-form, for logs and traces. The producer chooses its own domain and reason.
   - `details` hold **standard** [`google.rpc` error details](https://github.com/googleapis/googleapis/blob/master/google/rpc/error_details.proto) only. Add one only when a consumer must act on more than the code, and never define a Wechaty-specific detail type.
   - `cause` is for tracing.
4. **The receiver can act on the top level alone.** The code, plus any standard details, is enough to act on. Causes and stacks stay off the wire by default.
5. **Privacy.** `info` metadata and `details` hold ids, method names and option names only. They never hold message text, display names or phone numbers.
6. **Reject or emit, never both.** An operation that has a caller rejects. The `error` event is only for failures that nobody is awaiting. `CANCELLED` is never emitted: our own `stop()`, dispose or abort is not a failure.
7. **One gerror version.** Every ecosystem package depends on the same gerror caret range, and the install tree holds one copy.
8. **No new identity schemes.** If a consumer must act differently within one code and no standard detail fits, write an RFC. Don't add a reason list.

## Which code

| Situation | Code | The caller |
| --- | --- | --- |
| Our own `stop()`, `restart()`, recovery, dispose or the caller's `AbortSignal` cancelled or superseded the operation, or it was refused because its owner is stopping or stopped the scope | `CANCELLED` | does nothing; it is not a failure |
| A failure not classified yet | `UNKNOWN` | reports it as a bug |
| An argument is malformed or out of range | `INVALID_ARGUMENT` | fixes the call; may get a `BadRequest` detail |
| The operation did not finish in time | `DEADLINE_EXCEEDED` | may retry if the operation is idempotent |
| A contact, room, message or other payload does not exist | `NOT_FOUND` | doesn't retry the same id; may get a `ResourceInfo` detail |
| The entity to create already exists | `ALREADY_EXISTS` | treats it as done, or picks another name |
| The IM platform forbids this for this account: not the room owner, account restricted | `PERMISSION_DENIED` | doesn't retry |
| The IM platform or the service throttles this account, or a quota or size limit is hit | `RESOURCE_EXHAUSTED` | retries after the delay if a `RetryInfo` detail is attached, and otherwise doesn't retry |
| The state doesn't allow it: not logged in, never started, still starting, failed, or its cleanup is incomplete | `FAILED_PRECONDITION` | waits for the state to change (for example, login) and doesn't retry blindly |
| The puppet or the transport does not implement this API | `UNIMPLEMENTED` | feature-detects; doesn't retry |
| An invariant inside the producer broke | `INTERNAL` | reports it as a bug |
| The puppet service or the IM backend can't be reached right now, or an owned child lifecycle stopped unasked | `UNAVAILABLE` | retries with backoff; may get a `RetryInfo` detail |
| The puppet service token is missing, malformed, unknown or expired | `UNAUTHENTICATED` | refreshes the token, and asks for new credentials if that fails |

`ABORTED`, `OUT_OF_RANGE` and `DATA_LOSS` keep their `google.rpc.Code` meanings. Changing a row in this table is a contract change and needs an issue.

## Using it

TypeScript, with `gerror`. It needs no protobuf runtime:

```ts
import { Code, GError } from 'gerror'

// Produce: the code is the identity; info is optional and for tracing only.
throw new GError('contact not found', { code: Code.NotFound })

// Check a thrown value, including a GError from another installed copy.
if (GError.hasCode(err, Code.Unimplemented)) { /* ... */ }
```

Use `GError.from(err)` when you also need the normalized message or details. With a valid requested code, `hasCode` returns `false` if normalization or reading the code throws. A missing or invalid requested code throws `TypeError`.

For a serialized `GErrorJSON` object or JSON string, read `GError.fromJSON(json).code`. At a gRPC boundary, decode a `google.rpc.Status` with `fromStatus(status)` from `gerror-protobuf` and read the resulting error’s `code`.

Standard details are packed with `gerror-protobuf`, at the puppet-service and gRPC boundary, so `wechaty-puppet` core needs no protobuf runtime:

```ts
import { packDetail, unpackDetail, RetryInfoSchema } from 'gerror-protobuf'

throw new GError('rate limited', {
  code: Code.ResourceExhausted,
  details: [packDetail(RetryInfoSchema, { retryDelay: { seconds: 30n } })],
})

const retry = GError.from(err).details
  .map(detail => unpackDetail(detail, RetryInfoSchema))
  .find(info => info !== undefined)
```

Other languages send the standard `google.rpc.Status`: its `code` is the code from the table, and its `details` hold any standard detail messages.
