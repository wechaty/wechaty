/**
 * `payloadToSayableWechaty()`: turns a puppet sayable payload (a `Post`
 * item, for example) into a Wechaty sayable bound to the bot's user
 * modules: text, contact, file box, URL link, mini program, location or post.
 */
import { Code, GError } from 'gerror'
import * as PUPPET from 'wechaty-puppet'
import { log }  from 'wechaty-puppet'

import type { Wechaty } from '../wechaty/mod.ts'

import type {
  Sayable,
}                   from './types.ts'

const payloadToSayableWechaty: (w: Wechaty) => (p: PUPPET.payloads.Sayable) => Promise<undefined | Sayable> = (wechaty: Wechaty) => async (
  sayable: PUPPET.payloads.Sayable,
) => {
  // Sayable types are already names (for example `Text`).
  log.verbose('Wechaty', 'payloadToSayable({type: %s})', sayable.type)

  switch (sayable.type) {
    case PUPPET.types.Sayable.Text:
      return sayable.payload.text

    case PUPPET.types.Sayable.Emoticon:
    case PUPPET.types.Sayable.Image:
    case PUPPET.types.Sayable.Video:
    case PUPPET.types.Sayable.Audio:
    case PUPPET.types.Sayable.Attachment:
      return sayable.payload.filebox

    case PUPPET.types.Sayable.Contact:
      return wechaty.Contact.find({ id: sayable.payload.contactId })

    case PUPPET.types.Sayable.Location:
      return new wechaty.Location(sayable.payload)

    case PUPPET.types.Sayable.MiniProgram:
      return new wechaty.MiniProgram(sayable.payload)

    case PUPPET.types.Sayable.Url:
      return new wechaty.UrlLink(sayable.payload)

    case PUPPET.types.Sayable.Post:
      return new wechaty.Post(sayable.payload)

    default:
      throw new GError('payloadToSayable() not support payload: ' + JSON.stringify(sayable), { code: Code.Unimplemented })
  }
}

export {
  payloadToSayableWechaty,
}
