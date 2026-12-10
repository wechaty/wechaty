/**
 * Tests for the Wechaty error reason registry: `wechatyError()` derives the
 * code from the reason, and `wechatyErrorReason()` reads the reason back from
 * local, JSON-rebuilt and foreign-copy GErrors while refusing a reason whose
 * code disagrees. Parity with `reason.proto` is tested in `wechaty-grpc`.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { Code, GError } from 'gerror'

import {
  Reason,
  REASON_CODE,
  WECHATY_ERROR_DOMAIN,
  wechatyError,
  wechatyErrorReason,
} from './error-reason.ts'

/**
 * A GError from a second installed copy of gerror: not branded by this copy,
 * but its `toJSON()` returns a valid `GErrorJSON`.
 */
function foreignCopy (error: GError): Error {
  const snapshot = error.toJSON()
  class ForeignGError extends Error {

    readonly code = error.code
    toJSON () { return snapshot }

  }
  return new ForeignGError(error.message)
}

test('Reason and REASON_CODE list the same reasons', () => {
  assert.deepEqual(Object.values(Reason).sort(), Object.keys(REASON_CODE).sort())
  assert.ok(Object.isFrozen(Reason) && Object.isFrozen(REASON_CODE), 'the registry is immutable')
})

test('wechatyError() derives the code and sets the Wechaty ErrorInfo for every reason', () => {
  for (const reason of Object.values(Reason)) {
    const err = wechatyError(reason, `failed with ${reason}`)
    assert.ok(GError.isGError(err))
    assert.equal(err.code, REASON_CODE[reason])
    assert.equal(err.message, `failed with ${reason}`)
    assert.deepEqual(err.info, { domain: WECHATY_ERROR_DOMAIN, reason })
    assert.equal(wechatyErrorReason(err), reason)
  }
})

test('wechatyError() keeps metadata and cause', () => {
  const cause = new Error('lookup failed')
  const err = wechatyError(Reason.PayloadNotFound, 'contact not found', {
    metadata: { type: 'contact', id: 'contact-id' },
    cause,
  })
  assert.equal(err.code, Code.NotFound)
  assert.deepEqual(err.info?.metadata, { type: 'contact', id: 'contact-id' })
  assert.equal(err.cause, cause)
  assert.equal('cause' in wechatyError(Reason.Timeout, 'no cause'), false, 'no cause unless one is given')
})

test('wechatyError() has no way to pass a code', () => {
  // @ts-expect-error the code always comes from REASON_CODE
  const err = wechatyError(Reason.Timeout, 'x', { code: Code.Internal })
  assert.equal(err.code, Code.DeadlineExceeded, 'an untyped code option is ignored')
})

test('wechatyError() refuses an unregistered reason from an untyped caller', () => {
  for (const reason of [ 'NOT_A_REASON', 'toString', 'ERROR_REASON_UNSPECIFIED', '' ]) {
    assert.throws(
      () => wechatyError(reason as Reason, 'x'),
      (err: unknown) => err instanceof TypeError && !GError.isGError(err),
      `should refuse ${JSON.stringify(reason)}`,
    )
  }
})

test('wechatyErrorReason() reads the reason after a JSON round trip and from another gerror copy', () => {
  const err = wechatyError(Reason.UnsupportedApi, 'tap() is not supported', { metadata: { method: 'tap' } })
  const rebuilt = GError.fromJSON(JSON.parse(JSON.stringify(err)))
  assert.equal(wechatyErrorReason(rebuilt), Reason.UnsupportedApi)

  const foreign = foreignCopy(err)
  assert.equal(GError.isGError(foreign), false, 'the stand-in is not branded by this copy')
  assert.equal(wechatyErrorReason(foreign), Reason.UnsupportedApi)
})

test('wechatyErrorReason() returns undefined for errors without a registered Wechaty reason', () => {
  const cases: Array<[ string, unknown ]> = [
    [ 'a plain Error', new Error('Wechaty Puppet Unsupported API Error.') ],
    [ 'a non-error value', 'NOT_FOUND' ],
    [ 'undefined', undefined ],
    [ 'a GError without info', new GError('x', { code: Code.NotFound }) ],
    [ 'another domain', new GError('x', { code: Code.NotFound, info: { domain: 'example.com', reason: 'PAYLOAD_NOT_FOUND' } }) ],
    [ 'an unregistered reason', new GError('x', { code: Code.NotFound, info: { domain: WECHATY_ERROR_DOMAIN, reason: 'FUTURE_REASON' } }) ],
    [ 'an Object.prototype name', new GError('x', { code: Code.NotFound, info: { domain: WECHATY_ERROR_DOMAIN, reason: 'toString' } }) ],
    [ 'a code that disagrees with the reason', new GError('x', { code: Code.Internal, info: { domain: WECHATY_ERROR_DOMAIN, reason: 'PAYLOAD_NOT_FOUND' } }) ],
    [ 'a reason only on the cause', new GError('x', { code: Code.Unknown, cause: wechatyError(Reason.Timeout, 'y') }) ],
  ]
  for (const [ name, value ] of cases) {
    assert.equal(wechatyErrorReason(value), undefined, name)
  }
})
