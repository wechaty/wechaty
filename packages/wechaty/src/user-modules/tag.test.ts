#!/usr/bin/env node
/**
 * Tag: the puppet's error code survives `add()` and `remove()`, so callers can
 * branch on it (ERRORS.md: the code is the identity).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'

import { Code, GError } from 'gerror'
import { PuppetMock }   from 'wechaty-puppet-mock'

import { Wechaty } from '../wechaty/mod.ts'

test('Tag.add(), Tag.remove() and Tag.delete() reject with the puppet error code and emit nothing', { timeout: 10_000 }, async t => {
  const puppet = new PuppetMock()
  const wechaty = new Wechaty({ puppet })
  const errors: unknown[] = []
  wechaty.addEventListener('error', ({ detail }) => { errors.push(detail) })
  await wechaty.start()
  t.after(() => wechaty.stop())

  const notFound = async () => { throw new GError('no such tag', { code: Code.NotFound }) }
  t.mock.method(puppet, 'tagContactAdd', notFound)
  t.mock.method(puppet, 'tagContactRemove', notFound)
  t.mock.method(puppet, 'tagContactDelete', notFound)

  const tag = await wechaty.Tag.get('tag-id')
  const contact = (wechaty.Contact as any).load('contact-id')
  await assert.rejects(tag.add(contact), (e: unknown) => GError.hasCode(e, Code.NotFound))
  await assert.rejects(tag.remove(contact), (e: unknown) => GError.hasCode(e, Code.NotFound))
  await assert.rejects(wechaty.Tag.delete(tag), (e: unknown) => GError.hasCode(e, Code.NotFound))
  assert.deepEqual(errors, [], 'the caller owns the failure (ERRORS.md rule 6)')
})
