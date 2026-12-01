/**
 * Core contracts for `wechaty-tck`: `WechatyTCKSession` and `WechatyTCKAdapter`.
 *
 * Why this module exists:
 * Defines the universal Layer 2 test session (`await using` + `session.act()`)
 * and adapter interface (`A/D/I/R/S` peer roles) so identical TCK suites run
 * against simulated (`PuppetMock`, `PuppetService`) and real puppets.
 *
 * Architectural boundaries:
 * Imports only `wechaty` public types and `TCKMockWorld` from
 * `wechaty-puppet-mock` (zero `Puppet` imports).
 */

import type { Contact, Wechaty } from 'wechaty'
import type { mock } from 'wechaty-puppet-mock'

/**
 * Isolated (or shared-session) TCK execution handle with `AsyncDisposable` cleanup.
 */
export interface WechatyTCKSession extends AsyncDisposable {
  /** Bot instance under test. */
  bot: Wechaty
  /** Present for simulated puppets; never exposes `Puppet`. */
  world?: mock.TCKMockWorld
  /**
   * Executes either the `mock` callback (simulated) or `onPrompt` (real puppet)
   * and bounds `wait` with `withWatchdog()`.
   */
  act: <T>(opts: {
    prompt: string
    mock?: (world: mock.TCKMockWorld) => Promise<void> | void
    wait: Promise<T>
  }) => Promise<T>
}

/**
 * Adapter configuring `wechaty-tck` for a specific `Puppet` / Wechaty setup.
 */
export interface WechatyTCKAdapter {
  /** Human-readable adapter name printed in the Scorecard. */
  name: string
  /** Global timeout in seconds per `act()` step. */
  timeoutSeconds: number
  /** Creates a `WechatyTCKSession` (`autoLogin` defaults to `true`). */
  createSession: (options?: { autoLogin?: boolean }) => Promise<WechatyTCKSession>
  /** Optional teardown called once after all suites finish (e.g. for shared live bots). */
  teardown?: () => Promise<void> | void
  /** Optional prompt handler for human-in-the-loop runs (write to `stderr` or diagnostic). */
  onPrompt?: (prompt: string, bot: Wechaty) => Promise<void> | void

  /** Mandatory responder role (`Ryan`): replies `tck:dong` to `tck:ding`. */
  findResponder: (bot: Wechaty) => Promise<Contact>
  /** Optional accepter role (`Anna`): accepts room & friend invites. */
  findAccepter?: (bot: Wechaty) => Promise<Contact>
  /** Optional decliner role (`Dave`): declines/ignores room & friend invites. */
  findDecliner?: (bot: Wechaty) => Promise<Contact>
  /** Optional initiator role (`Iris`): sends `tck:inbound-dm` and room invites. */
  findInitiator?: (bot: Wechaty) => Promise<Contact>
  /** Optional non-friend target (`Sara`) for `Friendship.search()` & `FRIEND-01..04`. */
  friendSearchTarget?: { phone?: string; handle?: string; name?: string }
}
