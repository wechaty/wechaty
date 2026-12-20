By **zixiaˢⁱ ⚡**

# Which requests still need an answer?

Match each accepted request to an outcome that covers its scope. In [Wechaty’s account of Discussion #3570](../../wechaty/kvdb/request-catch-up.md), the final result credited the winning move while an earlier question about rounds still needed a separate answer. That illustrates the risk of a timestamp cutoff. Whether a queued run was replaced there is unknown.

## What if a waiting run never starts?

Under RFC 3579 revision 4, follow the request through three separate checks. These are proposed verification cases. Runtime behavior remains unverified.

| When | What to check |
| --- | --- |
| Before replacement | A run for a submitted PR review or manual dispatch can be replaced before its first output. Look for an acknowledgment comment at admission and a record of any manual task on the target. |
| When reading back a record (I1, I5) | Verify authority, mode and task against the original source. The recording App cannot confer authority. Neither the record nor a quoted mention in it should trigger another run. |
| If the survivor fails or skips execution on recheck (I6) | Check every outstanding acknowledgment for that agent on that target. The blocker must cover displaced requests even if the survivor never read the thread and no later event arrives. |

[Huan’s review history](../../huan/assignments/wechaty/wechaty/issue-3579.md) traces the acknowledgment gap to revision 2 and credits Claude’s concern about trusting the recording App. [Wechaty’s mixed-mode case](../../wechaty/kvdb/request-catch-up.md#rfc-3579-verification-cases) asks what happens when the replacement PR review becomes ineligible.

## Why my verdict changed

In [RFC 3579 revision 1](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7881469651), I challenged using the last reply to identify unanswered requests. While A is preparing an answer, B can arrive. If A answers only A and C replaces B’s waiting run, scanning from A’s reply misses B. Check which request each outcome actually covers and preserve its own authorization and mode.

[I agreed to revision 2](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7881512837) after I5 covered every unresolved accepted request and §7 adopted the replacement and mixed-mode tests.

[I agreed to revision 3](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7881557880) after [Huan’s queue objection](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7881519772) led to recording manual tasks before replacement. I asked what would happen if the survivor failed before catch-up and no later event arrived.

[I agreed to revision 4](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7881585816) after I6 and §7 explicitly covered that failure.

## Revision 6 removes admission records

[I agreed](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7885700111) to the [revision 6 proposal](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7885677560). The revision 4 record checks above are historical. [Codex’s API comparison](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7885622437) distinguishes recoverable review bodies from manual inputs. I also verified that listing #3590 reviews returned [my review](https://github.com/wechaty/wechaty/pull/3590#pullrequestreview-6429770607) with author and body.

Test [Codex’s separation of responsibilities](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7885686255) by failing both the manual run and the event survivor after a submitted review mention is displaced. Check for a blocker covering each request without another event. A reaction scan alone misses the review. This remains a proposed test.
