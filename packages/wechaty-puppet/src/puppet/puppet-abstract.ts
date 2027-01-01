/**
 * Canonical abstract Puppet class for Wechaty puppet providers.
 *
 * Implements a composition architecture replacing the legacy 17-mixin inheritance tower.
 * Encapsulates memory persistence, authentication lifecycle, payload caching, watchdog monitoring,
 * and service state machines using native ECMAScript #private state fields (Node.js 26+ / TS 7+),
 * while exposing strongly-typed domain APIs for contacts, rooms, messages, friendships, posts, and tags.
 */
import {
  FileBox,
  type FileBoxInterface,
}                       from 'file-box'
import {
  TimeoutPromiseGError,
}                       from '../pure-functions/async-error.ts'
import { MemoryCard }   from 'memory-card'
import type {
  Lifecycle,
  LifecycleConditionHandle,
  LifecycleController,
  LifecycleScope,
  LifecycleState,
  LifecycleWaitOptions,
}                       from 'scopelet'
import {
  createLifecycle,
}                       from 'scopelet'
import {
  Code,
  GError,
}                       from 'gerror'

import {
  log,
  NAME,
  VERSION,
}                       from '../config.ts'
import { throwUnsupportedError } from '../throw-unsupported-error.ts'
import { WechatyEvent } from '../events/event-target.ts'
import {
  CacheAgent,
  WatchdogAgent,
}                       from '../agents/mod.ts'
import {
  interfaceOfPuppet,
  looseInstanceOfPuppet,
}                       from './interface-of.ts'
import { PuppetSkeleton }          from './puppet-skeleton.ts'

import type {
  ContactPayload,
  ContactPayloadFilterFunction,
  ContactQueryFilter,
}                                 from '../schemas/contact.ts'
import {
  DirtyType,
  type EventDirtyPayload,
  ScanStatus,
}                                 from '../schemas/mod.ts'
import type {
  FriendshipAddOptions,
  FriendshipPayload,
  FriendshipSearchQueryFilter,
}                                 from '../schemas/friendship.ts'
import type { ImageType }         from '../schemas/image.ts'
import type { LocationPayload }    from '../schemas/location.ts'
import type {
  MessagePayload,
  MessagePayloadFilterFunction,
  MessageQueryFilter,
}                                 from '../schemas/message.ts'
import { MessageType }            from '../schemas/message.ts'
import type { MiniProgramPayload } from '../schemas/mini-program.ts'
import type { UrlLinkPayload }     from '../schemas/url-link.ts'
import type {
  PaginationRequest,
  PaginationResponse,
}                                 from '../schemas/pagination.ts'
import type {
  PostPayload,
  PostQueryFilter,
}                                 from '../schemas/post.ts'
import type { PuppetOptions }     from '../schemas/puppet.ts'
import { YOU }                    from '../schemas/puppet.ts'
import type {
  RoomInvitationPayload,
}                                 from '../schemas/room-invitation.ts'
import type {
  RoomMemberPayload,
  RoomMemberQueryFilter,
  RoomPayload,
  RoomPayloadFilterFunction,
  RoomQueryFilter,
}                                 from '../schemas/room.ts'
import {
  type SayablePayload,
  sayablePayloads,
  sayableTypes,
}                                 from '../schemas/sayable.ts'
import type {
  TapPayload,
  TapQueryFilter,
  TapType,
}                                 from '../schemas/tap.ts'
import { typeName }               from '../schemas/type-name.ts'

/** How long `__dirtyPayloadAwait()` waits for the `dirty` echo before logging a warning. */
const DIRTY_ECHO_TIMEOUT_MS = 5_000

/** Keep the legacy event shape when the provider invalidates a whole bucket. */
function dirtyEvent (payloadType: DirtyType, payloadId: string, memberId?: string): EventDirtyPayload {
  if (memberId === undefined) {
    return { payloadId, payloadType }
  }
  return { memberId, payloadId, payloadType }
}

/**
 * Whether scopelet refused the work because the puppet is not running:
 * `CANCELLED` while it is stopping or after a stop, `FAILED_PRECONDITION` before
 * its first start or after a failure. Matched by code with `GError.hasCode()`,
 * so a scopelet from another installed copy is recognized too, and a value
 * that cannot be normalized is not a refusal instead of a throw from this
 * check inside the caller's `catch`.
 */
const isLifecycleRefusal = (error: unknown): boolean =>
  GError.hasCode(error, Code.Cancelled) || GError.hasCode(error, Code.FailedPrecondition)

const filebox = (fb: string | FileBoxInterface): FileBoxInterface =>
  typeof fb === 'string' ? FileBox.fromJSON(fb) : fb

let PUPPET_COUNTER = 0

/**
 * Puppet Base Implementation Class
 *
 * Implements the full provider puppet contract with unified internal services
 * and native private brand state.
 */
abstract class PuppetImpl extends PuppetSkeleton implements Lifecycle {

  static readonly VERSION = VERSION

  // --- Attached ScopeLet Lifecycle Members ---
  declare readonly state: LifecycleState
  declare readonly isRunning: boolean
  declare readonly isActive: boolean
  declare readonly isStarting: boolean
  declare readonly isStopping: boolean
  declare readonly isStopped: boolean
  declare readonly isFailed: boolean
  declare readonly isSettled: boolean
  declare start: Lifecycle['start']
  declare stop: Lifecycle['stop']
  declare restart: Lifecycle['restart']
  declare whenState: Lifecycle['whenState']
  declare whenRunning: Lifecycle['whenRunning']
  declare whenStopped: Lifecycle['whenStopped']
  declare whenSettled: Lifecycle['whenSettled']
  declare [Symbol.asyncDispose]: Lifecycle[typeof Symbol.asyncDispose]

  // --- ECMAScript Hard Private Brands (Node 26+ / TS 7+) ---
  readonly #options: PuppetOptions
  readonly #lifecycle: LifecycleController
  readonly #login: LifecycleConditionHandle
  readonly #ready: LifecycleConditionHandle

  readonly #watchdog: WatchdogAgent
  readonly #cache: CacheAgent
  /**
   * Counts cache invalidations ({@link onDirty}). A payload fetch stores its
   * result only if none happened while it ran: a fetch that started before an
   * invalidation may carry the payload that invalidation retired, and storing
   * it would refill the cache with stale data for every later reader (for
   * example a read-back right after a write). Such a fetch still returns its
   * result to its own caller. One counter for every type and id keeps this
   * free of per-id state; an unrelated invalidation only costs a concurrent
   * fetch its caching.
   */
  #invalidations = 0
  readonly #cacheCleanCallbackList: (() => void)[] = []
  readonly #loginCleanCallbackList: (() => void)[] = []
  readonly #counter: number

  #memory: MemoryCard
  #currentUserId?: string
  #authQrCode?: string
  #loggedOut = false
  #loginToken = 0

  constructor (
    options: PuppetOptions = {},
  ) {
    super(options)
    log.verbose('Puppet', 'constructor(%s)', JSON.stringify(options))

    this.#options = options
    this.#counter = PUPPET_COUNTER++
    this.#memory = new MemoryCard()
    this.#cache = new CacheAgent(options.cache)
    this.#watchdog = new WatchdogAgent(this)

    this.#lifecycle = createLifecycle.attach(this, {
      onStart: scope => this.#lifecycleStart(scope),
      onStateChange: (state, previous) => this.#onLifecycleStateChange(state, previous),
    }, { name: 'Puppet', stopTimeoutMs: 15_000 })
    this.#login = this.#lifecycle.condition('login')
    this.#ready = this.#lifecycle.condition('ready')
  }

  // ==========================================
  // Memory Management
  // ==========================================

  get memory (): MemoryCard {
    return this.#memory
  }

  get _memory (): MemoryCard {
    return this.#memory
  }

  setMemory (memory: MemoryCard): void {
    log.verbose('Puppet', 'setMemory(%s)', memory.name)
    if (this.#memory.name) {
      throw new GError('Puppet memory can be only set once', { code: Code.FailedPrecondition })
    }
    this.#memory = memory
  }

  // ==========================================
  // Authentication & Login
  // ==========================================

  get currentUserId (): string {
    log.silly('Puppet', 'get currentUserId()')
    if (!this.#currentUserId) {
      throw new GError('not logged in, no this.__currentUserId yet.', { code: Code.FailedPrecondition })
    }
    return this.#currentUserId
  }

  get isLoggedIn (): boolean {
    return !!this.#currentUserId
  }

  /**
   * Resolves when the puppet's active, or next, generation becomes ready.
   *
   * @param options - Optional wait options (signal, timeout).
   * @returns Promise resolving when ready.
   * @throws {GError} `CANCELLED` if the puppet is stopped or restarted before it
   *   is ready; the failure's code if it fails first.
   */
  ready (options?: LifecycleWaitOptions): Promise<void> {
    return this.#ready.wait(options)
  }

  get authQrCode (): string | undefined {
    return this.#authQrCode
  }

  get __currentUserId (): string | undefined {
    return this.#currentUserId
  }

  set __currentUserId (id: string | undefined) {
    this.#currentUserId = id
  }

  get __authQrCode (): string | undefined {
    return this.#authQrCode
  }

  set __authQrCode (code: string | undefined) {
    this.#authQrCode = code
  }

  login (userId: string): void {
    log.verbose('Puppet', 'login(%s)', userId)
    if (this.#currentUserId) {
      throw new GError('must logout first before login again!', { code: Code.FailedPrecondition })
    }
    ++this.#loginToken
    this.#loggedOut = false
    this.#currentUserId = userId
    this.#writeCondition(this.#login, true)
    this.dispatchEvent(new WechatyEvent('login', {
      detail: { contactId: userId },
    }))
  }

  async logout (reason = 'logout()'): Promise<void> {
    log.verbose('Puppet', 'logout(%s)', reason)
    if (!this.isLoggedIn || this.#loggedOut) {
      log.verbose('Puppet', 'logout() not logged in or already logged out, do nothing')
      return
    }

    this.#loggedOut = true
    const currentToken = this.#loginToken
    const state = this.#lifecycle.state
    const generation = (state.kind === 'stopped' || state.kind === 'failed')
      ? undefined
      : state.generation

    this.dispatchEvent(new WechatyEvent('logout', {
      detail: {
        contactId: this.currentUserId,
        data: reason,
      },
    }))

    await new Promise<void>(resolve => setTimeout(() => {
      this.#finishLogout(generation, currentToken)
      resolve()
    }, 0))
  }

  /** Set or clear a condition only while the active generation is unsealed. */
  #writeCondition (handle: LifecycleConditionHandle, value: boolean): void {
    if (!this.#lifecycle.isActive) {
      return
    }
    try {
      if (value) {
        handle.set()
      } else {
        handle.clear()
      }
    } catch (error) {
      if (!isLifecycleRefusal(error)) {
        throw error
      }
    }
  }

  /** Mirror a generation's readiness into the generation-scoped ready condition. */
  #setReady (ready: boolean): void {
    this.#writeCondition(this.#ready, ready)
  }

  /** Clear only the login and generation that scheduled this logout. */
  #finishLogout (generation: number | undefined, token: number): void {
    const state = this.#lifecycle.state
    if (state.kind === 'stopping' || (state.kind === 'failed' && !state.cleanupComplete)) {
      return
    }
    const current = this.#lifecycle.isActive ? state.generation : undefined
    // An idle logout can finish after startup adopts the same login token.
    // A logout from a generation stays with that generation.
    if ((generation !== undefined && generation !== current) || this.#loginToken !== token) {
      return
    }
    this.#writeCondition(this.#login, false)
    this.#writeCondition(this.#ready, false)
    this.#currentUserId = undefined
    this.#loggedOut = false
  }

  // ==========================================
  // Cache & Dirty Invalidation
  // ==========================================

  get cache (): CacheAgent {
    return this.#cache
  }

  get __cacheMixinCleanCallbackList (): (() => void)[] {
    return this.#cacheCleanCallbackList
  }

  /**
   * Announce that the cached payload `type`/`id` is stale by dispatching a
   * `dirty` event, which purges it from the cache (see {@link onDirty}).
   *
   * The event is dispatched on a later task, never inside this call. Providers
   * with a remote cache override this to ask the remote side, which echoes the
   * `dirty` event back; a rejection means the request failed and no echo will
   * come.
   */
  async dirtyPayload (
    type : DirtyType,
    id   : string,
    memberId?: string,
  ): Promise<void> {
    log.verbose('Puppet', 'dirtyPayload(%s<%s>, %s)', typeName(DirtyType, type), type, id)
    setTimeout(() => this.dispatchEvent(new WechatyEvent('dirty', {
      detail: dirtyEvent(type, id, memberId),
    })), 0)
  }

  /**
   * Purges cached payload entries corresponding to a dirty payload notification.
   * Handles either a bare {@link EventDirtyPayload} or a {@link CustomEvent}.
   *
   * @param arg - Dirty payload or custom event containing payloadType and payloadId.
   */
  onDirty (
    arg: EventDirtyPayload | CustomEvent<EventDirtyPayload>,
  ): void {
    const payload = ((arg instanceof CustomEvent)
      ? arg.detail
      : ((arg as { detail?: EventDirtyPayload })?.detail ?? arg)) as EventDirtyPayload | undefined
    const {
      payloadType,
      payloadId,
    } = payload ?? {}
    log.verbose('Puppet', 'onDirty(%s<%s>, %s)', payloadType !== undefined ? typeName(DirtyType, payloadType) : 'undefined', payloadType, payloadId)
    const dirtyFuncMap: Partial<Record<DirtyType, (id: string) => void>> = {
      [DirtyType.Contact]:      (id: string) => this.#cache.contact.delete(id),
      [DirtyType.Friendship]:   (id: string) => this.#cache.friendship.delete(id),
      [DirtyType.Message]:      (id: string) => this.#cache.message.delete(id),
      [DirtyType.Post]:         (id: string) => this.#cache.post.delete(id),
      [DirtyType.Room]:         (id: string) => this.#cache.room.delete(id),
      [DirtyType.RoomMember]: (id: string) => {
        if (payload?.memberId === undefined) {
          this.#cache.roomMember.delete(id)
          return
        }
        const members = this.#cache.roomMember.get(id)
        if (members) {
          delete members[payload.memberId]
        }
      },
      [DirtyType.Unspecified]:  (id: string) => { throw new GError('Unspecified type with id: ' + id, { code: Code.InvalidArgument }) },
    }
    const dirtyFunc = payloadType !== undefined ? dirtyFuncMap[payloadType] : undefined
    if (!dirtyFunc || payloadId === undefined) {
      throw new GError(`Unknown or invalid dirty payloadType: ${String(payloadType)} with id: ${String(payloadId)}`, { code: Code.InvalidArgument })
    }
    this.#invalidations++
    dirtyFunc(payloadId)
  }

  /**
   * Mark the payload `type`/`id` dirty and wait for its `dirty` echo, so the
   * stale entry is purged before this resolves. Backs the `*PayloadDirty()`
   * methods.
   *
   * Contract: once this resolves, the local cache holds no entry for
   * `type`/`id`. Every path that ends without the echo purges it locally with
   * {@link onDirty} first: `stop()` (which drains operations before it clears
   * the cache, so an enclosing operation could otherwise read the stale entry),
   * a puppet that is not logged in or not running, and a missing echo after
   * {@link DIRTY_ECHO_TIMEOUT_MS} (logged, not thrown, as there is nothing a
   * caller could retry).
   *
   * The wait is a Puppet operation: `stop()` ends it at once, and its listener
   * and timer never outlive the run. A failed `dirtyPayload()` request,
   * including a synchronous throw, rejects with its own error.
   */
  async __dirtyPayloadAwait (
    type : DirtyType,
    id   : string,
    memberId?: string,
  ): Promise<void> {
    log.verbose('Puppet', '__dirtyPayloadAwait(%s<%s>, %s)', typeName(DirtyType, type), type, id)
    if (!this.#currentUserId) {
      log.verbose('Puppet', '__dirtyPayloadAwait() will not dirty any payload when the puppet is not logged in')
      this.onDirty(dirtyEvent(type, id, memberId))
      return
    }

    let admitted = false
    try {
      await this.#lifecycle.operation(signal => {
        admitted = true
        return this.#dirtyAndAwaitEcho(type, id, signal, memberId)
      }, { allowStarting: true })
    } catch (e) {
      // Refused admission: the puppet is stopping or stopped. No echo will come.
      if (!admitted && isLifecycleRefusal(e)) {
        log.verbose('Puppet', '__dirtyPayloadAwait() skipped: the puppet is not running')
        this.onDirty(dirtyEvent(type, id, memberId))
        return
      }
      throw e
    }
  }

  /** {@link __dirtyPayloadAwait} inside an admitted operation whose `signal` aborts on `stop()`. */
  async #dirtyAndAwaitEcho (
    type   : DirtyType,
    id     : string,
    signal : AbortSignal,
    memberId?: string,
  ): Promise<void> {
    if (signal.aborted) {
      this.onDirty(dirtyEvent(type, id, memberId))
      return
    }

    const echo = Promise.withResolvers<'echo' | 'abort'>()
    const onDirty = (event: EventDirtyPayload) => {
      // A legacy provider can echo a wider eviction. A sibling's echo
      // cannot satisfy this member, or a request for the entire room.
      const coversRequest = event.memberId === undefined || event.memberId === memberId
      if (event.payloadId === id && event.payloadType === type && coversRequest) {
        echo.resolve('echo')
      }
    }
    const onAbort = () => echo.resolve('abort')
    // Compared by identity: a provider may reject with its own TimeoutPromiseGError.
    const echoTimeout = new TimeoutPromiseGError(DIRTY_ECHO_TIMEOUT_MS)
    const timer = setTimeout(() => echo.reject(echoTimeout), DIRTY_ECHO_TIMEOUT_MS)
    this.on('dirty', onDirty)
    signal.addEventListener('abort', onAbort, { once: true })

    let outcome: 'echo' | 'abort' | 'timeout'
    try {
      // Not awaited on its own: a provider request may stay pending until its
      // transport closes, and stop() must not wait for it. A failure still ends
      // the wait. The async wrapper turns a synchronous throw (or a non-promise
      // return from a JS override) into the same handled rejection.
      ;(async () => this.dirtyPayload(type, id, memberId))().catch(e => echo.reject(e))
      outcome = await echo.promise
    } catch (e) {
      if (e !== echoTimeout) {
        throw e
      }
      outcome = 'timeout'
      log.warn('Puppet',
        [
          '__dirtyPayloadAwait() timeout.',
          'The `dirty` event should be received but no one found.',
          'Learn more from https://github.com/wechaty/puppet/issues/158',
          'payloadType: %s(%s)',
          'payloadId: %s',
        ].join('\n  '),
        typeName(DirtyType, type),
        type,
        id,
      )
    } finally {
      clearTimeout(timer)
      this.off('dirty', onDirty)
      signal.removeEventListener('abort', onAbort)
    }

    if (outcome !== 'echo') {
      // No echo purged the entry; purge it here so the contract holds.
      this.onDirty(dirtyEvent(type, id, memberId))
      return
    }
    // Let `dirty` listeners that purge asynchronously (PuppetService's payload store) finish.
    await new Promise<void>(resolve => setTimeout(resolve, 0))
  }

  // ==========================================
  // Lifecycle & State Management
  // ==========================================

  /**
   * Whether the active generation's `ready` condition is currently set.
   */
  get isReady (): boolean {
    return this.#ready.isSet
  }

  get __counter (): number {
    return this.#counter
  }

  get __watchdog (): WatchdogAgent {
    return this.#watchdog
  }

  get puppetOptions (): PuppetOptions {
    return this.#options
  }

  /**
   * Start the provider after Puppet's infrastructure is ready. Use the lifecycle
   * signal to cancel asynchronous startup before allocating further resources,
   * and optionally attach child lifecycles to `scope`.
   */
  abstract onStart (signal?: AbortSignal, scope?: LifecycleScope): Promise<void>

  /**
   * Release the provider's resources. During pending startup this can run early
   * to unblock `onStart()`. Successful teardown prevents further allocation by
   * that startup. A failed release can be retried.
   */
  abstract onStop (): Promise<void>

  /**
   * Executes a Puppet domain operation for the bot against the active generation (C-COMP-03).
   * Retirement waits for all active operations to finish under stop timeout.
   *
   * When `admittedSignal` is supplied and belongs to an active outer `operation()`
   * on this Puppet instance, `work` reuses that signal and executes immediately even
   * during `'stopping'` drain. Detached or unrelated calls without a live
   * `admittedSignal` route through `this.#lifecycle.operation()` and reject with
   * a `CANCELLED` GError when stopped or stopping (`FAILED_PRECONDITION` if the
   * puppet never started or failed).
   *
   * @param work - Callback receiving an AbortSignal that aborts when retirement begins.
   * @param admittedSignal - Optional `AbortSignal` from an enclosing active `operation()`.
   * @returns Promise resolving to the result of `work`, or rejected with that
   *          GError if the puppet is not currently running.
   */
  operation<T> (
    work: (signal: AbortSignal) => Promise<T>,
    admittedSignal?: AbortSignal,
  ): Promise<T> {
    return this.#lifecycle.operation(work, { signal: admittedSignal })
  }

  /**
   * Run a compatibility operation. Running and startup calls use the controller,
   * and idle calls receive no signal. When `admittedSignal` belongs to an enclosing
   * active `operation()`, work reuses that signal so multi-step domain methods drain
   * cleanly before `onStop()`.
   */
  async executeOperation<T> (
    work: (signal?: AbortSignal) => T | PromiseLike<T>,
    admittedSignal?: AbortSignal,
  ): Promise<T> {
    const state = this.#lifecycle.state
    if (state.kind === 'starting' || state.kind === 'running' || state.kind === 'stopping' || (state.kind === 'failed' && !state.cleanupComplete)) {
      return this.#lifecycle.operation(work, { allowStarting: true, signal: admittedSignal })
    }
    return work()
  }

  /**
   * Restarts the puppet lifecycle atomically or resets with an optional reason string.
   * No-op if puppet is not currently running or starting.
   */
  async reset (options?: LifecycleWaitOptions | string): Promise<void> {
    log.verbose('Puppet', 'reset(%s)', typeof options === 'string' ? options : '')
    const kind = this.#lifecycle.state.kind
    if (kind === 'running' || kind === 'starting') {
      await this.restart(typeof options === 'object' ? options : undefined)
    } else {
      log.verbose('Puppet', 'reset() called on inactive puppet (%s), doing nothing', kind)
    }
  }

  /** Register Puppet infrastructure and give the ledger ownership of provider startup. */
  async #lifecycleStart (scope: LifecycleScope): Promise<void> {
    // Authentication cleanup follows provider stop and the cache releases.
    const cleanAuthQrCode = () => {
      this.#authQrCode = undefined
    }
    scope.defer(() => { cleanAuthQrCode() })
    scope.defer(() => {
      while (this.#loginCleanCallbackList.length) {
        const fn = this.#loginCleanCallbackList.shift()
        if (fn) {
          try {
            fn()
          } catch (err) {
            log.error('Puppet', 'loginCleanCallback error: %s', err)
          }
        }
      }
    })

    // Keep the cache live for provider stop and the logout event.
    this.#cache.start()
    scope.defer(async () => {
      this.#cache.stop()
      while (this.#cacheCleanCallbackList.length) {
        const fn = this.#cacheCleanCallbackList.shift()
        if (fn) {
          try {
            fn()
          } catch (err) {
            log.error('Puppet', 'cacheCleanCallback error: %s', err)
          }
        }
      }
    })

    // The watchdog is owned by this generation.
    this.#watchdog.start()
    scope.defer(() => {
      this.#watchdog.stop()
    })

    // Logout fires while the cache and currentUserId are still available.
    scope.defer(async () => {
      const userId = this.#currentUserId
      const shouldEmit = userId && !this.#loggedOut
      try {
        if (shouldEmit) {
          this.#loggedOut = true
          this.dispatchEvent(new WechatyEvent('logout', {
            detail: {
              contactId: userId,
              data: 'puppet stop()',
            },
          }))
        }
      } finally {
        if (userId) {
          this.#currentUserId = undefined
          this.#loggedOut = false
          this.#loginToken++
        }
      }
    })

    // Register the provider before its listeners so normal retirement detaches
    // them first. Provider stop still runs before logout, watchdog and cache cleanup.
    let enteredProvider = false
    await scope.acquireService({
      start: async signal => {
        await this.#prepareProvider(scope, cleanAuthQrCode)
        signal.throwIfAborted()
        enteredProvider = true
        await this.onStart(signal, scope)
      },
      stop: () => enteredProvider ? this.onStop() : undefined,
    })
  }

  /** Load memory and bind startup events before invoking the provider. */
  async #prepareProvider (scope: LifecycleScope, cleanAuthQrCode: () => void): Promise<void> {
    try {
      await this.#memory.load()
    } catch (_) {
      log.silly('Puppet', 'start() memory has already been loaded before')
    }
    scope.signal.throwIfAborted()

    const generation = this.#lifecycle.state.generation
    if (this.#currentUserId) {
      this.#login.set()
    }

    scope.listen(this, 'dirty', (e: any) => {
      const payload = (e instanceof CustomEvent) ? e.detail : (e?.detail ?? e)
      this.onDirty(payload)
    })

    const onScan = (event: any) => {
      const payload = (event instanceof CustomEvent) ? event.detail : (event?.detail ?? event)
      const qrcode = payload?.qrcode
      const status = payload?.status
      switch (status) {
        case ScanStatus.Cancel:
        case ScanStatus.Confirmed:
        case ScanStatus.Scanned:
          cleanAuthQrCode()
          break
        case ScanStatus.Timeout:
        case ScanStatus.Waiting:
          this.#authQrCode = qrcode
          break
        case ScanStatus.Unknown:
        default:
          break
      }
    }
    scope.listen(this, 'scan', onScan)
    scope.listen(this, 'login', cleanAuthQrCode)
    scope.listen(this, 'stop', cleanAuthQrCode)

    scope.listen(this, 'login', (e: any) => {
      if (scope.isSealed || scope.signal.aborted) {
        return
      }
      this.#writeCondition(this.#login, true)
      const payload = (e instanceof CustomEvent) ? e.detail : (e?.detail ?? e)
      if (payload?.contactId) {
        this.#currentUserId = payload.contactId
      }
    })
    scope.listen(this, 'logout', () => {
      const token = this.#loginToken
      setTimeout(() => this.#finishLogout(generation, token), 0)
    })
    scope.listen(this, 'ready', () => this.#setReady(true))
    scope.listen(this, 'scan', () => this.#setReady(false))
    scope.listen(this, 'reset', () => this.#setReady(false))
  }

  #onLifecycleStateChange (state: LifecycleState, previous: LifecycleState): void {
    if (state.kind === 'running' && previous.kind !== 'running') {
      this.dispatchEvent(new WechatyEvent('start'))
    } else if (state.kind === 'stopped' && previous.kind !== 'stopped') {
      this.dispatchEvent(new WechatyEvent('stop'))
    } else if (state.kind === 'failed' && previous.kind !== 'failed') {
      if (this.listenerCount('error') > 0) {
        this.emit('error', state.error)
      } else {
        log.error('Puppet', 'Lifecycle failure: %s', (state.error as Error)?.message || state.error)
      }
    }
  }

  // ==========================================
  // Misc Methods
  // ==========================================

  override toString (): string {
    let memoryName
    try {
      memoryName = this.#memory.name || 'NONAME'
    } catch (_) {
      memoryName = 'NOMEMORY'
    }
    return [
      'Puppet',
      '<',
      this.constructor.name,
      '>',
      '(',
      memoryName,
      ')',
    ].join('')
  }

  abstract ding (data?: string): void

  name (): string {
    return NAME
  }

  version (): string {
    return VERSION
  }

  wechatyVersionRange (strict = false): string {
    if (strict) {
      return '^0.16.0'
    }
    return '*'
  }

  // ==========================================
  // Validation Static Methods
  // ==========================================

  static validInterface (target: unknown): target is Puppet {
    return interfaceOfPuppet(target)
  }

  static validInstance (target: unknown): target is Puppet {
    return looseInstanceOfPuppet(target)
  }

  static valid (target: unknown): target is Puppet {
    return this.validInstance(target) || this.validInterface(target)
  }

  // ==========================================
  // Contact Domain API
  // ==========================================

  abstract contactSelfName (name: string): Promise<void>
  abstract contactSelfQRCode (): Promise<string>
  abstract contactSelfSignature (signature: string): Promise<void>

  abstract contactAlias (contactId: string): Promise<string>
  abstract contactAlias (contactId: string, alias: string | null): Promise<void>

  abstract contactAvatar (contactId: string): Promise<FileBoxInterface>
  abstract contactAvatar (contactId: string, file: FileBoxInterface): Promise<void>

  abstract contactPhone (contactId: string, phoneList: string[]): Promise<void>
  abstract contactCorporationRemark (contactId: string, corporationRemark: string | null): Promise<void>
  abstract contactDescription (contactId: string, description: string | null): Promise<void>
  abstract contactList (): Promise<string[]>

  abstract contactRawPayload (contactId: string): Promise<any>
  abstract contactRawPayloadParser (rawPayload: any): Promise<ContactPayload>

  async contactSearch (
    query?        : string | ContactQueryFilter,
    searchIdList? : string[],
  ): Promise<string[]> {
    log.verbose('Puppet', 'contactSearch(query=%s, %s)',
      JSON.stringify(query),
      searchIdList ? `idList.length = ${searchIdList.length}` : '',
    )

    if (typeof query !== 'string' && query?.id) {
      try {
        await this.contactPayload(query.id)
        return [ query.id ]
      } catch (e) {
        log.verbose('Puppet', 'contactSearch() payload not found for id "%s"', query.id)
        await this.contactPayloadDirty(query.id)
        return []
      }
    }

    if (!searchIdList) {
      searchIdList = await this.contactList()
    }

    if (!query) {
      return searchIdList
    }

    if (typeof query === 'string') {
      const nameIdList  = await this.contactSearch({ name: query },  searchIdList)
      const aliasIdList = await this.contactSearch({ alias: query }, searchIdList)
      return Array.from(new Set([...nameIdList, ...aliasIdList]))
    }

    const filterFunction: ContactPayloadFilterFunction = this.contactQueryFilterFactory(query)
    const BATCH_SIZE = 16
    let   batchIndex = 0
    const resultIdList: string[] = []

    const matchId = async (id: string) => {
      try {
        const payload = await this.contactPayload(id)
        if (filterFunction(payload)) {
          return id
        }
      } catch (e) {
        this.dispatchEvent(new WechatyEvent('error', { detail: e }))
        await this.contactPayloadDirty(id)
      }
      return undefined
    }

    while (BATCH_SIZE * batchIndex < searchIdList.length) {
      const batchSearchIdList = searchIdList.slice(
        BATCH_SIZE * batchIndex,
        BATCH_SIZE * (batchIndex + 1),
      )
      const matchBatchIdFutureList = batchSearchIdList.map(matchId)
      const matchBatchIdList = await Promise.all(matchBatchIdFutureList)
      const batchSearchIdResultList = matchBatchIdList.filter(id => !!id) as string[]
      resultIdList.push(...batchSearchIdResultList)
      batchIndex++
    }

    return resultIdList
  }

  contactQueryFilterFactory (
    query: ContactQueryFilter,
  ): ContactPayloadFilterFunction {
    log.verbose('Puppet', 'contactQueryFilterFactory(%s)', JSON.stringify(query))

    Object.keys(query).forEach(key => {
      if (query[key as keyof ContactQueryFilter] === undefined) {
        delete query[key as keyof ContactQueryFilter]
      }
    })

    if (Object.keys(query).length < 1) {
      throw new GError('query must provide at least one key. current query is empty.', { code: Code.InvalidArgument })
    } else if (Object.keys(query).length > 1) {
      throw new GError('query only support one key. multi key support is not available now.', { code: Code.InvalidArgument })
    }

    const filterKey = Object.keys(query)[0]!.toLowerCase() as keyof ContactQueryFilter
    const isValid = ['alias', 'id', 'name', 'weixin'].includes(filterKey)

    if (!isValid) {
      throw new GError('key not supported: ' + filterKey, { code: Code.InvalidArgument })
    }

    const filterValue: undefined | string | RegExp = query[filterKey]
    if (!filterValue) {
      throw new GError('filterValue not found for filterKey: ' + filterKey, { code: Code.InvalidArgument })
    }

    let filterFunction: ContactPayloadFilterFunction
    if (typeof filterValue === 'string') {
      filterFunction = (payload: ContactPayload) => filterValue === payload[filterKey]
    } else if (filterValue instanceof RegExp) {
      filterFunction = (payload: ContactPayload) => !!payload[filterKey] && filterValue.test(payload[filterKey]!)
    } else {
      throw new GError('unsupported filterValue type: ' + typeof filterValue, { code: Code.InvalidArgument })
    }

    return filterFunction
  }

  async contactValidate (contactId: string): Promise<boolean> {
    log.silly('Puppet', 'contactValidate(%s) base class just return `true`', contactId)
    return true
  }

  contactPayloadCache (contactId: string): undefined | ContactPayload {
    if (!contactId) {
      throw new GError('no id', { code: Code.InvalidArgument })
    }
    return this.#cache.contact.get(contactId)
  }

  async contactPayload (contactId: string, admittedSignal?: AbortSignal): Promise<ContactPayload> {
    return this.executeOperation(async () => {
      if (!contactId) {
        throw new GError('no id', { code: Code.InvalidArgument })
      }

      const cachedPayload = this.contactPayloadCache(contactId)
      if (cachedPayload) {
        return cachedPayload
      }

      const invalidations = this.#invalidations
      const rawPayload = await this.contactRawPayload(contactId)
      const payload    = await this.contactRawPayloadParser(rawPayload)
      if (invalidations === this.#invalidations) {
        this.#cache.contact.set(contactId, payload)
      }
      return payload
    }, admittedSignal)
  }

  async contactPayloadDirty (id: string): Promise<void> {
    log.verbose('Puppet', 'contactPayloadDirty(%s)', id)
    await this.__dirtyPayloadAwait(DirtyType.Contact, id)
  }

  // ==========================================
  // Room Member Domain API
  // ==========================================

  abstract roomMemberList (roomId: string): Promise<string[]>
  abstract roomMemberRawPayload (roomId: string, contactId: string): Promise<any>
  abstract roomMemberRawPayloadParser (rawPayload: any): Promise<RoomMemberPayload>

  async roomMemberSearch (
    roomId : string,
    query  : (symbol | string) | RoomMemberQueryFilter,
    memberIdList?: string[],
  ): Promise<string[]> {
    log.verbose('Puppet', 'roomMemberSearch(%s, %s)', roomId, JSON.stringify(query))

    if (!this.isLoggedIn) {
      throw new GError('no puppet.id. need puppet to be login-ed for a search', { code: Code.FailedPrecondition })
    }
    if (!query) {
      throw new GError('no query', { code: Code.InvalidArgument })
    }

    if (typeof query === 'symbol') {
      if (query === YOU) {
        return [ this.currentUserId ]
      }
      throw new GError('unknown symbol found: ' + String(query), { code: Code.InvalidArgument })
    }

    if (!memberIdList) {
      memberIdList = await this.roomMemberList(roomId)
    }

    if (typeof query === 'string') {
      let contactIdList: string[] = []
      const contactIds = await Promise.all([
        this.roomMemberSearch(roomId, { roomAlias:    query }, memberIdList),
        this.roomMemberSearch(roomId, { name:         query }, memberIdList),
        this.roomMemberSearch(roomId, { contactAlias: query }, memberIdList),
      ])
      contactIdList = contactIdList.concat(...contactIds)
      return Array.from(new Set(contactIdList))
    }

    let idList: string[] = []

    if (query.contactAlias || query.name) {
      const contactQueryFilter: ContactQueryFilter = {
        alias : query.contactAlias,
        name  : query.name,
      }
      idList = idList.concat(
        await this.contactSearch(contactQueryFilter, memberIdList),
      )
    }

    if (query.roomAlias) {
      const memberPayloadList = await Promise.all(
        memberIdList.map(contactId => this.roomMemberPayload(roomId, contactId)),
      )
      idList = idList.concat(
        memberPayloadList
          .filter(payload => payload.roomAlias === query.roomAlias)
          .map(payload => payload.id),
      )
    }

    return idList
  }

  async roomMemberPayload (
    roomId   : string,
    memberId : string,
    admittedSignal?: AbortSignal,
  ): Promise<RoomMemberPayload> {
    return this.executeOperation(async () => {
      log.verbose('Puppet', 'roomMemberPayload(roomId=%s, memberId=%s)', roomId, memberId)

      if (!roomId || !memberId) {
        throw new GError('no id', { code: Code.InvalidArgument })
      }

      const cachedPayload = this.#cache.roomMember.get(roomId)
      const memberPayload = cachedPayload && Object.hasOwn(cachedPayload, memberId) && cachedPayload[memberId]
      if (memberPayload) {
        return memberPayload
      }

      const invalidations = this.#invalidations
      const rawPayload = await this.roomMemberRawPayload(roomId, memberId)
      if (!rawPayload) {
        throw new GError('contact(' + memberId + ') is not in the Room(' + roomId + ')', { code: Code.NotFound })
      }
      const payload = await this.roomMemberRawPayloadParser(rawPayload)

      // Merge concurrent sibling fills, but never restore a pre-eviction read.
      if (invalidations === this.#invalidations) {
        this.#cache.roomMember.set(roomId, {
          ...this.#cache.roomMember.get(roomId),
          [memberId]: payload,
        })
      }
      return payload
    }, admittedSignal)
  }

  /**
   * Evict one member on demand, or all member details when only the room
   * is known. Providers with room-wide caches may widen the invalidation.
   */
  async roomMemberPayloadDirty (id: string, memberId?: string): Promise<void> {
    if (!id || memberId === '') {
      throw new GError('no id', { code: Code.InvalidArgument })
    }
    log.verbose('Puppet', 'roomMemberPayloadDirty(%s)', id)
    await this.__dirtyPayloadAwait(DirtyType.RoomMember, id, memberId)
  }

  // ==========================================
  // Room Domain API
  // ==========================================

  abstract roomAdd (roomId: string, contactId: string | string[], inviteOnly?: boolean): Promise<void>
  abstract roomAvatar (roomId: string): Promise<FileBoxInterface>
  abstract roomCreate (contactIdList: string[], topic?: string): Promise<string>
  abstract roomDel (roomId: string, contactId: string | string[]): Promise<void>
  abstract roomList (): Promise<string[]>
  abstract roomQRCode (roomId: string): Promise<string>
  abstract roomQuit (roomId: string): Promise<void>
  abstract roomTopic (roomId: string): Promise<string>
  abstract roomTopic (roomId: string, topic: string): Promise<void>
  abstract roomRawPayload (roomId: string): Promise<any>
  abstract roomRawPayloadParser (rawPayload: any): Promise<RoomPayload>
  abstract roomAnnounce (roomId: string): Promise<string>
  abstract roomAnnounce (roomId: string, text: string): Promise<void>

  async roomSearch (
    query?: RoomQueryFilter,
  ): Promise<string[]> {
    log.verbose('Puppet', 'roomSearch(%s)', query ? JSON.stringify(query) : '')

    if (query?.id) {
      try {
        await this.roomPayload(query.id)
        return [ query.id ]
      } catch (e) {
        log.verbose('Puppet', 'roomSearch() payload not found for id "%s"', query.id)
        await this.roomPayloadDirty(query.id)
        return []
      }
    }

    const allRoomIdList: string[] = await this.roomList()
    if (!query || Object.keys(query).length <= 0) {
      return allRoomIdList
    }

    const roomPayloadList: RoomPayload[] = []
    const BATCH_SIZE = 10
    let   batchIndex = 0

    while (batchIndex * BATCH_SIZE < allRoomIdList.length) {
      const batchRoomIds = allRoomIdList.slice(
        BATCH_SIZE * batchIndex,
        BATCH_SIZE * (batchIndex + 1),
      )

      const batchPayloads = (await Promise.all(
        batchRoomIds.map(async id => {
          try {
            return await this.roomPayload(id)
          } catch (e) {
            this.dispatchEvent(new WechatyEvent('error', { detail: e }))
            await this.roomPayloadDirty(id)
            await this.roomMemberPayloadDirty(id)
            return {} as any
          }
        }),
      )).filter(payload => Object.keys(payload).length > 0)

      roomPayloadList.push(...batchPayloads)
      batchIndex++
    }

    const filterFunction = this.roomQueryFilterFactory(query)
    return roomPayloadList.filter(filterFunction).map(payload => payload.id)
  }

  roomQueryFilterFactory (
    query: RoomQueryFilter,
  ): RoomPayloadFilterFunction {
    log.verbose('Puppet', 'roomQueryFilterFactory(%s)', JSON.stringify(query))

    if (Object.keys(query).length < 1) {
      throw new GError('query must provide at least one key. current query is empty.', { code: Code.InvalidArgument })
    } else if (Object.keys(query).length > 1) {
      throw new GError('query only support one key. multi key support is not available now.', { code: Code.InvalidArgument })
    }

    const filterKey = Object.keys(query)[0]!.toLowerCase() as keyof RoomQueryFilter
    const isValid = ['topic', 'id'].includes(filterKey)

    if (!isValid) {
      throw new GError('query key unknown: ' + filterKey, { code: Code.InvalidArgument })
    }

    const filterValue: undefined | string | RegExp = query[filterKey]
    if (!filterValue) {
      throw new GError('filterValue not found for filterKey: ' + filterKey, { code: Code.InvalidArgument })
    }

    let filterFunction: RoomPayloadFilterFunction
    if (filterValue instanceof RegExp) {
      filterFunction = (payload: RoomPayload) => filterValue.test(payload[filterKey])
    } else {
      filterFunction = (payload: RoomPayload) => filterValue === payload[filterKey]
    }

    return filterFunction
  }

  async roomValidate (roomId: string): Promise<boolean> {
    log.silly('Puppet', 'roomValidate(%s) base class just return `true`', roomId)
    return true
  }

  roomPayloadCache (roomId: string): undefined | RoomPayload {
    if (!roomId) {
      throw new GError('no id', { code: Code.InvalidArgument })
    }
    return this.#cache.room.get(roomId)
  }

  async roomPayload (roomId: string, admittedSignal?: AbortSignal): Promise<RoomPayload> {
    return this.executeOperation(async () => {
      log.verbose('Puppet', 'roomPayload(%s)', roomId)
      if (!roomId) {
        throw new GError('no id', { code: Code.InvalidArgument })
      }

      const cachedPayload = this.roomPayloadCache(roomId)
      if (cachedPayload) {
        return cachedPayload
      }

      const invalidations = this.#invalidations
      const rawPayload = await this.roomRawPayload(roomId)
      const payload    = await this.roomRawPayloadParser(rawPayload)
      if (invalidations === this.#invalidations) {
        this.#cache.room.set(roomId, payload)
      }
      return payload
    }, admittedSignal)
  }

  async roomPayloadDirty (id: string): Promise<void> {
    log.verbose('Puppet', 'roomPayloadDirty(%s)', id)
    await this.__dirtyPayloadAwait(DirtyType.Room, id)
  }

  // ==========================================
  // Friendship Domain API
  // ==========================================

  abstract friendshipAccept (friendshipId: string): Promise<void>
  abstract friendshipAdd (contactId: string, option?: FriendshipAddOptions): Promise<void>
  abstract friendshipSearchPhone (phone: string): Promise<null | string>
  abstract friendshipSearchHandle (handle: string): Promise<null | string>
  abstract friendshipRawPayload (friendshipId: string): Promise<any>
  abstract friendshipRawPayloadParser (rawPayload: any): Promise<FriendshipPayload>

  async friendshipSearch (
    searchQueryFilter: FriendshipSearchQueryFilter,
  ): Promise<string | null> {
    log.verbose('Puppet', 'friendshipSearch("%s")', JSON.stringify(searchQueryFilter))

    if (Object.keys(searchQueryFilter).length !== 1) {
      throw new GError('searchQueryFilter should only include one key for query!', { code: Code.InvalidArgument })
    }

    if (searchQueryFilter.phone) {
      return this.friendshipSearchPhone(searchQueryFilter.phone)
    } else if (searchQueryFilter.weixin) {
      log.warn('Puppet', 'friendshipSearch() `{ weixin: ... }` is deprecated. use `{ handle: ... }` instead.')
      return this.friendshipSearchHandle(searchQueryFilter.weixin)
    } else if (searchQueryFilter.handle) {
      return this.friendshipSearchHandle(searchQueryFilter.handle)
    }

    throw new GError(`unknown key from searchQueryFilter: ${Object.keys(searchQueryFilter).join('')}`, { code: Code.InvalidArgument })
  }

  friendshipPayloadCache (friendshipId: string): undefined | FriendshipPayload {
    if (!friendshipId) {
      throw new GError('no id', { code: Code.InvalidArgument })
    }
    return this.#cache.friendship.get(friendshipId)
  }

  async friendshipPayload (friendshipId: string): Promise<FriendshipPayload>
  async friendshipPayload (friendshipId: string, newPayload: FriendshipPayload): Promise<void>
  async friendshipPayload (
    friendshipId : string,
    newPayload?  : FriendshipPayload,
  ): Promise<void | FriendshipPayload> {
    return this.executeOperation(async () => {
      log.verbose('Puppet', 'friendshipPayload(%s)', friendshipId, newPayload ? ',' + JSON.stringify(newPayload) : '')

      if (typeof newPayload === 'object') {
        await this.#cache.friendship.set(friendshipId, newPayload)
        return
      }

      const cachedPayload = this.friendshipPayloadCache(friendshipId)
      if (cachedPayload) {
        return cachedPayload
      }

      const invalidations = this.#invalidations
      const rawPayload = await this.friendshipRawPayload(friendshipId)
      const payload    = await this.friendshipRawPayloadParser(rawPayload)
      if (invalidations === this.#invalidations) {
        this.#cache.friendship.set(friendshipId, payload)
      }
      return payload
    })
  }

  async friendshipPayloadDirty (id: string): Promise<void> {
    log.verbose('Puppet', 'friendshipPayloadDirty(%s)', id)
    await this.__dirtyPayloadAwait(DirtyType.Friendship, id)
  }

  // ==========================================
  // Tag Domain API
  // ==========================================

  abstract tagContactAdd (tagId: string, contactId: string): Promise<void>
  abstract tagContactDelete (tagId: string): Promise<void>
  abstract tagContactList (contactId?: string): Promise<string[]>
  abstract tagContactRemove (tagId: string, contactId: string): Promise<void>

  // ==========================================
  // Room Invitation Domain API
  // ==========================================

  abstract roomInvitationAccept (roomInvitationId: string): Promise<void>
  abstract roomInvitationRawPayload (roomInvitationId: string): Promise<any>
  abstract roomInvitationRawPayloadParser (rawPayload: any): Promise<RoomInvitationPayload>

  roomInvitationPayloadCache (
    roomInvitationId: string,
  ): undefined | RoomInvitationPayload {
    if (!roomInvitationId) {
      throw new GError('no id', { code: Code.InvalidArgument })
    }
    return this.#cache.roomInvitation.get(roomInvitationId)
  }

  async roomInvitationPayload (roomInvitationId: string, newPayload?: undefined, admittedSignal?: AbortSignal): Promise<RoomInvitationPayload>
  async roomInvitationPayload (roomInvitationId: string, newPayload: RoomInvitationPayload, admittedSignal?: AbortSignal): Promise<void>
  async roomInvitationPayload (
    roomInvitationId: string,
    newPayload?: RoomInvitationPayload,
    admittedSignal?: AbortSignal,
  ): Promise<void | RoomInvitationPayload> {
    return this.executeOperation(async () => {
      log.verbose('Puppet', 'roomInvitationPayload(%s)', roomInvitationId)

      if (typeof newPayload === 'object') {
        this.#cache.roomInvitation.set(roomInvitationId, newPayload)
        return
      }

      const cachedPayload = this.roomInvitationPayloadCache(roomInvitationId)
      if (cachedPayload) {
        return cachedPayload
      }

      const invalidations = this.#invalidations
      const rawPayload = await this.roomInvitationRawPayload(roomInvitationId)
      const payload    = await this.roomInvitationRawPayloadParser(rawPayload)
      if (invalidations === this.#invalidations) {
        this.#cache.roomInvitation.set(roomInvitationId, payload)
      }
      return payload
    }, admittedSignal)
  }

  // ==========================================
  // Message & Conversation Domain API
  // ==========================================

  abstract conversationReadMark (conversationId: string, hasRead?: boolean): Promise<void | boolean>
  abstract messageContact (messageId: string): Promise<string>
  abstract messageFile (messageId: string): Promise<FileBoxInterface>
  abstract messageImage (messageId: string, imageType: ImageType): Promise<FileBoxInterface>
  abstract messageMiniProgram (messageId: string): Promise<MiniProgramPayload>
  abstract messageUrl (messageId: string): Promise<UrlLinkPayload>
  abstract messageLocation (messageId: string): Promise<LocationPayload>

  abstract messageForward (conversationId: string, messageId: string): Promise<void | string>
  abstract messageSendContact (conversationId: string, contactId: string): Promise<void | string>
  abstract messageSendFile (conversationId: string, file: FileBoxInterface): Promise<void | string>
  abstract messageSendLocation (conversationId: string, locationPayload: LocationPayload): Promise<void | string>
  abstract messageSendMiniProgram (conversationId: string, miniProgramPayload: MiniProgramPayload): Promise<void | string>
  /**
   * Send a post as a message. Provider puppets override if supported.
   * Default implementation throws an unsupported API error.
   */
  async messageSendPost (conversationId: string, _postPayload: PostPayload): Promise<void | string> {
    log.verbose('Puppet', 'messageSendPost(%s, ...)', conversationId)
    return throwUnsupportedError('messageSendPost() is not supported by this puppet')
  }
  abstract messageSendText (conversationId: string, text: string, mentionIdList?: string[]): Promise<void | string>
  abstract messageSendUrl (conversationId: string, urlLinkPayload: UrlLinkPayload): Promise<void | string>
  abstract messageRecall (messageId: string): Promise<boolean>

  abstract messageRawPayload (messageId: string): Promise<any>
  abstract messageRawPayloadParser (rawPayload: any): Promise<MessagePayload>

  messagePayloadCache (messageId: string): undefined | MessagePayload {
    if (!messageId) {
      throw new GError('no id', { code: Code.InvalidArgument })
    }
    return this.#cache.message.get(messageId)
  }

  async messagePayload (messageId: string, admittedSignal?: AbortSignal): Promise<MessagePayload> {
    return this.executeOperation(async () => {
      log.verbose('Puppet', 'messagePayload(%s)', messageId)
      if (!messageId) {
        throw new GError('no id', { code: Code.InvalidArgument })
      }

      const cachedPayload = this.messagePayloadCache(messageId)
      if (cachedPayload) {
        return cachedPayload
      }

      const invalidations = this.#invalidations
      const rawPayload = await this.messageRawPayload(messageId)
      const payload    = await this.messageRawPayloadParser(rawPayload)
      if (invalidations === this.#invalidations) {
        this.#cache.message.set(messageId, payload)
      }
      return payload
    }, admittedSignal)
  }

  messageList (): string[] {
    log.verbose('Puppet', 'messageList()')
    return [ ...this.#cache.message.keys() ]
  }

  async messageSearch (
    query?: MessageQueryFilter,
    admittedSignal?: AbortSignal,
  ): Promise<string[]> {
    log.verbose('Puppet', 'messageSearch(%s)', JSON.stringify(query))

    if (query?.id) {
      try {
        await this.messagePayload(query.id, admittedSignal)
        return [ query.id ]
      } catch (e) {
        log.verbose('Puppet', 'messageSearch() payload not found for id "%s"', query.id)
        return []
      }
    }

    const allMessageIdList: string[] = this.messageList()
    if (!query || Object.keys(query).length <= 0) {
      return allMessageIdList
    }

    const messagePayloadList: MessagePayload[] = await Promise.all(
      allMessageIdList.map(id => this.messagePayload(id, admittedSignal)),
    )

    const filterFunction = this.messageQueryFilterFactory(query)
    return messagePayloadList.filter(filterFunction).map(payload => payload.id)
  }

  messageQueryFilterFactory (
    query: MessageQueryFilter,
  ): MessagePayloadFilterFunction {
    log.verbose('Puppet', 'messageQueryFilterFactory(%s)', JSON.stringify(query))

    if (Object.keys(query).length <= 0) {
      throw new GError('query empty', { code: Code.InvalidArgument })
    }

    const filterFunctionList: MessagePayloadFilterFunction[] = []
    const filterKeyList = Object.keys(query) as Array<keyof MessageQueryFilter>

    for (const filterKey of filterKeyList) {
      const filterValue = query[filterKey]
      if (!filterValue) {
        throw new GError('filterValue not found for filterKey: ' + filterKey, { code: Code.InvalidArgument })
      }

      let filterFunction: MessagePayloadFilterFunction
      if (filterValue instanceof RegExp) {
        filterFunction = (payload: MessagePayload) => filterValue.test(payload[filterKey] as string)
      } else {
        filterFunction = (payload: MessagePayload) => filterValue === payload[filterKey]
      }

      filterFunctionList.push(filterFunction)
    }

    return (payload: MessagePayload) => filterFunctionList.every(func => func(payload))
  }

  async messagePayloadDirty (id: string): Promise<void> {
    log.verbose('Puppet', 'messagePayloadDirty(%s)', id)
    await this.__dirtyPayloadAwait(DirtyType.Message, id)
  }

  messageSend (
    conversationId: string,
    sayable: SayablePayload,
  ): Promise<void | string> {
    log.verbose('Puppet', 'messageSend(%s, {type:%s})', conversationId, sayable.type)

    return this.executeOperation(async () => {
      switch (sayable.type) {
        case sayableTypes.Attachment:
        case sayableTypes.Audio:
        case sayableTypes.Emoticon:
        case sayableTypes.Image:
        case sayableTypes.Video:
          return this.messageSendFile(conversationId, filebox(sayable.payload.filebox))
        case sayableTypes.Contact:
          return this.messageSendContact(conversationId, sayable.payload.contactId)
        case sayableTypes.Location:
          return this.messageSendLocation(conversationId, sayable.payload)
        case sayableTypes.MiniProgram:
          return this.messageSendMiniProgram(conversationId, sayable.payload)
        case sayableTypes.Url:
          return this.messageSendUrl(conversationId, sayable.payload)
        case sayableTypes.Text:
          return this.messageSendText(conversationId, sayable.payload.text, sayable.payload.mentions)
        case sayableTypes.Post:
          return this.messageSendPost(conversationId, sayable.payload)
        default:
          throw new GError('unsupported sayable payload: ' + JSON.stringify(sayable), { code: Code.InvalidArgument })
      }
    })
  }

  // ==========================================
  // Post Domain API
  // ==========================================

  /**
   * Post Domain API (optional capability). Provider puppets override if supported.
   * Default implementations throw an unsupported API error.
   */
  async postRawPayload (postId: string): Promise<any> {
    log.verbose('Puppet', 'postRawPayload(%s)', postId)
    return throwUnsupportedError('postRawPayload() is not supported by this puppet')
  }

  async postRawPayloadParser (_rawPayload: any): Promise<PostPayload> {
    log.verbose('Puppet', 'postRawPayloadParser(...)')
    return throwUnsupportedError('postRawPayloadParser() is not supported by this puppet')
  }

  async postPublish (_payload: PostPayload): Promise<void | string> {
    log.verbose('Puppet', 'postPublish(...)')
    return throwUnsupportedError('postPublish() is not supported by this puppet')
  }

  async postSearch (
    _filter: PostQueryFilter,
    _pagination?: PaginationRequest,
  ): Promise<PaginationResponse<string[]>> {
    log.verbose('Puppet', 'postSearch(...)')
    return throwUnsupportedError('postSearch() is not supported by this puppet')
  }

  postPayloadCache (postId: string): undefined | PostPayload {
    if (!postId) {
      throw new GError('no id', { code: Code.InvalidArgument })
    }
    return this.#cache.post.get(postId)
  }

  async postPayload (postId: string, admittedSignal?: AbortSignal): Promise<PostPayload> {
    return this.executeOperation(async () => {
      log.verbose('Puppet', 'postPayload(%s)', postId)
      if (!postId) {
        throw new GError('no id', { code: Code.InvalidArgument })
      }

      const cachedPayload = this.postPayloadCache(postId)
      if (cachedPayload) {
        return cachedPayload
      }

      const invalidations = this.#invalidations
      const rawPayload = await this.postRawPayload(postId)
      const payload    = await this.postRawPayloadParser(rawPayload)
      if (invalidations === this.#invalidations) {
        this.#cache.post.set(postId, payload)
      }
      return payload
    }, admittedSignal)
  }

  postList (): string[] {
    log.verbose('Puppet', 'postList()')
    return [ ...this.#cache.post.keys() ]
  }

  async postPayloadDirty (id: string): Promise<void> {
    log.verbose('Puppet', 'postPayloadDirty(%s)', id)
    await this.__dirtyPayloadAwait(DirtyType.Post, id)
  }

  // ==========================================
  // Sayable Domain API
  // ==========================================

  async sayablePayload (
    sayableId: string,
  ): Promise<undefined | SayablePayload> {
    log.verbose('Puppet', 'sayablePayload(%s)', sayableId)

    const payload = await this.messagePayload(sayableId)

    switch (payload.type) {
      case MessageType.Text:
        return sayablePayloads.text(payload.text || '')
      case MessageType.Image:
      case MessageType.Attachment:
      case MessageType.Audio:
      case MessageType.Video:
      case MessageType.Emoticon: {
        const fileBox = await this.messageFile(sayableId)
        return sayablePayloads.attatchment(fileBox)
      }
      case MessageType.Contact: {
        const contactId = await this.messageContact(sayableId)
        return sayablePayloads.contact(contactId)
      }
      case MessageType.Url: {
        const urlLinkPayload = await this.messageUrl(sayableId)
        return sayablePayloads.url(urlLinkPayload)
      }
      case MessageType.MiniProgram: {
        const miniProgramPayload = await this.messageMiniProgram(sayableId)
        return sayablePayloads.miniProgram(miniProgramPayload)
      }
      case MessageType.Location: {
        const locationPayload = await this.messageLocation(sayableId)
        return sayablePayloads.location(locationPayload)
      }
      case MessageType.Post: {
        const postPayload = await this.postPayload(sayableId)
        return sayablePayloads.post(postPayload)
      }
      default:
        log.warn('Puppet',
          'sayablePayload() can not convert not re-sayable type: %s(%s) for %s\n%s',
          typeName(MessageType, payload.type),
          payload.type,
          sayableId,
          new Error().stack,
        )
        return undefined
    }
  }

  // ==========================================
  // Tap Domain API
  // ==========================================

  /**
   * Tap Domain API (optional capability). Provider puppets override if supported.
   * Default implementations throw an unsupported API error.
   */
  async tap (
    postId : string,
    type?  : TapType,
    tap?   : boolean,
  ): Promise<void | boolean> {
    log.verbose('Puppet', 'tap(%s, %s, %s)', postId, type, tap)
    return throwUnsupportedError('tap() is not supported by this puppet')
  }

  async tapSearch (
    postId       : string,
    _query?      : TapQueryFilter,
    _pagination? : PaginationRequest,
  ): Promise<PaginationResponse<TapPayload>> {
    log.verbose('Puppet', 'tapSearch(%s, ...)', postId)
    return throwUnsupportedError('tapSearch() is not supported by this puppet')
  }

}

/**
 * Preserves canonical class name `Puppet` for runtime reflection and `looseInstanceOfClass`
 * compatibility across duplicate package installations.
 */
Object.defineProperty(PuppetImpl, 'name', {
  configurable: true,
  value: 'Puppet',
})

/**
 * Union of protected and internal properties that are omitted from the canonical
 * doc-typed `Puppet` interface.
 */
type PuppetProtectedProperty =
  | '_memory'
  | 'memory'
  | '__authQrCode'
  | '__currentUserId'
  | 'login'
  | 'cache'
  | 'onDirty'
  | '__cacheMixinCleanCallbackList'
  | '__dirtyPayloadAwait'
  | 'contactRawPayload'
  | 'contactRawPayloadParser'
  | 'contactQueryFilterFactory'
  | 'contactPayloadCache'
  | 'roomMemberRawPayload'
  | 'roomMemberRawPayloadParser'
  | 'roomQueryFilterFactory'
  | 'roomRawPayload'
  | 'roomRawPayloadParser'
  | 'roomPayloadCache'
  | 'friendshipRawPayload'
  | 'friendshipRawPayloadParser'
  | 'friendshipPayloadCache'
  | 'roomInvitationPayloadCache'
  | 'roomInvitationRawPayload'
  | 'roomInvitationRawPayloadParser'
  | 'messagePayloadCache'
  | 'messageQueryFilterFactory'
  | 'messageRawPayload'
  | 'messageRawPayloadParser'
  | '__counter'
  | '__watchdog'
  | 'postPayloadCache'
  | 'postRawPayload'
  | 'postRawPayloadParser'
  | 'puppetOptions'
  | 'executeOperation'

/**
 * Pure doc-typed interface contract for puppet instances, omitting all internal
 * state, protected properties, and private members prefixed with `_`.
 */
type Puppet = Omit<
  PuppetImpl,
  PuppetProtectedProperty | `_${string}`
>

/**
 * Abstract class constructor type for `Puppet`.
 *
 * Implements TypeScript Declaration Merging allowing provider classes to extend `Puppet`
 * and consumers to type instances as `Puppet`.
 */
type PuppetAbstractConstructor = (abstract new (...args: any[]) => PuppetImpl) & {
  readonly prototype: Puppet
} & Omit<typeof PuppetImpl, 'prototype'>

const Puppet = PuppetImpl as unknown as PuppetAbstractConstructor

export {
  Puppet,
  PuppetImpl,
  type PuppetProtectedProperty,
}
