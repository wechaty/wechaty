/**
 * Unit tests for the TCK adapter registry (`context.ts`): adapters are stored
 * and returned unchanged, so class-based adapters with `#private` state and
 * frozen adapters keep working, and `createTCKSession()` watches every
 * session's bot for unexpected errors (RFC #3315 C1).
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { Code, GError } from 'gerror'
import type { Contact, Wechaty } from 'wechaty'

import { createTCKSession, getTCKConfig, setTCKConfig } from './context.ts'
import mockPreset from './presets/mock.ts'
import type { WechatyTCKAdapter, WechatyTCKSession } from './types.ts'
import { unexpectedErrorReport } from './unexpected-errors.ts'

/** A class-based adapter whose methods depend on `#private` state and on `this`. */
class PrivateStateAdapter implements WechatyTCKAdapter {

  name = 'private-state-adapter'
  timeoutSeconds = 5
  #sessions = 0
  #responderLookups = 0

  get sessions (): number { return this.#sessions }
  get responderLookups (): number { return this.#responderLookups }

  async createSession (options?: { autoLogin?: boolean }): Promise<WechatyTCKSession> {
    this.#sessions++
    return mockPreset.createSession(options)
  }

  findResponder (bot: Wechaty): Promise<Contact> {
    this.#responderLookups++
    return mockPreset.findResponder(bot)
  }

}

/** The ledger's count for `message`, 0 when it was never seen. */
function countOf (message: string): number {
  return unexpectedErrorReport().groups.find(group => group.message === message)?.count ?? 0
}

test('a class-based adapter with #private state is used unchanged, and its session bot is watched', async () => {
  const adapter = new PrivateStateAdapter()
  setTCKConfig(adapter)
  try {
    assert.equal(getTCKConfig(), adapter, 'the registry returns the adapter itself')

    await using handle = await createTCKSession()
    const { session } = handle
    assert.equal(adapter.sessions, 1, 'createSession() ran on the adapter')

    // Called the way the suites call it: on the registered adapter.
    const responder = await getTCKConfig().findResponder(session.bot)
    assert.ok(responder)
    assert.equal(adapter.responderLookups, 1, 'findResponder() reached the #private state')

    session.bot.emitError(new GError('context-private-adapter', { code: Code.Internal }))
    assert.equal(countOf('context-private-adapter'), 1, 'the session bot is watched')
  } finally {
    setTCKConfig(mockPreset)
  }
})

test('a frozen adapter can be registered and opens watched sessions', async () => {
  const adapter: WechatyTCKAdapter = Object.freeze({ ...mockPreset, name: 'frozen-adapter' })
  setTCKConfig(adapter)
  try {
    assert.equal(getTCKConfig(), adapter)
    await using handle = await createTCKSession()
    const { session } = handle
    session.bot.emitError(new GError('context-frozen-adapter', { code: Code.Internal }))
    assert.equal(countOf('context-frozen-adapter'), 1)
  } finally {
    setTCKConfig(mockPreset)
  }
})
