/** Check that the opt-in forgetting experiment remains runnable without invoking a model. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { discover } from './markdown.ts'

test('dreaming has two independent retirement examples', () => {
  const [unit] = discover(fileURLToPath(new URL('../experiments/agentfs/forgetting.kdt.md', import.meta.url)))
  assert.equal(unit?.fixtures.length, 2)
})
