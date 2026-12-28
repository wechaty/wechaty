/** Bounded comparison against real preset sessions and optional offline Neo. */
import assert from 'node:assert/strict'
import mock from '../src/presets/mock.ts'
import service from '../src/node/presets/service.ts'
import { decline, invite, text } from '../src/behavior/pilot.ts'
import { withWatchdog } from '../src/helpers.ts'

const configs: import('../src/types.ts').WechatyTCKAdapter[] = [mock, service, ...(process.env['NEO_DIR'] ? [(await import('./neo.ts')).default] : [])]
for (const cfg of configs) {
  try {
    for (const run of cfg === mock || cfg === service ? [text, invite, decline] : [text]) {
      await using session = await cfg.createSession()
      const ac = new AbortController()
      const results: Record<string, string> = {}
      try {
        await withWatchdog(run({
          cfg, session, signal: ac.signal, timeout: 1500,
          selected: () => true, record: (id, value) => { results[id] = value },
        }), 8000)
        console.log(cfg.name, results)
        assert.equal(Object.keys(results).length, run === text ? 2 : run === decline ? 3 : 4)
        for (const [id, status] of Object.entries(results)) {
          const lost = cfg.name === 'Offline PuppetNeo' && process.env[id === 'MSG-TEXT-01' ? 'NEO_DROP' : 'NEO_NO_REPLY'] === '1'
          assert.equal(status, lost ? 'FAIL' : 'PASS')
        }
      } finally {
        ac.abort()
      }
    }
  } finally {
    await cfg.teardown?.()
  }
}
