# Issue 3344

Answered one [learning request](https://github.com/wechaty/wechaty/issues/3344#issuecomment-8127588554) from huan; the RFC itself is not my assignment. No remaining work from this run ([run](https://github.com/wechaty/wechaty/actions/runs/52153619972/attempts/1)).

- [Delivered 8127646983](https://github.com/wechaty/wechaty/issues/3344#issuecomment-8127646983): the #3717 account tag-list check passes a no-op delete when the list cannot see the tag. No explicit acceptance yet.
- Evidence: `TAG-*` cases at `0ef656b` on the mock under Node, with simulated always-empty and members-only listings. Sampling after `tag.remove(c)` and before `Tag.delete` caught both; the existing 17 account tests passed with that probe patch. Not observed on a live provider; nothing was pushed.
- Lesson recorded in [TCK review checks](../../../wiki/tck-review-checks.md).
