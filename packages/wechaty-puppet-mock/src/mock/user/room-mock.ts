/**
 * `RoomMock`: a mocked room whose `say()` sends messages through its `Mocker`.
 * `mockerifyRoomMock()` binds the class to one Mocker.
 */
import { Code, GError } from 'gerror'
import * as PUPPET from 'wechaty-puppet'

import type { Mocker } from '../mocker.ts'
import { log } from '../../config.ts'

import type { ContactMock } from './contact-mock.ts'

import { RoomEventEmitter } from '../events/room-events.ts'

interface By {
  by: (contact?: ContactMock) => void
}

const POOL = Symbol('pool')

class RoomMock extends RoomEventEmitter {

  static get mocker (): Mocker { throw new Error('This class can not be used directory. See: https://github.com/wechaty/wechaty/issues/2027') }
  get mocker       (): Mocker { throw new Error('This class can not be used directory. See: https://github.com/wechaty/wechaty/issues/2027') }

  protected static [POOL]: undefined | Map<string, RoomMock>

  protected static get pool () {
    if (!this[POOL]) {
      log.verbose('MockRoom', 'get pool() init pool')
      this[POOL] = new Map<string, RoomMock>()
    }

    if (this === RoomMock) {
      throw new Error(
        'The global MockRoom class can not be used directly!'
        + 'See: https://github.com/wechaty/wechaty/issues/1217',
      )
    }

    return this[POOL]!
  }

  /**
   * @ignore
   * About the Generic: https://stackoverflow.com/q/43003970/1123955
   * @static
   * @param {string} id
   * @returns {Room}
   */
  static load<T extends typeof RoomMock> (
    this : T,
    id   : string,
  ): T['prototype'] {
    const existingRoom = this.pool.get(id)
    if (!existingRoom) {
      throw new GError(`MockRoom.load(): ${id} not exist.`, { code: Code.NotFound })
    }
    return existingRoom
  }

  static create<T extends typeof RoomMock> (
    payload: PUPPET.payloads.Room,
  ): T['prototype'] {
    log.verbose('MockRoom', 'static create(%s)', JSON.stringify(payload))

    if (this.pool.get(payload.id)) {
      throw new GError('MockRoom id ' + payload.id + ' has already created before. Use `load(' + payload.id + ')` to get it back.', { code: Code.AlreadyExists })
    }

    // when we call `load()`, `this` should already be extend-ed a child class.
    // so we force `this as any` at here to make the call.
    const newRoom = new (this as any)(payload) as RoomMock
    this.pool.set(newRoom.id, newRoom)

    return newRoom
  }

  get id () { return this.payload.id }

  payload: PUPPET.payloads.Room

  constructor (
    payload: PUPPET.payloads.Room,
  ) {
    super()
    this.payload = payload
    log.silly('MockRoom', 'constructor(%s)', JSON.stringify(payload))
    this.mocker.roomPayload(payload.id, payload)
  }

  topic (text: string): By {
    log.verbose('MockRoom', 'topic(%s)', text)

    const that = this
    return { by }

    function by (contact?: ContactMock) {
      log.verbose('MockRoom', 'topic(%s).by(%s)', text, contact?.id || '')

      if (!contact) {
        contact = that.mocker.randomContact()
        if (!contact) {
          throw new Error('no contact found by mocker')
        }
      }

      const payload: PUPPET.payloads.EventRoomTopic = {
        changerId : contact.id,
        newTopic  : text,
        oldTopic  : that.payload.topic,
        roomId    : that.payload.id,
        timestamp : Date.now(),
      }
      that.mocker.puppet.dispatchEvent(new PUPPET.WechatyEvent('room-topic', {
        detail: payload,
      }))
      that.payload.topic = text
    }
  }

  add (...inviteeList: ContactMock[]): By {
    log.verbose('MockRoom', 'add(%s)', inviteeList.map(i => i.id).join(','))

    const that = this
    return { by }

    function by (inviter?: ContactMock) {
      log.verbose('MockRoom', 'add(%s).by(%s)', inviteeList.map(i => i.id).join(','), inviter?.id || '')

      if (!inviter) {
        inviter = that.mocker.randomContact()
        if (!inviter) {
          throw new Error('no contact found by mocker')
        }
      }

      that.payload.memberIdList.push(...inviteeList.map(i => i.id))
      const payload: PUPPET.payloads.EventRoomJoin = {
        inviteeIdList : inviteeList.map(i => i.id),
        inviterId     : inviter.id,
        roomId        : that.id,
        timestamp     : Date.now(),
      }

      that.mocker.puppet.dispatchEvent(new PUPPET.WechatyEvent('room-join', {
        detail: payload,
      }))
    }
  }

  remove (...removeeList: ContactMock[]): By {
    log.verbose('MockRoom', 'remove(%s)', removeeList.map(i => i.id).join(','))

    const that = this
    return { by }

    function by (remover?: ContactMock) {
      log.verbose('MockRoom', 'remove(%s).by(%s)', removeeList.map(i => i.id).join(','), remover?.id || '')

      if (!remover) {
        remover = that.mocker.randomContact()
        if (!remover) {
          throw new Error('no contact found by mocker')
        }
      }

      for (const removee of removeeList) {
        const index = that.payload.memberIdList.indexOf(removee.id)
        if (index > -1) {
          that.payload.memberIdList.splice(index, 1)
        }
      }

      const payload: PUPPET.payloads.EventRoomLeave = {
        removeeIdList : removeeList.map(r => r.id),
        removerId     : remover.id,
        roomId        : that.id,
        timestamp     : Date.now(),
      }

      that.mocker.puppet.dispatchEvent(new PUPPET.WechatyEvent('room-leave', {
        detail: payload,
      }))
    }

  }

}

function mockerifyRoomMock (mocker: Mocker): typeof RoomMock {

  class MockerifiedRoomMock extends RoomMock {

    static override get mocker  () { return mocker }
    override get mocker        () { return mocker }

  }

  return MockerifiedRoomMock

}

export {
  RoomMock,
  mockerifyRoomMock,
}
