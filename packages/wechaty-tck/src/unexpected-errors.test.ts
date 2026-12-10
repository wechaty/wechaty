/**
 * Unit tests for the unexpected-error ledger (`unexpected-errors.ts`,
 * RFC #3315 C1 report-only): what is counted, what a capture window excludes,
 * and the grouped report.
 *
 * The ledger is module-global and Deno runs every test file in one process,
 * so each test uses its own bots and unique messages and reads only its groups.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { Code, GError } from 'gerror'
import { Wechaty } from 'wechaty'

import { captureBotError } from './helpers.ts'
import {
  expectingErrors,
  unexpectedErrorReport,
  watchUnexpectedErrors,
} from './unexpected-errors.ts'

/** The ledger's count for `message`, 0 when it was never seen. */
function countOf (message: string): number {
  return unexpectedErrorReport().groups.find(group => group.message === message)?.count ?? 0
}

test('a watched bot\'s error events are counted and grouped by code and message', () => {
  const bot = new Wechaty()
  watchUnexpectedErrors(bot)
  bot.emitError(new GError('ledger-grouped', { code: Code.Internal }))
  bot.emitError(new GError('ledger-grouped', { code: Code.Internal }))
  bot.emitError(new GError('ledger-grouped', { code: Code.NotFound }))

  const groups = unexpectedErrorReport().groups.filter(group => group.message === 'ledger-grouped')
  assert.deepEqual(groups, [
    { code: Code.Internal, codeName: 'Internal', count: 2, message: 'ledger-grouped' },
    { code: Code.NotFound, codeName: 'NotFound', count: 1, message: 'ledger-grouped' },
  ])
})

test('watching a bot twice still counts each event once, and unwatched bots are ignored', () => {
  const bot = new Wechaty()
  watchUnexpectedErrors(bot)
  watchUnexpectedErrors(bot)
  bot.emitError(new GError('ledger-idempotent', { code: Code.Unknown }))
  assert.equal(countOf('ledger-idempotent'), 1)

  new Wechaty().emitError(new GError('ledger-unwatched', { code: Code.Unknown }))
  assert.equal(countOf('ledger-unwatched'), 0)
})

test('errors inside a capture window are expected, also when nested or rejected', async () => {
  const bot = new Wechaty()
  watchUnexpectedErrors(bot)

  await expectingErrors(bot, async () => {
    await expectingErrors(bot, async () => {
      bot.emitError(new GError('ledger-nested', { code: Code.Unknown }))
    })
    bot.emitError(new GError('ledger-outer', { code: Code.Unknown }))
  })
  await assert.rejects(expectingErrors(bot, async () => {
    bot.emitError(new GError('ledger-rejected', { code: Code.Unknown }))
    throw new Error('the test failed')
  }))
  assert.equal(countOf('ledger-nested') + countOf('ledger-outer') + countOf('ledger-rejected'), 0)

  // The windows are closed again.
  bot.emitError(new GError('ledger-after-window', { code: Code.Unknown }))
  assert.equal(countOf('ledger-after-window'), 1)
})

test('a capture window covers only its own bot', async () => {
  const captured = new Wechaty()
  const other = new Wechaty()
  watchUnexpectedErrors(captured)
  watchUnexpectedErrors(other)
  await expectingErrors(captured, async () => {
    other.emitError(new GError('ledger-other-bot', { code: Code.Unknown }))
  })
  assert.equal(countOf('ledger-other-bot'), 1)
})

test('captureBotError() rethrows the error it captured, and the ledger does not count it', async () => {
  const bot = new Wechaty()
  watchUnexpectedErrors(bot)
  const failure = new GError('ledger-captured', { code: Code.Unimplemented })
  await assert.rejects(
    captureBotError(bot, async () => { bot.emitError(failure) }),
    error => error === failure,
  )
  assert.equal(countOf('ledger-captured'), 0)
})

test('the report is a snapshot', () => {
  const bot = new Wechaty()
  watchUnexpectedErrors(bot)
  bot.emitError(new GError('ledger-snapshot', { code: Code.Unknown }))
  const before = unexpectedErrorReport()
  bot.emitError(new GError('ledger-snapshot', { code: Code.Unknown }))
  assert.equal(before.groups.find(group => group.message === 'ledger-snapshot')?.count, 1)
  assert.equal(countOf('ledger-snapshot'), 2)
  assert.equal(before.count, before.groups.reduce((total, group) => total + group.count, 0))
})
