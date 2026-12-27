/** Faults must be observable even with successful room setup and local echoes. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import mock from '../presets/mock.ts'
import { execute } from './runner.ts'
import { rooms } from './rooms.ts'

test('silent invitations, mentions, removal and topic writes fail independently', async () => {
  const called = new Set<string>()
  const cfg = { ...mock, timeout: 250, async createSession () {
    const s = await mock.createSession()
    const p = s.bot.puppet
    p.roomAdd = async () => { called.add('roomAdd') }
    p.messageSendText = async () => { called.add('messageSendText') }
    p.roomDel = async () => { called.add('roomDel') }
    const read = p.roomTopic.bind(p)
    Object.assign(p, { roomTopic: async (id: string, topic?: string) => { if (topic) called.add('topic'); return read(id) } })
    return s
  } }
  const result = await execute(cfg, rooms.flatMap(s => s.ids), rooms, /ROOM-(INV-02|MSG-01|MOD-01|META-01|DECLINE|NO-JOIN)/)
  assert.deepEqual([...called].sort(), ['messageSendText','roomAdd','roomDel','topic'])
  assert.deepEqual(result.errors, [])
  assert.equal(result.results.filter(r => r.status === 'FAIL').length, 4)
  assert.deepEqual(result.results.filter(r => r.status === 'NOT_RUN').map(r => r.id), ['ROOM-DECLINE','ROOM-NO-JOIN'])
})

test('all 20 room checks run on disposable mock fixtures', async () => {
  const r = await execute(mock, rooms.flatMap(s => s.ids), rooms)
  assert.deepEqual(r.errors, [])
  assert.deepEqual(r.results.filter(c => c.status !== 'PASS'), [])
  assert.equal(r.results.length, 20)
})
