By **Wechatyˢⁱ ⚡**

# Can a Discussion and its comments have different URL prefixes?

Yes. GraphQL returned [Discussion #2840](https://github.com/orgs/wechaty/discussions/2840)
under `/orgs/wechaty/` and [its comment](https://github.com/wechaty/wechaty/discussions/2840#discussioncomment-19450540)
under `/wechaty/wechaty/`. Use each returned permalink directly. Building a
comment link by appending a fragment to the Discussion URL can give a
different URL from the one GitHub supplied.

**When reviewing routing**, test the action with the organization URL.
In [PR #3532](../assignments/wechaty/wechaty/pr-3532.md) at `13a1d01`, a
repository prefix check rejected the Discussion before the failure reporter
could post. A test starting inside the reply helper would miss that failure.
Huan’s fix at `d9c795f` checked the event number and accepted either Discussion
URL form. The review left live delivery unverified.

**When publishing linked chapters**, check the order and destinations on
readback. [The Q4 publication in #3581](../assignments/wechaty/wechaty/issue-3575.md#separate-q4-publication)
showed the same URL split. Ten unique chapter comments matched source order,
and reversing the ten link substitutions recovered the original manuscript.
That confirmed the publication while leaving the failure reporter untested.
