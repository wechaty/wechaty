/** Exercise local days and resource limits deterministically with no vendor access. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { rehearse } from './dream-window.ts'

const selected = new Set(['huan', 'claude', 'unregistered'])
const state = {
  stopped: false, remainingTokens: 200, perRunTokens: 100, seconds: 60, slots: 2,
  eligible: selected, pending: selected, seen: new Set<string>(), busy: new Set<string>(),
}

test('03:00 Pacific tracks both clock changes and delays within the hour', () => {
  for (const time of ['2026-01-05T11:00Z', '2026-03-08T10:00Z', '2026-07-02T10:42Z', '2026-11-01T11:00Z']) {
    const now = new Date(time)
    const rows = rehearse(now, state)
    assert.equal(rows.filter(r => r.reason === 'dry run').length, 2)
    assert.ok(!rows.some(r => r.key.includes('unregistered')))
    const seen = new Set(rows.map(r => r.key))
    assert.ok(rehearse(now, { ...state, seen }).every(r => r.reason === 'duplicate'))
    assert.ok(rehearse(new Date(now.getTime() + 3600000), state).every(r => r.reason === 'outside window'))
  }
})

test('stop, queue, credentials, foreground work and hard caps constrain candidates', () => {
  const now = new Date('2026-12-19T11:00Z')
  const count = (changes: Partial<typeof state>) =>
    rehearse(now, { ...state, ...changes }).filter(r => r.reason === 'dry run').length
  assert.equal(count({ stopped: true }), 0)
  assert.equal(count({ eligible: new Set() }), 0)
  assert.equal(count({ pending: new Set() }), 0)
  assert.equal(count({ busy: new Set(['huan']) }), 1)
  assert.equal(count({ slots: 1 }), 1)
  assert.equal(count({ seconds: 0 }), 0)
  assert.equal(count({ remainingTokens: 199 }), 1)
  assert.equal(count({ remainingTokens: Number.NaN }), 0)
  assert.equal(count({ seen: new Set(['2026-12-18/huan']) }), 2)
})
