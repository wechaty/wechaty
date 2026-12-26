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
 * `./mock-world.ts` (zero `Puppet` imports).
 */

import type { Contact, Room, types, Wechaty } from 'wechaty'

import type { TCKMockWorld } from './mock-world.ts'

/** Direct message observed at the receiving peer, including the recall target in text(). */
export interface DirectMessageReceipt {
  id: string
  /** Read from the receiving account for the corresponding media or card type. */
  fileBytes?: Uint8Array
  link?: { title: string, url: string }
  location?: { name: string, latitude: number, longitude: number }
  type(): types.Message
  text(): string | undefined
  talker(): { id: string }
  listener(): { id: string } | undefined
  room(): unknown
}

/**
 * Isolated (or shared-session) TCK execution handle with `AsyncDisposable` cleanup.
 */
export interface WechatyTCKSession extends AsyncDisposable {
  /** Bot instance under test. */
  bot: Wechaty
  /** Present for simulated puppets; never exposes `Puppet`. */
  world?: TCKMockWorld
  /** Subscribe before sending. Buffer receipts until read and release on abort or iterator return. */
  responderMessages?: (signal: AbortSignal) => AsyncIterable<DirectMessageReceipt>
  /** Forwarding destination. Uses the same subscription contract as responderMessages. */
  accepterMessages?: (signal: AbortSignal) => AsyncIterable<DirectMessageReceipt>
  /** Room messages visible to the responder. Subscribe and buffer before room.say(). */
  responderRoomMessages?: (roomId: string, signal: AbortSignal) => AsyncIterable<{
    id: string, roomId: string, talkerId: string, mentionIdList: readonly string[], type: types.Message
  }>
  /**
   * Arm a peer-side observer before FRIEND-04 sends. The returned check
   * reports only matching requests received since registration. Dispose
   * any listeners with the session. Without this hook FRIEND-04 is not run.
   */
  observeFriendRequest?: (contactId: string, hello: string) => () => boolean
  /** Observe invitations at the accepter before ROOM-INV-01 sends, with the same contract as the decliner. */
  accepterInvitations?: WechatyTCKSession['declinerInvitations']
  /**
   * Observe room invitations at the decliner, independently of the sender.
   * Subscribe before returning and release the listener on abort or iterator
   * return. Without this evidence ROOM-INV-02 cannot certify a decline.
   */
  declinerInvitations?: (signal: AbortSignal) => AsyncIterable<{
    invitation: { inviterId: string, receiverId: string, topic: string }
  }>
  /**
   * Executes either the `mock` callback (simulated) or `onPrompt` (real puppet)
   * and bounds `wait` with `withWatchdog()`.
   */
  act: <T>(opts: {
    prompt: string
    mock?: (world: TCKMockWorld) => Promise<void> | void
    wait: Promise<T>
  }) => Promise<T>
}

/**
 * Adapter configuring `wechaty-tck` for a specific `Puppet` / Wechaty setup.
 */
export interface WechatyTCKAdapter {
  /** Human-readable adapter name printed with the verdict. */
  name: string
  /** Optional domains excluded before setup. Omission claims the full profile. */
  unsupportedCapabilities?: readonly types.OptionalCapability[]
  /** What the adapter exercises, including transport or simulation limits. */
  scope?: string
  /** Global timeout in seconds per `act()` step. */
  timeoutSeconds: number
  /** Creates a `WechatyTCKSession` (`autoLogin` defaults to `true`). */
  createSession: (options?: { autoLogin?: boolean }) => Promise<WechatyTCKSession>
  /** Optional teardown called once after all suites finish (e.g. for shared live bots). */
  teardown?: () => Promise<void> | void
  /** Optional prompt handler for human-in-the-loop runs (write to `stderr` or diagnostic). */
  onPrompt?: (prompt: string, bot: Wechaty) => Promise<void> | void
  /** Set true when the adapter reuses one shared bot across suites (`AUTH-03`, which calls `bot.stop()`, is then not run). */
  sharedBot?: boolean
  /** Set true when the account profile cannot be mutated (skips `AUTH-02` name write). */
  readOnlyProfile?: boolean
  /** Bounded observation window (ms) for negative-assertion tests (`FRIEND-04`, `ROOM-INV-02`). */
  negativeObservationMs?: number
  /** Set false if `Room.topic(newTopic)` is unsupported (since `Room.topic` logs without emitting `'error'`). */
  supportsRoomTopic?: boolean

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
  /** Optional separate stranger target for inbound `FRIEND-03` on shared live bots. */
  inboundFriendTarget?: { phone?: string; handle?: string; name?: string }
  /**
   * Optional trigger for `ROOM-INV-01..02`: the bot invites `contact` to `room`.
   *
   * Must send an invitation that the invitee accepts or declines (the accepter
   * joins, the decliner does not), never add the contact directly. Resolves
   * once the invitation is sent; the suites wait for `room-join` themselves.
   * Without it both tests are not run, which fails the verdict.
   */
  inviteToRoom?: (room: Room, contact: Contact) => Promise<void>
}
