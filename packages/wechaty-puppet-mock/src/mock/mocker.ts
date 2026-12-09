/**
 * `Mocker`: the in-memory world behind a `PuppetMock`. It creates contacts,
 * rooms and messages (with fake data from `generator.ts`) and stores their
 * payloads for the puppet to serve. `scan()` and `login()` drive the
 * attached puppet's scan and login; a stored message is emitted as a
 * `message` event on its room, talker and listener mocks.
 */
import { Code, GError } from 'gerror'
import * as PUPPET  from 'wechaty-puppet'

import type { PuppetMock } from '../puppet-mock.ts'
import { log } from '../config.ts'

import {
  ContactMock,
  RoomMock,
  MessageMock,

  mockerifyContactMock,
  mockerifyMessageMock,
  mockerifyRoomMock,
}                         from './user/mod.ts'

import {
  generateContactPayload,
  generateRoomPayload,
}                           from './generator.ts'
import type { WorldBehavior, WorldStop } from './world-behavior.ts'
import type { FileBox } from 'file-box'

/** file-box's JSON form of a FileBox; file-box does not export the type itself. */
type FileBoxJsonObject = ReturnType<FileBox['toJSON']>

class Mocker {

  id: string

  cacheContactPayload            : Map<string, PUPPET.payloads.Contact>
  cacheContactAvatar             : Map<string, { base64: string, name: string }>
  cacheRoomPayload               : Map<string, PUPPET.payloads.Room>
  cacheRoomAnnounce              : Map<string, string>
  cacheRoomMemberPayload         : Map<string, PUPPET.payloads.RoomMember>
  cacheRoomInvitationPayload     : Map<string, PUPPET.payloads.RoomInvitation>
  cacheRoomInvitationRoomId      : Map<string, string>
  cacheMessagePayload            : Map<string, PUPPET.payloads.Message>
  cacheMessageContactId          : Map<string, string>
  cacheMessageUrlPayload         : Map<string, PUPPET.payloads.UrlLink>
  cacheMessageLocationPayload    : Map<string, PUPPET.payloads.Location>
  cacheMessageMiniProgramPayload : Map<string, PUPPET.payloads.MiniProgram>
  cacheMessagePostPayload        : Map<string, PUPPET.payloads.Post>
  cacheFileBoxPayload            : Map<string, FileBoxJsonObject>
  cacheFriendshipPayload         : Map<string, PUPPET.payloads.Friendship>
  cacheTagContacts               : Map<string, Set<string>>
  cachePostPayload               : Map<string, PUPPET.payloads.PostServer>
  cacheTapPayload                : Map<string, PUPPET.payloads.Tap>
  cacheConversationRead          : Map<string, boolean>

  protected mockerifiedContactMock? : typeof ContactMock
  protected mockerifiedMessageMock? : typeof MessageMock
  protected mockerifiedRoomMock?    : typeof RoomMock

  get ContactMock () : typeof ContactMock { return this.mockerifiedContactMock! }
  get MessageMock () : typeof MessageMock { return this.mockerifiedMessageMock! }
  get RoomMock    () : typeof RoomMock    { return this.mockerifiedRoomMock!    }

  protected worldBehaviorList        : WorldBehavior[]
  protected cleanupFns               : Array<{ behavior: WorldBehavior; fn: WorldStop }>
  #started                           = false
  #rollbackFrames                    : Array<{
    behaviors: Map<WorldBehavior, number>
    cleanups: Set<{ behavior: WorldBehavior; fn: WorldStop }>
  }> = []

  protected _puppet?: PuppetMock

  set puppet (puppet: PuppetMock) {
    if (this._puppet) {
      throw new GError('puppet has already been set before. can not be set twice.', { code: Code.FailedPrecondition })
    }
    this._puppet = puppet
  }

  get puppet () {
    if (!this._puppet) {
      throw new GError('puppet has not been set yet, cannot be used.', { code: Code.FailedPrecondition })
    }
    return this._puppet
  }

  constructor () {
    log.verbose('Mocker', 'constructor()')

    this.id = crypto.randomUUID()

    this.worldBehaviorList        = []
    this.cleanupFns               = []

    this.cacheContactPayload            = new Map()
    this.cacheContactAvatar             = new Map()
    this.cacheMessagePayload            = new Map()
    this.cacheMessageContactId          = new Map()
    this.cacheMessageUrlPayload         = new Map()
    this.cacheMessageLocationPayload    = new Map()
    this.cacheMessageMiniProgramPayload = new Map()
    this.cacheMessagePostPayload        = new Map()
    this.cacheRoomPayload               = new Map()
    this.cacheRoomAnnounce              = new Map()
    this.cacheRoomMemberPayload         = new Map()
    this.cacheRoomInvitationPayload     = new Map()
    this.cacheRoomInvitationRoomId      = new Map()
    this.cacheFileBoxPayload            = new Map()
    this.cacheFriendshipPayload         = new Map()
    this.cacheTagContacts               = new Map()
    this.cachePostPayload               = new Map()
    this.cacheTapPayload                = new Map()
    this.cacheConversationRead          = new Map()

    this.mockerifiedContactMock = mockerifyContactMock(this)
    this.mockerifiedMessageMock = mockerifyMessageMock(this)
    this.mockerifiedRoomMock    = mockerifyRoomMock(this)
  }

  toString () {
    return `Mocker<${this.id}>`
  }

  /**
   * Rolls back all behaviors and cleanup callbacks recorded in `frame`, logging
   * any cleanup failures without masking the original activation error.
   */
  #rollbackFrame (frame: {
    behaviors: Map<WorldBehavior, number>
    cleanups: Set<{ behavior: WorldBehavior; fn: WorldStop }>
  }): void {
    for (let i = this.worldBehaviorList.length - 1; i >= 0; i--) {
      const b = this.worldBehaviorList[i]!
      const rem = frame.behaviors.get(b) ?? 0
      if (rem > 0) {
        this.worldBehaviorList.splice(i, 1)
        frame.behaviors.set(b, rem - 1)
      }
    }
    const entriesToRun: Array<{ behavior: WorldBehavior; fn: WorldStop }> = []
    for (let i = this.cleanupFns.length - 1; i >= 0; i--) {
      if (frame.cleanups.has(this.cleanupFns[i]!)) {
        entriesToRun.unshift(this.cleanupFns[i]!)
        this.cleanupFns.splice(i, 1)
      }
    }
    const remaining: typeof this.cleanupFns = []
    for (const entry of entriesToRun) {
      try {
        entry.fn()
      } catch (cleanupErr) {
        remaining.push(entry)
        log.warn('Mocker', 'rollback cleanup error: %s', cleanupErr)
      }
    }
    if (remaining.length) this.cleanupFns.unshift(...remaining)
  }

  /**
   * Register one or more `WorldBehavior`s on this `Mocker`.
   * If `mocker.start()` has already run, newly added behaviors start immediately;
   * if any throws, newly registered behaviors and their cleanups are rolled back.
   */
  use (...behaviorList: WorldBehavior[]): this {
    log.verbose('Mocker', 'use(%s)', behaviorList.length)

    const frame = {
      behaviors: new Map<WorldBehavior, number>(),
      cleanups: new Set<{ behavior: WorldBehavior; fn: WorldStop }>(),
    }
    for (const b of behaviorList) {
      frame.behaviors.set(b, (frame.behaviors.get(b) ?? 0) + 1)
    }
    this.#rollbackFrames.push(frame)
    this.worldBehaviorList.push(...behaviorList)
    try {
      if (this.#started) {
        for (const behavior of behaviorList) {
          if (!this.#started) break
          if (!this.worldBehaviorList.includes(behavior)) continue
          log.verbose('Mocker', 'use() starting behavior %s', behavior.name)
          const entry = { behavior, fn: behavior(this) }
          frame.cleanups.add(entry)
          this.cleanupFns.push(entry)
        }
      }
      // Propagate to the enclosing frame only after this batch succeeds so a failed
      // nested use() never leaves stale counts or cleanups in parent frames.
      const parent = this.#rollbackFrames.at(-2)
      if (parent) {
        for (const [b, count] of frame.behaviors) {
          parent.behaviors.set(b, (parent.behaviors.get(b) ?? 0) + count)
        }
        for (const entry of frame.cleanups) {
          parent.cleanups.add(entry)
        }
      }
    } catch (err) {
      this.#rollbackFrame(frame)
      throw err
    } finally {
      this.#rollbackFrames.pop()
    }
    return this
  }

  /**
   * Unregister one or more `WorldBehavior`s and run their active cleanup
   * callbacks without stopping unrelated behaviors on this `Mocker`.
   * Failed cleanup entries remain retryable on subsequent `unuse()`/`stop()` calls.
   */
  unuse (...behaviorList: WorldBehavior[]): this {
    if (!behaviorList.length) return this
    const toRemove = new Set(behaviorList)
    for (let i = this.worldBehaviorList.length - 1; i >= 0; i--) {
      if (toRemove.has(this.worldBehaviorList[i]!)) {
        this.worldBehaviorList.splice(i, 1)
      }
    }
    const entriesToRun: Array<{ behavior: WorldBehavior; fn: WorldStop }> = []
    for (let i = this.cleanupFns.length - 1; i >= 0; i--) {
      if (toRemove.has(this.cleanupFns[i]!.behavior)) {
        entriesToRun.unshift(this.cleanupFns[i]!)
        this.cleanupFns.splice(i, 1)
      }
    }
    const remaining: typeof this.cleanupFns = []
    const errors: unknown[] = []
    for (const entry of entriesToRun) {
      try {
        entry.fn()
      } catch (err) {
        remaining.push(entry)
        errors.push(err)
      }
    }
    if (remaining.length) this.cleanupFns.unshift(...remaining)
    if (errors.length === 1) throw errors[0]
    if (errors.length > 1) throw new AggregateError(errors, 'Mocker.unuse() cleanup errors')
    return this
  }

  /**
   * Start all registered `WorldBehavior`s (idempotent when already started).
   * If any behavior throws during startup, `#started` is reset and behaviors/cleanups
   * activated during this `start()` call are rolled back.
   */
  start () {
    log.verbose('Mocker', 'start()')
    if (this.#started) return
    this.#started = true

    const initialBehaviors = [...this.worldBehaviorList]
    const frame = {
      behaviors: new Map<WorldBehavior, number>(),
      cleanups: new Set<{ behavior: WorldBehavior; fn: WorldStop }>(),
    }
    this.#rollbackFrames.push(frame)
    const activeBehaviors = new Set(this.cleanupFns.map((e) => e.behavior))
    try {
      for (const behavior of initialBehaviors) {
        if (!this.#started) break
        if (!this.worldBehaviorList.includes(behavior) || activeBehaviors.has(behavior)) continue
        log.verbose('Mocker', 'start() enabling behavior %s', behavior.name)
        const entry = { behavior, fn: behavior(this) }
        frame.cleanups.add(entry)
        this.cleanupFns.push(entry)
      }
    } catch (err) {
      this.#started = false
      this.#rollbackFrame(frame)
      throw err
    } finally {
      this.#rollbackFrames.pop()
    }
  }

  /**
   * Stop all active `WorldBehavior`s by running their cleanup callbacks.
   * Failed cleanup entries remain retryable on a subsequent `stop()` call.
   */
  stop () {
    log.verbose('Mocker', 'stop()')
    this.#started = false

    const entries = this.cleanupFns.splice(0, this.cleanupFns.length)
    const remaining: typeof this.cleanupFns = []
    const errors: unknown[] = []
    for (const entry of entries) {
      try {
        entry.fn()
      } catch (err) {
        remaining.push(entry)
        errors.push(err)
      }
    }
    if (remaining.length) this.cleanupFns.unshift(...remaining)
    if (errors.length === 1) throw errors[0]
    if (errors.length > 1) throw new AggregateError(errors, 'Mocker.stop() cleanup errors')
  }

  randomContact (): undefined | ContactMock {
    log.verbose('Mocker', 'randomContact()')

    const contactIdList = [...this.cacheContactPayload.keys()]

    if (contactIdList.length <= 0) {
      return
    }

    const index = Math.floor(contactIdList.length * Math.random())
    const id = contactIdList[index]!

    const payload = this.cacheContactPayload.get(id)
    if (!payload) {
      throw new Error('no payload')
    }
    return this.ContactMock.load(id)
  }

  randomRoom (): undefined | RoomMock {
    log.verbose('Mocker', 'randomRoom()')

    const roomIdList = [...this.cacheRoomPayload.keys()]

    if (roomIdList.length <= 0) {
      return
    }

    const index = Math.floor(roomIdList.length * Math.random())
    const id = roomIdList[index]!

    const payload = this.cacheRoomPayload.get(id)
    if (!payload) {
      throw new Error('no payload')
    }
    return this.RoomMock.load(id)
  }

  randomConversation (): ContactMock | RoomMock {
    log.verbose('Mocker', 'randomConversation()')

    const contactIdList = [...this.cacheContactPayload.keys()]
    const roomIdList    = [...this.cacheRoomPayload.keys()]

    const total = contactIdList.length + roomIdList.length
    if (total <= 0) {
      throw new GError('no conversation found: 0 contact & 0 room!', { code: Code.FailedPrecondition })
    }

    const pickContact = contactIdList.length / total

    let conversation: undefined | ContactMock | RoomMock

    if (Math.random() < pickContact) {
      conversation = this.randomContact()
    } else {  // const pickRoom = roomIdList.length / total
      conversation = this.randomRoom()
    }

    if (!conversation) {
      throw new GError('no conversation', { code: Code.FailedPrecondition })
    }
    return conversation
  }

  /**
   *
   * Events
   *
   */
  scan (qrcode: string, status: PUPPET.types.ScanStatus = PUPPET.types.ScanStatus.Waiting) {
    log.verbose('Mocker', 'scan(%s, %s)', qrcode, status)
    this.puppet.dispatchEvent(new PUPPET.WechatyEvent('scan', {
      detail: { qrcode, status },
    }))
  }

  login (user: ContactMock) {
    log.verbose('Mocker', 'login(%s)', user)
    this.puppet.login(user.id)
  }

  /**
   *
   * Creators for MockContacts / MockRooms
   *
   */

  /**
   * create an contact by specifying the payload
   */
  createContact (payload?: Partial<PUPPET.payloads.Contact>): ContactMock {
    log.verbose('Mocker', 'createContact(%s)', payload ? JSON.stringify(payload) : '')

    const defaultPayload = generateContactPayload()
    const normalizedPayload: PUPPET.payloads.Contact = {
      ...defaultPayload,
      ...payload,
    }
    return this.ContactMock.create(normalizedPayload)
  }

  /**
   * create `num` contacts randomly
   */
  createContacts (num: number): ContactMock[] {
    log.verbose('Mocker', 'createContacts(%s)', num)

    const contactList = [] as ContactMock[]

    while (num--) {
      const contact = this.createContact()
      contactList.push(contact)
    }

    return contactList
  }

  /**
   * create a room by specifying the payload
   */
  createRoom (payload?: Partial<PUPPET.payloads.Room>): RoomMock {
    log.verbose('Mocker', 'createRoom(%s)', payload ? JSON.stringify(payload) : '')

    const defaultPayload = generateRoomPayload(...this.cacheContactPayload.keys())

    const normalizedPayload: PUPPET.payloads.Room = {
      ...defaultPayload,
      ...payload,
    }

    return this.RoomMock.create(normalizedPayload)
  }

  /**
   * create `num` rooms randomly
   */
  createRooms (num: number): RoomMock[] {
    log.verbose('Mocker', 'createRooms(%s)', num)
    const roomList = [] as RoomMock[]

    while (num--) {
      const room = this.createRoom()
      roomList.push(room)
    }

    return roomList
  }

  /**
   *
   * Setters & Getters for Payloads
   *
   */
  contactPayload (id: string, payload: PUPPET.payloads.Contact): void
  contactPayload (id: string): PUPPET.payloads.Contact

  contactPayload (id: string, payload?: PUPPET.payloads.Contact): void | PUPPET.payloads.Contact {
    log.silly('Mocker', 'contactPayload(%s%s)', id, payload ? ',' + JSON.stringify(payload) : '')

    if (payload) {
      this.cacheContactPayload.set(id, payload)
      return
    }

    payload = this.cacheContactPayload.get(id)
    if (!payload) {
      throw new GError('no payload found for id ' + id, { code: Code.NotFound })
    }
    return payload
  }

  roomPayload (id: string, payload: PUPPET.payloads.Room): void
  roomPayload (id: string): PUPPET.payloads.Room

  roomPayload (id: string, payload?: PUPPET.payloads.Room): void | PUPPET.payloads.Room {
    log.silly('Mocker', 'roomPayload(%s%s)', id, payload ? ',' + JSON.stringify(payload) : '')

    if (payload) {
      this.cacheRoomPayload.set(id, payload)
      return
    }

    payload = this.cacheRoomPayload.get(id)
    if (!payload) {
      throw new GError('no payload found for id ' + id, { code: Code.NotFound })
    }
    return payload
  }

  messagePayload (id: string, payload: PUPPET.payloads.Message): void
  messagePayload (id: string): PUPPET.payloads.Message

  messagePayload (id: string, payload?: PUPPET.payloads.Message): void | PUPPET.payloads.Message {
    log.silly('Mocker', 'messagePayload(%s%s)', id, payload ? ',' + JSON.stringify(payload) : '')

    if (payload) {
      this.cacheMessagePayload.set(id, payload)

      const msg = this.MessageMock.load(payload.id)

      msg.room()?.dispatchEvent(new PUPPET.WechatyEvent('message', { detail: msg }))
      msg.talker().dispatchEvent(new PUPPET.WechatyEvent('message', { detail: msg }))
      msg.listener()?.dispatchEvent(new PUPPET.WechatyEvent('message', { detail: msg }))

      return
    }

    payload = this.cacheMessagePayload.get(id)
    if (!payload) {
      throw new GError('no payload found for id ' + id, { code: Code.NotFound })
    }
    return payload
  }

  /**
   * Create a message payload targeting a contact or room, store it, invoke
   * `onBeforeEmit` before dispatching so attachment caches are populated,
   * and emit a `message` event on the attached puppet.
   */
  createAndEmitMessage (
    partial: Omit<PUPPET.payloads.MessageBase, 'id' | 'timestamp'> & { id?: string } & (
      { listenerId: string } | { roomId: string, mentionIdList?: string[] }
    ),
    onBeforeEmit?: (id: string) => void,
  ): string {
    const id = partial.id ?? crypto.randomUUID()
    const payload = {
      ...partial,
      id,
      timestamp: Date.now(),
    } as PUPPET.payloads.Message
    onBeforeEmit?.(id)
    this.MessageMock.create(payload)
    if (this._puppet) {
      this._puppet.dispatchEvent(new PUPPET.WechatyEvent('message', {
        detail: { messageId: id },
      }))
    }
    return id
  }

  /**
   * Simulate receiving or sending a room invitation and emit `room-invite`.
   */
  receiveRoomInvitation (
    room: RoomMock,
    inviter: ContactMock,
    receiverId?: string,
  ): PUPPET.payloads.RoomInvitation {
    const id = crypto.randomUUID()
    const payload: PUPPET.payloads.RoomInvitation = {
      avatar       : room.payload.avatar ?? '',
      id,
      invitation   : `${inviter.payload.name} invited you to join ${room.payload.topic}`,
      inviterId    : inviter.id,
      memberCount  : room.payload.memberIdList.length,
      memberIdList : [...room.payload.memberIdList],
      receiverId   : receiverId ?? (this._puppet?.isLoggedIn ? this._puppet.currentUserId : ''),
      timestamp    : Date.now(),
      topic        : room.payload.topic,
    }
    this.cacheRoomInvitationPayload.set(id, payload)
    this.cacheRoomInvitationRoomId.set(id, room.id)
    if (this._puppet) {
      this._puppet.dispatchEvent(new PUPPET.WechatyEvent('room-invite', {
        detail: { roomInvitationId: id },
      }))
    }
    if (payload.receiverId && this.cacheContactPayload.has(payload.receiverId)) {
      this.ContactMock.load(payload.receiverId).emit('room-invite', {
        accept: () => this.puppet.roomInvitationAccept(id),
        invitation: payload,
      })
    }
    return payload
  }

  /**
   * Simulate receiving or updating a friendship request and emit `friendship`.
   */
  receiveFriendship (
    contact: ContactMock,
    hello: string,
    type: PUPPET.types.Friendship = PUPPET.types.Friendship.Receive,
  ): PUPPET.payloads.Friendship {
    const id = crypto.randomUUID()
    const payload: PUPPET.payloads.Friendship = {
      contactId : contact.id,
      hello,
      id,
      ...(type === PUPPET.types.Friendship.Receive ? { ticket: id } : {}),
      timestamp : Date.now(),
      type,
    } as PUPPET.payloads.Friendship
    this.cacheFriendshipPayload.set(id, payload)
    if (this._puppet) {
      this._puppet.dispatchEvent(new PUPPET.WechatyEvent('friendship', {
        detail: { friendshipId: id },
      }))
    }
    return payload
  }

}

export { Mocker }
