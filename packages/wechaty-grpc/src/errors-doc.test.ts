/**
 * Keeps the registry table in `ERRORS.md` in step with `reason.proto`: every
 * `ErrorReason` (except UNSPECIFIED) has exactly one row, with the code name of
 * its `(code)` option. Reads the markdown file from disk, so it runs on Node
 * and Deno but is excluded from the browser suite.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { getOption } from '@bufbuild/protobuf'

import { CodeSchema } from './generated/google/rpc/code_pb.ts'
import { codeRoot } from './proto.ts'
import {
  ErrorReason,
  ErrorReasonSchema,
  errorReasonCode,
} from './mod.ts'

/** Reads `ERRORS.md` and maps each registry row's reason to its code name. */
function documentedReasons (): Map<string, string[]> {
  const fs = globalThis.process?.getBuiltinModule?.('node:fs')
  const path = globalThis.process?.getBuiltinModule?.('node:path')
  assert.ok(fs && path, 'reading ERRORS.md needs a native filesystem')
  const markdown = fs.readFileSync(path.join(codeRoot, 'ERRORS.md'), 'utf8')
  const rows = new Map<string, string[]>()
  for (const [ , reason, code ] of markdown.matchAll(/^\| `([A-Z0-9_]+)` \| `([A-Z0-9_]+)` \|/gm)) {
    rows.set(reason!, [ ...(rows.get(reason!) ?? []), code! ])
  }
  return rows
}

test('ERRORS.md lists every ErrorReason once, with its code', () => {
  const rows = documentedReasons()
  const expected = new Map(ErrorReasonSchema.values
    .filter(value => value.number !== ErrorReason.ERROR_REASON_UNSPECIFIED)
    .map(value => [ value.name, [ CodeSchema.value[getOption(value, errorReasonCode)]!.name ] ]))
  assert.deepEqual(rows, expected)
})
