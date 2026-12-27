/** Separate audience evidence from SDK lookup. Existing posts allow reactions
 * without publication. Never mutate an existing like owned by the operator. */
import { Code, GError } from 'gerror'
import { withWatchdog } from '../helpers.ts'
import { types } from 'wechaty'
import { observe, pause } from './pilot.ts'
import type { Scenario } from './runner.ts'

export const posts: Scenario[] = [{
  // Build, publish, audience, lookup, then two writes and their audience checks.
  phases: 8,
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
    if (!post || !verified || !s.visibleLike || (!t.selected('POST-LIKE') && !t.selected('POST-UNLIKE')) || s.visibleLike(id) !== false) return
    const key = id
    t.signal.throwIfAborted()
    let removed = false
    let pending: Promise<void> | undefined
    let observed = false
    let unlikeStarted = false
    const restore = async () => {
      if (removed) return
      // Stop writes early, reserving the rest of cleanup for final peer evidence.
      const deadline = Date.now() + t.timeout
      const writeDeadline = deadline - t.timeout * 0.1
      let uncertain = false
      let unlikeAcknowledged = false
      if (pending) {
        try {
          const resolved = await withWatchdog(pending.then(() => true, () => false), Math.max(1, Math.floor(t.timeout / 3)))
          unlikeAcknowledged = unlikeStarted && resolved
        } catch (error) {
          if (unlikeStarted) throw error // Never overlap an outstanding removal.
          uncertain = true
        }
      }
      // A transient failure still counts, but cannot cancel a later reversal.
      const visible = () => {
        try { return s.visibleLike!(key) }
        catch { uncertain = true; return undefined }
      }
      const compensate = async () => {
        const remaining = Math.floor(writeDeadline - Date.now())
        if (remaining <= 0) throw new GError('Like cleanup deadline exceeded', { code: Code.Internal })
        // Only a settled provider rejection is retryable. A watchdog expiry
        // leaves the write in flight and must end cleanup immediately.
        const sent = await withWatchdog(
          post.tap(types.Tap.Like, false).then(() => true, () => false),
          remaining, 'unlike',
        )
        if (!sent) uncertain = true
        return sent
      }
      if (unlikeStarted && !unlikeAcknowledged) {
        // A lost acknowledgement and a refused removal look identical.
        // Only a successful audience read may authorize another write.
        while (true) {
          const remaining = writeDeadline - Date.now()
          if (remaining <= 0) throw new GError('Unlike outcome unknown', { code: Code.Internal })
          try {
            const present = s.visibleLike!(key)
            if (present === false) return
            if (present === true) break
          } catch { /* Retry the read within the cleanup budget. */ }
          await pause(Math.min(10, remaining))
        }
      }
      let effectSeen = observed || visible() === true
      // A successful reversal can take time to reach the audience. Retry only
      // for a newly appearing effect or a failed first reversal.
      const sent = unlikeAcknowledged || await compensate()
      let retried = false
      while (Date.now() < deadline) {
        const liked = visible()
        if (liked === false && effectSeen) {
          if (!uncertain) return
          break
        }
        if (liked && !retried && (!effectSeen || !sent) && Date.now() < writeDeadline) {
          effectSeen = true
          retried = true
          await compensate()
        }
        const remaining = deadline - Date.now()
        if (remaining <= 1) break
        await pause(Math.min(10, remaining - 1))
      }
      throw new GError('Like restoration failed', { code: Code.Internal })
    }
    t.defer?.(restore)
    try {
      t.attempting?.('POST-LIKE')
      pending = post.tap(types.Tap.Like, true)
      await pending
      t.signal.throwIfAborted()
      observed = await observe(t, 'POST-LIKE', () => s.visibleLike!(key) === true)
      if (observed && t.selected('POST-UNLIKE')) {
        t.attempting?.('POST-UNLIKE')
        pending = post.tap(types.Tap.Like, false)
        unlikeStarted = true
        await pending
        removed = await observe(t, 'POST-UNLIKE', () => s.visibleLike!(key) === false)
      }
    } finally {
      if (!t.defer) await restore()
    }
  },
}]
