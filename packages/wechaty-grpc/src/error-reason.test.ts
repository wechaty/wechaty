/**
 * Parity test for the Wechaty error reason registry: the `ErrorReason` enum in
 * `proto/wechaty/error/v1/reason.proto` (the language-neutral source of truth)
 * and the protobuf-free TypeScript copy in `wechaty-puppet` (`Reason`,
 * `REASON_CODE`) must list the same reasons with the same codes, so that a
 * Python or Go puppet service and a TypeScript client agree. Adding a reason to
 * one side only fails here. Portable: reads the generated descriptors, no files.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { getOption, hasOption } from '@bufbuild/protobuf'
import { Reason, REASON_CODE } from 'wechaty-puppet'

import {
  ErrorReason,
  ErrorReasonSchema,
  errorReasonCode,
} from './mod.ts'

/** Every registered reason in the proto enum, without `ERROR_REASON_UNSPECIFIED`. */
const protoReasons = ErrorReasonSchema.values.filter(value => value.number !== ErrorReason.ERROR_REASON_UNSPECIFIED)

test('reason.proto and the wechaty-puppet registry list the same reasons', () => {
  assert.deepEqual(
    protoReasons.map(value => value.name).sort(),
    Object.values(Reason).sort(),
    'add or remove a reason in reason.proto and wechaty-puppet/src/error-reason.ts together',
  )
})

test('every reason in reason.proto has the code of the wechaty-puppet registry', () => {
  for (const value of protoReasons) {
    assert.ok(hasOption(value, errorReasonCode), `${value.name} must set its (code) option`)
    assert.equal(
      getOption(value, errorReasonCode),
      REASON_CODE[value.name as Reason],
      `${value.name}: the (code) option and REASON_CODE must agree`,
    )
  }
})

test('ERROR_REASON_UNSPECIFIED is 0 and carries no code', () => {
  const unspecified = ErrorReasonSchema.value[0]
  assert.equal(unspecified?.name, 'ERROR_REASON_UNSPECIFIED')
  assert.equal(hasOption(unspecified, errorReasonCode), false)
  assert.equal(Object.values(Reason).includes('ERROR_REASON_UNSPECIFIED' as Reason), false)
})
