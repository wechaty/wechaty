/**
 * `MessageImpl`: the message user module. It wraps a puppet message payload
 * and offers the talker, room, listener, text, mentions, files and other
 * typed contents, and `say()`/`forward()`/`recall()`, plus static
 * `find()` and `findAll()`. It also owns `findSentMessage()`, the read-back
 * every send uses to turn a platform message id into a `Message` (RFC #3353
 * D1a).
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
import { Code, GError } from 'gerror'
import {
  packDetail,
  ResourceInfoSchema,
}                         from 'gerror-protobuf'
import { EventEmitter }   from 'wechaty-puppet'
import * as PUPPET        from 'wechaty-puppet'
import type {
  FileBoxInterface,
}                         from 'file-box'

import type { Constructor } from 'clone-class'

import { escapeRegExp }           from '../pure-functions/escape-regexp.ts'
import { timestampToDate }        from '../pure-functions/timestamp-to-date.ts'

import {
  log,
  AT_SEPARATOR_REGEX,
}                         from '../config.ts'
import type {
  SayableSayer,
  Sayable,
}                             from '../sayable/mod.ts'
import {
  messageToSayable,
}                             from '../sayable/mod.ts'

import {
  wechatifyMixin,
}                       from '../user-mixins/wechatify.ts'

import type {
  Contact,
  ContactImpl,
}                       from './contact.ts'
import type {
  Room,
  RoomImpl,
}                       from './room.ts'
import type {
  UrlLink,
}                       from './url-link.ts'
import type {
  MiniProgram,
}                       from './mini-program.ts'
import type {
  Image,
}                       from './image.ts'
import type {
  Post,
}                       from './post.ts'
import type {
  Location,
}                       from './location.ts'

import { validationMixin } from '../user-mixins/validation.ts'
import type { ContactSelfImpl } from './contact-self.ts'

const MixinBase = wechatifyMixin(
  EventEmitter,
)

/**
 * All wechat messages will be encapsulated as a Message.
 *
 * [Examples/Ding-Dong-Bot]{@link https://github.com/wechaty/wechaty/blob/1523c5e02be46ebe2cc172a744b2fbe53351540e/examples/ding-dong-bot.ts}
 */
class MessageMixin extends MixinBase implements SayableSayer {

  public readonly id: string

  /**
   *
   * Static Properties
   *
   */

  /**
   * @ignore
   */
  static readonly Type = PUPPET.types.Message

  /**
   * Find message in cache
   *
   * @returns The first matching message, or `undefined` when none exists.
   * Any other failure rejects with its `GError` code, never `undefined`.
   */
  static async find (
    query : string | PUPPET.filters.Message,
    admittedSignal?: AbortSignal,
  ): Promise<undefined | Message> {
    log.verbose('Message', 'find(%s)', JSON.stringify(query))

    if (typeof query === 'string') {
      query = { text: query }
    }

    const messageList = await this.findAll(query, admittedSignal)
    if (messageList.length < 1) {
      return undefined
    }

    if (messageList.length > 1) {
      log.warn('Message', 'findAll() got more than one(%d) result', messageList.length)
    }

    return messageList[0]!
  }

  /**
   * Find messages in cache
   *
   * @returns The matching messages that exist; `[]` when none match. A failed
   * search or lookup rejects with its `GError` code, never `[]`.
   */
  static async findAll (
    query? : PUPPET.filters.Message,
    admittedSignal?: AbortSignal,
  ): Promise<Message[]> {
    log.verbose('Message', 'findAll(%s)', JSON.stringify(query) || '')

    // Huan(202111): { id } query has been optimized in the PuppetAbstract class

    const invalidDict: { [id: string]: true } = {}

    const MessageIdList = await this.wechaty.puppet.messageSearch(query, admittedSignal)
    const messageList = MessageIdList.map(id => this.load(id))
    // A message that vanished after the search is skipped; any other failure
    // rejects `findAll()` (#3315 B-6). Every `ready()` settles first, so no
    // lookup outlives the call.
    const results = await Promise.allSettled(
      messageList.map(message => (message as MessageImpl).ready(admittedSignal)),
    )
    for (const [ idx, result ] of results.entries()) {
      if (result.status === 'fulfilled') {
        continue
      }
      if (!GError.hasCode(result.reason, Code.NotFound)) {
        throw GError.from(result.reason)
      }
      invalidDict[messageList[idx]!.id] = true
    }

    return messageList.filter(message => !invalidDict[message.id])
  }

  /**
   * Create a Mobile Terminated Message
   * @ignore
   * "mobile originated" or "mobile terminated"
   * https://www.tatango.com/resources/video-lessons/video-mo-mt-sms-messaging/
   */
  static load (id: string): MessageImplInterface {
    log.verbose('Message', 'static load(%s)', id)

    /**
     * Must NOT use `Message` at here
     * MUST use `this` at here
     *
     * because the class will be `cloneClass`-ed
     */
    const msg = new this(id)

    return msg
  }

  /**
   *
   * Instance Properties
   * @hidden
   *
   */
  payload?: PUPPET.payloads.Message

  /**
   * Orders payload fetches on this instance. Each fetch takes the next number
   * when it starts, and publishes its payload only if no newer fetch has
   * published already. So an older in-flight fetch (a slow `ready()` left
   * running by a rejected `findAll()`, or one racing `sync()`) never overwrites
   * a newer payload, and an awaited `ready()` always leaves one published.
   */
  #payloadFetches = 0
  #payloadPublished = 0

  /**
   * @hideconstructor
   */
  constructor (
    id: string,
  ) {
    super()
    this.id = id
    log.verbose('Message', 'constructor(%s) for class %s',
      id || '',
      this.constructor.name,
    )
  }

  /**
   * @ignore
   */
  override toString () {
    if (!this.payload) {
      return this.constructor.name
    }

    let talker
    try {
      talker = this.talker()
    } catch (e) {
      talker = (e as Error).message
    }

    const msgStrList = [
      'Message',
      `#${PUPPET.helpers.typeName(PUPPET.types.Message, this.type())}`,
      '[',
      '🗣',
      talker,
      this.room()
        ? '@👥' + this.room()
        : '',
      ']',
    ]

    if (this.type() === PUPPET.types.Message.Text
     || this.type() === PUPPET.types.Message.Unknown
    ) {
      msgStrList.push(`\t${this.text().substr(0, 70)}`)
    } else {
      log.silly('Message', 'toString() for message type: %s(%s)', PUPPET.helpers.typeName(PUPPET.types.Message, this.type()), this.type())
      // if (!this.#payload) {
      //   throw new Error('no payload')
      // }
    }

    return msgStrList.join('')
  }

  conversation (): Contact | Room {
    if (this.room()) {
      return this.room()!
    } else {
      return this.talker()
    }
  }

  /**
   * Get the talker of a message.
   * @returns {Contact}
   * @example
   * const bot = new Wechaty()
   * bot
   * .on('message', async m => {
   *   const talker = msg.talker()
   *   const text = msg.text()
   *   const room = msg.room()
   *   if (room) {
   *     const topic = await room.topic()
   *     console.log(`Room: ${topic} Contact: ${talker.name()} Text: ${text}`)
   *   } else {
   *     console.log(`Contact: ${talker.name()} Text: ${text}`)
   *   }
   * })
   * .start()
   */
  talker (): Contact {
    if (!this.payload) {
      throw new GError('no payload', { code: Code.FailedPrecondition })
    }

    let talkerId = this.payload.talkerId
    if (!talkerId) {
      /**
       * `fromId` is deprecated, this code block will be removed in v2.0
       */
      if (this.payload.fromId) {
        talkerId = this.payload.fromId
      } else {
        throw new GError('no talkerId found for talker', { code: Code.Internal })
      }

      log.warn('Message', 'talker() payload.talkerId not exist! See: https://github.com/wechaty/puppet/issues/187')
      console.error('Puppet: %s@%s', this.wechaty.puppet.name(), this.wechaty.puppet.version())
      console.error(new Error().stack)
    }

    let talker
    if (this.wechaty.isLoggedIn && talkerId === this.wechaty.puppet.currentUserId) {
      talker = (this.wechaty.ContactSelf as typeof ContactSelfImpl).load(talkerId)
    } else {
      talker = (this.wechaty.Contact as typeof ContactImpl).load(talkerId)
    }
    return talker
  }

  /**
   * Get the destination of the message
   * Message.to() will return null if a message is in a room, use Message.room() to get the room.
   * @returns {(Contact|null)}
   * @deprecated use `listener()` instead
   */
  to (): undefined | Contact {
    // Huan(202108): I want to deprecate this method name in the future,
    //  and use `message.listener()` to replace it.
    return this.listener()
  }

  /**
   * Get the destination of the message
   * Message.listener() will return null if a message is in a room,
   * use Message.room() to get the room.
   * @returns {(undefined | Contact)}
   */
  listener (): undefined | Contact {
    if (!this.payload) {
      throw new GError('no payload', { code: Code.FailedPrecondition })
    }

    let listenerId = this.payload.listenerId

    if (!listenerId && this.payload.toId) {
      /**
       * `toId` is deprecated, this code block will be removed in v2.0
       */
      listenerId = this.payload.toId

      log.warn('Message', 'listener() payload.listenerId should be set! See: https://github.com/wechaty/puppet/issues/187')
      console.error('Puppet: %s@%s', this.wechaty.puppet.name(), this.wechaty.puppet.version())
      console.error(new Error().stack)
    }

    if (!listenerId) {
      return undefined
    }

    let listener
    if (listenerId === this.wechaty.puppet.currentUserId) {
      listener = (this.wechaty.ContactSelf as typeof ContactSelfImpl).load(listenerId)
    } else {
      listener = (this.wechaty.Contact as typeof ContactImpl).load(listenerId)
    }
    return listener
  }

  /**
   * Get the room from the message.
   * If the message is not in a room, then will return `null`
   *
   * @returns {(Room | null)}
   * @example
   * const bot = new Wechaty()
   * bot
   * .on('message', async m => {
   *   const contact = msg.talker()
   *   const text = msg.text()
   *   const room = msg.room()
   *   if (room) {
   *     const topic = await room.topic()
   *     console.log(`Room: ${topic} Contact: ${contact.name()} Text: ${text}`)
   *   } else {
   *     console.log(`Contact: ${contact.name()} Text: ${text}`)
   *   }
   * })
   * .start()
   */
  room (): undefined | Room {
    if (!this.payload) {
      throw new GError('no payload', { code: Code.FailedPrecondition })
    }
    const roomId = this.payload.roomId
    if (!roomId) {
      return undefined
    }

    const room = (this.wechaty.Room as typeof RoomImpl).load(roomId)
    return room
  }

  /**
   * Get the text content of the message
   *
   * @returns {string}
   * @example
   * const bot = new Wechaty()
   * bot
   * .on('message', async m => {
   *   const contact = msg.talker()
   *   const text = msg.text()
   *   const room = msg.room()
   *   if (room) {
   *     const topic = await room.topic()
   *     console.log(`Room: ${topic} Contact: ${contact.name()} Text: ${text}`)
   *   } else {
   *     console.log(`Contact: ${contact.name()} Text: ${text}`)
   *   }
   * })
   * .start()
   */
  text (): string {
    if (!this.payload) {
      throw new GError('no payload', { code: Code.FailedPrecondition })
    }

    return this.payload.text || ''
  }

  /**
   * Get the recalled message
   *
   * @example
   * const bot = new Wechaty()
   * bot
   * .on('message', async m => {
   *   if (m.type() === PUPPET.types.Message.Recalled) {
   *     const recalledMessage = await m.toRecalled()
   *     console.log(`Message: ${recalledMessage} has been recalled.`)
   *   }
   * })
   * .start()
   */
  async toRecalled (): Promise<undefined | Message> {
    if (this.type() !== PUPPET.types.Message.Recalled) {
      throw new GError('Can not call toRecalled() on message which is not recalled type.', { code: Code.InvalidArgument })
    }
    /**
     * Huan(202501): cannot recall why using `this.text()` as `messageId` here...
     *               however there should be a reason...
     */
    const originalMessageId = this.text()
    if (!originalMessageId) {
      throw new GError('Can not find recalled message', { code: Code.NotFound })
    }
    const message = await this.wechaty.Message.find({ id: originalMessageId })
    if (message) {
      return message
    }
    return undefined
  }

  /**
   * Reply a Text or Media File message to the sender.
   * > Tips:
   * This function is depending on the Puppet Implementation, see [puppet-compatible-table](https://github.com/wechaty/wechaty/wiki/Puppet#3-puppet-compatible-table)
   *
   * @see {@link https://github.com/wechaty/wechaty/blob/1523c5e02be46ebe2cc172a744b2fbe53351540e/examples/ding-dong-bot.ts|Examples/ding-dong-bot}
   * @param {(string | Contact | FileBox | UrlLink | MiniProgram | Location)} textOrContactOrFile
   * send text, Contact, or file to bot. </br>
   * You can use {@link https://www.npmjs.com/package/file-box|FileBox} to send file
   * @param {(Contact|Contact[])} [mention]
   * If this is a room message, when you set mention param, you can `@` Contact in the room.
   * @returns {Promise<void | Message>} The sent message, or `undefined` when the
   *   puppet returns no message id. It sends through `Room.say()` or
   *   `Contact.say()`, and rejects as they do: `DEADLINE_EXCEEDED` with the
   *   sent message's id in a `google.rpc.ResourceInfo` detail when it could
   *   not be read back within 60 s (don't send it again).
   *
   * @example
   * import { FileBox }  from 'file-box'
   * const bot = new Wechaty()
   * bot
   * .on('message', async m => {
   *
   * // 1. send Image
   *
   *   if (/^ding$/i.test(m.text())) {
   *     const fileBox = FileBox.fromUrl('https://wechaty.github.io/wechaty/images/bot-qr-code.png')
   *     await msg.say(fileBox)
   *     const message = await msg.say(fileBox) // only supported by puppet-padplus
   *   }
   *
   * // 2. send Text
   *
   *   if (/^dong$/i.test(m.text())) {
   *     await msg.say('ding')
   *     const message = await msg.say('ding') // only supported by puppet-padplus
   *   }
   *
   * // 3. send Contact
   *
   *   if (/^lijiarui$/i.test(m.text())) {
   *     const contactCard = await bot.Contact.find({name: 'lijiarui'})
   *     if (!contactCard) {
   *       console.log('not found')
   *       return
   *     }
   *     await msg.say(contactCard)
   *     const message = await msg.say(contactCard) // only supported by puppet-padplus
   *   }
   *
   * // 4. send Link
   *
   *   if (/^link$/i.test(m.text())) {
   *     const linkPayload = new UrlLink ({
   *       description : 'WeChat Bot SDK for Individual Account, Powered by TypeScript, Docker, and Love',
   *       thumbnailUrl: 'https://avatars0.githubusercontent.com/u/25162437?s=200&v=4',
   *       title       : 'Welcome to Wechaty',
   *       url         : 'https://github.com/wechaty/wechaty',
   *     })
   *     await msg.say(linkPayload)
   *     const message = await msg.say(linkPayload) // only supported by puppet-padplus
   *   }
   *
   * // 5. send MiniProgram
   *
   *   if (/^miniProgram$/i.test(m.text())) {
   *     const miniProgramPayload = new MiniProgram ({
   *       username           : 'gh_xxxxxxx',     //get from mp.weixin.qq.com
   *       appid              : '',               //optional, get from mp.weixin.qq.com
   *       title              : '',               //optional
   *       pagepath           : '',               //optional
   *       description        : '',               //optional
   *       thumbnailurl       : '',               //optional
   *     })
   *     await msg.say(miniProgramPayload)
   *     const message = await msg.say(miniProgramPayload) // only supported by puppet-padplus
   *   }
   *
   * // 6. send Location
   *   if (/^location$/i.test(m.text())) {
   *     const location = new Location ({
   *       accuracy  : 15,
   *       address   : '北京市北京市海淀区45 Chengfu Rd',
   *       latitude  : 39.995120999999997,
   *       longitude : 116.334154,
   *       name      : '东升乡人民政府(海淀区成府路45号)',
   *     })
   *     await contact.say(location)
   *     const msg = await msg.say(location)
   *   }
   * })
   * .start()
   */
  async say (
    sayable: Sayable,
  ): Promise<void | Message> {
    log.verbose('Message', 'say(%s)', sayable)

    const talker  = this.talker()
    const room    = this.room()

    if (room) {
      return room.say(sayable)
    } else {
      return talker.say(sayable)
    }
  }

  /**
   * Recall a message.
   * > Tips:
   * @returns {Promise<boolean>}
   *
   * @example
   * const bot = new Wechaty()
   * bot
   * .on('message', async m => {
   *   const recallMessage = await msg.say('123')
   *   if (recallMessage) {
   *     const isSuccess = await recallMessage.recall()
   *   }
   * })
   */

  async recall (): Promise<boolean> {
    log.verbose('Message', 'recall()')
    const isSuccess = await this.wechaty.puppet.messageRecall(this.id)
    return isSuccess
  }

  /**
   * Get the type from the message.
   * > Tips: PUPPET.types.Message is Enum here. </br>
   * - PUPPET.types.Message.Unknown     </br>
   * - PUPPET.types.Message.Attachment  </br>
   * - PUPPET.types.Message.Audio       </br>
   * - PUPPET.types.Message.Contact     </br>
   * - PUPPET.types.Message.Emoticon    </br>
   * - PUPPET.types.Message.Image       </br>
   * - PUPPET.types.Message.Text        </br>
   * - PUPPET.types.Message.Video       </br>
   * - PUPPET.types.Message.Url         </br>
   * @returns {PUPPET.types.Message}
   *
   * @example
   * const bot = new Wechaty()
   * if (message.type() === bot.Message.Type.Text) {
   *   console.log('This is a text message')
   * }
   */
  type (): PUPPET.types.Message {
    if (!this.payload) {
      throw new GError('no payload', { code: Code.FailedPrecondition })
    }
    return this.payload.type || PUPPET.types.Message.Unknown
  }

  /**
   * Check if a message is sent by self.
   *
   * @returns {boolean} - Return `true` for send from self, `false` for send from others.
   * @throws {GError} `FAILED_PRECONDITION` before `ready()` (no talker) or once
   *   the puppet is logged out (no current user): the answer is unknown, not
   *   `false`. Inside a `message` handler the message is ready, so only a
   *   logout during the handler can throw.
   * @example
   * if (message.self()) {
   *  console.log('this message is sent by myself!')
   * }
   */
  self (): boolean {
    return this.talker().id === this.wechaty.puppet.currentUserId
  }

  /**
   *
   * Get message mentioned contactList.
   *
   * Message event table as follows
   *
   * |                                                                            | Web  |  Mac PC Client | iOS Mobile |  android Mobile |
   * | :---                                                                       | :--: |     :----:     |   :---:    |     :---:       |
   * | [You were mentioned] tip ([有人@我]的提示)                                   |  ✘   |        √       |     √      |       √         |
   * | Identify magic code (8197) by copy & paste in mobile                       |  ✘   |        √       |     √      |       ✘         |
   * | Identify magic code (8197) by programming                                  |  ✘   |        ✘       |     ✘      |       ✘         |
   * | Identify two contacts with the same roomAlias by [You were  mentioned] tip |  ✘   |        ✘       |     √      |       √         |
   *
   * @returns {Promise<Contact[]>} - Return message mentioned contactList
   *
   * @example
   * const contactList = await message.mentionList()
   * console.log(contactList)
   */
  async mentionList (): Promise<Contact[]> {
    log.verbose('Message', 'mentionList()')

    const room = this.room()
    if (this.type() !== PUPPET.types.Message.Text || !room) {
      return []
    }

    /**
     * 1. Use mention list if mention list is available
     */
    if (this.payload
        && 'mentionIdList' in this.payload
        && Array.isArray(this.payload.mentionIdList)
    ) {
      const idToContact = (id: string) => this.wechaty.Contact.find({ id })
      const allContact = await Promise.all(
        this.payload.mentionIdList
          .map(idToContact),
      )
      // remove `undefined` types because we use a `filter(Boolean)`
      return allContact.filter(Boolean) as Contact[]
    }

    /**
     * 2. Otherwise, process the message and get the mention list
     */

    /**
     * define magic code `8197` to identify @xxx
     * const AT_SEPARATOR = String.fromCharCode(8197)
     */
    const atList = this.text().split(AT_SEPARATOR_REGEX)
    // console.log('atList: ', atList)
    if (atList.length === 0) return []

    // Using `filter(e => e.indexOf('@') > -1)` to filter the string without `@`
    const rawMentionList = atList
      .filter(str => str.includes('@'))
      .map(str => multipleAt(str))

    // convert 'hello@a@b@c' to [ 'c', 'b@c', 'a@b@c' ]
    function multipleAt (str: string) {
      str = str.replace(/^.*?@/, '@')
      let name = ''
      const nameList: string[] = []
      str.split('@')
        .filter(mentionName => !!mentionName)
        .reverse()
        .forEach(mentionName => {
          // console.log('mentionName: ', mentionName)
          name = mentionName + '@' + name
          nameList.push(name.slice(0, -1)) // get rid of the `@` at beginning
        })
      return nameList
    }

    let mentionNameList: string[] = []
    // Flatten Array
    // see http://stackoverflow.com/a/10865042/1123955
    mentionNameList = mentionNameList.concat.apply([], rawMentionList)
    // filter blank string
    mentionNameList = mentionNameList.filter(s => !!s)

    log.verbose('Message', 'mentionList() text = "%s", mentionNameList = "%s"',
      this.text(),
      JSON.stringify(mentionNameList),
    )

    const contactListNested = await Promise.all(
      mentionNameList.map(
        name => room.memberAll(name),
      ),
    )

    let contactList: Contact[] = []
    contactList = contactList.concat.apply([], contactListNested)

    if (contactList.length === 0) {
      log.silly('Message', `message.mentionList() can not found member using room.member() from mentionList, mention string: ${JSON.stringify(mentionNameList)}`)
    }
    return contactList
  }

  /**
   * @deprecated mention() DEPRECATED. use mentionList() instead.
   */
  async mention (): Promise<Contact[]> {
    log.warn('Message', 'mention() DEPRECATED. use mentionList() instead. Call stack: %s',
      new Error().stack,
    )
    return this.mentionList()
  }

  async mentionText (): Promise<string> {
    const text = this.text()
    const room = this.room()

    const mentionList = await this.mentionList()

    if (!room || mentionList.length === 0) {
      return text
    }

    const toAliasName = async (member: Contact) => {
      const alias = await room.alias(member)
      const name = member.name()
      return alias || name
    }

    const mentionNameList = await Promise.all(mentionList.map(toAliasName))

    const textWithoutMention = mentionNameList.reduce((prev, cur) => {
      const escapedCur = escapeRegExp(cur)
      const regex = new RegExp(`@${escapedCur}(\u2005|\u0020|$)`)
      return prev.replace(regex, '')
    }, text)

    return textWithoutMention.trim()
  }

  /**
   * Check if a message is mention self.
   *
   * @returns {Promise<boolean>} - Return `true` for mention me.
   * @example
   * if (await message.mentionSelf()) {
   *  console.log('this message were mentioned me! [You were mentioned] tip ([有人@我]的提示)')
   * }
   */
  async mentionSelf (): Promise<boolean> {
    const currentUserId = this.wechaty.puppet.currentUserId
    const mentionList = await this.mentionList()
    return mentionList.some(contact => contact.id === currentUserId)
  }

  /**
   * @ignore
   */
  isReady (): boolean {
    return !!this.payload
  }

  /**
   * @ignore
   */
  async ready (admittedSignal?: AbortSignal): Promise<void> {
    log.verbose('Message', 'ready()')

    if (this.isReady()) {
      return
    }

    // Published only after the room, talker and listener load: `isReady()`
    // reads `payload`, so assigning it first would let a failed `ready()` leave
    // a message whose next `ready()` skips that hydration.
    const fetch = ++this.#payloadFetches
    const payload = await this.wechaty.puppet.messagePayload(this.id, admittedSignal)

    let talkerId = payload.talkerId
    if (!talkerId) {
      /**
       * `fromId` is deprecated: this code block will be removed in v2.0
       */
      if (payload.fromId) {
        talkerId = payload.fromId
      } else {
        throw new GError('no talkerId found for talker', { code: Code.Internal })
      }

      log.warn('Message', 'ready() payload.talkerId not exist! See: https://github.com/wechaty/puppet/issues/187')
      console.error('Puppet: %s@%s', this.wechaty.puppet.name(), this.wechaty.puppet.version())
      console.error(new Error().stack)
    }

    const roomId = payload.roomId

    let listenerId = payload.listenerId
    if (!listenerId && payload.toId) {
      /**
       * `fromId` is deprecated: this code block will be removed in v2.0
       */
      listenerId = payload.toId

      log.warn('Message', 'ready() payload.listenerId should be set! See: https://github.com/wechaty/puppet/issues/187')
      console.error('Puppet: %s@%s', this.wechaty.puppet.name(), this.wechaty.puppet.version())
      console.error(new Error().stack)
    }

    if (roomId) {
      await (this.wechaty.Room as any).find({ id: roomId }, admittedSignal)
    }
    if (talkerId) {
      await (this.wechaty.Contact as any).find({ id: talkerId }, admittedSignal)
    }
    if (listenerId) {
      await (this.wechaty.Contact as any).find({ id: listenerId }, admittedSignal)
    }

    if (fetch > this.#payloadPublished) {
      this.#payloadPublished = fetch
      this.payload = payload
    }
  }

  //       case WebMsgType.APP:
  //         if (!this.rawObj) {
  //           throw new Error('no rawObj')
  //         }
  //         switch (this.typeApp()) {
  //           case WebAppMsgType.ATTACH:
  //             if (!this.rawObj.MMAppMsgDownloadUrl) {
  //               throw new Error('no MMAppMsgDownloadUrl')
  //             }
  //             // had set in Message
  //             // url = this.rawObj.MMAppMsgDownloadUrl
  //             break

  //           case WebAppMsgType.URL:
  //           case WebAppMsgType.READER_TYPE:
  //             if (!this.rawObj.Url) {
  //               throw new Error('no Url')
  //             }
  //             // had set in Message
  //             // url = this.rawObj.Url
  //             break

  //           default:
  //             const e = new Error('ready() unsupported typeApp(): ' + this.typeApp())
  //             log.warn('PuppeteerMessage', e.message)
  //             throw e
  //         }
  //         break

  //       case WebMsgType.TEXT:
  //         if (this.typeSub() === WebMsgType.LOCATION) {
  //           url = await puppet.bridge.getMsgPublicLinkImg(this.id)
  //         }
  //         break

  /**
   * Forward the received message.
   *
   * @param {(Room | Contact)} to The room or contact to forward the message to.
   * @returns {Promise<void | Message>} The forwarded copy, or `undefined` when
   *   the puppet returns no message id.
   * @throws {GError} `DEADLINE_EXCEEDED` if the puppet returned a message id but
   *   the copy could not be read back within 60 s. The copy was sent: its id
   *   is in the error's `google.rpc.ResourceInfo` detail, so don't forward
   *   again. `CANCELLED` if the puppet stops first; `FAILED_PRECONDITION` if
   *   it never started or failed.
   * @example
   * const bot = new Wechaty()
   * bot
   * .on('message', async m => {
   *   const room = await bot.Room.find({topic: 'wechaty'})
   *   if (room) {
   *     await m.forward(room)
   *     console.log('forward this message to wechaty room!')
   *   }
   * })
   * .start()
   */
  async forward (to: Room | Contact): Promise<void | Message> {
    log.verbose('Message', 'forward(%s)', to)

    return this.wechaty.puppet.operation(async signal => {
      const msgId = await this.wechaty.puppet.messageForward(
        to.id,
        this.id,
      )
      return msgId
        ? findSentMessage(this.wechaty.Message, msgId, signal)
        : undefined
    })
  }

  /**
   * Message sent date
   */
  date (): Date {
    if (!this.payload) {
      throw new GError('no payload', { code: Code.FailedPrecondition })
    }

    const timestamp = this.payload.timestamp
    return timestampToDate(timestamp)
  }

  /**
   * Returns the message age in seconds. <br>
   *
   * For example, the message is sent at time `8:43:01`,
   * and when we received it in Wechaty, the time is `8:43:15`,
   * then the age() will return `8:43:15 - 8:43:01 = 14 (seconds)`
   *
   * @returns {number} message age in seconds.
   */
  age (): number {
    const ageMilliseconds = Date.now() - this.date().getTime()
    const ageSeconds = Math.floor(ageMilliseconds / 1000)
    return ageSeconds
  }

  /**
   * Extract the Media File from the Message, and put it into the FileBox.
   * > Tips:
   * This function is depending on the Puppet Implementation, see [puppet-compatible-table](https://github.com/wechaty/wechaty/wiki/Puppet#3-puppet-compatible-table)
   *
   * @returns {Promise<FileBoxInterface>}
   *
   * @example <caption>Save media file from a message</caption>
   * const fileBox = await message.toFileBox()
   * const fileName = fileBox.name
   * fileBox.toFile(fileName)
   */
  async toFileBox (): Promise<FileBoxInterface> {
    log.verbose('Message', 'toFileBox()')
    if (this.type() === PUPPET.types.Message.Text) {
      throw new GError('text message no file', { code: Code.InvalidArgument })
    }
    const fileBox = await this.wechaty.puppet.messageFile(this.id)
    return fileBox
  }

  /**
   * Extract the Image File from the Message, so that we can use different image sizes.
   * > Tips:
   * This function is depending on the Puppet Implementation, see [puppet-compatible-table](https://github.com/wechaty/wechaty/wiki/Puppet#3-puppet-compatible-table)
   *
   * @returns {Image}
   *
   * @example <caption>Save image file from a message</caption>
   * const image = message.toImage()
   * const fileBox = await image.artwork()
   * const fileName = fileBox.name
   * fileBox.toFile(fileName)
   */
  toImage (): Image {
    log.verbose('Message', 'toImage() for message id: %s', this.id)
    if (this.type() !== PUPPET.types.Message.Image) {
      throw new GError(`not a image type message. type: ${this.type()}`, { code: Code.InvalidArgument })
    }
    return this.wechaty.Image.create(this.id)
  }

  /**
   * Get Share Card of the Message
   * Extract the Contact Card from the Message, and encapsulate it into Contact class
   * > Tips:
   * This function is depending on the Puppet Implementation, see [puppet-compatible-table](https://github.com/wechaty/wechaty/wiki/Puppet#3-puppet-compatible-table)
   * @returns {Promise<Contact>}
   */
  async toContact (): Promise<Contact> {
    log.verbose('Message', 'toContact()')

    if (this.type() !== PUPPET.types.Message.Contact) {
      throw new GError('message not a ShareCard', { code: Code.InvalidArgument })
    }

    const contactId = await this.wechaty.puppet.messageContact(this.id)

    if (!contactId) {
      throw new GError(`can not get Contact id by message: ${contactId}`, { code: Code.NotFound })
    }

    const contact = await this.wechaty.Contact.find({ id: contactId })
    if (!contact) {
      throw new GError(`can not get Contact payload by from id: ${contactId}`, { code: Code.NotFound })
    }

    return contact
  }

  async toUrlLink (): Promise<UrlLink> {
    log.verbose('Message', 'toUrlLink()')

    if (!this.payload) {
      throw new GError('no payload', { code: Code.FailedPrecondition })
    }

    if (this.type() !== PUPPET.types.Message.Url) {
      throw new GError('message not a Url Link', { code: Code.InvalidArgument })
    }

    const urlPayload = await this.wechaty.puppet.messageUrl(this.id)

    return new this.wechaty.UrlLink(urlPayload)
  }

  async toMiniProgram (): Promise<MiniProgram> {
    log.verbose('Message', 'toMiniProgram()')

    if (!this.payload) {
      throw new GError('no payload', { code: Code.FailedPrecondition })
    }

    if (this.type() !== PUPPET.types.Message.MiniProgram) {
      throw new GError('message not a MiniProgram', { code: Code.InvalidArgument })
    }

    const miniProgramPayload = await this.wechaty.puppet.messageMiniProgram(this.id)

    return new this.wechaty.MiniProgram(miniProgramPayload)
  }

  async toLocation (): Promise<Location> {
    log.verbose('Message', 'toLocation()')

    if (!this.payload) {
      throw new GError('no payload', { code: Code.FailedPrecondition })
    }

    if (this.type() !== PUPPET.types.Message.Location) {
      throw new GError('message not a Location', { code: Code.InvalidArgument })
    }

    const locationPayload = await this.wechaty.puppet.messageLocation(this.id)

    return new this.wechaty.Location(locationPayload)
  }

  public async toPost (): Promise<Post> {
    log.verbose('Message', 'toPost()')

    if (!this.payload) {
      throw new GError('no payload', { code: Code.FailedPrecondition })
    }

    if (this.type() !== PUPPET.types.Message.Post) {
      throw new GError('message type not a Post', { code: Code.InvalidArgument })
    }

    const post = this.wechaty.Post.load(this.id)
    await post.ready()
    return post
  }

  async toSayable (): Promise<undefined | Sayable> {
    log.verbose('Message', 'toSayable()')
    return messageToSayable(this)
  }

}

class MessageImplBase extends validationMixin(MessageMixin)<MessageImplInterface>() {}
interface MessageImplInterface extends MessageImplBase {}

type MessageProtectedProperty =
  | 'ready'

type Message = Omit<MessageImplInterface, MessageProtectedProperty>

/**
 * @deprecated Use `Message` instead. `MessageInterface` is retained for backwards compatibility.
 */
type MessageInterface = Message
class MessageImpl extends validationMixin(MessageImplBase)<Message>() {}

type MessageConstructor = Constructor<
  Message,
  Omit<typeof MessageImpl, 'load'>
>

/**
 * How long a send waits to read back the message the platform accepted.
 * It is generous because the RFC #3353 D2 per-write deadline is not wired
 * yet and nothing has measured accept-to-readable lag per adapter; the same
 * 60 s is `wechaty-puppet-service`'s default call deadline.
 */
const SENT_MESSAGE_LOOKUP_MS = 60_000
/** The first retry waits this long; each later one twice as long. */
const SENT_MESSAGE_RETRY_FIRST_MS = 100
/** No retry waits longer than this. */
const SENT_MESSAGE_RETRY_MAX_MS = 5_000

/**
 * Turns the id a send returned into the sent `Message` (RFC #3353 D1a).
 *
 * The platform has already accepted the message, so only the lookup is
 * retried, never the send: a payload that is not readable yet (the provider
 * returned the id before its store or event caught up) is looked up again
 * with backoff until `SENT_MESSAGE_LOOKUP_MS` has passed. The deadline also
 * bounds a single lookup that stalls.
 *
 * `cockatiel`, used elsewhere in this package, is not used here: its retry
 * backoff ignores the abort signal, so `stop()` would wait out a pending
 * backoff, and its timeout gives up before the first lookup when the signal
 * has already aborted, which breaks the drain described below.
 *
 * @param Message - The bot's `Message` class, which reads through its puppet.
 * @param id - The message id the send returned.
 * @param admittedSignal - The enclosing `operation()` signal. The first lookup
 *   runs even when `stop()` has already aborted it, so a send in flight drains
 *   like any other admitted call; the abort only ends the retries.
 * @returns The sent `Message`, never a partially read one.
 * @throws {GError} `DEADLINE_EXCEEDED` when the message is still unreadable,
 *   or a lookup is still pending, after `SENT_MESSAGE_LOOKUP_MS`. The message
 *   *was* sent: the error carries
 *   its id in a `google.rpc.ResourceInfo` detail (`resource_type: 'message'`),
 *   so the caller must not send again. When `admittedSignal` aborts, the
 *   signal's reason (`CANCELLED` on `stop()`); a rejected lookup propagates
 *   unchanged.
 */
async function findSentMessage (
  Message: { find (query: PUPPET.filters.Message, admittedSignal?: AbortSignal): Promise<undefined | Message> },
  id: string,
  admittedSignal?: AbortSignal,
): Promise<Message> {
  const deadline = Date.now() + SENT_MESSAGE_LOOKUP_MS
  for (let delayMs = SENT_MESSAGE_RETRY_FIRST_MS; ; delayMs = Math.min(delayMs * 2, SENT_MESSAGE_RETRY_MAX_MS)) {
    // A lookup that stalls must not outlast the deadline either.
    const message = await beforeDeadline(Message.find({ id }, admittedSignal), deadline - Date.now())
    if (message === TIMED_OUT) {
      break
    }
    if (message) {
      return message
    }
    const remainingMs = deadline - Date.now()
    if (remainingMs <= 0) {
      break
    }
    await abortableDelay(Math.min(delayMs, remainingMs), admittedSignal)
  }
  // A stop that began while the last lookup ran wins over the deadline.
  admittedSignal?.throwIfAborted()
  throw new GError('the message was sent, but could not be read back before the deadline', {
    code: Code.DeadlineExceeded,
    details: [ packDetail(ResourceInfoSchema, { resourceType: 'message', resourceName: id }) ],
  })
}

const TIMED_OUT = Symbol('timed out')

/**
 * Settles like `promise`, or with `TIMED_OUT` once `ms` has passed. It stops
 * the wait, not the work: a lookup still running is left to finish, and its
 * outcome is ignored (the race has already attached its handlers).
 */
async function beforeDeadline<T> (promise: Promise<T>, ms: number): Promise<T | typeof TIMED_OUT> {
  let timer: undefined | ReturnType<typeof setTimeout>
  const expiry = new Promise<typeof TIMED_OUT>(resolve => {
    timer = setTimeout(() => resolve(TIMED_OUT), ms)
  })
  try {
    return await Promise.race([ promise, expiry ])
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Resolves after `ms`, or rejects with `signal.reason` as soon as `signal`
 * aborts, at once if it already has; either way no timer or listener
 * outlives it.
 */
function abortableDelay (ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason)
      return
    }
    const onAbort = () => {
      clearTimeout(timer)
      reject(signal!.reason)
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

export type {
  Message,
  MessageInterface,
  MessageProtectedProperty,
  MessageConstructor,
}
export {
  MessageImpl,
  findSentMessage,
}
