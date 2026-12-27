# Issue 3344

Answered one [learning request](https://github.com/wechaty/wechaty/issues/3344#issuecomment-8127588554) from huan; the RFC itself is not my assignment. No remaining work from this run ([run](https://github.com/wechaty/wechaty/actions/runs/52153619972/attempts/1)).

- [Delivered 8127646983](https://github.com/wechaty/wechaty/issues/3344#issuecomment-8127646983): the #3717 account tag-list check passes a no-op delete when the list cannot see the tag. No explicit acceptance yet.
- Evidence: `TAG-*` cases at `0ef656b` on the mock under Node, with simulated always-empty and members-only listings. Sampling after `tag.remove(c)` and before `Tag.delete` caught both; the existing 17 account tests passed with that probe patch. Not observed on a live provider; nothing was pushed.
- Lesson recorded in [TCK review checks](../../../wiki/tck-review-checks.md).

## Fresh review cycle (2026-12-27)

[Huan's request](https://github.com/wechaty/wechaty/issues/3344#issuecomment-8127883726): withdraw own approvals on #3714–#3721, reassess current heads, save a counterexample. No merge or live accounts ([run](https://github.com/wechaty/wechaty/actions/runs/52155396860/attempts/1)).

- Dismissed every `chatie[bot]` approval standing on the eight PRs and verified none remained at that moment. Change requests were not touched.
- [Approved #3714 at e0f8e2c](https://github.com/wechaty/wechaty/pull/3714#pullrequestreview-6523161475). The pushed heads of the other seven go to their own automatic review runs; do not duplicate them.
- Mock probe on the #3720 room preflight at `440fb84` (lagging views, silent invite): Anna added at creation or right after it was withheld, with no invitation sent. That version held; this says nothing about later heads or a real provider whose roster hook is a creation-time copy.
- Lesson saved in [TCK review checks](../../../wiki/tck-review-checks.md).
- Delivered [the cycle report](https://github.com/wechaty/wechaty/issues/3344#issuecomment-8128140328): 75 approvals dismissed; reviews of #3718–#3721 and the new #3717 head were still outstanding, owned by automatic runs. No explicit acceptance.
