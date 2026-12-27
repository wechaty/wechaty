/**
 * Offline PuppetNeo adapter for comparing verdict policies. The protocol session
 * and QR decoding are scripted. Neo owns all Puppet calls and event hydration.
 * Set NEO_DIR to the pinned, built checkout. No credentials.
 */
import { setTimeout as delay } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { Wechaty } from 'wechaty'
import { withWatchdog } from '../src/helpers.ts'

const { PuppetNeo }: { PuppetNeo: new () => Wechaty['puppet'] } = await import(pathToFileURL(resolve(process.env['NEO_DIR']!, 'dist/index.js')).href)
const self = 'neo-self'
const peer = 'neo-peer'

/** Replace transport and QR decoding only. No Puppet SPI method is patched. */
class OfflineNeo extends PuppetNeo {
  inbox: string[] = []
  delivered: string[] = []
  scanCode () { return 'offline-qr' }
  /** Deliver first contact during login and subsequent peer messages on poll. */
  createSession () {
    const { inbox, delivered } = this
    return {
      async startLogin () { return { png: 'fixture' } },
      async pollLogin () { return { status: 'completed', username: self } },
      async lookupSelf () { return { nickname: 'Offline', alias: null, avatar: null } },
      async heartbeat () { return { sync: false, intervalMs: 5000 } },
      async pollIncoming () { await delay(10); return inbox.length > 0 },
      async sync (scene: number) {
        const texts = scene === 6 ? ['first contact'] : inbox.splice(0)
        return { messages: texts.map(text => ({
          id: crypto.randomUUID(), talker: peer, listener: self, text, timestamp: 1700000000,
        })), continuation: false }
      },
      async sendText (to: string, text: string) {
        if (to === peer && text.startsWith('tck:ding')) {
          // Simulate an unsolicited reply even when this send was lost.
          if (process.env['NEO_DROP'] !== '1') delivered.push(text)
          console.log('Scripted peer received', delivered.length)
          if (process.env['NEO_NO_REPLY'] !== '1') inbox.push(text.replace('ding', 'dong'))
        }
        return { status: 'accepted' }
      },
      async logout () { return { accepted: true } },
      async close () {},
    }
  }
}

/** Resolve an observed sender via normal SDK lookup without listing contacts. */
async function findPeer (bot: Wechaty) {
  const contact = await bot.Contact.find({ id: peer })
  if (!contact) throw new Error('No observed peer')
  return contact
}

export default {
  friendSearchTarget: { handle: peer },
  name: 'Offline PuppetNeo',
  scope: 'Scripted protocol and QR, real Neo Puppet and SDK',
  readOnlyProfile: true,
  timeoutSeconds: 2,
  findResponder: findPeer,
  findInitiator: findPeer,
  async createSession ({ autoLogin = true } = {}) {
    const puppet = new OfflineNeo()
    const bot = new Wechaty({ puppet })
    const dispose = async () => { await bot.stop() }
    if (autoLogin) {
      try {
        await withWatchdog(bot.start().then(() => bot.ready()), 3000, 'Neo ready')
      } catch (err) {
        await dispose()
        throw err
      }
    }
    return {
      bot,
      textReceived: (id: string, text: string) => id === peer && puppet.delivered.includes(text),
      async act ({ prompt, wait }: { prompt: string, wait: Promise<unknown> }) {
        if (prompt.includes('tck:inbound-dm')) puppet.inbox.push('tck:inbound-dm')
        return withWatchdog(wait, 2500, 'Neo action')
      },
      [Symbol.asyncDispose]: dispose,
    }
  },
}
