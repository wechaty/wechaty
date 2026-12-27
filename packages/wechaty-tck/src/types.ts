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

import type { types, Contact, Room, Wechaty } from 'wechaty'

import type { TCKMockWorld } from './mock-world.ts'

export interface DirectMessageReceipt {
  id: string
  /** Read from the receiving account for the corresponding media or card type. */
  fileBytes?: Uint8Array
  /** Lazily read only a matching attachment. */
  download?: () => Promise<Uint8Array>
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
  /** Wait for prompt callbacks still running after an adapter deadline. */
  drainPrompts?: () => Promise<void>
  /** Bot instance under test. */
  bot: Wechaty
  /** Subscribe before sending. Buffer receipts until read and release on abort or iterator return. */
  responderMessages?: (signal: AbortSignal) => AsyncIterable<DirectMessageReceipt>
  /** Decode RGB centers of top-left, top-right, bottom-left, bottom-right quadrants for transcoded images. */
  sampleImage?: (bytes: Uint8Array) => Promise<Uint8Array>
  /** Map the bot-side message ID to the sending participant’s original filename. Return undefined if the two accounts cannot be correlated. */
  inboundMediaName?: (messageId: string) => string | undefined
  /** Forwarding destination. Uses the same subscription contract as responderMessages. */
  accepterMessages?: (signal: AbortSignal) => AsyncIterable<DirectMessageReceipt>
  /** Independent account observer including empty tags. Cleanup requires true before deletion and false afterward. */
  accountHasTag?: (id: string) => boolean | undefined
  /** Peer inbox since session start. Match bot sender, exact direct text and recipient contact ID. */
  textReceived?: (peer: string, text: string) => boolean
  /** Match fresh invitation topic, bot inviter and recipient contact ID at the invitee. */
  invitationReceived?: (peer: string, topic: string) => boolean
  /** Trusted roster at creation, enumeration or invitation preflight, independent of bot and peer reads.
   * Return undefined when the room baseline cannot be established. */
  initialRoomMembers?: (roomId: string) => readonly string[] | undefined
  /** Independent membership view for a room ID and participant contact ID. */
  peerInRoom?: (room: string, peer: string) => boolean
  /** Participant-supplied ID for this authorized invitation. Never infer from topic. */
  invitedRoomId?: (invitationId: string) => string | undefined
  /** Match responder inbox in the specified room, including structured recipient when requested. */
  roomMessage?: (roomId: string, text: string, mention?: string) => boolean
  /** Independent participant evidence of a structured mention on this message. */
  structuredMention?: (messageId: string, contactId: string) => boolean
  /** Participant topic for any joined room ID, including newly created rooms. May lag until propagation. */
  peerTopic?: (roomId: string) => string | undefined
  /** Current announcement visible to a participant of the specified room. */
  peerAnnouncement?: (roomId: string) => string | undefined
  /** Audience lookup by unique body and visible reaction state. */
  visiblePost?: (body: string) => string | undefined
  /** ID of an isolated existing post for filtered checks. No publication. */
  fixturePostId?: () => string
  visibleLike?: (id: string) => boolean
  /**
   * Arm a peer-side observer for the addressed stranger (FRIEND-02) or decliner (FRIEND-04). The returned check
   * reports only matching requests received since registration. Dispose
   * any listeners with the session. Without this hook delivery is unobserved and dependent negatives are blocked.
   */
  observeFriendRequest?: (contactId: string, hello: string) => () => boolean
  /** Present for simulated puppets; never exposes `Puppet`. */
  world?: TCKMockWorld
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
  /** Exact behavioral case IDs excluded before opening a session. */
  skip?: readonly string[]
  /** Assert this known alias when supplied. An absent alias is otherwise legal. */
  expectedAlias?: string
  /** Assert this known phone when supplied. An empty phone list is otherwise legal. */
  expectedPhone?: string
  /** Dedicated existing post, initially unliked, for independent read and reaction cases. */
  testPostId?: string
  /** Dedicated, pre-existing conversation. Never used for moderation or cleanup. */
  findTestRoom?: (bot: Wechaty) => Promise<Room | undefined>
  /** Behavioral deadline in milliseconds. Defaults to timeoutSeconds or 60 seconds. */
  timeout?: number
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
  /** Set true when the account profile cannot be mutated (blocks the AUTH-NAME write). */
  readOnlyProfile?: boolean
  /** Bounded observation window (ms) for negative-assertion tests (`FRIEND-04`, `ROOM-INV-02`). */
  negativeObservationMs?: number
  /** @deprecated Use skip IDs ROOM-META-01 and ROOM-TOPIC-EVENT. */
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
  friendSearchTarget?: { id?: string; phone?: string; handle?: string; name?: string }
  /** Optional separate stranger target for inbound `FRIEND-03` on shared live bots. */
  inboundFriendTarget?: { id?: string; phone?: string; handle?: string; name?: string }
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
