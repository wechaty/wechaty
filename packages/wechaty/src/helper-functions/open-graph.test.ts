/** Verifies the link-card metadata contract of `openGraph()` against a stubbed platform `fetch`. */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { openGraph } from './open-graph.ts'

type Route = (url: string) => Response

/**
 * Replaces the platform `fetch` for one test and records the requested URLs.
 * Uses plain assignment so the suite runs the same under Node.js, Deno and Chromium.
 */
async function withFetch<T> (route: Route, run: (requested: string[]) => Promise<T>): Promise<T> {
  const original = globalThis.fetch
  const requested: string[] = []
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input instanceof Request ? input.url : input)
    requested.push(url)
    return route(url)
  }) as typeof fetch
  try {
    return await run(requested)
  } finally {
    globalThis.fetch = original
  }
}

const html = (body: string, type = 'text/html; charset=utf-8') =>
  new Response(body, { headers: { 'content-type': type } })

test('openGraph() reads og:title, og:description and an absolute og:image', async () => {
  const data = await withFetch(
    () => html(`<html><head>
      <title>Fallback</title>
      <meta property="og:title" content="十分钟实现一个智能问答微信聊天机器人">
      <meta property="og:description" content="Conversational RPA SDK for Chatbot Makers">
      <meta property="og:image" content="/assets/avatar.webp">
      <meta property="og:image:width" content="400">
    </head></html>`),
    () => openGraph('https://wechaty.js.org/2020/07/02/wechat-bot-in-ten-minutes'),
  )
  assert.deepEqual(data, {
    title: '十分钟实现一个智能问答微信聊天机器人',
    description: 'Conversational RPA SDK for Chatbot Makers',
    image: { url: 'https://wechaty.js.org/assets/avatar.webp', width: '400' },
  })
})

test('openGraph() decodes a GBK page using the charset from Content-Type', async () => {
  // "新浪新闻：今天的头条" encoded as GBK
  const title = new Uint8Array([
    0xd0, 0xc2, 0xc0, 0xcb, 0xd0, 0xc2, 0xce, 0xc5, 0xa3, 0xba,
    0xbd, 0xf1, 0xcc, 0xec, 0xb5, 0xc4, 0xcd, 0xb7, 0xcc, 0xf5,
  ])
  const encoder = new TextEncoder()
  const body = new Uint8Array([
    ...encoder.encode('<html><head><meta property="og:title" content="'),
    ...title,
    ...encoder.encode('"></head></html>'),
  ])
  const data = await withFetch(
    () => new Response(body, { headers: { 'content-type': 'text/html; charset=gbk' } }),
    () => openGraph('https://news.sina.com.cn/'),
  )
  assert.equal(data.title, '新浪新闻：今天的头条')
})

test('openGraph() falls back to <title> and leaves absent fields undefined', async () => {
  const data = await withFetch(
    () => html('<html><head><title>Only a title</title></head></html>'),
    () => openGraph('https://example.com/'),
  )
  assert.deepEqual(data, { title: 'Only a title' })
})

test('openGraph() refuses private addresses without fetching them', async () => {
  await withFetch(
    () => html('<title>internal</title>'),
    async requested => {
      await assert.rejects(openGraph('http://127.0.0.1:8080/admin'), { code: 'PRIVATE_NETWORK_BLOCKED' })
      assert.deepEqual(requested, [])
    },
  )
})

test('openGraph() rejects a redirect the runtime hides instead of returning an empty card', async () => {
  // Browsers answer `redirect: "manual"` with status 0, no Location and no body.
  // `Response` can't be constructed that way, so the getters are patched.
  const opaque = () => {
    const response = new Response(null)
    Object.defineProperty(response, 'type', { value: 'opaqueredirect' })
    Object.defineProperty(response, 'status', { value: 0 })
    return response
  }
  await withFetch(
    opaque,
    async requested => {
      await assert.rejects(openGraph('https://example.com/short'), { code: 'FETCH_FAILED' })
      assert.deepEqual(requested, ['https://example.com/short'])
    },
  )
})

test('openGraph() refuses a redirect to a private address before following it', async () => {
  await withFetch(
    () => new Response(null, { status: 302, headers: { location: 'http://169.254.169.254/latest/meta-data/' } }),
    async requested => {
      await assert.rejects(openGraph('https://example.com/short'), { code: 'PRIVATE_NETWORK_BLOCKED' })
      assert.deepEqual(requested, ['https://example.com/short'])
    },
  )
})
