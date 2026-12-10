/**
 * Smoke test for the packed tarball (run by scripts/npm-pack-testing.sh in a
 * temporary ESM project): the generated stubs load from the published `dist/`,
 * schemas serialize and deserialize cleanly, the bundled `puppet.proto` is readable,
 * the `ErrorReason` registry carries its `(code)` options, and the embedded version
 * is the real one.
 */
import assert from 'node:assert/strict'
import {
  create,
  getOption,
  toBinary,
  fromBinary,
} from '@bufbuild/protobuf'

import {
  Puppet,
  proto,
  EventResponseSchema,
  ErrorReason,
  ErrorReasonSchema,
  errorReasonCode,
  EventType,
  VERSION,
} from 'wechaty-grpc'

assert.notEqual(VERSION, '0.0.0', 'version should be set before publishing')
assert.match(proto.puppet.v0.data, /service Puppet/, 'puppet.proto should be bundled')
assert.equal(Puppet.typeName, 'wechaty.Puppet', 'Puppet service definition should be exposed')

const event = create(EventResponseSchema, {
  type: EventType.MESSAGE,
  payload: '{"smoke":true}',
})
const bytes = toBinary(EventResponseSchema, event)
const restored = fromBinary(EventResponseSchema, bytes)
assert.equal(restored.type, EventType.MESSAGE, 'event type should round-trip')
assert.equal(restored.payload, '{"smoke":true}', 'payload should round-trip')

const notFound = ErrorReasonSchema.value[ErrorReason.PAYLOAD_NOT_FOUND]
assert.equal(notFound?.name, 'PAYLOAD_NOT_FOUND', 'the ErrorReason registry should be exposed')
assert.equal(getOption(notFound, errorReasonCode), 5, 'PAYLOAD_NOT_FOUND should carry google.rpc.Code NOT_FOUND')

console.info(`wechaty-grpc v${VERSION} smoking test passed.`)
