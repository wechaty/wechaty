/**
 * Unit tests for `puppet-abstract.ts`.
 */
import assert from 'node:assert/strict'
import { mock, test } from 'node:test'

import {
  MemoryCard,
}                 from '../config.ts'

import {
  ContactGender,
  type ContactPayload,
  ContactType,
}                                 from '../schemas/contact.ts'
import {
  type MessagePayload,
  type MessageQueryFilter,
  MessageType,
}                                 from '../schemas/message.ts'
import type {
  RoomPayload,
}                                 from '../schemas/room.ts'

import * as PUPPET from '../mods/mod.ts'
import { Code, GError } from 'gerror'

/**
 * The Fixture
 */
import {
  PuppetTest,
}               from '../../tests/fixtures/puppet-test/puppet-test.ts'

test('contactQueryFilterFunction()', async t => {

  const TEXT_REGEX = 'query by regex'
  const TEXT_TEXT  = 'query by text'

  const PAYLOAD_LIST: ContactPayload[] = [
    {
      alias  : TEXT_TEXT,
      avatar : 'mock',
      gender : ContactGender.Unknown,
      id     : 'id1',
      name   : TEXT_REGEX,
      phone  : [],
      type   : ContactType.Individual,
    },
    {
      alias  : TEXT_REGEX,
      avatar : 'mock',
      gender : ContactGender.Unknown,
      id     : 'id2',
      name   : TEXT_TEXT,
      phone  : [],
      type   : ContactType.Individual,
    },
    {
      alias  : TEXT_TEXT,
      avatar : 'mock',
      gender : ContactGender.Unknown,
      id     : 'id3',
      name   : TEXT_REGEX,
      phone  : [],
      type   : ContactType.Individual,
    },
    {
      alias  : TEXT_REGEX,
      avatar : 'mock',
      gender : ContactGender.Unknown,
      id     : 'id4',
      name   : TEXT_TEXT,
      phone  : [],
      type   : ContactType.Individual,
    },
  ]

  const REGEX_VALUE = new RegExp(TEXT_REGEX)
  const TEXT_VALUE  = TEXT_TEXT

  const puppet = new PuppetTest()

  void await t.test('filter name by regex', async _t => {
    const QUERY   = { name: REGEX_VALUE }
    const ID_LIST = [ 'id1', 'id3' ]

    const func = puppet.contactQueryFilterFactory(QUERY)
    const idList = PAYLOAD_LIST.filter(func).map(payload => payload.id)
    assert.deepEqual(idList, ID_LIST, 'should filter the query to id list')
  })

  void await t.test('filter name by text', async _t => {
    const QUERY = { name: TEXT_VALUE }
    const ID_LIST = [ 'id2', 'id4' ]

    const func = puppet.contactQueryFilterFactory(QUERY)
    const idList = PAYLOAD_LIST.filter(func).map(payload => payload.id)
    assert.deepEqual(idList, ID_LIST, 'should filter query to id list')
  })

  void await t.test('filter alias by regex', async _t => {
    const QUERY = { alias: REGEX_VALUE }
    const ID_LIST = [ 'id2', 'id4' ]

    const func = puppet.contactQueryFilterFactory(QUERY)
    const idList = PAYLOAD_LIST.filter(func).map(payload => payload.id)
    assert.deepEqual(idList, ID_LIST, 'should filter query to id list')
  })

  void await t.test('filter alias by text', async _t => {
    const QUERY = { alias: TEXT_VALUE }
    const ID_LIST = [ 'id1', 'id3' ]

    const func = puppet.contactQueryFilterFactory(QUERY)
    const idList = PAYLOAD_LIST.filter(func).map(payload => payload.id)
    assert.deepEqual(idList, ID_LIST, 'should filter query to id list')
  })

  void await t.test('filter contact existing id', async _t => {
    const QUERY = { id: 'id1' }
    const ID_LIST = [ 'id1' ]

    const func = puppet.contactQueryFilterFactory(QUERY)
    const idList = PAYLOAD_LIST.filter(func).map(payload => payload.id)
    assert.deepEqual(idList, ID_LIST, 'should filter query to id list by id')
  })

  void await t.test('filter contact non-existing id', async _t => {
    const QUERY = { id: 'fasdfsdfasfas' }
    const ID_LIST = [] as string[]

    const func = puppet.contactQueryFilterFactory(QUERY)
    const idList = PAYLOAD_LIST.filter(func).map(payload => payload.id)
    assert.deepEqual(idList, ID_LIST, 'should filter query to id list by id')
  })

  void await t.test('throw if filter key unknown', async _t => {
    assert.throws(() => puppet.contactQueryFilterFactory({ xxxx: 'test' } as any), 'should throw')
  })

  void await t.test('throw if filter key are more than one', async _t => {
    assert.throws(() => puppet.contactQueryFilterFactory({
      alias : 'test',
      name  : 'test',
    }), 'should throw')
  })
})

test('roomQueryFilterFunction()', async t => {

  const TEXT_REGEX = 'query by regex'
  const TEXT_TEXT  = 'query by text'

  const PAYLOAD_LIST: RoomPayload[] = [
    {
      adminIdList : [],
      id           : 'id1',
      memberIdList : [],
      topic        : TEXT_TEXT,
    },
    {
      adminIdList : [],
      id           : 'id2',
      memberIdList : [],
      topic        : TEXT_REGEX,
    },
    {
      adminIdList : [],
      id           : 'id3',
      memberIdList : [],
      topic        : TEXT_TEXT,
    },
    {
      adminIdList : [],
      id           : 'id4',
      memberIdList : [],
      topic        : TEXT_REGEX,
    },
  ]

  const REGEX_VALUE = new RegExp(TEXT_REGEX)
  const TEXT_VALUE  = TEXT_TEXT

  const puppet = new PuppetTest()

  void await t.test('filter name by regex', async _t => {
    const QUERY   = { topic: REGEX_VALUE }
    const ID_LIST = [ 'id2', 'id4' ]

    const func = puppet.roomQueryFilterFactory(QUERY)
    const idList = PAYLOAD_LIST.filter(func).map(payload => payload.id)
    assert.deepEqual(idList, ID_LIST, 'should filter the query to id list')
  })

  void await t.test('filter name by text', async _t => {
    const QUERY = { topic: TEXT_VALUE }
    const ID_LIST = [ 'id1', 'id3' ]

    const func = puppet.roomQueryFilterFactory(QUERY)
    const idList = PAYLOAD_LIST.filter(func).map(payload => payload.id)
    assert.deepEqual(idList, ID_LIST, 'should filter query to id list by text')
  })

  void await t.test('filter name by existing id', async _t => {
    const QUERY = { id: 'id4' }
    const ID_LIST = [ 'id4' ]

    const func = puppet.roomQueryFilterFactory(QUERY)
    const idList = PAYLOAD_LIST.filter(func).map(payload => payload.id)
    assert.deepEqual(idList, ID_LIST, 'should filter query to id list by id')
  })

  void await t.test('filter name by non-existing id', async _t => {
    const QUERY = { id: 'fsdfasfasfsdfsaf' }
    const ID_LIST = [] as string[]

    const func = puppet.roomQueryFilterFactory(QUERY)
    const idList = PAYLOAD_LIST.filter(func).map(payload => payload.id)
    assert.deepEqual(idList, ID_LIST, 'should filter query to id list by id')
  })

  void await t.test('throw if filter key unknown', async _t => {
    assert.throws(() => puppet.roomQueryFilterFactory({ xxx: 'test' } as any), 'should throw')
  })

  void await t.test('throw if filter key are more than one', async _t => {
    assert.throws(() => puppet.roomQueryFilterFactory({
      alias: 'test',
      topic: 'test',
    } as any), 'should throw')
  })
})

/**
 * Huan(202110): remove contactRoomList
 *  because it seems not being used by Wechaty at all
 *    and it is very to be implemented in the user land
 */
// test('contactRoomList()', async t => {
//   const puppet = new PuppetTest()

//   const sandbox = sinon.createSandbox()

//   const CONTACT_ID_1 = 'contact-id-1'
//   const CONTACT_ID_2 = 'contact-id-2'
//   const CONTACT_ID_3 = 'contact-id-3'

//   const ROOM_ID_1 = 'room-id-1'
//   const ROOM_ID_2 = 'room-id-2'

//   const ROOM_PAYLOAD_LIST: RoomPayload[] = [
//     {
//       adminIdList : [],
//       id: ROOM_ID_1,
//       memberIdList: [
//         CONTACT_ID_1,
//         CONTACT_ID_2,
//       ],
//       topic: 'room-topic-1',
//     },
//     {
//       adminIdList : [],
//       id: ROOM_ID_2,
//       memberIdList: [
//         CONTACT_ID_2,
//         CONTACT_ID_3,
//       ],
//       topic: 'room-topic-2',
//     },
//   ]
//   sandbox.stub(puppet, 'roomList').resolves(ROOM_PAYLOAD_LIST.map(payload => payload.id))
//   sandbox.stub(puppet, 'roomPayload').callsFake(async roomId => {
//     for (const payload of ROOM_PAYLOAD_LIST) {
//       if (payload.id === roomId) {
//         return payload
//       }
//     }
//     throw new Error('no payload for room id ' + roomId)
//   })

//   const roomIdList1 = await puppet.contactRoomList(CONTACT_ID_1)
//   const roomIdList2 = await puppet.contactRoomList(CONTACT_ID_2)
//   const roomIdList3 = await puppet.contactRoomList(CONTACT_ID_3)

//   assert.deepEqual(roomIdList1, [ROOM_ID_1], 'should get room 1 for contact 1')
//   assert.deepEqual(roomIdList2, [ROOM_ID_1, ROOM_ID_2], 'should get room 1&2 for contact 2')
//   assert.deepEqual(roomIdList3, [ROOM_ID_2], 'should get room 2 for contact 3')
// })

/**
 * Huan(202110): the reset logic has been refactored
 *  See: reset() method and 'reset' event breaking change #157
 *    https://github.com/wechaty/puppet/issues/157
 */
test.skip('reset event throttle for reset()', async _t => {
  const puppet = new PuppetTest({})

  mock.timers.enable({ apis: [ 'setTimeout', 'setInterval', 'Date' ] })
  const reset = mock.method(puppet as any, 'reset', () => {})
  await puppet.start()

  puppet.emit('reset', { data: 'testing' })
  assert.equal(reset.mock.callCount(), 1, 'should call reset() immediately')

  mock.timers.tick(1000 - 1)
  puppet.emit('reset', { data: 'testing 2' })
  assert.equal(reset.mock.callCount(), 1, 'should not call reset() again in the following 1 second')

  mock.timers.tick(1000 + 1)
  puppet.emit('reset', { data: 'testing 2' })
  assert.equal(reset.mock.callCount(), 2, 'should call reset() again after 1 second')

  mock.restoreAll()
  mock.timers.reset()
})

test('set memory() memory with a name', async _t => {
  const puppet = new PuppetTest()
  const memory = new MemoryCard({ name: 'name' })

  assert.doesNotThrow(() => puppet.setMemory(memory), 'should not throw when set a named memory first time ')
  assert.throws(()       => puppet.setMemory(memory), 'should throw when set a named memory second time')
})

test('messageQueryFilterFactory() one condition', async _t => {
  const EXPECTED_TEXT1 = 'text'
  const EXPECTED_TEXT2 = 'regexp'
  const EXPECTED_TEXT3 = 'fdsafasdfsdakljhj;lds'
  const EXPECTED_ID1   = 'id1'

  const TEXT_QUERY_TEXT = EXPECTED_TEXT1
  const TEXT_QUERY_ID   = EXPECTED_ID1
  const TEXT_QUERY_RE = new RegExp(EXPECTED_TEXT2)

  const QUERY_TEXT: MessageQueryFilter = {
    text: TEXT_QUERY_TEXT,
  }

  const QUERY_RE: MessageQueryFilter = {
    text: TEXT_QUERY_RE,
  }

  const QUERY_ID: MessageQueryFilter = {
    id: TEXT_QUERY_ID,
  }

  const PAYLOAD_LIST = [
    {
      id: EXPECTED_ID1,
      text: EXPECTED_TEXT1,
    },
    {
      text: EXPECTED_TEXT2,
    },
    {
      text: EXPECTED_TEXT3,
    },
  ] as MessagePayload[]

  const puppet = new PuppetTest()

  let filterFuncText
  let resultPayload

  filterFuncText = puppet.messageQueryFilterFactory(QUERY_TEXT)
  resultPayload = PAYLOAD_LIST.filter(filterFuncText)
  assert.equal(resultPayload.length, 1, 'should get one result')
  assert.equal(resultPayload[0]!.text, EXPECTED_TEXT1, 'should get text1')

  filterFuncText = puppet.messageQueryFilterFactory(QUERY_RE)
  resultPayload = PAYLOAD_LIST.filter(filterFuncText)
  assert.equal(resultPayload.length, 1, 'should get one result')
  assert.equal(resultPayload[0]!.text, EXPECTED_TEXT2, 'should get text2')

  filterFuncText = puppet.messageQueryFilterFactory(QUERY_ID)
  resultPayload = PAYLOAD_LIST.filter(filterFuncText)
  assert.equal(resultPayload.length, 1, 'should get one result')
  assert.equal(resultPayload[0]!.id, EXPECTED_ID1, 'should get id1')
})

test('messageQueryFilterFactory() two condition', async _t => {
  const EXPECTED_TEXT_DATA = 'data'
  const EXPECTED_TEXT_LINK = 'https://google.com'

  const EXPECTED_TYPE_URL = MessageType.Url
  const EXPECTED_TYPE_TEXT = MessageType.Text

  const QUERY_TEXT: MessageQueryFilter = {
    text: EXPECTED_TEXT_DATA,
  }

  const QUERY_TYPE: MessageQueryFilter = {
    type: EXPECTED_TYPE_URL,
  }

  const QUERY_TYPE_TEXT: MessageQueryFilter = {
    text: EXPECTED_TEXT_DATA,
    type: EXPECTED_TYPE_URL,
  }

  const PAYLOAD_LIST = [
    {
      text: EXPECTED_TEXT_DATA,
      type: MessageType.Text,
    },
    {
      text: EXPECTED_TEXT_DATA,
      type: MessageType.Url,
    },
    {
      text: EXPECTED_TEXT_LINK,
      type: MessageType.Text,
    },
    {
      text: EXPECTED_TEXT_LINK,
      type: MessageType.Url,
    },
  ] as MessagePayload[]

  const puppet = new PuppetTest()

  let filterFuncText
  let resultPayload

  filterFuncText = puppet.messageQueryFilterFactory(QUERY_TEXT)
  resultPayload = PAYLOAD_LIST.filter(filterFuncText)
  assert.equal(resultPayload.length, 2, 'should get two result')
  assert.equal(resultPayload[0]!.text, EXPECTED_TEXT_DATA, 'should get text data')
  assert.equal(resultPayload[0]!.type, EXPECTED_TYPE_TEXT, 'should get type text')
  assert.equal(resultPayload[1]!.text, EXPECTED_TEXT_DATA, 'should get text data')
  assert.equal(resultPayload[1]!.type, EXPECTED_TYPE_URL, 'should get type url')

  filterFuncText = puppet.messageQueryFilterFactory(QUERY_TYPE)
  resultPayload = PAYLOAD_LIST.filter(filterFuncText)
  assert.equal(resultPayload.length, 2, 'should get two result')
  assert.equal(resultPayload[0]!.text, EXPECTED_TEXT_DATA, 'should get text data')
  assert.equal(resultPayload[0]!.type, EXPECTED_TYPE_URL, 'should get type url')
  assert.equal(resultPayload[1]!.text, EXPECTED_TEXT_LINK, 'should get text link')
  assert.equal(resultPayload[1]!.type, EXPECTED_TYPE_URL, 'should get type url ')

  filterFuncText = puppet.messageQueryFilterFactory(QUERY_TYPE_TEXT)
  resultPayload = PAYLOAD_LIST.filter(filterFuncText)
  assert.equal(resultPayload.length, 1, 'should get one result')
  assert.equal(resultPayload[0]!.text, EXPECTED_TEXT_DATA, 'should get text data')
  assert.equal(resultPayload[0]!.type, EXPECTED_TYPE_URL, 'should get type url')
})

test('name()', async _t => {
  const puppet = new PuppetTest()

  const name = puppet.name()
  const EXPECTED_NAME = 'puppet-test'

  assert.equal(name, EXPECTED_NAME, 'should get the child class package name')
})

test('version()', async _t => {
  const puppet = new PuppetTest()

  const version = puppet.version()
  const EXPECTED_VERSION = '1.0.0'

  assert.equal(version, EXPECTED_VERSION, 'should get the child class package version')
})

test('payload retrieval and caching for contacts, rooms, friendships, messages, posts, invitations', async _t => {
  const puppet = new PuppetTest()

  // Contact payload
  assert.equal(puppet.contactPayloadCache('c1'), undefined)
  const contact = await puppet.contactPayload('c1')
  assert.ok(contact)
  assert.equal(puppet.contactPayloadCache('c1'), contact)

  // Room payload
  assert.equal(puppet.roomPayloadCache('r1'), undefined)
  const room = await puppet.roomPayload('r1')
  assert.ok(room)
  assert.equal(puppet.roomPayloadCache('r1'), room)

  // Room member payload
  const member = await puppet.roomMemberPayload('r1', 'm1')
  assert.ok(member)

  // Friendship payload
  assert.equal(puppet.friendshipPayloadCache('f1'), undefined)
  const friendship = await puppet.friendshipPayload('f1')
  assert.ok(friendship)
  assert.equal(puppet.friendshipPayloadCache('f1'), friendship)

  // Room invitation payload
  assert.equal(puppet.roomInvitationPayloadCache('i1'), undefined)
  const invitation = await puppet.roomInvitationPayload('i1')
  assert.ok(invitation)
  await puppet.roomInvitationPayload('i1', invitation)
  assert.equal(puppet.roomInvitationPayloadCache('i1'), invitation)

  // Message payload
  assert.equal(puppet.messagePayloadCache('m1'), undefined)
  const message = await puppet.messagePayload('m1')
  assert.ok(message)
  assert.equal(puppet.messagePayloadCache('m1'), message)

  // Post payload
  assert.equal(puppet.postPayloadCache('p1'), undefined)
  const post = await puppet.postPayload('p1')
  assert.ok(post)
  assert.equal(puppet.postPayloadCache('p1'), post)
})

test('validations, dirty cache invalidation, and helpers', async _t => {
  const puppet = new PuppetTest()

  assert.equal(await puppet.contactValidate('c1'), true)
  assert.equal(await puppet.roomValidate('r1'), true)
  assert.equal(puppet.wechatyVersionRange(), '*')
  assert.equal(puppet.wechatyVersionRange(true), '^0.16.0')
  assert.match(puppet.toString(), /^Puppet<PuppetTest>\(/)

  // Test dirty cache invalidation
  await puppet.contactPayload('c1')
  assert.ok(puppet.contactPayloadCache('c1'))
  puppet.onDirty({ payloadId: 'c1', payloadType: PUPPET.types.Dirty.Contact })
  assert.equal(puppet.contactPayloadCache('c1'), undefined)

  await puppet.roomPayload('r1')
  assert.ok(puppet.roomPayloadCache('r1'))
  puppet.onDirty({ payloadId: 'r1', payloadType: PUPPET.types.Dirty.Room })
  assert.equal(puppet.roomPayloadCache('r1'), undefined)

  await puppet.friendshipPayload('f1')
  assert.ok(puppet.friendshipPayloadCache('f1'))
  puppet.onDirty({ payloadId: 'f1', payloadType: PUPPET.types.Dirty.Friendship })
  assert.equal(puppet.friendshipPayloadCache('f1'), undefined)

  await puppet.messagePayload('m1')
  assert.ok(puppet.messagePayloadCache('m1'))
  puppet.onDirty({ payloadId: 'm1', payloadType: PUPPET.types.Dirty.Message })
  assert.equal(puppet.messagePayloadCache('m1'), undefined)

  await puppet.postPayload('p1')
  assert.ok(puppet.postPayloadCache('p1'))
  puppet.onDirty({ payloadId: 'p1', payloadType: PUPPET.types.Dirty.Post })
  assert.equal(puppet.postPayloadCache('p1'), undefined)

  // Puppet static validation
  assert.ok(PUPPET.Puppet.valid(puppet))
  assert.ok(PUPPET.Puppet.validInstance(puppet))
  assert.ok(PUPPET.Puppet.validInterface(puppet))
  assert.equal(PUPPET.Puppet.valid({}), false)
})

test('a payload fetch that an invalidation overtakes never refills the cache with its stale result', async t => {
  const puppet = new PuppetTest()
  const Dirty = PUPPET.types.Dirty
  const cases = [
    { cache: 'contact', fetch: () => puppet.contactPayload('id'), raw: 'contactRawPayload', type: Dirty.Contact },
    { cache: 'friendship', fetch: () => puppet.friendshipPayload('id'), raw: 'friendshipRawPayload', type: Dirty.Friendship },
    { cache: 'message', fetch: () => puppet.messagePayload('id'), raw: 'messageRawPayload', type: Dirty.Message },
    { cache: 'post', fetch: () => puppet.postPayload('id'), raw: 'postRawPayload', type: Dirty.Post },
    { cache: 'room', fetch: () => puppet.roomPayload('id'), raw: 'roomRawPayload', type: Dirty.Room },
    { cache: 'roomMember', fetch: () => puppet.roomMemberPayload('id', 'member'), raw: 'roomMemberRawPayload', type: Dirty.RoomMember },
  ] as const

  for (const { cache, fetch, raw, type } of cases) {
    // The first raw fetch is held until released, as a slow backend would.
    const original = (puppet as any)[raw].bind(puppet)
    let release = () => {}
    const held = new Promise<void>(resolve => { release = resolve })
    let calls = 0
    const rawMock = t.mock.method(puppet as any, raw, async (...args: unknown[]) => {
      if (++calls === 1) { await held }
      return original(...args)
    })
    try {
      const overtaken = fetch()
      // A write lands and invalidates the entry while that fetch is in flight.
      puppet.onDirty({ payloadId: 'id', payloadType: type })
      release()
      assert.ok(await overtaken, `${cache}: the overtaken fetch still answers its own caller`)
      assert.equal((puppet.cache as any)[cache].get('id'), undefined, `${cache}: but it leaves the invalidated entry empty`)

      await fetch()
      assert.ok((puppet.cache as any)[cache].get('id'), `${cache}: a fetch that starts after the invalidation caches as before`)
    } finally {
      rawMock.mock.restore()
    }
  }
})

test('sayablePayload() and messageSend() conversions', async _t => {
  const puppet = new PuppetTest()

  // sayablePayload
  mock.method(puppet, 'messagePayload', async () => ({
    id: 'm1',
    type: PUPPET.types.Message.Text,
    text: 'hello world',
  }))
  const sayable = await puppet.sayablePayload('m1')
  assert.ok(sayable)
  assert.equal(sayable.type, PUPPET.types.Sayable.Text)

  // messageSend
  const sendResult = await puppet.messageSend('conv1', sayable)
  assert.deepEqual(sendResult, { conversationId: 'conv1', text: 'hello world' } as any)
})

test('auth, scan, and login lifecycle', async _t => {
  const puppet = new PuppetTest()

  assert.equal(puppet.isLoggedIn, false)
  assert.equal(puppet.authQrCode, undefined)
  assert.throws(() => puppet.currentUserId, /not logged in/)

  await puppet.start()

  // Scan events
  puppet.emit('scan', { qrcode: 'https://qrcode.com', status: PUPPET.types.ScanStatus.Waiting })
  assert.equal(puppet.authQrCode, 'https://qrcode.com')

  puppet.emit('scan', { qrcode: '', status: PUPPET.types.ScanStatus.Confirmed })
  assert.equal(puppet.authQrCode, undefined)

  puppet.emit('scan', { qrcode: 'https://timeout.com', status: PUPPET.types.ScanStatus.Timeout })
  assert.equal(puppet.authQrCode, 'https://timeout.com')

  puppet.emit('scan', { qrcode: '', status: PUPPET.types.ScanStatus.Cancel })
  assert.equal(puppet.authQrCode, undefined)

  puppet.emit('scan', { qrcode: '', status: PUPPET.types.ScanStatus.Scanned })
  assert.equal(puppet.authQrCode, undefined)

  puppet.emit('scan', { qrcode: '', status: PUPPET.types.ScanStatus.Unknown })
  assert.equal(puppet.authQrCode, undefined)

  // Login
  puppet.login('user-123')
  assert.equal(puppet.isLoggedIn, true)
  assert.equal(puppet.currentUserId, 'user-123')
  assert.throws(() => puppet.login('user-456'), /must logout first/)

  // Idempotent start
  await puppet.start()

  // Logout
  await puppet.logout()
  assert.equal(puppet.isLoggedIn, false)

  // Idempotent logout
  await puppet.logout()

  await puppet.stop()
  // Idempotent stop
  await puppet.stop()

  // Reset when inactive
  await puppet.reset()
})

test('searches for contacts, room members, rooms, and friendships', async _t => {
  const puppet = new PuppetTest()

  mock.method(puppet, 'contactList', async () => ['c1', 'c2'])
  mock.method(puppet, 'contactPayload', async (id: string) => {
    if (id === 'non-existent') {
      throw new Error('not found')
    }
    return {
      id,
      name: id === 'c1' ? 'Alice' : 'Bob',
      alias: id === 'c1' ? 'Ally' : 'Bobby',
      gender: ContactGender.Unknown,
      type: ContactType.Individual,
      phone: [],
      avatar: 'avatar',
    }
  })

  // Contact search by string
  const foundByName = await puppet.contactSearch('Alice')
  assert.deepEqual(foundByName, ['c1'])

  // Contact search with explicit searchIdList and undefined query
  const foundWithExplicitList = await puppet.contactSearch('Alice', ['c1', 'c2'])
  assert.deepEqual(foundWithExplicitList, ['c1'])
  const allContacts = await puppet.contactSearch()
  assert.deepEqual(allContacts, ['c1', 'c2'])

  // Contact search by id
  const foundById = await puppet.contactSearch({ id: 'c1' })
  assert.deepEqual(foundById, ['c1'])

  const notFoundContact = await puppet.contactSearch({ id: 'non-existent' })
  assert.deepEqual(notFoundContact, [])

  // Contact filter factory with weixin
  const wxFilter = puppet.contactQueryFilterFactory({ weixin: 'alice_wx' })
  assert.equal(typeof wxFilter, 'function')

  // Room search by id
  mock.method(puppet, 'roomPayload', async (id: string) => {
    if (id === 'non-existent') {
      throw new Error('not found')
    }
    return {
      id,
      topic: 'Test Topic',
      adminIdList: [],
      memberIdList: ['c1', 'c2'],
    }
  })
  mock.method(puppet, 'roomList', async () => ['r1'])
  const foundRoomById = await puppet.roomSearch({ id: 'r1' })
  assert.deepEqual(foundRoomById, ['r1'])

  const notFoundRoom = await puppet.roomSearch({ id: 'non-existent' })
  assert.deepEqual(notFoundRoom, [])

  // Room search with undefined query and regex topic
  const allRooms = await puppet.roomSearch()
  assert.deepEqual(allRooms, ['r1'])
  const roomByRegex = await puppet.roomSearch({ topic: /Test/ })
  assert.deepEqual(roomByRegex, ['r1'])

  // Room member search
  puppet.login('c1')
  mock.method(puppet, 'roomMemberList', async () => ['c1', 'c2'])
  mock.method(puppet, 'roomMemberPayload', async (roomId: string, memberId: string) => ({
    id: memberId,
    roomId,
    name: memberId === 'c1' ? 'Alice' : 'Bob',
    roomAlias: memberId === 'c1' ? 'Chief' : 'Member',
    avatar: 'avatar',
  }))

  const foundYou = await puppet.roomMemberSearch('r1', PUPPET.types.YOU)
  assert.deepEqual(foundYou, ['c1'])

  const foundMemberByAlias = await puppet.roomMemberSearch('r1', { roomAlias: 'Chief' })
  assert.deepEqual(foundMemberByAlias, ['c1'])

  const foundMemberByName = await puppet.roomMemberSearch('r1', { name: 'Alice' })
  assert.deepEqual(foundMemberByName, ['c1'])

  // Room member search with explicit memberIdList and text
  const foundMemberByText = await puppet.roomMemberSearch('r1', 'Alice', ['c1', 'c2'])
  assert.deepEqual(foundMemberByText, ['c1'])

  await assert.rejects(async () => puppet.roomMemberSearch('r1', Symbol('unknown')), /unknown symbol/)

  // Friendship search
  assert.equal(await puppet.friendshipSearch({ phone: '12345' }), '12345')
  assert.equal(await puppet.friendshipSearch({ handle: 'weixin_handle' }), 'weixin_handle')
  assert.equal(await puppet.friendshipSearch({ weixin: 'weixin_handle' }), 'weixin_handle')
  await assert.rejects(async () => puppet.friendshipSearch({} as any), /should only include one key/)

  // Lists
  assert.ok(Array.isArray(puppet.messageList()))
  assert.ok(Array.isArray(puppet.postList()))

  // Message search by id, empty query, and regex
  mock.method(puppet, 'messagePayload', async (id: string) => {
    if (id === 'm-not-found') {
      throw new Error('not found')
    }
    return { id, type: MessageType.Text, text: 'hello' } as any
  })
  assert.deepEqual(await puppet.messageSearch({ id: 'm1' }), ['m1'])
  assert.deepEqual(await puppet.messageSearch({ id: 'm-not-found' }), [])
  assert.ok(Array.isArray(await puppet.messageSearch()))
  assert.ok(Array.isArray(await puppet.messageSearch({ text: /hello/ })))
})

test('sayablePayload() and messageSend() for all sayable variants', async _t => {
  const puppet = new PuppetTest()

  // Sayable variants
  mock.method(puppet, 'messagePayload', async (id: string) => {
    switch (id) {
      case 'm-contact':
        return { id, type: PUPPET.types.Message.Contact }
      case 'm-location':
        return { id, type: PUPPET.types.Message.Location }
      case 'm-url':
        return { id, type: PUPPET.types.Message.Url }
      case 'm-mini':
        return { id, type: PUPPET.types.Message.MiniProgram }
      case 'm-post':
        return { id, type: PUPPET.types.Message.Post }
      case 'm-image':
        return { id, type: PUPPET.types.Message.Image }
      default:
        return { id, type: PUPPET.types.Message.Unknown }
    }
  })
  mock.method(puppet, 'messageContact', async () => 'c1')
  mock.method(puppet, 'messageLocation', async () => ({ address: 'Beijing' } as any))
  mock.method(puppet, 'messageUrl', async () => ({ url: 'https://wechaty.js.org' } as any))
  mock.method(puppet, 'messageMiniProgram', async () => ({ appid: 'mini1' } as any))
  mock.method(puppet, 'postPayload', async () => ({ id: 'p1' } as any))
  mock.method(puppet, 'messageFile', async () => ({ name: 'test.png' } as any))

  const sContact = await puppet.sayablePayload('m-contact')
  assert.equal(sContact?.type, PUPPET.types.Sayable.Contact)

  const sLocation = await puppet.sayablePayload('m-location')
  assert.equal(sLocation?.type, PUPPET.types.Sayable.Location)

  const sUrl = await puppet.sayablePayload('m-url')
  assert.equal(sUrl?.type, PUPPET.types.Sayable.Url)

  const sMini = await puppet.sayablePayload('m-mini')
  assert.equal(sMini?.type, PUPPET.types.Sayable.MiniProgram)

  const sPost = await puppet.sayablePayload('m-post')
  assert.equal(sPost?.type, PUPPET.types.Sayable.Post)

  const sImage = await puppet.sayablePayload('m-image')
  assert.equal(sImage?.type, PUPPET.types.Sayable.Attachment)

  const sUnknown = await puppet.sayablePayload('m-unknown')
  assert.equal(sUnknown, undefined)

  // messageSend variants
  assert.ok(await puppet.messageSend('conv1', sContact!))
  assert.ok(await puppet.messageSend('conv1', sLocation!))
  assert.ok(await puppet.messageSend('conv1', sUrl!))
  assert.ok(await puppet.messageSend('conv1', sMini!))
  assert.ok(await puppet.messageSend('conv1', sPost!))

  // Audio / Video / Emoticon sayablePayload
  for (const type of [PUPPET.types.Message.Audio, PUPPET.types.Message.Video, PUPPET.types.Message.Emoticon]) {
    mock.method(puppet, 'messagePayload', async () => ({ id: 'm-media', type }))
    const sMedia = await puppet.sayablePayload('m-media')
    assert.equal(sMedia?.type, PUPPET.types.Sayable.Attachment)
  }
})

test('dirty Unspecified and start/stop failure handling', async _t => {
  const puppet = new PuppetTest()
  assert.throws(() => puppet.onDirty({ payloadId: 'x', payloadType: PUPPET.types.Dirty.Unspecified }), /Unspecified type/)

  // Test start exception handling
  const failingPuppet = new PuppetTest()
  mock.method(failingPuppet, 'onStart', async () => {
    throw new Error('boom onStart')
  })
  await assert.rejects(async () => failingPuppet.start(), /boom onStart/)
  await failingPuppet.whenState(s => s.kind === 'failed' || s.kind === 'stopped')
  assert.equal(failingPuppet.isFailed, true)

  // Test stop exception handling
  const failingStopPuppet = new PuppetTest()
  failingStopPuppet.on('error', () => {})
  await failingStopPuppet.start()
  mock.method(failingStopPuppet, 'onStop', async () => {
    throw new Error('boom onStop')
  })
  await assert.rejects(async () => failingStopPuppet.stop(), /boom onStop/)
  await failingStopPuppet.whenState(s => s.kind === 'failed' || s.kind === 'stopped')
  assert.equal(failingStopPuppet.isFailed, true)
})

test('start() failure teardown, error identity without error listeners, and retry safety', async _t => {
  const puppet = new PuppetTest()
  let attempts = 0
  mock.method(puppet, 'onStart', async () => {
    attempts++
    if (attempts === 1) {
      throw new Error('boom onStart')
    }
  })

  // 1. Verify exact error thrown without wrapping in unhandled error
  await assert.rejects(async () => puppet.start(), (err: any) => {
    assert.equal(err.message, 'boom onStart')
    return true
  })
  await puppet.whenState(s => s.kind === 'failed' || s.kind === 'stopped')

  // 2. State settles to inactive/failed with complete cleanup
  assert.equal(puppet.isFailed, true)
  assert.equal(puppet.isActive, false)
  assert.equal(puppet.state.kind, 'failed')
  assert.equal(puppet.authQrCode, undefined)
  assert.equal(puppet.isLoggedIn, false)

  // 3. Retry start succeeds cleanly without duplicate listeners or leaked resources
  await puppet.start()
  assert.equal(puppet.isRunning, true)

  // 4. Test restart and reset
  await puppet.restart()
  assert.equal(puppet.isRunning, true)

  await puppet.reset('watchdog test')
  assert.equal(puppet.isRunning, true)

  await puppet.stop()
  assert.equal(puppet.isStopped, true)
})

test('Symbol.asyncDispose stops puppet when leaving scope', async _t => {
  const puppet = new PuppetTest()
  {
    await using p = puppet
    await p.start()
    assert.equal(p.isRunning, true)
  }
  assert.equal(puppet.isStopped, true)
})

test('roomMemberPayload caches by memberId and stop() resets authQrCode', async _t => {
  const puppet = new PuppetTest()
  await puppet.start()

  // Verify roomMemberPayload caching by memberId
  mock.method(puppet, 'roomMemberRawPayload', async () => ({ id: 'c1', name: 'Member One' }))
  mock.method(puppet, 'roomMemberRawPayloadParser', async (raw: any) => ({
    avatar: 'avatar1',
    id: raw.id,
    name: raw.name,
  }))

  const memberPayload = await puppet.roomMemberPayload('room1', 'c1')
  assert.equal(memberPayload.name, 'Member One')
  const cached = puppet.cache.roomMember.get('room1')
  assert.deepEqual(cached?.['c1'], memberPayload, 'roomMember cache should hit using computed memberId key')

  // Verify authQrCode set via scan and reset on stop()
  puppet.emit('scan', { qrcode: 'https://login-qrcode', status: PUPPET.types.ScanStatus.Waiting })
  assert.equal(puppet.authQrCode, 'https://login-qrcode')
  await puppet.stop()
  assert.equal(puppet.authQrCode, undefined, 'authQrCode must be cleared after stop()')
})

test('stop-time logout event fires, clears currentUserId, and allows subsequent login', async _t => {
  const puppet = new PuppetTest()
  await puppet.start()

  let logoutFired = false
  let logoutContactId: string | undefined
  puppet.on('logout', (payload: any) => {
    logoutFired = true
    logoutContactId = payload?.contactId ?? payload?.detail?.contactId
  })

  puppet.login('user-123')
  assert.equal(puppet.isLoggedIn, true)
  assert.equal(puppet.currentUserId, 'user-123')

  await puppet.stop()

  assert.equal(logoutFired, true, 'logout event must fire on stop()')
  assert.equal(logoutContactId, 'user-123', 'logout event must have contactId')
  assert.equal(puppet.isLoggedIn, false, 'isLoggedIn must be false after stop()')
  assert.equal(puppet.__currentUserId, undefined, '__currentUserId must be cleared after stop()')

  // Subsequent start allows login without error
  await puppet.start()
  assert.doesNotThrow(() => puppet.login('user-456'), 'subsequent start allows login without throwing')
  assert.equal(puppet.isLoggedIn, true)
  assert.equal(puppet.currentUserId, 'user-456')
  await puppet.stop()
})

test('logout() listener observes isLoggedIn === true and currentUserId during dispatch, and false after settlement', async _t => {
  const puppet = new PuppetTest()
  await puppet.start()
  puppet.login('user-observer')

  let listenerSawLoggedIn: boolean | undefined
  let listenerSawUserId: string | undefined

  puppet.on('logout', (payload: any) => {
    listenerSawLoggedIn = puppet.isLoggedIn
    listenerSawUserId = puppet.currentUserId
    assert.equal(payload?.contactId ?? payload?.detail?.contactId, 'user-observer')
  })

  await puppet.logout('user requested')

  assert.equal(listenerSawLoggedIn, true, 'isLoggedIn must remain true during synchronous logout event dispatch')
  assert.equal(listenerSawUserId, 'user-observer', 'currentUserId must remain defined during synchronous logout event dispatch')
  assert.equal(puppet.isLoggedIn, false, 'isLoggedIn must become false after logout settles')
  assert.equal(puppet.__currentUserId, undefined, '__currentUserId must become undefined after logout settles')
  assert.throws(() => puppet.currentUserId, /not logged in/)

  await puppet.stop()
})

test('puppet.isLoggedIn is true inside onStop() and stop-time logout listener', async _t => {
  let onStopSawLoggedIn: boolean | undefined
  let onStopSawUserId: string | undefined
  let logoutSawLoggedIn: boolean | undefined

  class OnStopCheckingPuppet extends PuppetTest {
    override async onStop (): Promise<void> {
      onStopSawLoggedIn = this.isLoggedIn
      onStopSawUserId = this.currentUserId
    }
  }

  const puppet = new OnStopCheckingPuppet()
  await puppet.start()
  puppet.login('user-onstop')

  puppet.on('logout', () => {
    logoutSawLoggedIn = puppet.isLoggedIn
  })

  await puppet.stop()

  assert.equal(onStopSawLoggedIn, true, 'isLoggedIn must be true inside onStop()')
  assert.equal(onStopSawUserId, 'user-onstop', 'currentUserId must be defined inside onStop()')
  assert.equal(logoutSawLoggedIn, true, 'isLoggedIn must be true inside stop-time logout listener')
  assert.equal(puppet.isLoggedIn, false, 'isLoggedIn must be false after stop completes')
})

test('concurrent logout() and stop() dispatches logout exactly once without duplicates', async _t => {
  const puppet = new PuppetTest()
  await puppet.start()
  puppet.login('user-unique')

  let logoutCount = 0
  puppet.on('logout', () => {
    logoutCount++
  })

  // Trigger logout and stop concurrently
  await Promise.all([
    puppet.logout('user requested'),
    puppet.stop(),
  ])

  assert.equal(logoutCount, 1, 'logout event must only fire once')
  assert.equal(puppet.isLoggedIn, false)
})

test('void puppet.logout() followed by await puppet.stop() clears login state and allows login on next start', async _t => {
  const puppet = new PuppetTest()
  await puppet.start()
  puppet.login('user-fast-stop')

  // void logout and immediately stop in microtasks before setTimeout settles
  void puppet.logout('fast stop')
  await puppet.stop()

  assert.equal(puppet.isLoggedIn, false, 'puppet must be logged out after stop')
  assert.equal(puppet.__currentUserId, undefined, '__currentUserId must be cleared after stop')
  assert.throws(() => puppet.currentUserId, /not logged in/)

  // Subsequent start allows login without error
  await puppet.start()
  assert.doesNotThrow(() => puppet.login('user-fresh'), 'subsequent start allows login without throwing')
  assert.equal(puppet.isLoggedIn, true)
  assert.equal(puppet.currentUserId, 'user-fresh')
  await puppet.stop()
})

test('void puppet.logout() followed by await puppet.restart() clears login state and allows login', async _t => {
  const puppet = new PuppetTest()
  await puppet.start()
  puppet.login('user-fast-restart')

  const oldLogout = puppet.logout('fast restart')
  await puppet.restart()

  assert.equal(puppet.isLoggedIn, false, 'puppet must be logged out after restart')
  assert.equal(puppet.__currentUserId, undefined, '__currentUserId must be cleared after restart')
  assert.doesNotThrow(() => puppet.login('user-restarted'), 'restarted puppet allows clean login')
  puppet.emit('ready')
  await oldLogout
  assert.equal(puppet.currentUserId, 'user-restarted')
  assert.equal(puppet.isReady, true)
  await puppet.stop()
})

test('an idle logout settles when start adopts the same login', async () => {
  const puppet = new PuppetTest()
  puppet.login('idle-user')

  const logout = puppet.logout()
  await puppet.start()
  await logout
  assert.equal(puppet.isLoggedIn, false)
  assert.equal(puppet.isReady, false)
  await puppet.stop()
})

test('provider-emitted logout event followed by re-login does not wipe login or ready state', async _t => {
  const puppet = new PuppetTest()
  await puppet.start()
  puppet.login('user-prov-1')
  puppet.emit('ready')

  // Provider emits logout directly
  puppet.emit('logout', { contactId: 'user-prov-1', data: 'session expired' })
  await new Promise<void>(resolve => setTimeout(resolve, 10))

  assert.equal(puppet.isLoggedIn, false, 'isLoggedIn must become false after provider logout settles')
  assert.equal(puppet.__currentUserId, undefined, 'currentUserId must be cleared after provider logout settles')

  // Re-login with new user
  puppet.login('user-prov-2')
  puppet.emit('ready')

  // Wait for timers in next tick
  await new Promise<void>(resolve => setTimeout(resolve, 50))

  assert.equal(puppet.isLoggedIn, true, 'isLoggedIn must remain true after re-login')
  assert.equal(puppet.currentUserId, 'user-prov-2', 'currentUserId must reflect the new login')
  assert.equal(puppet.isReady, true, 'isReady must remain true after re-login')

  await puppet.stop()
})

test('stop-while-starting (padlocal#116) triggers onStop and settles start cleanly', async _t => {
  let stopCalls = 0
  const entered = Promise.withResolvers<void>()
  const stopped = Promise.withResolvers<void>()

  class HangingStartPuppet extends PuppetTest {
    override async onStart (): Promise<void> {
      entered.resolve()
      await stopped.promise
    }
    override async onStop (): Promise<void> {
      stopCalls++
      stopped.resolve()
    }
  }

  const puppet = new HangingStartPuppet()
  const startPromise = puppet.start()
  const startRejection = assert.rejects(startPromise, (error: unknown) => GError.from(error).code === Code.Cancelled)

  await entered.promise
  assert.equal(puppet.state.kind, 'starting')

  // Stop while starting
  await puppet.stop()
  await startRejection

  assert.equal(stopCalls, 1)
  assert.equal(puppet.isStopped, true, 'puppet must be stopped after stop')
})

test('stop during memory loading never enters provider hooks', async t => {
  const puppet = new PuppetTest()
  const loading = Promise.withResolvers<void>()
  const loaded = Promise.withResolvers<void>()
  t.mock.method(puppet.memory, 'load', async () => {
    loading.resolve()
    await loaded.promise
  })
  const startProvider = t.mock.method(puppet, 'onStart')
  const stopProvider = t.mock.method(puppet, 'onStop')

  const startup = assert.rejects(puppet.start(), (error: unknown) => GError.from(error).code === Code.Cancelled)
  await loading.promise
  const stop = puppet.stop()
  loaded.resolve()
  await Promise.all([startup, stop])
  assert.equal(startProvider.mock.callCount(), 0)
  assert.equal(stopProvider.mock.callCount(), 0)
  assert.equal(puppet.isStopped, true)
})

test('inactive reset does not start puppet', async _t => {
  const puppet = new PuppetTest()
  assert.equal(puppet.isStopped, true)

  await puppet.reset('reset inactive')
  assert.equal(puppet.isStopped, true, 'reset on inactive puppet must not start it')
  assert.equal(puppet.state.kind, 'stopped')
})

test('executeOperation drains in-flight work on retirement and runs cleanly', async _t => {
  const puppet = new PuppetTest()
  await puppet.start()

  let workCompleted = false
  let signalObserved: AbortSignal | undefined

  const opPromise = puppet.executeOperation(async signal => {
    signalObserved = signal
    await new Promise<void>(resolve => setTimeout(resolve, 50))
    workCompleted = true
    return 'done'
  })

  // Concurrently stop while operation is in-flight
  await puppet.stop()
  const result = await opPromise

  assert.equal(result, 'done')
  assert.equal(workCompleted, true, 'in-flight operation must complete before stop returns')
  assert.ok(signalObserved?.aborted, 'operation signal should be aborted during retirement')
})

test('cross-generation ready condition wait binds to next generation', async _t => {
  const puppet = new PuppetTest()
  assert.equal(puppet.isStopped, true)
  assert.equal(puppet.isActive, false)

  let readyResolved = false
  const readyFuture = puppet.ready().then(() => {
    readyResolved = true
  })

  assert.equal(readyResolved, false, 'ready future must not resolve before start')

  const running = puppet.whenRunning()
  await puppet.start()
  await running
  assert.equal(puppet.isRunning, true)
  assert.equal(puppet.isActive, true)
  puppet.emit('ready')
  await readyFuture

  assert.equal(readyResolved, true, 'ready future should resolve when started generation emits ready')
  const stopped = puppet.whenStopped()
  await puppet.stop()
  await stopped
  assert.equal(puppet.isStopped, true)
})

test('operation() returns a rejected promise when puppet is idle', async () => {
  const puppet = new PuppetTest()
  assert.equal(puppet.state.kind, 'stopped')

  // Calling operation() before the first start must return a Promise rejecting with FAILED_PRECONDITION
  // rather than throwing synchronously, allowing non-async callers to chain .catch() safely.
  let rejected = false
  const p = puppet.operation(async () => 'not executed').catch(err => {
    rejected = true
    assert.equal(GError.from(err).code, Code.FailedPrecondition)
  })

  await p
  assert.equal(rejected, true, 'operation() promise must reject with FAILED_PRECONDITION when idle')
})

test('executeOperation() succeeds in the handoff window between onStart() settling and running commit', async () => {
  const puppet = new PuppetTest()
  let handoffPromise: Promise<string> | undefined

  mock.method(puppet, 'onStart', async () => {
    // Queue an operation in a microtask right as onStart settles, before ScopeLet commits 'running'.
    queueMicrotask(() => {
      if (puppet.isStarting) {
        handoffPromise = (puppet as any).executeOperation(async (signal?: AbortSignal) => {
          assert.ok(signal, 'startup handoff operation should receive scope signal')
          return 'handoff-ok'
        })
      }
    })
  })

  await puppet.start()
  assert.ok(handoffPromise, 'microtask should have executed while state was still starting')
  assert.equal(await handoffPromise, 'handoff-ok')
  await puppet.stop()
})

test('ready and login writes after synchronous stop() seal do not throw', async () => {
  const puppet = new PuppetTest()
  await puppet.start()

  const stopping = puppet.stop()
  assert.doesNotThrow(() => puppet.emit('ready'))
  assert.doesNotThrow(() => puppet.login('late-user'))
  await stopping
  assert.equal(puppet.isReady, false)
  assert.equal(puppet.isLoggedIn, false)
})

test('logout() during async onStop() keeps currentUserId fenced until shutdown completes', async () => {
  let userDuringStop: string | undefined

  class LogoutOnStopPuppet extends PuppetTest {
    override async onStop (): Promise<void> {
      await this.logout('stopping')
      userDuringStop = this.isLoggedIn ? this.currentUserId : undefined
    }
  }

  const puppet = new LogoutOnStopPuppet()
  await puppet.start()
  puppet.login('user-stop')
  await puppet.stop()

  assert.equal(userDuringStop, 'user-stop')
  assert.equal(puppet.isLoggedIn, false)
})





/** Settle with `promise`, or reject after `ms` so a stalled wait fails instead of hanging. */
function within<T> (promise: Promise<T>, ms: number, what: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const watchdog = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error(`${what} did not settle within ${ms} ms`)), ms)
  })
  return Promise.race([ promise, watchdog ]).finally(() => clearTimeout(timer))
}

/** A provider whose dirty request is answered by `answer`, never by a `dirty` echo. */
class PuppetDirtyNoEcho extends PuppetTest {

  answer: () => Promise<void> = () => Promise.resolve()

  override dirtyPayload (): Promise<void> {
    return this.answer()
  }

}

test('a dirty-await resolves on its dirty echo and removes its listener', async () => {
  const puppet = new PuppetTest()
  await puppet.start()
  try {
    puppet.login('user-dirty')
    const listeners = puppet.listenerCount('dirty')
    await within(puppet.contactPayloadDirty('c1'), 1_000, 'contactPayloadDirty()')
    assert.equal(puppet.listenerCount('dirty'), listeners, 'the echo listener is removed')
  } finally {
    await puppet.stop()
  }
})

test('stop() ends a pending dirty-await at once and removes its listener', async () => {
  const puppet = new PuppetDirtyNoEcho()
  // Counted before start(): stop() also removes the cache's own `dirty` listener.
  const idleListeners = puppet.listenerCount('dirty')
  await puppet.start()
  puppet.login('user-dirty')
  const listeners = puppet.listenerCount('dirty')

  let settled = false
  const pending = puppet.roomPayloadDirty('r1').finally(() => { settled = true })
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.equal(settled, false, 'without an echo the dirty-await is still waiting')
  assert.equal(puppet.listenerCount('dirty'), listeners + 1)

  // Without the lifecycle tie the wait ran its full 5 s echo timeout.
  await within(Promise.all([ puppet.stop(), pending ]), 1_000, 'stop() with a pending dirty-await')
  assert.equal(puppet.listenerCount('dirty'), idleListeners, 'no dirty listener outlives stop()')
})

test('a failed dirtyPayload() request rejects the dirty-await with its error', async () => {
  const puppet = new PuppetDirtyNoEcho()
  const failure = new GError('dirty request failed', { code: Code.Unavailable })
  puppet.answer = () => Promise.reject(failure)
  await puppet.start()
  try {
    puppet.login('user-dirty')
    const listeners = puppet.listenerCount('dirty')
    await assert.rejects(within(puppet.contactPayloadDirty('c1'), 1_000, 'contactPayloadDirty()'), error => error === failure)
    assert.equal(puppet.listenerCount('dirty'), listeners, 'the echo listener is removed')
  } finally {
    await puppet.stop()
  }
})

test('a dirty-await on a logged-in puppet that is not running purges and returns without waiting', async () => {
  const puppet = new PuppetDirtyNoEcho()
  // Logged in but never started: the call passes the login guard and reaches
  // lifecycle admission, which refuses it.
  puppet.login('user-dirty')
  await puppet.contactPayload('c1')
  assert.ok(puppet.contactPayloadCache('c1'), 'the payload is cached before the dirty call')

  await within(puppet.contactPayloadDirty('c1'), 1_000, 'contactPayloadDirty() on a stopped puppet')
  assert.equal(puppet.contactPayloadCache('c1'), undefined, 'the entry is purged although no echo can come')
})

test('a dirtyPayload() override that throws synchronously rejects the dirty-await and cleans up', async () => {
  const puppet = new PuppetDirtyNoEcho()
  const failure = new GError('dirty request threw', { code: Code.Internal })
  puppet.answer = () => { throw failure }
  await puppet.start()
  try {
    puppet.login('user-dirty')
    const listeners = puppet.listenerCount('dirty')
    await assert.rejects(within(puppet.contactPayloadDirty('c1'), 1_000, 'contactPayloadDirty()'), error => error === failure)
    assert.equal(puppet.listenerCount('dirty'), listeners, 'the echo listener is removed')
  } finally {
    await puppet.stop()
  }
})

test('a provider TimeoutPromiseGError is a failed request, not a missing echo', async () => {
  const puppet = new PuppetDirtyNoEcho()
  const failure = new PUPPET.helpers.TimeoutPromiseGError(10)
  puppet.answer = () => Promise.reject(failure)
  await puppet.start()
  try {
    puppet.login('user-dirty')
    await assert.rejects(within(puppet.contactPayloadDirty('c1'), 1_000, 'contactPayloadDirty()'), error => error === failure)
  } finally {
    await puppet.stop()
  }
})

test('an operation interrupted by stop() never reads the stale payload after a dirty-await', async () => {
  const puppet = new PuppetDirtyNoEcho()
  await puppet.start()
  puppet.login('user-dirty')
  await puppet.contactPayload('c1')
  assert.ok(puppet.contactPayloadCache('c1'), 'the payload is cached before the dirty call')

  // Like Contact.sync(): dirty, then read back inside the same operation.
  // stop() drains this operation before it clears the cache.
  const readBack = puppet.operation(async () => {
    await puppet.contactPayloadDirty('c1')
    return puppet.contactPayloadCache('c1')
  })
  await new Promise(resolve => setTimeout(resolve, 10))

  const [ , cached ] = await within(Promise.all([ puppet.stop(), readBack ]), 1_000, 'stop() with a pending dirty-await')
  assert.equal(cached, undefined, 'the stale entry is purged before the dirty-await resolves')
})

test('room member invalidation is lazy and scoped to the requested pair or room', { timeout: 10000 }, async t => {
  const puppet = new PuppetTest()
  t.after(() => puppet.stop())
  await puppet.start()
  puppet.login('self')

  let reads = 0
  t.mock.method(puppet, 'roomMemberRawPayload', async (_room: string, id: string) => ({
    avatar: '',
    id,
    name: id,
    roomAlias: String(++reads),
  }))
  t.mock.method(puppet, 'roomMemberRawPayloadParser', async (raw: PUPPET.payloads.RoomMember) => raw)

  const alias = async (room: string, id: string) => (await puppet.roomMemberPayload(room, id)).roomAlias
  await assert.rejects(puppet.roomMemberPayloadDirty('team', ''), /no id/)
  await assert.rejects(puppet.roomMemberPayloadDirty(''), /no id/)
  const [ alice, bob ] = await Promise.all([ alias('team', 'alice'), alias('team', 'bob') ])
  const other = await alias('other', 'alice')

  await puppet.roomMemberPayloadDirty('team', 'alice')
  assert.equal(reads, 3)
  assert.equal(await alias('team', 'bob'), bob)
  assert.equal(await alias('other', 'alice'), other)
  assert.notEqual(await alias('team', 'alice'), alice)
  assert.equal(reads, 4)

  await puppet.roomMemberPayloadDirty('team')
  assert.equal(reads, 4)
  assert.notEqual(await alias('team', 'bob'), bob)
  assert.equal(await alias('other', 'alice'), other)
})
