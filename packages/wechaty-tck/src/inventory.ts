/**
 * RFC #3344 I12 requires expectations independent of test discovery.
 * Suites use these titles for registration. The CLI still expects each ID
 * if a registration or its entire suite disappears.
 */
const cases = {
  'AUTH-01': ['AUTH', 'Pre-start -> scan QR -> login -> ready'],
  'AUTH-02': ['AUTH', 'Self profile (name) & ding/dong'],
  'AUTH-03': ['AUTH', 'Clean stop() unwinds isLoggedIn'],
  'CONTACT-01': ['CONTACT', 'Contact.find() & Contact.findAll() locate responder'],
  'CONTACT-02': ['CONTACT', 'Contact alias & phone read/write'],
  'CONTACT-03': ['CONTACT', 'Tag CRUD (get, add, tags, remove)'],
  'FRIEND-01': ['FRIEND', 'Friendship.search() finds target stranger'],
  'FRIEND-02': ['FRIEND', 'Bot adds stranger -> Confirm'],
  'FRIEND-03': ['FRIEND', 'Stranger sends friend request -> bot accepts'],
  'FRIEND-04': ['FRIEND', 'Decliner ignores/declines friend request without Confirm'],
  'MSG-MEDIA-01': ['MSG-MEDIA & ACTIONS', 'Send FileBox attachment and verify downloaded bytes'],
  'MSG-MEDIA-02': ['MSG-MEDIA & ACTIONS', 'Send FileBox image and verify non-empty artwork bytes'],
  'MSG-CARD-01': ['MSG-MEDIA & ACTIONS', 'Send UrlLink card'],
  'MSG-CARD-02': ['MSG-MEDIA & ACTIONS', 'Send Location card'],
  'MSG-ACT-01': ['MSG-MEDIA & ACTIONS', 'msg.forward() forwards message to target peer'],
  'MSG-ACT-02': ['MSG-MEDIA & ACTIONS', 'msg.recall() + toRecalled()'],
  'MSG-TEXT-01': ['MSG-TEXT', 'Bot sends tck:ding -> responder replies tck:dong'],
  'MSG-TEXT-02': ['MSG-TEXT', 'Initiator sends inbound DM tck:inbound-dm -> bot receives'],
  'POST-01': ['POST', 'bot.publish(post) and post.tap()'],
  'ROOM-MSG-01': ['ROOM EXTENDED', 'Room @mention delivery'],
  'ROOM-META-01': ['ROOM EXTENDED', 'Room topic() and announce()'],
  'ROOM-MOD-01': ['ROOM EXTENDED', 'Room remove() and quit()'],
  'ROOM-LIFE-01': ['ROOM', 'Room.create() creates room and squad replies tck:squad-pong'],
  'ROOM-INV-01': ['ROOM', 'Room invite -> accepter (Anna) joins room'],
  'ROOM-INV-02': ['ROOM', 'Room invite -> decliner (Dave) does not join'],
  'ROOM-INV-03': ['ROOM', 'Initiator invites bot -> bot accepts room-invite'],
} as const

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
  for (const id of Object.keys(cases) as (keyof typeof cases)[]) {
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
