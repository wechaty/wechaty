/**
 * Recover a public Wechaty consultation for a fresh reader (#3435).
 * Run with Node and the human assignment's GitHub comment URL. No token,
 * mutations or model calls. The report is evidence, never an execution grant.
 * REST timestamps expose edits only when updated_at advances beyond the creation
 * second. A same-second edit or a later stop can be invisible in this snapshot.
 * Use a dedicated short thread. Direct mentions and links are standalone words.
 */
const repository = 'https://github.com/wechaty/wechaty'
const api = 'https://api.github.com/repos/wechaty/wechaty'
// GitHub comment author IDs, distinct from App IDs in registry.ts.
const bots = { 'huan[bot]': 360579530, 'claude[bot]': 209825114, 'shipfail[bot]': 360028649 }
type Bot = keyof typeof bots
type Comment = {
  id: number
  html_url: string
  created_at: string
  updated_at: string
  body: string
  user: { type: string, login: string, id: number }
}

/** Fail on a partial public snapshot instead of silently dropping a later stop or reply. */
async function read(path: string, get: typeof fetch) {
  const response = await get(api + path, { redirect: 'error', credentials: 'omit', signal: AbortSignal.timeout(15000) })
  if (!response.ok || response.headers.get('link')?.includes('rel="next"')) {
    throw new Error('GitHub snapshot unavailable or incomplete')
  }
  return response.json()
}

function author(c: Comment, bot: Bot) {
  return c.user?.type === 'Bot' && c.user.login === bot && c.user.id === bots[bot]
}

/** Keep the two responses independent of arrival order. Refuse unrelated
 * activity after the assignment rather than overlooking a possible stop. */
function reconstruct(issue: string, root: string, all: Comment[]) {
  const index = all.findIndex(c => c.html_url === root)
  if (index < 0) throw new Error('Assignment not found')
  const comments = all.slice(index)
  if (comments.length > 5) throw new Error('Unexpected activity after assignment')
  let previousId = 0
  let previousTime = 0
  for (const c of comments) {
    const time = Date.parse(c.created_at)
    if (!Number.isSafeInteger(c.id) || c.id <= previousId || c.html_url !== issue + '#issuecomment-' + c.id ||
        !Number.isFinite(time) || time < previousTime || c.updated_at !== c.created_at ||
        typeof c.body !== 'string' || !c.body.trim()) throw new Error('Invalid, edited or out-of-order comment')
    previousId = c.id
    previousTime = time
  }

  const [assignment, question, first, second, decision] = comments
  if (!assignment || assignment.user?.type !== 'User' || !/^@huan\s+\S/i.test(assignment.body)) {
    throw new Error('Expected a human assignment addressed to Huan')
  }
  if (question && (!author(question, 'huan[bot]') || !/^@claude\s+@shipfail\s/i.test(question.body) ||
      !question.body.split(/\s+/).includes(root))) throw new Error('Expected a linked question for Claude and ShipFail')

  const replies = comments.slice(2, 4)
  for (const reply of replies) {
    if (!question || !(author(reply, 'claude[bot]') || author(reply, 'shipfail[bot]')) ||
        !/^@huan\s/i.test(reply.body) || !reply.body.split(/\s+/).includes(question.html_url)) {
      throw new Error('Unrecognized or unlinked reviewer reply')
    }
  }
  if (first && second && first.user.id === second.user.id) throw new Error('Duplicate reviewer')
  if (decision && (!author(decision, 'huan[bot]') || !replies.every(r => decision.body.split(/\s+/).includes(r.html_url)))) {
    throw new Error('Expected Huan to cite both replies')
  }
  return {
    status: decision ? 'synthesis posted' : second ? 'both reviews posted' : question ? 'awaiting reviews' : 'awaiting question',
    comments: comments.map(c => ({ author: c.user.login, url: c.html_url, body: c.body })),
  }
}

/** Read one issue and its public comments. Reject PRs, closed issues and foreign URLs. */
export async function readHandoff(root: string, get = fetch) {
  const match = /^https:\/\/github\.com\/wechaty\/wechaty\/issues\/([1-9]\d*)#issuecomment-[1-9]\d*$/.exec(root)
  if (!match) throw new Error('Expected a Wechaty assignment comment URL')
  const path = '/issues/' + match[1]
  const issue = await read(path, get)
  if (issue.state !== 'open' || issue.pull_request || issue.html_url !== repository + path) throw new Error('Expected an open issue')
  const comments = await read(path + '/comments?per_page=100', get)
  if (!Array.isArray(comments) || comments.length !== issue.comments) throw new Error('Incomplete or changing thread')
  return reconstruct(issue.html_url, root, comments)
}

if (import.meta.main) {
  console.log(JSON.stringify(await readHandoff(process.argv[2] ?? ''), null, 2))
}
