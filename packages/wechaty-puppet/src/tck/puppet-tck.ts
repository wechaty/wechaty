/**
 * Puppet Technology Compatibility Kit (`runPuppetTCK`) — Executable SPI Contract Suites.
 *
 * Why this module exists:
 * Defines the canonical Layer 1 black-box contract suites (Lifecycle & State
 * Transitions, Pre-Login/Error Boundaries, Event Stream & DTO Purity,
 * Cooperative Cancellation, and Authenticated Domain Compliance) for any
 * `wechaty-puppet` provider, aligned with wechaty/wechaty#3269.
 *
 * Architectural boundaries:
 * Uses only `node:test`, `node:assert/strict`, `file-box`, and `wechaty-puppet`
 * + WinterTC Web Standards (`AbortController`, `AbortSignal`) so it runs
 * identically on Node.js >=26 and Deno >=2.9 with zero `Wechaty` or `MockWorld`
 * dependencies.
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { FileBox } from 'file-box'

import * as PUPPET from '../mods/mod.ts'

/**
 * Options for authenticated-mode SPI discovery and optional mock preparation.
 */
export interface PuppetTCKAuthenticatedOptions {
  /** Timeout in milliseconds for `puppet.ready()` during authenticated setup (default `3_000`). */
  loginTimeoutMs?: number
  /** Optional mock/test setup hook run after `start()` to log in and seed data. */
  prepare?: (puppet: PUPPET.Puppet) => Promise<void>
  /** Optional selector choosing a test contact ID from `puppet.contactList()`. */
  selectTestContact?: (contactIds: string[], puppet: PUPPET.Puppet) => Promise<string>
  /** Optional selector choosing a test room ID from `puppet.roomList()`. */
  selectTestRoom?: (roomIds: string[], puppet: PUPPET.Puppet) => Promise<string>
}

/**
 * Configuration for running the Puppet TCK against a provider implementation.
 */
export interface PuppetTCKOptions {
  /** Human-readable provider name shown in test suite output. */
  name: string
  /** Factory creating a fresh puppet instance for each test case. */
  createPuppet: (options?: PUPPET.PuppetOptions) => PUPPET.Puppet
  /**
   * Optional factory creating a puppet whose `onStart()` hangs until its
   * `AbortSignal` fires or `stop()` is called, used to verify `C-DEADLOCK-01`.
   * May be async and may return `{ puppet, entered }` so the test awaits entry
   * into `onStart()` before calling `stop()`.
   */
  createHangingPuppet?: (options?: PUPPET.PuppetOptions) =>
    | Promise<PUPPET.Puppet | { puppet: PUPPET.Puppet; entered?: Promise<void> }>
    | PUPPET.Puppet
    | { puppet: PUPPET.Puppet; entered?: Promise<void> }
  /**
   * - Omitted: Minimal/Tier A mode (offline lifecycle, events, cancellation).
   * - Provided: Authenticated mode — runs optional `prepare`, awaits `ready()`,
   *   and discovers `userId`, `contactId`, and `roomId` via the Puppet SPI.
   */
  authenticated?: boolean | PuppetTCKAuthenticatedOptions
}

const TCK_TEST_TIMEOUT_MS = 10_000

/**
 * Bounds `promise` with a `setTimeout` watchdog that is always cleared in
 * `finally`. Rejects on timeout without cancelling the underlying `promise`,
 * and absorbs post-timeout rejections so teardown never surfaces unhandled
 * promise rejections.
 */
const withWatchdog = async <T>(promise: Promise<T>, timeoutMs = 3_000, label = 'operation'): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          promise.catch(() => undefined)
          reject(new Error(`${label} timed out after ${timeoutMs}ms`))
        }, timeoutMs)
      }),
    ])
  } finally {
    if (timer !== undefined) clearTimeout(timer)
  }
}

/**
 * Runs optional `auth.prepare(puppet)`, awaits `puppet.ready()`, and discovers
 * `userId`, one non-self `contactId`, and one `roomId` via the Puppet SPI.
 * Subsequent TCK tests mutate the returned `contactId` and `roomId` (e.g.
 * `contactAlias`, `roomAdd`/`roomDel`, `messageSend*`). Throws if the account
 * has no non-self contact or no room.
 */
const discoverAuthenticated = async (
  puppet: PUPPET.Puppet,
  auth: PuppetTCKAuthenticatedOptions,
): Promise<{ userId: string; contactId: string; roomId: string }> => {
  const timeoutMs = auth.loginTimeoutMs ?? 3_000
  if (auth.prepare) {
    await withWatchdog(auth.prepare(puppet), timeoutMs, 'auth.prepare()')
  }
  await withWatchdog(puppet.ready(), timeoutMs, 'puppet.ready()')

  const userId = puppet.currentUserId
  const contactIds = await withWatchdog(puppet.contactList(), timeoutMs, 'puppet.contactList()')
  const contactId = auth.selectTestContact
    ? await withWatchdog(auth.selectTestContact(contactIds, puppet), timeoutMs, 'auth.selectTestContact()')
    : contactIds.find((id) => id !== userId)
  if (!contactId) {
    throw new Error('Puppet TCK authenticated discovery requires at least one non-self contact')
  }

  const roomIds = await withWatchdog(puppet.roomList(), timeoutMs, 'puppet.roomList()')
  const roomId = auth.selectTestRoom
    ? await withWatchdog(auth.selectTestRoom(roomIds, puppet), timeoutMs, 'auth.selectTestRoom()')
    : roomIds[0]
  if (!roomId) {
    throw new Error('Puppet TCK authenticated discovery requires at least one room')
  }

  return { contactId, roomId, userId }
}

/**
 * Registers the Puppet TCK contract suites using `node:test` against the
 * supplied puppet factory.
 *
 * @param options - Provider name, puppet factory, and optional hooks.
 */
export function runPuppetTCK (options: PuppetTCKOptions): void {
  const { name, createPuppet, createHangingPuppet, authenticated } = options
  const authConfig: PuppetTCKAuthenticatedOptions | undefined = authenticated === true
    ? {}
    : authenticated || undefined

  const registerStop = (t: { after: (fn: () => Promise<void> | void) => void }, puppet: PUPPET.Puppet, label: string): void => {
    t.after(async () => {
      await withWatchdog(puppet.stop().catch(() => undefined), 3_000, `${label} cleanup`)
    })
  }

  describe(`Puppet TCK: ${name}`, () => {
    /**
     * Category 1A: Lifecycle & State Transitions
     */
    describe('Suite 1: Lifecycle & State Transitions', () => {
      test('C-START-01 & C-STOP-01: start() commits running and stop() unwinds cleanly', { timeout: TCK_TEST_TIMEOUT_MS }, async (t) => {
        const puppet = createPuppet()
        registerStop(t, puppet, 'C-START-01')

        assert.equal(puppet.isStopped, true, 'new puppet starts in stopped state')
        await puppet.start()
        assert.equal(puppet.isRunning, true, 'puppet reaches running state after start()')

        await puppet.stop()
        assert.equal(puppet.isStopped, true, 'puppet returns to stopped state after stop()')
      })

      test('C-RESTART-01: restart() transitions running -> stopping -> starting -> running', { timeout: TCK_TEST_TIMEOUT_MS }, async (t) => {
        const puppet = createPuppet()
        registerStop(t, puppet, 'C-RESTART-01')

        await puppet.start()
        assert.equal(puppet.isRunning, true)

        await puppet.restart()
        assert.equal(puppet.isRunning, true, 'puppet is running after restart()')
      })

      test('C-COND-01: ready() and isLoggedIn reset across generations', { timeout: TCK_TEST_TIMEOUT_MS }, async (t) => {
        if (!authConfig) {
          t.skip('C-COND-01 requires authenticated mode')
          return
        }
        const puppet = createPuppet()
        registerStop(t, puppet, 'C-COND-01')

        const preStartReady = puppet.ready()
        preStartReady.catch(() => undefined)
        await puppet.start()
        await discoverAuthenticated(puppet, authConfig)
        await withWatchdog(preStartReady, authConfig.loginTimeoutMs ?? 3_000, 'C-COND-01 first ready()')
        assert.equal(puppet.isLoggedIn, true, 'logged in during first generation')

        await puppet.stop()
        assert.equal(puppet.isLoggedIn, false, 'isLoggedIn resets after stop()')

        const nextGenReady = puppet.ready()
        nextGenReady.catch(() => undefined)
        await puppet.start()
        await discoverAuthenticated(puppet, authConfig)
        await withWatchdog(nextGenReady, authConfig.loginTimeoutMs ?? 3_000, 'C-COND-01 second ready()')
        assert.equal(puppet.isLoggedIn, true, 'ready() settles on second generation')
      })

      if (createHangingPuppet) {
        test('C-DEADLOCK-01: stop() unblocks a hanging onStart() without deadlocking', { timeout: 5_000 }, async (t) => {
          const created = await createHangingPuppet()
          const puppet = 'puppet' in created ? created.puppet : created
          const entered = 'puppet' in created ? created.entered : undefined

          t.after(async () => {
            await withWatchdog(puppet.stop().catch(() => undefined), 3_000, 'C-DEADLOCK-01 cleanup')
          })

          const startPromise = puppet.start().catch((err: unknown) => err)
          if (entered) {
            await withWatchdog(entered, 3_000, 'onStart() entry barrier')
          }
          await withWatchdog(puppet.stop(), 3_000, 'puppet.stop()')
          const result = await withWatchdog(startPromise, 3_000, 'puppet.start()')

          assert.ok(result instanceof Error || result === undefined, 'start() settles on stop()')
          assert.equal(puppet.isStopped, true, 'puppet reaches stopped state without deadlocking')
        })
      }
    })

    /**
     * Category 1B: Pre-Login / Logged-Out & Error Boundaries
     */
    describe('Suite 2: Pre-Login / Logged-Out & Error Boundaries', () => {
      test('C-AUTH-01 & C-AUTH-02: logged-out writes reject and safe reads return arrays', { timeout: TCK_TEST_TIMEOUT_MS }, async (t) => {
        const puppet = createPuppet()
        registerStop(t, puppet, 'C-AUTH')

        await puppet.start()
        if (puppet.isLoggedIn) {
          await puppet.logout()
        }

        await assert.rejects(async () => puppet.contactSelfName('tck-x'), 'contactSelfName rejects when logged out')
        await assert.rejects(async () => puppet.messageSendText('tck-peer', 'hi'), 'messageSendText rejects when logged out')

        const contacts = await puppet.contactList()
        const rooms = await puppet.roomList()
        assert.ok(Array.isArray(contacts), 'contactList() returns an array when logged out')
        assert.ok(Array.isArray(rooms), 'roomList() returns an array when logged out')
      })

      if (authConfig) {
        test('C-ERR-01: unknown IDs reject cleanly', { timeout: TCK_TEST_TIMEOUT_MS }, async (t) => {
          const puppet = createPuppet()
          registerStop(t, puppet, 'C-ERR')

          await puppet.start()
          await discoverAuthenticated(puppet, authConfig)

          await assert.rejects(async () => puppet.contactPayload('non-existent-contact-id'), 'unknown contactId rejects')
          await assert.rejects(async () => puppet.roomPayload('non-existent-room-id'), 'unknown roomId rejects')
          await assert.rejects(async () => puppet.messagePayload('non-existent-message-id'), 'unknown messageId rejects')
          await assert.rejects(async () => puppet.roomInvitationPayload('missing-inv'), 'unknown roomInvitation rejects')
          await assert.rejects(async () => puppet.friendshipPayload('missing-friendship'), 'unknown friendship rejects')
        })

        test('C-PAGINATE-01: invalid pagination inputs and unknown postId reject cleanly', { timeout: TCK_TEST_TIMEOUT_MS }, async (t) => {
          const puppet = createPuppet()
          registerStop(t, puppet, 'C-PAGINATE')

          await puppet.start()
          await discoverAuthenticated(puppet, authConfig)

          try {
            await puppet.postSearch({}, { pageSize: 0 })
            assert.fail('postSearch should reject pageSize <= 0')
          } catch (err) {
            if (err instanceof assert.AssertionError) throw err
            if (err instanceof Error && err.message.includes('Unsupported API')) {
              t.skip('Post/Tap SPI not supported')
              return
            }
          }

          try {
            await puppet.tapSearch('missing-post')
            assert.fail('tapSearch should reject unknown postId')
          } catch (err) {
            if (err instanceof assert.AssertionError) throw err
            if (err instanceof Error && err.message.includes('Unsupported API')) {
              t.skip('Post/Tap SPI not supported')
              return
            }
          }
        })
      }
    })

    /**
     * Category 1C: Event Stream & DTO Purity
     */
    describe('Suite 3: Event Stream & DTO Purity', () => {
      test('C-EVENT-01: error events emit serializable error payloads', { timeout: TCK_TEST_TIMEOUT_MS }, async (t) => {
        const puppet = createPuppet()
        registerStop(t, puppet, 'C-EVENT-01')

        await puppet.start()
        const errorFuture = puppet.next('error')
        puppet.dispatchEvent(new PUPPET.WechatyEvent('error', {
          detail: { data: 'tck-error-dto', gerror: JSON.stringify({ message: 'tck-error' }) },
        }))

        const detail = await withWatchdog(errorFuture, 3_000, 'C-EVENT-01 error event')
        assert.doesNotThrow(() => JSON.stringify(detail), 'error detail is JSON-serializable')
      })

      test('C-EVENT-02: scan events carry valid ScanStatus transitions', { timeout: TCK_TEST_TIMEOUT_MS }, async (t) => {
        const puppet = createPuppet()
        registerStop(t, puppet, 'C-EVENT-02')

        await puppet.start()
        const seen: PUPPET.types.ScanStatus[] = []
        puppet.addEventListener('scan', ({ detail }) => {
          seen.push(detail.status)
        })

        for (const status of [
          PUPPET.types.ScanStatus.Waiting,
          PUPPET.types.ScanStatus.Scanned,
          PUPPET.types.ScanStatus.Confirmed,
        ]) {
          puppet.dispatchEvent(new PUPPET.WechatyEvent('scan', {
            detail: { qrcode: 'https://wechaty.js.org/qrcode/tck', status },
          }))
        }

        assert.deepEqual(seen, [
          PUPPET.types.ScanStatus.Waiting,
          PUPPET.types.ScanStatus.Scanned,
          PUPPET.types.ScanStatus.Confirmed,
        ])
      })

      if (authConfig) {
        test('C-EVENT-03: dirty invalidation fires before updated payload reads', { timeout: TCK_TEST_TIMEOUT_MS }, async (t) => {
          const puppet = createPuppet()
          registerStop(t, puppet, 'C-EVENT-03')

          await puppet.start()
          const { contactId } = await discoverAuthenticated(puppet, authConfig)
          const initialPayload = await puppet.contactPayload(contactId)
          const originalAlias = initialPayload.alias

          try {
            const dirtyFuture = puppet.next('dirty')
            await puppet.contactAlias(contactId, 'tck-updated-alias')
            const dirty = await withWatchdog(dirtyFuture, 3_000, 'C-EVENT-03 dirty event')
            assert.equal(dirty.payloadType, PUPPET.types.Payload.Contact)
            assert.equal(dirty.payloadId, contactId)
            // Allow async cache/store invalidation listeners to settle before re-reading
            await new Promise<void>((resolve) => setTimeout(resolve, 0))

            const refreshed = await puppet.contactPayload(contactId)
            assert.equal(refreshed.alias, 'tck-updated-alias')
          } finally {
            await puppet.contactAlias(contactId, originalAlias || null).catch(() => undefined)
          }
        })
      }
    })

    /**
     * Category 1D: Cooperative Cancellation Invariants
     */
    describe('Suite 4: Cooperative Cancellation Invariants', () => {
      test('C-CANCEL-01: pre-aborted AbortSignal rejects immediately', { timeout: TCK_TEST_TIMEOUT_MS }, async (t) => {
        const puppet = createPuppet()
        registerStop(t, puppet, 'C-CANCEL-01')

        await puppet.start()
        const reason = new Error('tck-pre-aborted')
        const signal = AbortSignal.abort(reason)

        await assert.rejects(
          () => puppet.next('message', { signal }),
          (err: unknown) => err === reason,
          'next() rejects with signal.reason',
        )

        await assert.rejects(
          () => puppet.ready({ signal }),
          (err: unknown) => err === reason,
          'ready() rejects with signal.reason',
        )
      })

      test('C-CANCEL-02: stop() drains active operations and rejects post-stop operations', { timeout: TCK_TEST_TIMEOUT_MS }, async (t) => {
        const puppet = createPuppet()
        registerStop(t, puppet, 'C-CANCEL-02')

        await puppet.start()

        let inFlightFinished = false
        let resolveGate!: () => void
        const gate = new Promise<void>((resolve) => {
          resolveGate = resolve
        })

        const opPromise = puppet.operation(async () => {
          await gate
          inFlightFinished = true
          return 'drained'
        })

        const stopPromise = puppet.stop()
        assert.equal(inFlightFinished, false, 'stop() waits for in-flight operation()')

        resolveGate()
        assert.equal(await withWatchdog(opPromise, 3_000, 'C-CANCEL-02 operation()'), 'drained')
        await withWatchdog(stopPromise, 3_000, 'C-CANCEL-02 stop()')

        await assert.rejects(
          () => puppet.operation(async () => 'should-fail'),
          'detached operation() after stop() rejects',
        )
      })
    })

    /**
     * Category 1E: Domain & Resource Compliance (authenticated mode)
     */
    if (authConfig) {
      describe('Suite 5: Domain & Resource Compliance', () => {
        test('C-CONTACTS-01 & C-CONTACTS-02: contactList() and contactPayload() contract', { timeout: TCK_TEST_TIMEOUT_MS }, async (t) => {
          const puppet = createPuppet()
          registerStop(t, puppet, 'C-CONTACTS')

          await puppet.start()
          const { contactId } = await discoverAuthenticated(puppet, authConfig)

          const ids = await puppet.contactList()
          assert.ok(Array.isArray(ids), 'contactList() returns an array')
          assert.ok(ids.includes(contactId), 'contactList() includes discovered contactId')

          const payload = await puppet.contactPayload(contactId)
          assert.equal(payload.id, contactId, 'contactPayload() returns matching id')
          assert.equal(typeof payload.name, 'string', 'contactPayload().name is a string')
        })

        test('C-ROOMS-01 & C-ROOMS-02: roomPayload() and roomAdd/roomDel symmetry', { timeout: TCK_TEST_TIMEOUT_MS }, async (t) => {
          const puppet = createPuppet()
          registerStop(t, puppet, 'C-ROOMS')

          await puppet.start()
          const { roomId, contactId } = await discoverAuthenticated(puppet, authConfig)

          const room = await puppet.roomPayload(roomId)
          assert.equal(room.id, roomId, 'roomPayload() returns matching id')

          const initialMembers = await puppet.roomMemberList(roomId)
          const wasMember = initialMembers.includes(contactId)
          try {
            if (wasMember) {
              await puppet.roomDel(roomId, contactId)
            }
            await puppet.roomAdd(roomId, contactId)
            const afterAdd = await puppet.roomMemberList(roomId)
            assert.ok(afterAdd.includes(contactId), 'roomAdd() adds contact to roomMemberList()')

            await puppet.roomDel(roomId, contactId)
            const afterDel = await puppet.roomMemberList(roomId)
            assert.equal(afterDel.includes(contactId), false, 'roomDel() removes contact from roomMemberList()')
          } finally {
            if (wasMember) {
              await puppet.roomAdd(roomId, contactId).catch(() => undefined)
            } else {
              await puppet.roomDel(roomId, contactId).catch(() => undefined)
            }
          }
        })

        test('C-MESSAGES-01 & C-MESSAGES-02: text, FileBox, forward, and recall contract', { timeout: TCK_TEST_TIMEOUT_MS }, async (t) => {
          const puppet = createPuppet()
          registerStop(t, puppet, 'C-MESSAGES')

          await puppet.start()
          const { contactId } = await discoverAuthenticated(puppet, authConfig)

          const messageId = await puppet.messageSendText(contactId, 'tck-ping')
          assert.equal(typeof messageId, 'string', 'messageSendText() returns a string')
          assert.ok((messageId as string).length > 0, 'messageSendText() returns a non-empty messageId')

          const fileMsgId = await puppet.messageSendFile(
            contactId,
            FileBox.fromBase64(btoa('tck-file'), 'tck.txt'),
          )
          assert.ok(
            fileMsgId === undefined || (typeof fileMsgId === 'string' && fileMsgId.length > 0),
            'messageSendFile() returns void or non-empty string messageId',
          )
          if (typeof fileMsgId === 'string') {
            assert.equal((await puppet.messageFile(fileMsgId)).name, 'tck.txt')
          }

          const fwdId = await puppet.messageForward(contactId, messageId as string)
          assert.ok(
            fwdId === undefined || (typeof fwdId === 'string' && fwdId.length > 0),
            'messageForward() returns void or non-empty string messageId',
          )
          if (typeof fwdId === 'string') {
            assert.notEqual(fwdId, messageId)
            assert.equal((await puppet.messagePayload(fwdId)).type, PUPPET.types.Message.Text)
          }

          assert.equal(await puppet.messageRecall(messageId as string), true, 'messageRecall() returns true')
        })
      })
    }
  })
}
