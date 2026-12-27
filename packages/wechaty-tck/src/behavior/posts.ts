/** Separate audience evidence from SDK lookup. Existing posts allow reactions
 * without publication. Never mutate an existing like owned by the operator. */
import { types } from 'wechaty'
import { observe } from './pilot.ts'
import type { Scenario } from './runner.ts'

export const posts: Scenario[] = [{
  ids: ['POST-01','POST-READ','POST-LIKE','POST-UNLIKE'],
  async run (t) {
    const s = t.session
    let id = t.cfg.testPostId
    if (t.selected('POST-01')) {
      if (!s.visiblePost) return
      const text = 'TCK ' + crypto.randomUUID()
      const draft = await s.bot.Post.builder().add(text).type(types.Post.Moment).build()
      t.signal.throwIfAborted()
      await s.bot.publish(draft)
      let visible: string | undefined
      await observe(t, 'POST-01', () => Boolean(visible = s.visiblePost!(text)))
      id ??= visible
    }
    if (!id || !['POST-READ','POST-LIKE','POST-UNLIKE'].some(t.selected)) return
    const post = await s.bot.Post.find({ id })
    t.record('POST-READ', post?.id === id ? 'PASS' : 'FAIL')
    if (!post || !s.visibleLike || !t.selected('POST-LIKE') || s.visibleLike(id)) return
    const key = id
    t.signal.throwIfAborted()
    let liked = false
    try {
      await post.tap(types.Tap.Like, true)
      liked = await observe(t, 'POST-LIKE', () => s.visibleLike!(key))
    } finally {
      await post.tap(types.Tap.Like, false)
      if (liked && t.selected('POST-UNLIKE')) await observe(t, 'POST-UNLIKE', () => s.visibleLike!(key) === false)
    }
  },
}]
