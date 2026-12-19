/**
 * Rehearse a Pacific dreaming window without dispatch, credentials or persistent state.
 * The returned rows describe hypothetical reservations. A real scheduler would need
 * atomic admission and independent capability and budget enforcement before launch.
 */
import { argv } from 'node:process'
import { registry } from '../.github/agents/registry.ts'

const pacific = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit',
  hourCycle: 'h23', hour: '2-digit',
})
const owners = [...registry.map(app => app.slug), 'claude']

interface Snapshot {
  stopped: boolean
  remainingTokens: number
  perRunTokens: number
  seconds: number
  slots: number
  seen: ReadonlySet<string>
  eligible: ReadonlySet<string>
  pending: ReadonlySet<string>
  busy: ReadonlySet<string>
}

/** Project one repository's current hour only. Busy owners and retries consume no new slot. */
export function rehearse(now: Date, snapshot: Snapshot) {
  const parts = pacific.formatToParts(now)
  const part = (type: string) => parts.find(p => p.type === type)!.value
  const day = [part('year'), part('month'), part('day')].join('-')
  let { slots, remainingTokens } = snapshot
  const { perRunTokens, seconds } = snapshot
  const valid = [slots, remainingTokens, perRunTokens, seconds].every(n => Number.isSafeInteger(n) && n > 0)
  return owners.map(owner => {
    const key = day + '/' + owner
    if (snapshot.stopped) return { key, reason: 'stopped' }
    if (part('hour') !== '03') return { key, reason: 'outside window' }
    if (snapshot.seen.has(key)) return { key, reason: 'duplicate' }
    if (!snapshot.eligible.has(owner)) return { key, reason: 'unverified boundary' }
    if (!snapshot.pending.has(owner)) return { key, reason: 'no work' }
    if (snapshot.busy.has(owner)) return { key, reason: 'defer' }
    if (!valid || remainingTokens < perRunTokens) return { key, reason: 'budget' }
    if (slots === 0) return { key, reason: 'defer' }
    slots--
    remainingTokens -= perRunTokens
    return { key, reason: 'dry run', perRunTokens, seconds }
  })
}

if (import.meta.main) {
  // All inputs here are synthetic. Never inspect real accounts or consume a memory queue.
  const time = argv[2]
  if (!time || !time.endsWith('Z')) throw new Error('Supply a UTC timestamp ending in Z')
  console.log(JSON.stringify(rehearse(new Date(time), {
    stopped: false, remainingTokens: 20000, perRunTokens: 10000, seconds: 60, slots: 2,
    eligible: new Set(owners), pending: new Set(owners), seen: new Set(), busy: new Set(),
  })))
}
