/**
 * Unit tests for `puppet-skeleton.ts`.
 */
import assert from 'node:assert/strict'
import { mock, test } from 'node:test'
import { GError }       from 'gerror'
import { DEFAULT_MAX_MESSAGE_BYTES } from 'gerror/limits'

import type {
  PuppetSkeletonProtectedProperty,
}                             from './puppet-skeleton.ts'
import {
  PuppetSkeleton,
}                             from './puppet-skeleton.ts'
import {
  WechatyEventTarget,
}                             from '../events/event-target.ts'

test('ProtectedPropertySkeleton', async _t => {
  type NotExistInMixin = Exclude<PuppetSkeletonProtectedProperty, keyof PuppetSkeleton>
  type NotExistTest = NotExistInMixin extends never ? true : false

  const noOneLeft: NotExistTest = true
  assert.ok(noOneLeft, 'should match Mixin properties for every protected property')
})

test('emit(error, ...) with GError', async _t => {
  class PuppetSkeletonImpl extends PuppetSkeleton {}

  const puppet = new PuppetSkeletonImpl()
  assert.ok(puppet instanceof EventTarget, 'PuppetSkeleton must be an instance of EventTarget')
  assert.ok(puppet instanceof WechatyEventTarget, 'PuppetSkeleton must be an instance of WechatyEventTarget')

  const FIXTURES = [
    undefined,
    null,
    true,
    false,
    0,
    1,
    '',
    'foo',
    [],
    [ 1 ],
    {},
    { foo: 'bar' },
    new Error(),
    new Error('foo'),
    GError.from(new Error('test')),
  ]

  let payload: any
  puppet.on('error', (...args: any[]) => {
    payload = args[0]
  })

  for (const data of FIXTURES) {
    puppet.emit('error', data)
    await Promise.resolve()
    assert.equal(typeof payload.gerror, 'string', `should be an error payload for ${typeof data} "${JSON.stringify(data)}"`)
    assert.doesNotThrow(() => GError.fromJSON(payload.gerror!), 'should be successfully deserialized to GError')
  }
})

test('wrapAsync() promise', async _t => {
  class PuppetSkeletonImpl extends PuppetSkeleton {}
  const puppet = new PuppetSkeletonImpl()
  assert.ok(puppet instanceof EventTarget, 'PuppetSkeleton must be an instance of EventTarget')
  assert.ok(puppet instanceof WechatyEventTarget, 'PuppetSkeleton must be an instance of WechatyEventTarget')

  const spy = mock.fn()
  puppet.on('error', spy)

  const DATA = 'test'
  const promise = Promise.resolve(DATA)
  const wrappedPromise = puppet.wrapAsync(promise)
  assert.equal(await wrappedPromise, undefined, 'should resolve Promise<any> to void')

  const rejection = Promise.reject(new Error('test'))
  const wrappedRejection = puppet.wrapAsync(rejection)
  assert.equal(wrappedRejection, undefined, 'should be void and not to reject')

  assert.equal(spy.mock.callCount(), 0, 'should have no error before sleep')
  await new Promise(resolve => setTimeout(resolve, 0)) // wait async event loop task to be executed
  assert.equal(spy.mock.callCount(), 1, 'should emit error when promise reject with error')
})

test('emit(error, ...) throws unhandled error when no listener attached', async _t => {
  class PuppetSkeletonImpl extends PuppetSkeleton {}
  const puppet = new PuppetSkeletonImpl()
  assert.throws(
    () => puppet.emit('error', new Error('boom')),
    /boom/,
    'should throw unhandled error when no error listener attached',
  )
})

test('dispatchEvent("error") normalizes payload, preserves cancelable, and propagates cancellation', async _t => {
  class PuppetSkeletonImpl extends PuppetSkeleton {}
  const puppet = new PuppetSkeletonImpl()

  let receivedDetail: any
  puppet.addEventListener('error', ((event: CustomEvent) => {
    receivedDetail = event.detail
    event.preventDefault()
  }) as EventListener)

  const rawEvent = new CustomEvent('error', {
    cancelable: true,
    detail: new Error('test-cancelable'),
  })

  const notCancelled = puppet.dispatchEvent(rawEvent)
  assert.equal(notCancelled, false, 'dispatchEvent should return false when default is prevented')
  assert.equal(rawEvent.defaultPrevented, true, 'raw event defaultPrevented should be true')
  assert.ok(receivedDetail, 'detail should be received')
  assert.equal(typeof receivedDetail.gerror, 'string', 'normalized detail should contain gerror JSON string')
})

test('emit(error, ...) bounds oversized ASCII and multi-byte UTF-8 messages to the gerror limit', async _t => {
  class PuppetSkeletonImpl extends PuppetSkeleton {}
  const puppet = new PuppetSkeletonImpl()

  const received: any[] = []
  puppet.on('error', (payload) => received.push(payload))

  puppet.emit('error', new Error('a'.repeat(10_000)))
  puppet.emit('error', new Error('中'.repeat(4000)))

  assert.equal(received.length, 2)
  for (const payload of received) {
    assert.equal(typeof payload.gerror, 'string')
    const parsed = GError.fromJSON(payload.gerror)
    const bytes = new TextEncoder().encode(parsed.message).byteLength
    assert.ok(bytes > 0 && bytes <= DEFAULT_MAX_MESSAGE_BYTES, `should bound the message to gerror's limit, got ${bytes} bytes`)
  }
})

