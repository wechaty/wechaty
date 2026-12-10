/**
 * `PostImpl` and `PostBuilder`: the post user module (moments, feeds and
 * other posts, wechaty/wechaty#2245). A post holds sayables and child posts,
 * and supports tapping (like) through `tap()`; the builder assembles a post
 * to publish.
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

/**
 * Wechaty `Post` user module for Moments, Channels, Feeds, and replies.
 *
 * Why this module exists:
 * Encapsulates post payloads, media/text sayables, counters, and hierarchical
 * root/parent navigation on top of `wechaty-puppet`'s post SPI.
 *
 * Architectural boundaries:
 * Bound to a `Wechaty` instance via `bindUserModule` and `UserModuleManager`.
 *
 * Issue #2245 - New Wechaty User Module (WUM):
 *  `Post` for supporting Moments, Channel, Tweet, Weibo, Facebook feeds, etc.
 *
 *  @see https://github.com/wechaty/wechaty/issues/2245#issuecomment-914886835
 */
import { Code, GError } from 'gerror'
import * as PUPPET      from 'wechaty-puppet'
import { log }          from 'wechaty-puppet'

import type {
  Constructor,
}                     from 'clone-class'

import {
  validationMixin,
  wechatifyMixinBase,
}                       from '../user-mixins/mod.ts'

import type { Sayable } from '../sayable/mod.ts'
import {
  sayableToPayload,
  payloadToSayableWechaty,
}                       from '../sayable/mod.ts'

import type { Contact } from './contact.ts'
import { concurrencyExecuter } from 'rx-queue'

interface Tap {
  contact: Contact
  type: PUPPET.types.Tap,
  date: Date
}

class PostBuilder {

  protected Impl: typeof PostMixin

  payload: PUPPET.payloads.PostClient

  /**
   * Wechaty Sayable List
   */
  sayableList: Sayable[] = []

  /**
   * Huan(202201): why use Impl as a parameter?
   */
  static new (Impl: typeof PostMixin) { return new this(Impl) }
  protected constructor (
    Impl: typeof PostMixin,
  ) {
    this.Impl = Impl
    this.payload = {
      sayableList: [],  // Puppet Sayable Payload List
      type: PUPPET.types.Post.Unspecified,
    }
  }

  add (sayable: Sayable): this {
    this.sayableList.push(sayable)
    return this
  }

  type (type: PUPPET.types.Post): this {
    this.payload.type = type
    return this
  }

  reply (post: Post): this {
    if (!post.id) {
      throw new GError('can not link to a post without id: ' + JSON.stringify(post), { code: Code.InvalidArgument })
    }

    this.payload.parentId = post.payload.id
    this.payload.rootId   = post.payload.rootId

    return this
  }

  async build (): Promise<Post> {
    const sayablePayloadListNested = await Promise.all(
      this.sayableList.map(sayableToPayload),
    )
    this.payload.sayableList = sayablePayloadListNested.filter(Boolean) as PUPPET.payloads.Sayable[]

    return this.Impl.create(this.payload)
  }

}

class PostMixin extends wechatifyMixinBase() {

  static builder (): PostBuilder { return PostBuilder.new(this) }

  /**
   *
   * Create
   *
   */
  static create (
    payload: PUPPET.payloads.PostClient,
  ): Post {
    log.verbose('Post', 'create()')

    return new this(payload)
  }

  static load (id: string): Post {
    log.verbose('Post', 'static load(%s)', id)

    /**
     * Must NOT use `Post` at here
     * MUST use `this` at here
     *
     * because the class will be `cloneClass`-ed
     */
    const post = new this(id)

    return post
  }

  /**
   * Find one post by id or filter.
   *
   * @returns The post, or `undefined` when none exists. Any other failure
   * rejects with its `GError` code, never `undefined`.
   */
  static async find (
    filter: PUPPET.filters.Post,
    admittedSignal?: AbortSignal,
  ): Promise<undefined | Post> {
    log.verbose('Post', 'find(%s)',
      JSON.stringify(filter),
    )

    if (filter.id) {
      const post = this.wechaty.Post.load(filter.id)
      try {
        await (post as PostImpl).ready(admittedSignal)
      } catch (e) {
        // `undefined` means only "no such post" (#3315 B-6); every other
        // failure rejects the caller.
        if (GError.hasCode(e, Code.NotFound)) {
          return undefined
        }
        throw GError.from(e)
      }
      return post
    }

    const [ postList ] = await this.findAll(filter, { pageSize: 1 })
    if (postList.length > 0) {
      return postList[0]
    }
    return undefined
  }

  /**
   * Find one page of posts matching `filter`.
   *
   * @returns The posts that exist and the next page token; an empty list when
   * none match. A failed search or lookup rejects with its `GError` code.
   */
  static async findAll (
    filter      : PUPPET.filters.Post,
    pagination? : PUPPET.filters.PaginationRequest,
  ): Promise<[
    postList       : Post[],
    nextPageToken? : string,
  ]> {
    log.verbose('Post', 'findAll(%s%s)',
      JSON.stringify(filter),
      pagination ? ', ' + JSON.stringify(pagination) : '',
    )

    const {
      nextPageToken,
      response: postIdList,
    } = await this.wechaty.puppet.postSearch(
      filter,
      pagination,
    )

    // `find()` resolves `undefined` for a post that vanished after the search,
    // which is skipped; any other failure rejects `findAll()`.
    const idToPost = async (id: string) => this.wechaty.Post.find({ id })

    /**
     * we need to use concurrencyExecuter to reduce the parallel number of the requests
     */
    const CONCURRENCY = 17
    const postIterator = concurrencyExecuter(CONCURRENCY)(idToPost)(postIdList)

    const postList: Post[] = []
    for await (const post of postIterator) {
      if (post) {
        postList.push(post)
      }
    }

    return [ postList, nextPageToken ]
  }

  protected _payload?: PUPPET.payloads.Post
  get payload (): PUPPET.payloads.Post {
    if (!this._payload) {
      throw new GError('no payload, need to call `ready()` first.', { code: Code.FailedPrecondition })
    }
    return this._payload
  }

  readonly id?: string

  /*
   * @hideconstructor
   */
  constructor (
    idOrPayload: string | PUPPET.payloads.Post,
  ) {
    super()
    log.verbose('Post', 'constructor(%s)',
      typeof idOrPayload === 'string'
        ? idOrPayload
        : JSON.stringify(idOrPayload.id),
    )

    if (typeof idOrPayload === 'string') {
      this.id = idOrPayload
    } else {
      this._payload = idOrPayload
      this.id = idOrPayload.id
    }
  }

  counter (): PUPPET.payloads.PostServer['counter'] {
    return {
      children   : 0,
      descendant : 0,
      taps       : {},
      ...(PUPPET.payloads.isPostServer(this.payload) && this.payload.counter),
    }
  }

  async author (): Promise<Contact> {
    log.silly('Post', 'author()')

    if (PUPPET.payloads.isPostClient(this.payload)) {
      return this.wechaty.currentUser
    }

    const author = await this.wechaty.Contact.find(this.payload.contactId)
    if (!author) {
      throw new GError('no author for id: ' + this.payload.contactId, { code: Code.NotFound })
    }
    return author
  }

  async root (): Promise<undefined | Post> {
    log.silly('Post', 'root()')

    if (!this.payload.rootId) {
      return undefined
    }

    const post = this.wechaty.Post.load(this.payload.rootId)
    await post.ready()
    return post
  }

  async parent (): Promise<undefined | Post> {
    log.silly('Post', 'parent()')
    if (!this.payload.parentId) {
      return undefined
    }

    const post = this.wechaty.Post.load(this.payload.parentId)
    await post.ready()
    return post
  }

  /**
   * Sync post payload from puppet, fenced against the active lifecycle generation.
   *
   * @throws {GError} `FAILED_PRECONDITION` if this post has no `id` (a client-created post that was never published).
   * @throws {GError} `CANCELLED` if the puppet is stopping or stopped;
   *   `FAILED_PRECONDITION` if it never started or failed. In-flight calls
   *   drain before `stop()` completes.
   */
  async sync (admittedSignal?: AbortSignal): Promise<void> {
    log.silly('Post', 'sync()')
    return this.wechaty.puppet.operation(signal => this.#sync(signal), admittedSignal)
  }

  /** Fetch and store the post payload without opening a new `operation()` fence. */
  async #sync (admittedSignal?: AbortSignal): Promise<void> {
    if (!this.id) {
      throw new GError('no post id found', { code: Code.FailedPrecondition })
    }

    this._payload = await this.wechaty.puppet.postPayload(this.id, admittedSignal)
  }

  async ready (admittedSignal?: AbortSignal): Promise<void> {
    log.silly('Post', 'ready()')

    if (!this.id) {
      throw new GError('no post id found', { code: Code.FailedPrecondition })
    }

    if (this._payload) {
      return
    }

    await this.#sync(admittedSignal)
  }

  async * [Symbol.asyncIterator] (): AsyncIterableIterator<Sayable> {
    log.verbose('Post', '[Symbol.asyncIterator]()')

    if (PUPPET.payloads.isPostServer(this.payload)) {
      for (const messageId of this.payload.sayableList) {
        const message = await this.wechaty.Message.find({ id: messageId })
        if (message) {
          const sayable = await message.toSayable()
          if (sayable) {
            yield sayable
          }
        }
      }

    } else {  // client
      const payloadToSayable = payloadToSayableWechaty(this.wechaty)
      for (const sayablePayload of this.payload.sayableList) {
        const sayable = await payloadToSayable(sayablePayload)
        if (sayable) {
          yield sayable
        }
      }

    }
  }

  async * children (
    filter: PUPPET.filters.Post = {},
  ): AsyncIterableIterator<Post> {
    log.verbose('Post', '*children(%s)', Object.keys(filter).length ? JSON.stringify(filter) : '')

    const pagination: PUPPET.filters.PaginationRequest = {
      pageSize: 100,
    }

    const parentIdFilter = {
      ...filter,
      parentId: this.id,
    }

    let [ postList, nextPageToken ] = await this.wechaty.Post.findAll(
      parentIdFilter,
      pagination,
    )

    while (true) {
      yield * postList
      postList.length = 0

      if (!nextPageToken) {
        break
      }

      [ postList, nextPageToken ] = await this.wechaty.Post.findAll(
        parentIdFilter,
        {
          ...pagination,
          pageToken: nextPageToken,
        },
      )
    }
  }

  async * descendants (
    filter: PUPPET.filters.Post = {},
  ): AsyncIterableIterator<Post> {
    log.verbose('Post', '*descendants(%s)', Object.keys(filter).length ? JSON.stringify(filter) : '')

    for await (const post of this.children(filter)) {
      yield post
      yield * post.descendants(filter)
    }
  }

  async * likes (
    filter: PUPPET.filters.Post = {},
  ): AsyncIterableIterator<Tap> {
    log.verbose('Post', '*likes(%s)', Object.keys(filter).length ? JSON.stringify(filter) : '')
    return this.taps({
      ...filter,
      type: PUPPET.types.Tap.Like,
    })
  }

  async * taps (
    filter: PUPPET.filters.Tap = {},
  ): AsyncIterableIterator<Tap> {
    log.verbose('Post', '*taps(%s)', Object.keys(filter).length ? JSON.stringify(filter) : '')

    const pagination: PUPPET.filters.PaginationRequest = {}

    let [ tapList, nextPageToken ] = await this.tapFind(
      filter,
      pagination,
    )

    while (true) {
      yield * tapList
      tapList.length = 0

      if (!nextPageToken) {
        break
      }

      [ tapList, nextPageToken ] = await this.tapFind(
        filter,
        { ...pagination, pageToken: nextPageToken },
      )
    }
  }

  async reply (
    sayable:
      | Exclude<Sayable, Post>
      | Exclude<Sayable, Post>[],
  ): Promise<void | Post> {
    log.verbose('Post', 'reply(%s)', sayable)

    if (!this.id) {
      console.error('You can only call `reply()` on received posts, but it seems that you are trying to call reply on a post created from local.')
      throw new GError('no post id found', { code: Code.FailedPrecondition })
    }

    const builder = this.wechaty.Post.builder()

    if (Array.isArray(sayable)) {
      sayable.forEach(s => builder.add(s))
    } else {
      builder.add(sayable)
    }

    const post = await builder
      .reply(this)
      .build()

    const postId = await this.wechaty.puppet.postPublish(post.payload)

    if (postId) {
      const newPost = this.wechaty.Post.load(postId)
      await newPost.ready()
      return newPost
    }
  }

  async like (status: boolean) : Promise<void>
  async like ()                : Promise<boolean>

  async like (status?: boolean): Promise<void | boolean> {
    log.verbose('Post', 'like(%s)', typeof status === 'undefined' ? '' : status)

    if (typeof status === 'undefined') {
      return this.tap(
        PUPPET.types.Tap.Like,
      )
    } else {
      return this.tap(
        PUPPET.types.Tap.Like,
        status,
      )
    }
  }

  /**
   * Return Date if the bot has tapped the post, otherwise return undefined
   */
  async tap (type: PUPPET.types.Tap)                  : Promise<boolean>
  async tap (type: PUPPET.types.Tap, status: boolean) : Promise<void>

  async tap (
    type    : PUPPET.types.Tap,
    status? : boolean,
  ): Promise<void | boolean> {
    log.verbose('Post', 'tap(%s%s)',
      PUPPET.helpers.typeName(PUPPET.types.Tap, type),
      typeof status === 'undefined'
        ? ''
        : ', ' + status,
    )

    if (!this.id) {
      throw new GError('can not tap for post without id', { code: Code.FailedPrecondition })
    }

    return this.wechaty.puppet.tap(this.id, type, status)
  }

  async tapFind (
    filter      : PUPPET.filters.Tap,
    pagination? : PUPPET.filters.PaginationRequest,
  ): Promise<[
    tapList        : Tap[],
    nextPageToken? : string,
  ]> {
    log.verbose('Post', 'tapFind()')

    if (!this.id) {
      throw new GError('can not get tapFind for client created post', { code: Code.FailedPrecondition })
    }

    const {
      nextPageToken,
      response,
    } = await this.wechaty.puppet.tapSearch(
      this.id,
      filter,
      pagination,
    )

    const tapList: Tap[] = []
    for (const [ type, data ] of Object.entries(response)) {
      for (const [ i, contactId ] of data.contactId.entries()) {
        const contact = await this.wechaty.Contact.find({ id: contactId })
        if (!contact) {
          log.warn('Post', 'tapFind() contact not found for id: %s', contactId)
          continue
        }

        const timestamp = data.timestamp[i]
        const date = timestamp ? new Date(timestamp) : new Date()

        tapList.push({
          contact,
          date,
          type: Number(type) as PUPPET.types.Tap,
        })
      }
    }

    return [ tapList, nextPageToken ]
  }

}

class PostImpl extends validationMixin(PostMixin)<Post>() {}
interface Post extends PostImpl {}

/**
 * @deprecated Use `Post` instead. `PostInterface` is retained for backwards compatibility.
 */
type PostInterface = Post

type PostConstructor = Constructor<
  Post,
  typeof PostImpl
>

export type {
  Post,
  PostConstructor,
  PostInterface,
}
export {
  PostBuilder,
  PostImpl,
}
