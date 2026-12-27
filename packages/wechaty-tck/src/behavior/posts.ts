/** Separate audience evidence from SDK lookup. Existing posts allow reactions
 * without publication. Never mutate an existing like owned by the operator. */
import { Code, GError } from 'gerror'
import { types } from 'wechaty'
import { observe, pause } from './pilot.ts'
import type { Scenario } from './runner.ts'

export const posts: Scenario[] = [{
  ids: ['POST-01','POST-READ','POST-LIKE','POST-UNLIKE'],
  async run (t) {
    const s = t.session
    let id = t.cfg.testPostId
    if (t.selected('POST-01') && s.visiblePost) {
      const text = 'TCK ' + crypto.randomUUID()
      const draft = await s.bot.Post.builder().add(text).type(types.Post.Moment).build()
      t.signal.throwIfAborted()
      await s.bot.publish(draft)
      let visible: string | undefined
      await observe(t, 'POST-01', () => Boolean(visible = s.visiblePost!(text)))
      id ??= visible
    }
    id ??= s.fixturePostId?.()
    if (!id || !['POST-READ','POST-LIKE','POST-UNLIKE'].some(t.selected)) return
    const post = await s.bot.Post.find({ id })
    t.record('POST-READ', post?.id === id ? 'PASS' : 'FAIL')
    if (!post || post.id !== id || !s.visibleLike || (!t.selected('POST-LIKE') && !t.selected('POST-UNLIKE')) || s.visibleLike(id)) return
    const key = id
    t.signal.throwIfAborted()
    let removed = false
    const restore = async () => {
      if (removed) return
      await post.tap(types.Tap.Like, false)
      const deadline = Date.now() + t.timeout
      while (s.visibleLike!(key) && Date.now() < deadline) await pause(15)
      if (s.visibleLike!(key)) throw new GError('Like restoration failed', { code: Code.Internal })
    }
    t.defer?.(restore)
    try {
      await post.tap(types.Tap.Like, true)
      const liked = await observe(t, 'POST-LIKE', () => s.visibleLike!(key))
      if (liked && t.selected('POST-UNLIKE')) {
        await post.tap(types.Tap.Like, false)
        removed = await observe(t, 'POST-UNLIKE', () => s.visibleLike!(key) === false)
      }
    } finally {
      if (!t.defer) await restore()
    }
  },
}]
