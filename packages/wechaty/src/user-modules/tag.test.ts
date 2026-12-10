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

test('Tag.add() and Tag.remove() reject with the puppet error code', { timeout: 10_000 }, async t => {
  const puppet = new PuppetMock()
  const wechaty = new Wechaty({ puppet })
  wechaty.addEventListener('error', () => {})
  await wechaty.start()
  t.after(() => wechaty.stop())

  const notFound = async () => { throw new GError('no such tag', { code: Code.NotFound }) }
  t.mock.method(puppet, 'tagContactAdd', notFound)
  t.mock.method(puppet, 'tagContactRemove', notFound)

  const tag = await wechaty.Tag.get('tag-id')
  const contact = (wechaty.Contact as any).load('contact-id')
  await assert.rejects(tag.add(contact), (e: unknown) => GError.hasCode(e, Code.NotFound))
  await assert.rejects(tag.remove(contact), (e: unknown) => GError.hasCode(e, Code.NotFound))
})
