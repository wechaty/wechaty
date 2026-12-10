/**
 * Unit tests for the TCK adapter registry (`context.ts`): the active adapter
 * keeps everything the caller registered, and every session's bot is watched
 * by the unexpected-error ledger (RFC #3315 C1).
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { Code, GError } from 'gerror'
import type { Contact, Wechaty } from 'wechaty'

import { getTCKConfig, setTCKConfig } from './context.ts'
import mockPreset from './presets/mock.ts'
import type { WechatyTCKAdapter, WechatyTCKSession } from './types.ts'
import { unexpectedErrorReport } from './unexpected-errors.ts'

/** A class-based adapter: its methods live on the prototype, not as own properties. */
class ClassAdapter implements WechatyTCKAdapter {

  name = 'class-adapter'
  timeoutSeconds = 5
  sessions: WechatyTCKSession[] = []

  async createSession (options?: { autoLogin?: boolean }): Promise<WechatyTCKSession> {
    const session = await mockPreset.createSession(options)
    this.sessions.push(session)
    return session
  }

  findResponder (bot: Wechaty): Promise<Contact> {
    return mockPreset.findResponder(bot)
  }

}

test('setTCKConfig() keeps a class-based adapter\'s methods and this, and watches each session\'s bot', async () => {
  const adapter = new ClassAdapter()
  setTCKConfig(adapter)
  try {
    const cfg = getTCKConfig()
    assert.equal(cfg.name, 'class-adapter')
    assert.equal(cfg.findResponder, ClassAdapter.prototype.findResponder, 'prototype methods are inherited')

    await using session = await cfg.createSession()
    assert.equal(adapter.sessions.length, 1, 'createSession() ran with the adapter as this')

    session.bot.emitError(new GError('context-watched', { code: Code.Internal }))
    const group = unexpectedErrorReport().groups.find(g => g.message === 'context-watched')
    assert.equal(group?.count, 1, 'the session bot is watched')
  } finally {
    setTCKConfig(mockPreset)
  }
})
