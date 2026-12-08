/**
 * Fetches a page's link-card metadata for `UrlLink.create()`.
 *
 * Backed by linkpeek, which uses the platform `fetch`, so this module stays
 * web-platform code (Node.js, Deno and browsers). It returns the same shape the
 * `open-graph` package returned, so `UrlLink.create()` reads it unchanged.
 */
/**
 *   Wechaty Chatbot SDK - https://github.com/wechaty/wechaty
 *
 *   @copyright 2016 Huan LI (李卓桓) <https://github.com/huan>, and
 *                   Wechaty Contributors <https://github.com/wechaty>.
 *
 *   Licensed under the Apache License, Version 2.0 (the "License");
 *   you may not use this file except in compliance with the License.
 *   You may obtain a copy of the License at
 *
 *       http://www.apache.org/licenses/LICENSE-2.0
 *
 *   Unless required by applicable law or agreed to in writing, software
 *   distributed under the License is distributed on an "AS IS" BASIS,
 *   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 *   See the License for the specific language governing permissions and
 *   limitations under the License.
 *
 */
import { preview } from 'linkpeek'

/** Image fields of {@link OpenGraphData}, as strings like the `open-graph` package returned them. */
export interface OpenGraphImage {
  url    : string
  alt?   : string
  width? : string
  height?: string
}

/** The Open Graph fields `UrlLink.create()` reads, keyed like the `open-graph` package's result. */
export interface OpenGraphData {
  /** `og:title`, then `twitter:title`, then `<title>`; empty when the page has none. */
  title       : string
  description?: string
  /** Absolute `http(s)` URL; relative `og:image` values are already resolved against the page. */
  image?      : OpenGraphImage
}

/**
 * Fetches the metadata for a link card.
 *
 * Reads only the page's `<head>` (up to 30 KB), decodes it with the charset from
 * the `Content-Type` header or `<meta charset>` (GBK, Shift_JIS, ...), and gives
 * up after 8 seconds. URLs and redirects to private or internal addresses are
 * refused. As with `open-graph`, an error page (404, 500) is read like any
 * other page.
 *
 * @throws {LinkpeekError} when the URL is refused, or the request fails or
 *   times out.
 */
export async function openGraph (url: string): Promise<OpenGraphData> {
  const page = await preview(url)

  const data: OpenGraphData = { title: page.title ?? '' }
  if (page.description) data.description = page.description
  if (page.image) {
    const image: OpenGraphImage = { url: page.image }
    if (page.imageAlt)    image.alt    = page.imageAlt
    if (page.imageWidth)  image.width  = String(page.imageWidth)
    if (page.imageHeight) image.height = String(page.imageHeight)
    data.image = image
  }
  return data
}
