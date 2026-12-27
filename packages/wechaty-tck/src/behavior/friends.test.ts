/** An unobservable delivery must not block independent state or confirmation.
 * Known participant IDs also keep search faults out of incoming requests. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import mock from '../presets/mock.ts'
import { execute } from './runner.ts'
import { friends } from './friends.ts'

const ids = friends.flatMap(s => s.ids)

test('independent search, delivery, confirmation, acceptance and state', async () => {
  const full = await execute(mock, ids, friends)
  assert.deepEqual(full.errors, [])
  assert.equal(full.results.filter(r => r.status === 'PASS').length, 7)
  const r = await execute({ ...mock, async createSession () {
    const s = await mock.createSession()
    delete s.observeFriendRequest
    s.bot.puppet.friendshipSearchHandle = async () => null
    s.bot.puppet.friendshipSearchPhone = async () => null
    return s
  } }, ids, friends)
  assert.deepEqual(r.results.map(v => v.status), ['FAIL','FAIL','NOT_RUN','PASS','PASS','PASS','PASS'])
})

test('handle fallback and inbound events work without phone search or a fixture ID', async () => {
  const r = await execute({ ...mock,
    friendSearchTarget: { handle: 'sara_wx', name: 'Sara', phone: '+15550199' },
    inboundFriendTarget: { name: 'Sara' },
    async createSession () {
      const s = await mock.createSession()
      s.bot.puppet.friendshipSearchPhone = async () => { throw new Error('unavailable') }
      return s
    },
  }, ids, friends, /^FRIEND-(02|03)$/)
  assert.deepEqual(r.results.map(x => x.status), ['PASS','PASS'])
})
