/**
 * Direct unit tests for `wechaty-puppet/tck` (`runPuppetTCK`) using a minimal
 * in-memory `PuppetImpl` test double so `wechaty-puppet` verifies its own TCK
 * harness independently on both Node.js and Deno.
 */

import { Code, GError } from 'gerror'
import { FileBox } from 'file-box'

import { PuppetTest } from '../../tests/fixtures/puppet-test/puppet-test.ts'
import * as PUPPET from '../mods/mod.ts'
import { runPuppetTCK } from './mod.ts'

/**
 * Minimal in-memory `PuppetTest` double backing `wechaty-puppet/tck` unit tests
 * across contacts, rooms, messaging, recall, and dirty payload invalidation.
 */
class InMemoryTCKPuppet extends PuppetTest {

  readonly #contacts = new Map<string, PUPPET.payloads.Contact>()
  readonly #rooms = new Map<string, PUPPET.payloads.Room>()
  readonly #roomMembers = new Map<string, Set<string>>()
  readonly #messages = new Map<string, PUPPET.payloads.Message>()
  readonly #files = new Map<string, FileBox>()
  #msgSeq = 0

  override async onStart (_signal?: AbortSignal): Promise<void> {}
  override async onStop (): Promise<void> {}

  /**
   * Populates deterministic self, friend, and room fixtures and transitions the
   * puppet into the logged-in + ready state.
   */
  seed (): void {
    this.#contacts.set('bot-1', {
      avatar: '',
      friend: true,
      gender: PUPPET.types.ContactGender.Unknown,
      id: 'bot-1',
      name: 'TCK Bot',
      phone: [],
      type: PUPPET.types.Contact.Individual,
    })
    this.#contacts.set('friend-1', {
      alias: '',
      avatar: '',
      friend: true,
      gender: PUPPET.types.ContactGender.Unknown,
      id: 'friend-1',
      name: 'TCK Friend',
      phone: [],
      type: PUPPET.types.Contact.Individual,
    })
    this.#rooms.set('room-1', {
      adminIdList: [],
      avatar: '',
      id: 'room-1',
      memberIdList: ['bot-1'],
      ownerId: 'bot-1',
      topic: 'TCK Room',
    })
    this.#roomMembers.set('room-1', new Set(['bot-1']))
    this.login('bot-1')
    this.dispatchEvent(new PUPPET.WechatyEvent('ready', { detail: { data: 'ready' } }))
  }

  override async logout (): Promise<void> {
    await super.logout('tck')
  }

  override async contactSelfName (_name: string): Promise<void> {
    if (!this.isLoggedIn) throw new GError('not logged in', { code: Code.FailedPrecondition })
  }

  override async contactList (): Promise<string[]> {
    return this.isLoggedIn ? [...this.#contacts.keys()] : []
  }

  override async contactRawPayload (id: string): Promise<PUPPET.payloads.Contact> {
    const payload = this.#contacts.get(id)
    if (!payload) throw new GError(`missing contact ${id}`, { code: Code.NotFound })
    return payload
  }

  override async contactRawPayloadParser (raw: PUPPET.payloads.Contact): Promise<PUPPET.payloads.Contact> {
    return raw
  }

  /** Reads or updates a contact's alias and emits a `dirty` event on write. */
  override contactAlias (contactId: string): Promise<string>
  override contactAlias (contactId: string, alias: string | null): Promise<void>
  override async contactAlias (contactId: string, alias?: string | null): Promise<string | void> {
    const c = await this.contactRawPayload(contactId)
    if (alias === undefined) return c.alias ?? ''
    c.alias = alias ?? ''
    this.dirtyPayload(PUPPET.types.Payload.Contact, contactId)
  }

  override async roomList (): Promise<string[]> {
    return this.isLoggedIn ? [...this.#rooms.keys()] : []
  }

  override async roomRawPayload (id: string): Promise<PUPPET.payloads.Room> {
    const payload = this.#rooms.get(id)
    if (!payload) throw new GError(`missing room ${id}`, { code: Code.NotFound })
    return payload
  }

  override async roomRawPayloadParser (raw: PUPPET.payloads.Room): Promise<PUPPET.payloads.Room> {
    return raw
  }

  override async roomMemberList (roomId: string): Promise<string[]> {
    return [...(this.#roomMembers.get(roomId) ?? [])]
  }

  override async roomAdd (roomId: string, contactId: string): Promise<void> {
    this.#roomMembers.get(roomId)?.add(contactId)
  }

  override async roomDel (roomId: string, contactId: string): Promise<void> {
    this.#roomMembers.get(roomId)?.delete(contactId)
  }

  override async roomInvitationRawPayload (id: string): Promise<PUPPET.payloads.RoomInvitation> {
    throw new GError(`missing invitation ${id}`, { code: Code.NotFound })
  }

  override async roomInvitationRawPayloadParser (raw: PUPPET.payloads.RoomInvitation): Promise<PUPPET.payloads.RoomInvitation> {
    return raw
  }

  override async friendshipRawPayload (id: string): Promise<PUPPET.payloads.Friendship> {
    throw new GError(`missing friendship ${id}`, { code: Code.NotFound })
  }

  override async friendshipRawPayloadParser (raw: PUPPET.payloads.Friendship): Promise<PUPPET.payloads.Friendship> {
    return raw
  }

  override async messageRawPayload (id: string): Promise<PUPPET.payloads.Message> {
    const payload = this.#messages.get(id)
    if (!payload) throw new GError(`missing message ${id}`, { code: Code.NotFound })
    return payload
  }

  override async messageRawPayloadParser (raw: PUPPET.payloads.Message): Promise<PUPPET.payloads.Message> {
    return raw
  }

  /** Stores a sent text message and returns its generated ID; requires login. */
  override async messageSendText (conversationId: string, text: string): Promise<string> {
    if (!this.isLoggedIn) throw new GError('not logged in', { code: Code.FailedPrecondition })
    const id = `msg-${++this.#msgSeq}`
    this.#messages.set(id, {
      id,
      listenerId: conversationId,
      talkerId: this.currentUserId,
      text,
      timestamp: Date.now(),
      type: PUPPET.types.Message.Text,
    })
    return id
  }

  /** Stores a sent attachment message and its `FileBox`; requires login. */
  override async messageSendFile (conversationId: string, file: FileBox): Promise<string> {
    if (!this.isLoggedIn) throw new GError('not logged in', { code: Code.FailedPrecondition })
    const id = `msg-${++this.#msgSeq}`
    this.#files.set(id, file)
    this.#messages.set(id, {
      id,
      listenerId: conversationId,
      talkerId: this.currentUserId,
      timestamp: Date.now(),
      type: PUPPET.types.Message.Attachment,
    })
    return id
  }

  override async messageFile (messageId: string): Promise<FileBox> {
    const f = this.#files.get(messageId)
    if (!f) throw new GError(`missing file ${messageId}`, { code: Code.NotFound })
    return f
  }

  /** Duplicates the referenced message text into `conversationId`. */
  override async messageForward (conversationId: string, messageId: string): Promise<string> {
    const src = await this.messageRawPayload(messageId)
    return this.messageSendText(conversationId, src.text ?? '')
  }

  /** Records a `Recalled` notice referencing `messageId` and emits `message`. */
  override async messageRecall (messageId: string): Promise<boolean> {
    const recallId = `msg-${++this.#msgSeq}`
    this.#messages.set(recallId, {
      id: recallId,
      listenerId: 'friend-1',
      talkerId: this.currentUserId,
      text: messageId,
      timestamp: Date.now(),
      type: PUPPET.types.Message.Recalled,
    })
    this.dispatchEvent(new PUPPET.WechatyEvent('message', { detail: { messageId: recallId } }))
    return true
  }

  override async postPublish (): Promise<string> {
    if (!this.isLoggedIn) throw new GError('not logged in', { code: Code.FailedPrecondition })
    return 'post-1'
  }

  /** Validates pagination arguments (`pageSize > 0`, numeric `pageToken`) and returns an empty page. */
  override async postSearch (
    _filter: PUPPET.filters.Post,
    pagination?: PUPPET.filters.PaginationRequest,
  ): Promise<PUPPET.filters.PaginationResponse<string[]>> {
    if (pagination?.pageSize !== undefined && pagination.pageSize <= 0) {
      throw new GError('invalid pageSize', { code: Code.InvalidArgument })
    }
    if (pagination?.pageToken !== undefined && !/^\d+$/.test(pagination.pageToken)) {
      throw new GError('invalid pageToken', { code: Code.InvalidArgument })
    }
    return { response: [] }
  }

  override async tap (): Promise<void | boolean> {
    if (!this.isLoggedIn) throw new GError('not logged in', { code: Code.FailedPrecondition })
    return true
  }

  /** Rejects lookups for unknown post IDs so TCK error-boundary checks pass. */
  override async tapSearch (): Promise<PUPPET.filters.PaginationResponse<Record<PUPPET.types.Tap, { contactId: string[]; timestamp: number[] }>>> {
    throw new GError('missing post', { code: Code.NotFound })
  }

}

runPuppetTCK({
  createPuppet: (options) => new InMemoryTCKPuppet(options),
  name: 'InMemoryTCKPuppet (minimal)',
})

runPuppetTCK({
  authenticated: {
    prepare: async (puppet) => {
      (puppet as InMemoryTCKPuppet).seed()
    },
  },
  createHangingPuppet: async (options) => {
    let resolveEntered!: () => void
    const entered = new Promise<void>((resolve) => {
      resolveEntered = resolve
    })
    /** Test double whose `onStart()` stays pending until `signal` aborts. */
    class HangingStubPuppet extends InMemoryTCKPuppet {

      /** Signals entry and awaits `signal` abort so `C-DEADLOCK-01` can verify `stop()` unblocks it. */
      override async onStart (signal?: AbortSignal): Promise<void> {
        resolveEntered()
        await new Promise<void>((resolve) => {
          if (signal?.aborted) {
            resolve()
            return
          }
          signal?.addEventListener('abort', () => resolve(), { once: true })
        })
      }

    }
    return {
      entered,
      puppet: new HangingStubPuppet(options),
    }
  },
  createPuppet: (options) => new InMemoryTCKPuppet(options),
  name: 'InMemoryTCKPuppet (authenticated)',
})
