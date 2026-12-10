/**
 * Unit tests for the server error boundary: `toConnectError()`,
 * `logLevelOf()` and `serverErrorInterceptor()` (wechaty/wechaty#3320).
 *
 * The wire keeps a GError's own code and message (also for a GError from
 * another gerror copy, bridged by `GError.from()` since gerror 2.2), a plain Error keeps its
 * message as `Unknown`, foreign `.code` properties are ignored, and caller
 * errors are not logged at ERR level. Wire round trips with the client live in
 * `client/gerror-client.test.ts`.
 */
import assert from 'node:assert/strict'
import { mock, test } from 'node:test'
import { Code, ConnectError } from '@connectrpc/connect'
import { Code as GCode, GError } from 'gerror'
import { fromConnectError } from 'gerror-connect'
import { DEFAULT_MAX_MESSAGE_BYTES } from 'gerror/limits'
import { log } from 'wechaty-puppet'

import { logLevelOf, serverErrorInterceptor, toConnectError } from './grpc-error.ts'

/**
 * Runs `fn` with `log.verbose`, `log.warn` and `log.error` replaced by spies,
 * and returns the calls by level. The spies are restored afterwards.
 */
function withLogSpy (fn: () => void | Promise<void>) {
  const spies = {
    verbose: mock.method(log, 'verbose', () => {}),
    warn: mock.method(log, 'warn', () => {}),
    error: mock.method(log, 'error', () => {}),
  }
  const calls = () => ({
    verbose: spies.verbose.mock.callCount(),
    warn: spies.warn.mock.callCount(),
    error: spies.error.mock.callCount(),
  })
  const restore = () => Object.values(spies).forEach(spy => spy.mock.restore())
  return { calls, restore, run: async () => { try { await fn() } finally { restore() } } }
}

/** Runs `fn` with the log silenced: these tests convert server faults on purpose. */
function quietly (fn: () => void): void {
  const level = log.level()
  log.level('silent')
  try {
    fn()
  } finally {
    log.level(level)
  }
}

test('toConnectError() keeps a GError code and message on the wire', () => quietly(() => {
  for (const code of Object.values(Code).filter((v): v is Code => typeof v === 'number')) {
    const connectErr = toConnectError('testAll', new GError(`code-${code}`, { code: code as number as GCode }))
    assert.equal(connectErr.code, code, `should keep ${Code[code]}, Unknown included`)
    assert.equal(connectErr.rawMessage, `code-${code}`)
  }
}))

/**
 * A GError thrown by a second gerror copy (a duplicate install or another
 * realm), as this copy sees it: a native `Error` without this copy's brand,
 * whose `toJSON()` yields canonical GErrorJSON. The snapshot comes from a real
 * GError, so it is what any gerror 2.x copy produces.
 */
function foreignCopyGError (message: string, code: GCode): Error {
  const snapshot = new GError(message, { code }).toJSON()
  class ForeignGError extends Error {

    readonly code = code
    toJSON () { return snapshot }

  }
  return new ForeignGError(message)
}

test('toConnectError() keeps the code of a GError from another gerror copy', () => quietly(() => {
  for (const code of Object.values(Code).filter((v): v is Code => typeof v === 'number')) {
    const foreign = foreignCopyGError(`foreign-${code}`, code as number as GCode)
    assert.equal(GError.isGError(foreign), false, 'the stand-in is not branded by this copy')
    const connectErr = toConnectError('testForeign', foreign)
    assert.equal(connectErr.code, code, `should keep ${Code[code]} across gerror copies`)
    assert.equal(connectErr.rawMessage, `foreign-${code}`)
  }
}))

test('toConnectError() keeps a plain Error message as Code.Unknown and ignores foreign .code properties', () => quietly(() => {
  const plain = toConnectError('testPlain', new Error('database connection lost'))
  assert.equal(plain.code, Code.Unknown)
  assert.equal(plain.rawMessage, 'database connection lost', 'should not fail closed to "internal error"')

  for (const code of [ 'ECONNRESET', 'ERR_LIFECYCLE_TIMEOUT', 'InvalidArgument', 5 ]) {
    const err = toConnectError('testForeign', Object.assign(new Error('x'), { code }))
    assert.equal(err.code, Code.Unknown, `should ignore .code ${JSON.stringify(code)}`)
  }
}))

test('toConnectError() bounds oversized messages and keeps aggregate members', () => quietly(() => {
  const huge = toConnectError('testHuge', new Error('x'.repeat(10_000)))
  const hugeBytes = new TextEncoder().encode(huge.rawMessage).byteLength
  assert.ok(hugeBytes > 0 && hugeBytes <= DEFAULT_MAX_MESSAGE_BYTES, `should bound the message to gerror's limit, got ${hugeBytes} bytes`)
  // Bounded, not failed closed: the fallback Internal / "internal error" would
  // also fit the size bound, so pin the code and the kept message text.
  assert.equal(huge.code, Code.Unknown, 'should degrade, not fail closed to Internal')
  assert.ok(huge.rawMessage.startsWith('x'.repeat(100)), 'should keep a prefix of the original message')

  const agg = toConnectError('testAgg', new AggregateError([ new Error('m1'), new Error('m2') ], 'agg-failure'))
  assert.equal(agg.rawMessage, 'agg-failure')
  assert.deepEqual(fromConnectError(agg).toJSON().errors?.map(e => e.message), [ 'm1', 'm2' ])
}))

test('toConnectError() fails closed to Internal when the error cannot be converted', () => quietly(() => {
  // A class-field override of `code` is the gerror 2.1.0 pitfall: it shadows the
  // read-only own property with an invalid code, and gerror-connect throws.
  class BadCodeGError extends GError {
    override code = 99 as GCode
  }
  const connectErr = toConnectError('testBad', new BadCodeGError('secret detail', { code: GCode.NotFound }))
  assert.equal(connectErr.code, Code.Internal)
  assert.equal(connectErr.rawMessage, 'internal error', 'should not leak the unconvertible message')
}))

test('toConnectError() returns a ConnectError as is', () => {
  const existing = new ConnectError('already-connect', Code.AlreadyExists)
  assert.equal(toConnectError('testPassthrough', existing), existing)
})

test('logLevelOf() logs caller errors at verbose, transient ones at warn and server faults at error', () => {
  for (const code of [ Code.Canceled, Code.InvalidArgument, Code.NotFound, Code.AlreadyExists, Code.PermissionDenied, Code.FailedPrecondition, Code.OutOfRange, Code.Unimplemented, Code.Unauthenticated ]) {
    assert.equal(logLevelOf(code), 'verbose', Code[code])
  }
  for (const code of [ Code.DeadlineExceeded, Code.ResourceExhausted, Code.Aborted ]) {
    assert.equal(logLevelOf(code), 'warn', Code[code])
  }
  for (const code of [ Code.Unknown, Code.Internal, Code.Unavailable, Code.DataLoss ]) {
    assert.equal(logLevelOf(code), 'error', Code[code])
  }
})

test('toConnectError() logs a NotFound once at verbose and a server fault once at error', async () => {
  const spy = withLogSpy(() => {
    toConnectError('ContactPayload', new GError('no payload found for id x', { code: GCode.NotFound }))
  })
  await spy.run()
  assert.deepEqual(spy.calls(), { verbose: 1, warn: 0, error: 0 }, 'a caller error must not be logged at ERR')

  const fault = withLogSpy(() => {
    toConnectError('ContactPayload', new Error('database connection lost'))
  })
  await fault.run()
  assert.deepEqual(fault.calls(), { verbose: 0, warn: 0, error: 1 })
})

test('serverErrorInterceptor() converts a unary failure', async () => {
  const level = log.level()
  log.level('silent')
  try {
    const intercepted = serverErrorInterceptor()(async () => {
      throw new GError('unary failure', { code: GCode.FailedPrecondition })
    })
    await assert.rejects(intercepted({ method: { name: 'testUnary' }, stream: false } as any), (err: unknown) => {
      assert.ok(err instanceof ConnectError)
      assert.equal(err.code, Code.FailedPrecondition)
      assert.equal(err.rawMessage, 'unary failure')
      return true
    })
  } finally {
    log.level(level)
  }
})

test('serverErrorInterceptor() converts a failure during a streaming response after the earlier messages', async () => {
  const level = log.level()
  log.level('silent')
  try {
    async function * failingStream () {
      yield 'first chunk'
      throw new Error('streaming failure')
    }
    const intercepted = serverErrorInterceptor()(async () => ({ stream: true, message: failingStream() }) as any)
    const res: any = await intercepted({ method: { name: 'testStream' }, stream: true } as any)

    const received: string[] = []
    await assert.rejects(
      async () => {
        for await (const chunk of res.message) {
          received.push(chunk)
        }
      },
      (err: unknown) => {
        assert.ok(err instanceof ConnectError)
        assert.equal(err.code, Code.Unknown)
        assert.equal(err.rawMessage, 'streaming failure')
        return true
      },
    )
    assert.deepEqual(received, [ 'first chunk' ])
  } finally {
    log.level(level)
  }
})
