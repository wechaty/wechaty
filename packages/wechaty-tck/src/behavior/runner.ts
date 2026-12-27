/**
 * Isolate scenario resources and assign exactly one verdict per selected case.
 * The independent catalog (supplied by the caller) detects lost registrations.
 */
import { Code, GError } from 'gerror'
import { withWatchdog } from '../helpers.ts'
import type { WechatyTCKAdapter } from '../types.ts'
import { watchUnexpectedErrors } from '../unexpected-errors.ts'
import { decline, invite, text, type Status, type Trial } from './pilot.ts'

export interface Scenario {
  ids: readonly string[]
  run: (t: Trial) => Promise<void>
  autoLogin?: boolean
  /** Sequential operation deadlines that still apply when only one result is selected. */
  phases?: number
}
export interface Result { id: string, status: Status, reason?: string }

export const pilots: Scenario[] = [
  { ids: ['MSG-TEXT-01', 'MSG-REPLY-01'], run: text },
  // Four lookups, creation, topic visibility, refresh, membership check, invitation and observation.
  { phases: 10, ids: ['ROOM-INV-01', 'ROOM-JOIN-01', 'ROOM-MEMBER-01', 'ROOM-JOIN-EVENT-01'], run: invite },
  { ids: ['FRIEND-DELIVERY-04', 'FRIEND-04', 'FRIEND-STATE-04'], run: decline },
]

/** Reject invalid operator input before opening a session, even on filtered runs. */
function settings (cfg: WechatyTCKAdapter, inventory: readonly string[]) {
  const timeout = cfg.timeout ?? (cfg.timeoutSeconds ?? 60) * 1000
  const window = cfg.negativeObservationMs ?? 200
  const input = cfg.skip ?? []
  const skip = Array.isArray(input) ? [...input] : undefined
  if (![timeout, window].every(n => Number.isSafeInteger(n) && n > 0 && n <= 86_400_000)
    || !skip || skip.some(id => !inventory.includes(id))) {
    throw new GError('Invalid deadline or unknown skip ID', { code: Code.InvalidArgument })
  }
  return { timeout, window, skip: new Set<string>(skip) }
}

/** Compare all registrations before filtering. A skipped ID still needs a real test. */
export async function execute (cfg: WechatyTCKAdapter, inventory: readonly string[], scenarios: Scenario[], pattern?: RegExp) {
  const { timeout, window, skip } = settings(cfg, inventory)
  const registered = scenarios.flatMap(s => s.ids)
  const errors: string[] = []
  const results: Result[] = []
  for (const id of new Set([...registered, ...inventory])) {
    if (!registered.includes(id)) errors.push('Missing test ID: ' + id)
    if (!inventory.includes(id)) errors.push('Unexpected test ID: ' + id)
    if ([registered, inventory].some(ids => ids.filter(value => value === id).length > 1)) errors.push('Duplicate test ID: ' + id)
  }
  if (errors.length) return { errors, results }
  let stopped = false
  for (const scenario of scenarios) {
    const ids = scenario.ids.filter(id => !pattern || new RegExp(pattern).test(id))
    const active = ids.filter(id => !skip.has(id))
    const outcomes = new Map<string, Result>()
    for (const id of ids) if (skip.has(id)) outcomes.set(id, { id, status: 'SKIPPED', reason: 'configured skip' })
    const ac = new AbortController()
    let blocked = stopped ? 'prior session did not settle' : 'missing prerequisite or peer observer'
    if (active.length && !stopped) {
      let invalid = false
      let attempted = scenario.ids.length === 1 ? scenario.ids[0] : undefined
      let opened = false
      let rejected = false
      const opening = Promise.resolve().then(() => cfg.createSession({ autoLogin: scenario.autoLogin ?? true })).catch(error => { rejected = true; throw error })
      try {
        const session = await withWatchdog(opening, Math.max(10_000, timeout), 'session')
        const deferred: Array<() => Promise<void>> = []
        const cleanup = async (operation: () => Promise<void>) => {
          try { await withWatchdog(operation(), timeout, 'cleanup') }
          catch { stopped = true; errors.push('Session cleanup failed for ' + active.join(', ')) }
        }
        try {
          opened = true
          watchUnexpectedErrors(session.bot)
          const trial: Trial = {
            cfg, session, window, signal: ac.signal, timeout,
            cleanup,
            attempting: id => { attempted = id },
            defer: operation => { deferred.push(operation) },
            selected: id => !ac.signal.aborted && active.includes(id),
            record (id, status, error) {
              if (ac.signal.aborted) return
              if (!scenario.ids.includes(id) || !['PASS','FAIL','NOT_RUN'].includes(status) || (active.includes(id) && outcomes.has(id))) {
                invalid = true
                errors.push('Invalid observation for ' + id)
                throw new GError('Invalid observation for ' + id, { code: Code.Internal })
              }
              if (active.includes(id)) outcomes.set(id, error === undefined ? { id, status } : {
                id, status, reason: 'action failed (code ' + GError.from(error).code + ')',
              })
            },
          }
          let finished = false
          const action = scenario.run(trial).finally(() => { finished = true })
          try { await withWatchdog(action, timeout * Math.max(2 + active.length, scenario.phases ?? 0) + window, 'scenario') }
          finally { if (!finished) stopped = true }
        } finally {
          ac.abort()
          for (const operation of deferred.reverse()) await cleanup(operation)
          if (session.drainPrompts) await cleanup(() => session.drainPrompts!())
          try {
            await withWatchdog(Promise.resolve(session[Symbol.asyncDispose]()), Math.max(10_000, timeout), 'dispose')
          } catch {
            stopped = true
            errors.push('Session cleanup failed for ' + active.join(', '))
          }
        }
      } catch (error) {
        const phase = opened ? "action" : "session"
        const reason = phase + " failed (code " + GError.from(error).code + ")"
        if (!ac.signal.aborted) {
          ac.abort()
          if (!rejected) {
            stopped = true
            try {
              await withWatchdog(opening.then(session => session[Symbol.asyncDispose]()), timeout, 'late disposal')
            } catch {
              errors.push('Session cleanup failed for delayed session')
            }
          }
        }
        blocked = invalid ? 'invalid scenario result' : reason
        if (!invalid) {
          if (opened && attempted && active.includes(attempted) && !outcomes.has(attempted)) {
            outcomes.set(attempted, { id: attempted, status: 'FAIL', reason })
          } else errors.push(reason + ': ' + active.join(', '))
        }
      }
    }
    for (const id of ids) results.push(outcomes.get(id) ?? { id, status: 'NOT_RUN', reason: blocked })
  }
  return { errors, results }
}
