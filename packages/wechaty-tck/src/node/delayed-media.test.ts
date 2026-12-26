/**
 * Exercise the TCK attachment path against delayed SDK visibility (#3419).
 * Only the sender's lookup lags. Count real PuppetMock sends and verify
 * the original attachment is readable once the provider catches up.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { FileBox } from 'file-box'
import { Code, GError } from 'gerror'

import mockPreset from '../presets/mock.ts'

test('a delayed attachment is read again and sent exactly once', { timeout: 10_000 }, async () => {
  await using session = await mockPreset.createSession()
  const responder = await mockPreset.findResponder(session.bot)
  const puppet = session.bot.puppet
  const send = puppet.messageSendFile.bind(puppet)
  const read = puppet.messagePayload.bind(puppet)
  let sends = 0
  let reads = 0
  let sentId: string | void = undefined
  puppet.messageSendFile = async (to, file) => {
    sends++
    sentId = await send(to, file)
    return sentId
  }
  puppet.messagePayload = async id => {
    if (id === sentId && ++reads <= 2) {
      throw new GError('attachment still indexing', { code: Code.NotFound })
    }
    return read(id)
  }

  const message = await responder.say(FileBox.fromBase64(btoa('delayed attachment'), 'delayed.txt'))
  assert.equal(sends, 1)
  assert.ok(message, 'a known send id must survive a transient lookup miss')
  assert.equal(message.id, sentId)
  assert.ok(reads >= 3)
  const attachment = await message.toFileBox()
  assert.equal(new TextDecoder().decode(await attachment.toBuffer()), 'delayed attachment')
})
