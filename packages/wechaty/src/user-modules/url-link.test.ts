#!/usr/bin/env node
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Wechaty } from '../mods/mod.ts'
import { MessageImpl } from './message.ts'

import { bindUserModule } from './mod.ts'
import { UrlLinkImpl } from './url-link.ts'

const wechaty = {
  puppet: {} as any,
} as any as Wechaty

const UrlLinkTest = bindUserModule(UrlLinkImpl)(wechaty)

test('UrlLink.valid()', async _t => {
  const urlLink = new UrlLinkTest({} as any)
  assert.ok(UrlLinkImpl.valid(urlLink), 'should pass the validation of UrlLinkImpl')
  assert.ok(!MessageImpl.valid(urlLink), 'should not pass the validation of MessageImpl')
})

test('UrlLink.create() builds the payload from the page metadata', async () => {
  const URL = 'https://wechaty.js.org/2020/07/02/wechat-bot-in-ten-minutes'
  const HTML = `
    <html><head>
      <meta property="og:title" content="十分钟实现一个智能问答微信聊天机器人">
      <meta property="og:description" content="Conversational RPA SDK for Chatbot Makers">
      <meta property="og:image" content="/assets/contributors/luweicn/avatar.webp">
    </head></html>
  `
  // Plain assignment instead of a mock helper keeps this runnable in Node.js, Deno and Chromium.
  const originalFetch = globalThis.fetch
  globalThis.fetch = (async () => new Response(HTML, {
    headers: { 'content-type': 'text/html; charset=utf-8' },
  })) as typeof fetch
  try {
    const urlLink = await UrlLinkTest.create(URL)
    assert.equal(urlLink.title(),        '十分钟实现一个智能问答微信聊天机器人', 'should have title')
    assert.equal(urlLink.description(),  'Conversational RPA SDK for Chatbot Makers', 'should have description')
    assert.equal(urlLink.url(),          URL, 'should have url')
    assert.equal(urlLink.thumbnailUrl(), 'https://wechaty.js.org/assets/contributors/luweicn/avatar.webp', 'should have thumbnailUrl')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('UrlLink.create() uses the fallback for fields the page does not have', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = (async () => new Response('<html><head></head></html>', {
    headers: { 'content-type': 'text/html' },
  })) as typeof fetch
  try {
    const urlLink = await UrlLinkTest.create('https://example.com/', {
      description: 'fallback description',
      thumbnailUrl: 'https://example.com/fallback.png',
      title: 'fallback title',
    })
    assert.equal(urlLink.title(),        'fallback title')
    assert.equal(urlLink.description(),  'fallback description')
    assert.equal(urlLink.thumbnailUrl(), 'https://example.com/fallback.png')
  } finally {
    globalThis.fetch = originalFetch
  }
})
