/**
 * Tests for the client error boundary `createGErrorClient()` in a wire round
 * trip with the server's `serverErrorInterceptor()` over an
 * in-memory Connect router transport (wechaty/wechaty#3320): code and
 * message survive the hop, caller aborts keep their identity, and malformed
 * server errors degrade to a GError.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { Code as ConnectCode, ConnectError, createRouterTransport } from '@connectrpc/connect'
import { Code, GError } from 'gerror'
import { log } from 'wechaty-puppet'
import { Puppet } from 'wechaty-grpc'

import { serverErrorInterceptor } from '../server/grpc-error.ts'
import { createGErrorClient } from './gerror-client.ts'

/** Resolves when `signal` aborts: a handler that never answers by itself. */
const untilAborted = (signal: AbortSignal) => new Promise<void>(resolve => {
  if (signal.aborted) {
    resolve()
  } else {
    signal.addEventListener('abort', () => resolve(), { once: true })
  }
})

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
    await assert.rejects(client.ding({ data: '' }), (err: unknown) => {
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
    await assert.rejects(client.ding({ data: '' }), (err: unknown) => {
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
    await assert.rejects(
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

test('a call aborted by the caller rejects with the signal reason itself', async () => {
  const { client, restore } = roundTrip({
    ding: async (_req, { signal }) => {
      await untilAborted(signal)
      return {}
    },
  })
  const controller = new AbortController()
  const reason = new Error('caller stopped')
  try {
    const call = client.ding({ data: '' }, { signal: controller.signal })
    controller.abort(reason)
    await assert.rejects(call, (err: unknown) => {
      assert.equal(err, reason, 'should keep the abort reason identity')
      return true
    })
  } finally {
    restore()
  }
})

test('a call deadline rejects with a DeadlineExceeded GError', async () => {
  const { client, restore } = roundTrip({
    ding: async (_req, { signal }) => {
      await untilAborted(signal)
      return {}
    },
  })
  try {
    await assert.rejects(client.ding({ data: '' }, { timeoutMs: 20 }), (err: unknown) => {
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
    await assert.rejects(client.upload((async function * () { yield {} })()), (err: unknown) => {
      assert.ok(GError.isGError(err))
      assert.equal(err.code, Code.ResourceExhausted)
      assert.equal(err.message, 'disk full')
      return true
    })
  } finally {
    restore()
  }
})

test('a malformed server error degrades to a GError instead of a RangeError', async () => {
  const { client, restore } = roundTrip({
    // Over gerror's 8192-byte message limit: strict decoding throws RangeError.
    ding: async () => { throw new ConnectError('x'.repeat(10_000), ConnectCode.NotFound) },
  })
  try {
    await assert.rejects(client.ding({ data: '' }), (err: unknown) => {
      assert.ok(GError.isGError(err))
      assert.equal(err.code, Code.NotFound, 'should keep the valid code')
      return true
    })
  } finally {
    restore()
  }
})
