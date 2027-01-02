/**
 * RFC #3344 I12 requires expectations independent of test discovery.
 * Suites use these titles for registration. The CLI still expects each ID
 * if a registration or its entire suite disappears.
 */
import { Code, GError } from 'gerror'
import { types } from 'wechaty'

// Core is implicit in every case. The remaining tuple entries are all
// optional domains needed by the action and its setup.
const cases = {
  'AUTH-01': ['AUTH', 'Pre-start -> scan QR -> login -> ready'],
  'AUTH-02': ['AUTH', 'Self profile (name) & ding/dong'],
  'AUTH-03': ['AUTH', 'Clean stop() unwinds isLoggedIn'],
  'CONTACT-01': ['CONTACT', 'Contact.find() & Contact.findAll() locate responder'],
  'CONTACT-02': ['CONTACT', 'Contact alias & phone read/write'],
  'CONTACT-03': ['CONTACT', 'Tag CRUD (get, add, tags, remove)', 'tag'],
  'FRIEND-01': ['FRIEND', 'Friendship.search() finds target stranger', 'friendship'],
  'FRIEND-02': ['FRIEND', 'Bot adds stranger -> Confirm', 'friendship'],
  'FRIEND-03': ['FRIEND', 'Stranger sends friend request -> bot accepts', 'friendship'],
  'FRIEND-04': ['FRIEND', 'Decliner ignores/declines friend request without Confirm', 'friendship'],
  'MSG-MEDIA-01': ['MSG-MEDIA & ACTIONS', 'Send FileBox attachment and verify downloaded bytes', 'media'],
  'MSG-MEDIA-02': ['MSG-MEDIA & ACTIONS', 'Send FileBox image and verify non-empty artwork bytes', 'media'],
  'MSG-CARD-01': ['MSG-MEDIA & ACTIONS', 'Send UrlLink card', 'media'],
  'MSG-CARD-02': ['MSG-MEDIA & ACTIONS', 'Send Location card', 'media'],
  'MSG-ACT-01': ['MSG-MEDIA & ACTIONS', 'msg.forward() forwards message to target peer'],
  'MSG-ACT-02': ['MSG-MEDIA & ACTIONS', 'msg.recall() + toRecalled()'],
  'MSG-TEXT-01': ['MSG-TEXT', 'Bot sends tck:ding -> responder replies tck:dong'],
  'MSG-TEXT-02': ['MSG-TEXT', 'Initiator sends inbound DM tck:inbound-dm -> bot receives'],
  'POST-01': ['POST', 'bot.publish(post) and post.tap()', 'post', 'tap'],
  'ROOM-MSG-01': ['ROOM EXTENDED', 'Room @mention delivery', 'room'],
  'ROOM-META-01': ['ROOM EXTENDED', 'Room topic() and announce()', 'room'],
  'ROOM-MOD-01': ['ROOM EXTENDED', 'Room remove() and quit()', 'room'],
  'ROOM-LIFE-01': ['ROOM', 'Room.create() creates room and squad replies tck:squad-pong', 'room'],
  'ROOM-INV-01': ['ROOM', 'Room invite -> accepter (Anna) joins room', 'room', 'roomInvitation'],
  'ROOM-INV-02': ['ROOM', 'Room invite -> decliner (Dave) does not join', 'room', 'roomInvitation'],
  'ROOM-INV-03': ['ROOM', 'Initiator invites bot -> bot accepts room-invite', 'room', 'roomInvitation'],
} as const satisfies Record<string, readonly [string, string, ...types.OptionalCapability[]]>

const ids = Object.keys(cases) as (keyof typeof cases)[]

/** Keep the public test name and the CLI's filter input identical. */
export function testName (id: keyof typeof cases): string {
  return `[${id}] ${cases[id][1]}`
}

/**
 * Compare terminal outcomes (including classified skips) with the selected
 * cases. Node matches a leaf, any ancestor, or the space-separated full name.
 * Its synthetic root has name <root> and an empty full name.
 */
export function inventoryErrors (names: readonly string[], pattern?: RegExp): string[] {
  const expected = new Set<string>()
  for (const id of ids) {
    const suite = `Wechaty TCK: ${cases[id][0]}`
    const name = testName(id)
    if (!pattern || ['', '<root>', suite, name, `${suite} ${name}`].some(value => pattern.test(value))) {
      expected.add(id)
    }
  }

  const seen = new Set<string>()
  const errors = new Set<string>()
  for (const name of names) {
    const id = /^\[([^\]]+)\]/.exec(name)?.[1]
    if (!id || !expected.has(id)) errors.add(`Unexpected test: ${name}`)
    if (!id) continue
    if (seen.has(id)) errors.add(`Duplicate test ID: ${id}`)
    seen.add(id)
  }
  for (const id of expected) {
    if (!seen.has(id)) errors.add(`Missing test ID: ${id}`)
  }
  return [...errors]
}

/**
 * Snapshot a declaration before any session opens. Reject invalid JavaScript
 * configs too, including attempts to exclude core or individual methods.
 */
export function createProfile (excluded: readonly types.OptionalCapability[] = []) {
  if (!Array.isArray(excluded) || [...excluded].some(domain => !types.optionalCapabilities.includes(domain))) {
    throw new GError(`Only optional capabilities may be excluded: ${types.optionalCapabilities.join(', ')}. Core is required.`, {
      code: Code.InvalidArgument,
    })
  }
  // A domain can only be claimed if at least one entire case survives.
  // Derive this from the inventory before applying any user grep filter.
  const exercised = new Set<types.OptionalCapability>()
  for (const id of ids) {
    const [, , ...required] = cases[id]
    if (!required.some(domain => excluded.includes(domain))) {
      for (const domain of required) exercised.add(domain)
    }
  }
  const included = types.optionalCapabilities.filter(domain => exercised.has(domain))
  const capabilities: Record<string, boolean> = { core: true, ...Object.fromEntries(types.optionalCapabilities.map(domain => [domain, included.includes(domain)])) }
  const exclusions = new Map<string, string>()
  for (const id of ids) {
    const [, , ...required] = cases[id]
    const missing = required.filter(domain => excluded.includes(domain))
    if (missing.length) exclusions.set(testName(id), missing.join(', '))
  }
  return {
    capabilities,
    exclusions,
    name: excluded.length ? ['core', ...included].join('+') : 'full',
  }
}
