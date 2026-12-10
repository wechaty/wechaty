#!/usr/bin/env node
/**
 * Contract test for `guardQrCodeValue()`: a value that cannot fit in a QR code
 * means the puppet broke its contract (usually by returning an image as
 * base64), so it is refused as `INTERNAL`, a bug to report.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'

import { Code, GError } from 'gerror'

import { guardQrCodeValue } from './guard-qr-code-value.ts'

test('guardQrCodeValue() passes a QR code value through and refuses an oversized one as INTERNAL', () => {
  assert.equal(guardQrCodeValue('https://example.com/qr'), 'https://example.com/qr')
  assert.throws(() => guardQrCodeValue('x'.repeat(7090)), (e: unknown) => GError.hasCode(e, Code.Internal))
})
