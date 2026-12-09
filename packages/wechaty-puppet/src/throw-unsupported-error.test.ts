/**
 * Tests for `throwUnsupportedError()`: an `Unimplemented` GError that names
 * what is unsupported and keeps the historical message marker.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Code, GError } from 'gerror'

import { throwUnsupportedError } from './throw-unsupported-error.ts'

test('throwUnsupportedError() throws an Unimplemented GError that names the unsupported API', () => {
  assert.throws(() => throwUnsupportedError('tap() is not supported by this puppet'), (err: unknown) => {
    assert.ok(GError.isGError(err))
    assert.equal(err.code, Code.Unimplemented)
    assert.match(err.message, /tap\(\) is not supported by this puppet/)
    assert.match(err.message, /^Wechaty Puppet Unsupported API Error\./, 'should keep the marker for text matchers')
    return true
  })
})

test('throwUnsupportedError() works without a detail', () => {
  assert.throws(() => throwUnsupportedError(), (err: unknown) => {
    assert.ok(GError.isGError(err))
    assert.equal(err.code, Code.Unimplemented)
    assert.equal(err.message.includes('undefined'), false, 'should not print a missing detail')
    return true
  })
})
