/**
 * Translates puppet events into Wechaty events through the dependencies supplied
 * by `PuppetManager`. Provider setup, memory, and lifecycle supervision remain
 * owned by `PuppetManager` / `Wechaty`; this module registers generation-scoped event
 * listeners and forwards hydrated single-payload CustomEvents.
 */
import * as PUPPET from 'wechaty-puppet'
import {
  helpers,
  log,
  WechatyEvent,
} from 'wechaty-puppet'
import {
  Code,
  GError,
}                   from 'gerror'

import type {
  Friendship,
  ContactSelf,
  RoomInvitation,
  Contact,
  Message,
  Post,
  Room,
}                   from '../user-modules/mod.ts'
import type {
  WechatyEventDetailMap,
}                   from '../schemas/wechaty-events.ts'
import { timestampToDate } from '../pure-functions/timestamp-to-date.ts'

/**
 * Entity operations and bot callbacks the event bridge needs from its owner.
 */
interface PuppetEventBridgeDependencies {
  contactFind: (id: string) => Promise<undefined | Contact>
  contactReady: (id: string) => Promise<void>
  logoutContact: (id: string) => undefined | ContactSelf
  contactSelfFind: (id: string) => Promise<undefined | ContactSelf>
  friendshipLoad: (id: string) => Friendship
  messageFind: (id: string) => Promise<undefined | Message>
  postFind: (id: string) => Promise<undefined | Post>
  roomFind: (id: string) => Promise<undefined | Room>
  roomInvitationLoad: (id: string) => RoomInvitation
  roomReady: (id: string) => Promise<void>
  setReady?: (state: 'active' | 'inactive') => void
  dispatchEvent: (event: Event) => boolean
  emitError: (error: GError) => void
}

/**
 * Helper to dispatch a single-payload WechatyEvent on the bot.
 */
function dispatchBridgeEvent<E extends keyof WechatyEventDetailMap> (
  dependencies: PuppetEventBridgeDependencies,
  eventName: E,
  detail: WechatyEventDetailMap[E],
): void {
  dependencies.dispatchEvent(new WechatyEvent(eventName, { detail }))
}

/**
 * Registers the puppet-to-Wechaty event handlers.
 *
 * Adds listeners for keys in `PUPPET_EVENT_DICT`; `reset` remains intentionally
 * unhandled, and unknown runtime keys throw to preserve startup failure behavior.
 * The bot supplies its generation signal so retirement removes only this
 * bridge, including partial registrations on startup failure. A lookup can
 * outlive its listener, so discard late results before publishing them.
 *
 * @param puppet - Provider whose events are translated.
 * @param dependencies - Entity lookups, bot emission, readiness, and error callbacks.
 * @param signal - Lifetime of this bridge. Standalone callers may use the puppet lifetime.
 * @throws If listener registration fails or the dictionary contains an unknown event.
 */
function registerPuppetEventBridge (
  puppet: PUPPET.Puppet,
  dependencies: PuppetEventBridgeDependencies,
  signal?: AbortSignal,
): void {
  // Each Puppet has one current session. A later login or matching logout
  // supersedes a pending lookup, including a new session for the same ID.
  let pendingLogin: { contactId: string } | undefined
  const reportError = (error: unknown) => {
    if (!signal?.aborted) {
      dependencies.emitError(GError.from(error))
    }
  }

  const eventNameList: PUPPET.types.PuppetEventName[] = Object.keys(PUPPET.types.PUPPET_EVENT_DICT) as PUPPET.types.PuppetEventName[]
  for (const eventName of eventNameList) {
    log.verbose('PuppetEventBridge',
      'registerPuppetEventBridge() puppet.addEventListener(%s) registering...',
      eventName,
    )

    const addListener = (handler: (payload: any) => void | Promise<void>) => {
      puppet.addEventListener(eventName, ((event: Event) => {
        const payload = (event as any).detail !== undefined ? (event as any).detail : event
        void handler(payload)
      }) as EventListener, { signal })
    }

    switch (eventName) {
      case 'dong':
        addListener((payload: PUPPET.payloads.EventDong) => {
          dispatchBridgeEvent(dependencies, 'dong', payload.data)
        })
        break

      case 'error':
        addListener((payload: PUPPET.payloads.EventError) => {
          // Terminal puppet failures escalate through ScopeLet child supervision
          // and are emitted once by Wechaty.#onLifecycleStateChange.
          if (puppet.isFailed) {
            return
          }
          /**
           * Huan(202112):
           *  1. remove `payload.data` after it has been sunset (after Dec 31, 2022)
           *  2. throw error if `payload.gerror` is not exists (for enforce puppet strict follow the error event schema)
           */
          const raw = payload.gerror || (payload as any).data || payload
          const gerror = helpers.parseGErrorPayload(raw)
          dependencies.emitError(gerror)
        })
        break

      case 'heartbeat':
        addListener((payload: PUPPET.payloads.EventHeartbeat) => {
          /**
           * Use `watchdog` event from Puppet to `heartbeat` Wechaty.
           */
          // TODO: use a throttle queue to prevent beat too fast.
          dispatchBridgeEvent(dependencies, 'heartbeat', payload.data)
        })
        break

      case 'friendship':
        addListener(async (payload: PUPPET.payloads.EventFriendship) => {
          const friendship = dependencies.friendshipLoad(payload.friendshipId)
          try {
            await friendship.ready()
            if (signal?.aborted) {
              return
            }
            dispatchBridgeEvent(dependencies, 'friendship', friendship)
            friendship.contact().emit('friendship', friendship)
          } catch (e) {
            reportError(e)
          }
        })
        break

      case 'login':
        addListener(async (payload: PUPPET.payloads.EventLogin) => {
          const login = { contactId: payload.contactId }
          pendingLogin = login
          try {
            const contact = await dependencies.contactSelfFind(payload.contactId)
            if (signal?.aborted || pendingLogin !== login) {
              return
            }
            if (!contact) {
              throw new GError('no contact found for id: ' + payload.contactId, { code: Code.NotFound })
            }
            dispatchBridgeEvent(dependencies, 'login', contact)
          } catch (e) {
            if (pendingLogin === login) {
              reportError(e)
            }
          } finally {
            if (pendingLogin === login) {
              pendingLogin = undefined
            }
          }
        })
        break

      case 'logout':
        addListener((payload: PUPPET.payloads.EventLogout) => {
          try {
            if (pendingLogin?.contactId === payload.contactId) {
              pendingLogin = undefined
            }
            dependencies.setReady?.('inactive')
            // Puppet clears currentUserId as soon as dispatch returns. An async
            // ContactSelf.find would recheck login after the session is gone.
            const contact = dependencies.logoutContact(payload.contactId)
            if (contact) {
              dispatchBridgeEvent(dependencies, 'logout', { contact, data: payload.data, reason: payload.data })
            } else {
              log.verbose('PuppetEventBridge',
                'registerPuppetEventBridge() logout event contact self not found for id: %s',
                payload.contactId,
              )
            }
          } catch (e) {
            reportError(e)
          }
        })
        break

      case 'message':
        addListener(async (payload: PUPPET.payloads.EventMessage) => {
          try {
            const msg = await dependencies.messageFind(payload.messageId)
            if (signal?.aborted) {
              return
            }
            if (!msg) {
              dependencies.emitError(new GError('message not found for id: ' + payload.messageId, { code: Code.NotFound }))
              return
            }

            dispatchBridgeEvent(dependencies, 'message', msg)

            const room     = msg.room()
            const listener = msg.listener()

            if (room) {
              room.emit('message', msg)
            } else if (listener) {
              listener.emit('message', msg)
            } else {
              dependencies.emitError(new GError('message without room and listener', { code: Code.Internal }))
            }
          } catch (e) {
            reportError(e)
          }
        })
        break

      case 'post':
        addListener(async (payload: PUPPET.payloads.EventPost) => {
          try {
            const post = await dependencies.postFind(payload.postId)
            if (signal?.aborted) {
              return
            }
            if (!post) {
              dependencies.emitError(new GError('post not found for id: ' + payload.postId, { code: Code.NotFound }))
              return
            }

            dispatchBridgeEvent(dependencies, 'post', post)
          } catch (e) {
            reportError(e)
          }
        })
        break

      case 'ready':
        addListener(() => {
          log.silly('PuppetEventBridge', 'registerPuppetEventBridge() puppet ready')

          dispatchBridgeEvent(dependencies, 'ready', null)
          dependencies.setReady?.('active')
        })
        break

      case 'room-invite':
        addListener(async (payload: PUPPET.payloads.EventRoomInvite) => {
          const roomInvitation = dependencies.roomInvitationLoad(payload.roomInvitationId)
          dispatchBridgeEvent(dependencies, 'room-invite', roomInvitation)
        })
        break

      case 'room-join':
        addListener(async (payload: PUPPET.payloads.EventRoomJoin) => {
          try {
            const room = await dependencies.roomFind(payload.roomId)
            if (!room) {
              throw new GError('no room found for id: ' + payload.roomId, { code: Code.NotFound })
            }
            await room.sync()

            const validInviteeIdList = payload.inviteeIdList.filter((m: string) => m)
            const inviteeListAll = await Promise.all(
              validInviteeIdList.map(id => dependencies.contactFind(id)),
            )
            const inviteeList = inviteeListAll.filter(c => !!c) as Contact[]

            const inviter = await dependencies.contactFind(payload.inviterId)
            if (signal?.aborted) {
              return
            }
            if (!inviter) {
              throw new GError('no inviter found for id: ' + payload.inviterId, { code: Code.NotFound })
            }

            const date = timestampToDate(payload.timestamp)

            dispatchBridgeEvent(dependencies, 'room-join', { room, inviteeList, inviter, date })
            room.emit('join', inviteeList, inviter, date)
          } catch (e) {
            reportError(e)
          }
        })
        break

      case 'room-leave':
        addListener(async (payload: PUPPET.payloads.EventRoomLeave) => {
          try {
            const room = await dependencies.roomFind(payload.roomId)
            if (!room) {
              throw new GError('no room found for id: ' + payload.roomId, { code: Code.NotFound })
            }

            /**
             * See: https://github.com/wechaty/wechaty/pull/1833
             */
            await room.sync()

            const leaverListAll = await Promise.all(
              payload.removeeIdList.map((id: string) => dependencies.contactFind(id)),
            )
            const leaverList = leaverListAll.filter(c => !!c) as Contact[]

            const remover = await dependencies.contactFind(payload.removerId)
            if (signal?.aborted) {
              return
            }
            if (!remover) {
              throw new GError('no remover found for id: ' + payload.removerId, { code: Code.NotFound })
            }
            const date = timestampToDate(payload.timestamp)

            dispatchBridgeEvent(dependencies, 'room-leave', { room, leaverList, remover, date })
            room.emit('leave', leaverList, remover, date)

            // issue #254
            if (payload.removeeIdList.includes(puppet.currentUserId)) {
              await puppet.roomPayloadDirty(payload.roomId)
              await puppet.roomMemberPayloadDirty(payload.roomId)
            }
          } catch (e) {
            reportError(e)
          }
        })
        break

      case 'room-topic':
        addListener(async (payload: PUPPET.payloads.EventRoomTopic) => {
          try {
            const room = await dependencies.roomFind(payload.roomId)
            if (!room) {
              throw new GError('no room found for id: ' + payload.roomId, { code: Code.NotFound })
            }
            await room.sync()

            const changer = await dependencies.contactFind(payload.changerId)
            if (signal?.aborted) {
              return
            }
            if (!changer) {
              throw new GError('no changer found for id: ' + payload.changerId, { code: Code.NotFound })
            }
            const date = timestampToDate(payload.timestamp)

            dispatchBridgeEvent(dependencies, 'room-topic', { room, newTopic: payload.newTopic, oldTopic: payload.oldTopic, changer, date })
            room.emit('topic', payload.newTopic, payload.oldTopic, changer, date)
          } catch (e) {
            reportError(e)
          }
        })
        break

      case 'scan':
        addListener(async (payload: PUPPET.payloads.EventScan) => {
          dependencies.setReady?.('inactive')
          const scanDetail = { qrcode: payload.qrcode || '', status: payload.status, data: payload.data }
          dispatchBridgeEvent(dependencies, 'scan', scanDetail)
        })
        break

      case 'reset':
        // Do not propagate `reset` event from puppet
        break

      case 'dirty':
        /**
         * https://github.com/wechaty/wechaty-puppet-service/issues/43
         */
        addListener(async ({ payloadType, payloadId }: PUPPET.payloads.EventDirty) => {
          try {
            switch (payloadType) {
              case PUPPET.types.Dirty.Contact:
                await dependencies.contactReady(payloadId)
                break

              /**
               * Room members are cached per room, so a `RoomMember` dirty event
               * carries a room id: refreshing the room reloads its members.
               * Treating it as a contact id made every membership change fail
               * a contact lookup.
               */
              case PUPPET.types.Dirty.Room:
              case PUPPET.types.Dirty.RoomMember:
                await dependencies.roomReady(payloadId)
                break

              /**
               * Nothing to refresh: these entities are not cached as live
               * objects in Wechaty, so they are re-read on next access.
               */
              case PUPPET.types.Dirty.Friendship:
              case PUPPET.types.Dirty.Message:
              case PUPPET.types.Dirty.Post:
                break

              case PUPPET.types.Dirty.Unspecified:
                throw new GError('unspecified dirty payload type', { code: Code.InvalidArgument })

              default: {
                // Compile-time: every DirtyType is handled above. Runtime: a
                // newer puppet (or the wire) can still send an unknown number.
                const unknownType: never = payloadType
                throw new GError('unknown dirty payload type: ' + String(unknownType), { code: Code.InvalidArgument })
              }
            }
          } catch (e) {
            reportError(e)
          }
        })
        break

      default: {
        const unsupportedEvent: never = eventName
        throw new GError('eventName ' + unsupportedEvent + ' unsupported!', { code: Code.Internal })
      }
    }
  }

  log.verbose('PuppetEventBridge', 'registerPuppetEventBridge() ... done')
}

export type {
  PuppetEventBridgeDependencies,
}
export {
  registerPuppetEventBridge,
}
