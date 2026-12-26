/**
 * `TCKMockWorld` and `createTCKMockWorld`: TCK-specific simulation world
 * built on top of `wechaty-puppet-mock`'s generalized `createMockWorld`.
 *
 * Why this module exists:
 * Keeps all TCK-specific personas (`Anna`, `Dave`, `Iris`, `Ryan`, `Sara`)
 * and protocol behaviors (`tck:ding` -> `tck:dong`, `tck:inbound-dm`,
 * `room-invite` auto-accept) inside `wechaty-tck` so `wechaty-puppet-mock`
 * remains domain-agnostic.
 */

import { types } from 'wechaty'
import { type PuppetMock, mock } from 'wechaty-puppet-mock'

/**
 * TCK-preset simulation world with the 5 canonical behavioral roles (`A, D, I, R, S`).
 */
export interface TCKMockWorld extends mock.MockWorld {
  accepter: mock.ContactMock
  decliner: mock.ContactMock
  initiator: mock.ContactMock
  initiatorRoom: mock.RoomMock
  responder: mock.ContactMock
  stranger: mock.ContactMock
}

/**
 * Bind the squad to the newly created room for this action. A sender's
 * local echo cannot trigger replies unless the simulated room received it.
 */
export function listenForSquadPing (world: TCKMockWorld, roomId: string, signal: AbortSignal): void {
  const room = world.mocker.RoomMock.load(roomId)
  room.addEventListener('message', ({ detail: msg }) => {
    if (msg.talker().id !== world.botUser.id || msg.text() !== 'tck:squad-ping') return
    for (const peer of [world.responder, world.accepter]) {
      if (room.payload.memberIdList.includes(peer.id)) peer.say('tck:squad-pong').to(room)
    }
  }, { signal })
}

/**
 * Attaches a `TCKMockWorld` with the 5 canonical TCK roles (`Anna`, `Dave`,
 * `Iris`, `Ryan`, `Sara`) and reactive TCK Peer Responder behaviors on top of
 * `mock.createMockWorld(puppet, options)`.
 *
 * @param puppet - Backing `PuppetMock` instance.
 * @param options - Optional `MockWorldOptions`.
 */
export async function createTCKMockWorld (
  puppet: PuppetMock,
  options: mock.MockWorldOptions = {},
): Promise<TCKMockWorld> {
  const { behaviors, ...restOptions } = options
  const base = await mock.createMockWorld(puppet, {
    ...restOptions,
    botUser: options.botUser ?? { id: 'bot-user', name: 'Bot User' },
  })

  try {
    const accepter = base.ensureContact({
      handle: 'anna_wx',
      id: 'anna',
      name: 'Anna',
      phone: ['+15550101'],
    })
    const decliner = base.ensureContact({
      friend: false,
      handle: 'dave_wx',
      id: 'dave',
      name: 'Dave',
      phone: ['+15550102'],
    })
    const initiator = base.ensureContact({
      handle: 'iris_wx',
      id: 'iris',
      name: 'Iris',
      phone: ['+15550103'],
    })
    const responder = base.ensureContact({
      handle: 'ryan_wx',
      id: 'ryan',
      name: 'Ryan',
      phone: ['+15550104'],
    })
    const stranger = base.ensureContact({
      friend: false,
      handle: 'sara_wx',
      id: 'sara',
      name: 'Sara',
      phone: ['+15550199'],
    })
    const initiatorRoom = base.ensureRoom({
      adminIdList: [initiator.id],
      id: 'iris-squad@chatroom',
      memberIdList: [initiator.id],
      ownerId: initiator.id,
      topic: 'Iris Squad',
    })

    const tckBehavior: mock.WorldBehavior = () => {
      const onResponderMessage = (msg: Parameters<Parameters<mock.ContactMock['on']>[1]>[0]) => {
        if (msg.talker().id !== base.botUser.id) return
        if (msg.text() === 'tck:ding') {
          responder.say('tck:dong').to(msg.room() ?? base.botUser)
        }
      }
      const onAccepterRoomInvite = async (detail: { accept: () => Promise<void> }) => {
        await detail.accept()
      }
      const onInitiatorMessage = (msg: Parameters<Parameters<mock.ContactMock['on']>[1]>[0]) => {
        if (msg.talker().id !== base.botUser.id) return
        if (msg.text() === 'tck:inbound-dm') {
          initiator.say('tck:inbound-dm').to(base.botUser)
        }
      }

      const ac = new AbortController()
      stranger.addEventListener('friend-request', ({ detail }) => {
        if (detail.senderId === base.botUser.id && detail.receiverId === stranger.id && detail.hello === 'tck:add-friend') {
          base.mocker.receiveFriendship(stranger, detail.hello, types.Friendship.Confirm)
        }
      }, { signal: ac.signal })
      responder.on('message', onResponderMessage)
      accepter.on('room-invite', onAccepterRoomInvite)
      initiator.on('message', onInitiatorMessage)

      return () => {
        ac.abort()
        responder.off('message', onResponderMessage)
        accepter.off('room-invite', onAccepterRoomInvite)
        initiator.off('message', onInitiatorMessage)
      }
    }

    base.use(tckBehavior, ...(behaviors ?? []))

    const world: TCKMockWorld = {
      ...base,
      accepter,
      decliner,
      initiator,
      initiatorRoom,
      responder,
      stranger,
      use (...behaviors: mock.WorldBehavior[]) {
        base.use(...behaviors)
        return world
      },
    }
    return world
  } catch (err) {
    await base[Symbol.asyncDispose]()
    throw err
  }
}
