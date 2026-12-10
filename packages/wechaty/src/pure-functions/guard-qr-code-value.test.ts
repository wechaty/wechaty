#!/usr/bin/env node
import { test } from 'node:test'
import assert from 'node:assert/strict'

import { Code, GError } from 'gerror'

import { guardQrCodeValue } from './guard-qr-code-value.ts'

test('guardQrCodeValue() passes a QR code value through and refuses an oversized one as INTERNAL', () => {
  assert.equal(guardQrCodeValue('https://example.com/qr'), 'https://example.com/qr')
  assert.throws(() => guardQrCodeValue('x'.repeat(7090)), (e: unknown) => GError.hasCode(e, Code.Internal))
})
