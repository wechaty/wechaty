/** Separate audience evidence from SDK lookup. Existing posts allow reactions
 * without publication. Never mutate an existing like owned by the operator. */
import { Code, GError } from 'gerror'
import { withWatchdog } from '../helpers.ts'
import { types } from 'wechaty'
import { observe, pause } from './pilot.ts'
import type { Scenario } from './runner.ts'

export const posts: Scenario[] = [{
  ids: ['POST-01','POST-READ','POST-LIKE','POST-UNLIKE'],
  async run (t) {
    const s = t.session
    let id = t.cfg.testPostId
    if (t.selected('POST-01') && s.visiblePost) {
      try {
        const text = 'TCK ' + crypto.randomUUID()
        t.attempting?.('POST-01')
        const draft = await s.bot.Post.builder().add(text).type(types.Post.Moment).build()
        t.signal.throwIfAborted()
        const publishing = s.bot.publish(draft)
        t.defer?.(() => publishing.then(() => undefined, () => undefined))
        await withWatchdog(publishing, t.timeout, 'publication')
        let visible: string | undefined
        await observe(t, 'POST-01', () => Boolean(visible = s.visiblePost!(text)))
        id ??= visible
      } catch (error) {
        t.record('POST-01', 'FAIL', error)
      }
      t.signal.throwIfAborted()
    }
    if (!['POST-READ','POST-LIKE','POST-UNLIKE'].some(t.selected)) return
    id ??= s.fixturePostId?.()
    if (!id) return
    t.attempting?.('POST-READ')
    const post = await s.bot.Post.find({ id })
    const verified = post?.id === id && post.payload.id === id
    t.record('POST-READ', verified ? 'PASS' : 'FAIL')
    if (!post || !verified || !s.visibleLike || (!t.selected('POST-LIKE') && !t.selected('POST-UNLIKE')) || s.visibleLike(id)) return
    const key = id
    t.signal.throwIfAborted()
    let removed = false
    let pending: Promise<void> | undefined
    let observed = false
    const restore = async () => {
      if (removed) return
      // Reserve part of the runner's cleanup budget for compensation and verification.
      const deadline = Date.now() + t.timeout * 0.9
      let uncertain = false
      let rejected = false
      if (pending) {
        try { await withWatchdog(pending.catch(() => { rejected = true }), Math.max(1, Math.floor(t.timeout / 3))) }
        catch { uncertain = true }
      }
      let effectSeen = observed || s.visibleLike!(key)
      await post.tap(types.Tap.Like, false)
      // A rejected or timed-out write may become visible after compensation.
      const guard = Date.now() + Math.min(t.window ?? 200, t.timeout / 4)
      let retried = false
      while (Date.now() < deadline) {
        if (!s.visibleLike!(key)) {
          if (effectSeen || (!rejected && Date.now() >= guard)) break
        } else if (!observed && !retried) {
          effectSeen = true
          retried = true
          await post.tap(types.Tap.Like, false)
        }
        await pause(10)
      }
      if (uncertain || (rejected && !effectSeen) || s.visibleLike!(key)) throw new GError('Like restoration failed', { code: Code.Internal })
    }
    t.defer?.(restore)
    try {
      t.attempting?.('POST-LIKE')
      pending = post.tap(types.Tap.Like, true)
      await pending
      t.signal.throwIfAborted()
      observed = await observe(t, 'POST-LIKE', () => s.visibleLike!(key))
      if (observed && t.selected('POST-UNLIKE')) {
        t.attempting?.('POST-UNLIKE')
        pending = post.tap(types.Tap.Like, false)
        await pending
        removed = await observe(t, 'POST-UNLIKE', () => s.visibleLike!(key) === false)
      }
    } finally {
      if (!t.defer) await restore()
    }
  },
}]
