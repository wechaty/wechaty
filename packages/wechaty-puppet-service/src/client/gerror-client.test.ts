/**
 * Tests for the client error boundary `createGErrorClient()` in a wire round
 * trip with the server's `serverErrorInterceptor()` over an
 * in-memory Connect router transport (wechaty/wechaty#3320): code and
 * message survive the hop, caller aborts keep their identity (and only when
 * the abort caused the failure), and malformed server errors degrade to a
 * GError. Every async assertion is bounded by a watchdog.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { Code as ConnectCode, ConnectError, createRouterTransport, type Transport } from '@connectrpc/connect'
import { Code, GError } from 'gerror'
import { log } from 'wechaty-puppet'
import { Puppet } from 'wechaty-grpc'

import { serverErrorInterceptor } from '../server/grpc-error.ts'
import { createGErrorClient } from './gerror-client.ts'

/** Upper bound for any single async step, so a regression fails instead of hanging. */
const WATCHDOG_MS = 5_000

/**
 * Resolves when `signal` aborts: a handler that never answers by itself.
 * A watchdog resolves it anyway after `WATCHDOG_MS`, so a broken abort path
 * ends the handler (and fails the test) instead of leaving it pending.
 */
const untilAborted = (signal: AbortSignal) => new Promise<void>(resolve => {
  if (signal.aborted) {
    resolve()
    return
  }
  const timer = setTimeout(resolve, WATCHDOG_MS)
  signal.addEventListener('abort', () => {
    clearTimeout(timer)
    resolve()
  }, { once: true })
})

/**
 * `assert.rejects()` bounded by a watchdog: rejects with a timeout error after
 * `WATCHDOG_MS` instead of waiting forever. The timer is cleared in `finally`.
 */
async function rejectsWithin (
  promise: Promise<unknown>,
  check: (err: unknown) => boolean,
): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const watchdog = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error(`no rejection within ${WATCHDOG_MS}ms`)), WATCHDOG_MS)
  })
  try {
    await Promise.race([ assert.rejects(promise, check), watchdog ])
  } finally {
    clearTimeout(timer)
  }
}

/**
 * A client of an in-memory server whose `ding` and `event` handlers are the
 * given ones, with the production interceptors on both sides. Server logs
 * are silenced for the test.
 */
function roundTrip (impl: {
  ding?: (req: { data: string }, ctx: { signal: AbortSignal }) => Promise<object>
  event?: () => AsyncIterable<object>
  upload?: (req: AsyncIterable<unknown>) => Promise<object>
}) {
  const level = log.level()
  log.level('silent')
  const transport = createRouterTransport(
    router => router.service(Puppet, impl as any, { interceptors: [ serverErrorInterceptor() ] }),
  )
  return {
    client: createGErrorClient(Puppet, transport),
    restore: () => log.level(level),
  }
}

test('a GError thrown by a handler reaches the client with its code and message', async () => {
  const { client, restore } = roundTrip({
    ding: async () => { throw new GError('no payload found for id x', { code: Code.NotFound }) },
  })
  try {
    await rejectsWithin(client.ding({ data: '' }), (err: unknown) => {
      assert.ok(GError.isGError(err), 'should reject with a GError, not a ConnectError')
      assert.equal(err.code, Code.NotFound)
      assert.equal(err.message, 'no payload found for id x', 'should not carry a "[not_found]" prefix')
      return true
    })
  } finally {
    restore()
  }
})

test('a plain Error thrown by a handler keeps its message as Code.Unknown', async () => {
  const { client, restore } = roundTrip({
    ding: async () => { throw Object.assign(new Error('database connection lost'), { code: 'ECONNRESET' }) },
  })
  try {
    await rejectsWithin(client.ding({ data: '' }), (err: unknown) => {
      assert.ok(GError.isGError(err))
      assert.equal(err.code, Code.Unknown, 'should neither read the foreign .code nor re-map Unknown')
      assert.equal(err.message, 'database connection lost', 'should not fail closed to "internal error"')
      return true
    })
  } finally {
    restore()
  }
})

test('a GError thrown during a streaming response reaches the client after the earlier messages', async () => {
  const { client, restore } = roundTrip({
    event: async function * () {
      yield { type: 0, payload: 'first' }
      throw new GError('upstream down', { code: Code.Unavailable })
    },
  })
  const received: string[] = []
  try {
    await rejectsWithin(
      (async () => {
        for await (const res of client.event({})) {
          received.push(res.payload)
        }
      })(),
      (err: unknown) => {
        assert.ok(GError.isGError(err))
        assert.equal(err.code, Code.Unavailable)
        assert.equal(err.message, 'upstream down')
        return true
      },
    )
    assert.deepEqual(received, [ 'first' ])
  } finally {
    restore()
  }
})

/**
 * Each shape Connect gives a caller abort, so every `causedByAbort()` branch
 * is pinned: a plain `Error` (a `Canceled` ConnectError with it as `cause`),
 * a `ConnectError` (passed through as is: direct identity), and an
 * `AbortError` (re-created as a `Canceled` ConnectError without a cause).
 */
const abortReasons: Array<[string, () => unknown]> = [
  [ 'a plain Error', () => new Error('caller stopped') ],
  // Not Canceled: only the identity check can match it.
  [ 'a ConnectError', () => new ConnectError('caller stopped', ConnectCode.Aborted) ],
  [ 'an AbortError', () => new DOMException('caller stopped', 'AbortError') ],
]

for (const [ label, makeReason ] of abortReasons) {
  test(`a call aborted by the caller with ${label} rejects with that reason itself`, async () => {
    const { client, restore } = roundTrip({
      ding: async (_req, { signal }) => {
        await untilAborted(signal)
        return {}
      },
    })
    const controller = new AbortController()
    const reason = makeReason()
    try {
      const call = client.ding({ data: '' }, { signal: controller.signal })
      controller.abort(reason)
      await rejectsWithin(call, (err: unknown) => {
        assert.equal(err, reason, 'should keep the abort reason identity')
        return true
      })
    } finally {
      restore()
    }
  })
}

test('a call deadline rejects with a DeadlineExceeded GError', async () => {
  const { client, restore } = roundTrip({
    ding: async (_req, { signal }) => {
      await untilAborted(signal)
      return {}
    },
  })
  try {
    await rejectsWithin(client.ding({ data: '' }, { timeoutMs: 20 }), (err: unknown) => {
      assert.ok(GError.isGError(err))
      assert.equal(err.code, Code.DeadlineExceeded)
      return true
    })
  } finally {
    restore()
  }
})

test('a client-streaming call rejects with the decoded GError', async () => {
  const { client, restore } = roundTrip({
    upload: async (req) => {
      for await (const _ of req) { /* drain */ }
      throw new GError('disk full', { code: Code.ResourceExhausted })
    },
  })
  try {
    await rejectsWithin(client.upload((async function * () { yield {} })()), (err: unknown) => {
      assert.ok(GError.isGError(err))
      assert.equal(err.code, Code.ResourceExhausted)
      assert.equal(err.message, 'disk full')
      return true
    })
  } finally {
    restore()
  }
})

test('a failure keeps its decoded error when the caller aborts only afterwards', async () => {
  // A transport whose call has already failed with NotFound; the caller's
  // abort lands after that rejection but before the client handles it.
  const controller = new AbortController()
  const transport = {
    unary: () => {
      const failed = Promise.reject(new ConnectError('no payload found', ConnectCode.NotFound))
      failed.catch(() => controller.abort(new Error('late caller abort')))
      return failed
    },
    stream: () => Promise.reject(new Error('not used')),
  } as unknown as Transport
  const client = createGErrorClient(Puppet, transport)

  await rejectsWithin(client.ding({ data: '' }, { signal: controller.signal }), (err: unknown) => {
    assert.equal(controller.signal.aborted, true, 'the abort must land before the failure is handled')
    assert.ok(GError.isGError(err), 'should not be replaced by the late abort reason')
    assert.equal(err.code, Code.NotFound)
    return true
  })
})

test('a malformed server error degrades to a GError instead of a RangeError', async () => {
  const { client, restore } = roundTrip({
    // Over gerror's 8192-byte message limit: strict decoding throws RangeError.
    ding: async () => { throw new ConnectError('x'.repeat(10_000), ConnectCode.NotFound) },
  })
  try {
    await rejectsWithin(client.ding({ data: '' }), (err: unknown) => {
      assert.ok(GError.isGError(err))
      assert.equal(err.code, Code.NotFound, 'should keep the valid code')
      return true
    })
  } finally {
    restore()
  }
})
