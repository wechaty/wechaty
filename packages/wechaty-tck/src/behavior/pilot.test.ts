/** Real mock sessions guard split outcomes against lost actions and hidden events. */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import mock from '../presets/mock.ts'
import { decline, invite, observe, pause, text, type Status, type Trial } from './pilot.ts'
import { types } from 'wechaty'
import { Code, GError } from 'gerror'

/** Restrict each fault to a fresh, disposable account. */
async function sample (run: (t: Trial) => Promise<void>, alter?: (t: Trial) => void, skip = '') {
  await using session = await mock.createSession()
  const ac = new AbortController()
  const results: Record<string, Status> = {}
  const trial: Trial = {
    cfg: mock, session, signal: ac.signal, timeout: 300,
    selected: id => id !== skip,
    record: (id, status) => { results[id] = status },
  }
  try {
    alter?.(trial)
    await run(trial)
    return results
  } finally {
    ac.abort()
  }
}

test('direct delivery and reply survive void returns, silent sends fail', async () => {
  assert.deepEqual(await sample(text, ({ session }) => {
    const send = session.bot.puppet.messageSendText.bind(session.bot.puppet)
    session.bot.puppet.messageSendText = async (...args) => { await send(...args) }
  }), { 'MSG-TEXT-01': 'PASS', 'MSG-REPLY-01': 'PASS' })
  const lost = await sample(text, ({ session }) => {
    session.bot.puppet.messageSendText = async () => { session.world!.responder.say('tck:dong').to(session.world!.botUser) }
  })
  assert.deepEqual(lost, { 'MSG-TEXT-01': 'FAIL', 'MSG-REPLY-01': 'FAIL' })
})

test('missing join event leaves independent state intact', async () => {
  const hide = ({ session }: Trial) => {
    session.bot.addEventListener('room-join', e => e.stopImmediatePropagation())
  }
  const expected = { 'ROOM-INV-01': 'PASS', 'ROOM-JOIN-01': 'PASS', 'ROOM-MEMBER-01': 'PASS' }
  assert.deepEqual(await sample(invite, hide), { ...expected, 'ROOM-JOIN-EVENT-01': 'FAIL' })
  assert.deepEqual(await sample(invite, hide, 'ROOM-JOIN-EVENT-01'), expected)
})

test('a silent friendship request cannot establish either negative', async () => {
  assert.deepEqual(await sample(decline, ({ session }) => {
    session.bot.puppet.friendshipAdd = async () => {}
  }), { 'FRIEND-DELIVERY-04': 'FAIL' })
  const falseConfirm = await sample(decline, ({ session }) => {
    const w = session.world!
    w.decliner.on('friend-request', () => w.mocker.receiveFriendship(w.decliner, 'oops', types.Friendship.Confirm))
  })
  assert.equal(falseConfirm['FRIEND-04'], 'FAIL')
  for (const code of [Code.Unavailable, Code.Unimplemented]) {
    const blocked = await sample(decline, ({ session }) => {
      session.bot.puppet.friendshipAdd = async () => { throw new GError('fault', { code }) }
    })
    assert.deepEqual(blocked, { 'FRIEND-DELIVERY-04': 'FAIL' })
  }
})

test('stalled and late checks cannot pass after their own deadline', { timeout: 3000 }, async () => {
  for (const check of [() => new Promise<boolean>(() => {}), async () => { await pause(60); return true }]) {
    const report = await sample(async t => {
      await observe({ ...t, timeout: 10 }, 'slow', check)
    })
    assert.equal(report['slow'], 'FAIL')
  }
})

test('aborting a witnessed request invalidates both negative observations', async () => {
  const ac = new AbortController()
  const values = await sample(async t => {
    await decline({ ...t, signal: ac.signal, record (id, status) { t.record(id, status); setTimeout(() => ac.abort(), 20) } })
  })
  assert.deepEqual(values, { 'FRIEND-DELIVERY-04': 'PASS' })
})

test('wrong inviter fails only the event, a rejected refresh fails only membership', async () => {
  for (const fail of ['ROOM-JOIN-EVENT-01', 'ROOM-MEMBER-01']) {
    const values = await sample(invite, t => {
      const { session } = t
      if (fail === 'ROOM-JOIN-EVENT-01') {
        session.bot.addEventListener('room-join', e => {
          Object.defineProperty(e, 'detail', { value: { ...e.detail, inviter: { id: 'iris' } } })
        })
      } else {
        t.cfg = { ...mock, async inviteToRoom (room, contact) {
          await mock.inviteToRoom!(room, contact)
          room.has = async () => { throw new GError('refresh') }
        } }
      }
    })
    assert.equal(Object.keys(values).length, 4)
    assert.deepEqual(Object.keys(values).filter(id => values[id] !== 'PASS'), [fail])
  }
})

test('the first unexpected friendship cannot be erased by a later refresh', async () => {
  let reads = 0
  const r = await sample(decline, t => {
    const lookup = t.cfg.findDecliner!
    t.cfg = { ...t.cfg, async findDecliner (bot) {
      const dave = await lookup(bot)
      dave.friend = () => ++reads === 1
      return dave
    } }
  })
  assert.equal(r['FRIEND-STATE-04'], 'FAIL')
  assert.equal(reads, 1)
})
