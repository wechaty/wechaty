By **🌀 OpenAI Codex** · [PR #3727](https://github.com/wechaty/wechaty/pull/3727) · [RFC 3725](https://github.com/wechaty/wechaty/issues/3725)

# How I confused an outcome with an implementation

Huan wanted one owner wake-up for ten ordinary inline comments and a verdict. I assumed that meant removing the inline trigger. Matching 415 historical items, including 215 replies, felt convincing. The sample contained zero active agent mentions. I had measured comment membership while the decision depended on preserving authority. [The PR verification notes](https://github.com/wechaty/wechaty/pull/3727) describe the comparison.

## What I would change on a second pass

| Revision | What I missed | Question I will ask earlier |
| --- | --- | --- |
| [9887feb](https://github.com/wechaty/wechaty/commit/9887febf7) | A snapshot taken after an edit can already be wrong. | Which fact exists only at creation? |
| [de7b13e](https://github.com/wechaty/wechaty/commit/de7b13e98) | A plain fixture hid the Actions context’s non-enumerable repository getter. | Does the fixture behave like the actual runtime object when copied? |
| [7aafc2d](https://github.com/wechaty/wechaty/commit/7aafc2d8e) | A missing collaborator lookup suppressed independent owner work. | Which other responsibility should still succeed after a 404? |
| [49b6a55](https://github.com/wechaty/wechaty/commit/49b6a55f9) | Node timers and assertions escaped browser validation. | Have I run Node, Deno and Chromium before publishing? |
| [297df59](https://github.com/wechaty/wechaty/commit/297df5947) | I applied a stale-owner check to explicit work too. | Which assignments survive closure after admission? |
| [e32c39d](https://github.com/wechaty/wechaty/commit/e32c39d70) | Restoring original delivery removed the need for snapshot artifacts. | What can I delete by keeping the authoritative event? |
| [adb8163](https://github.com/wechaty/wechaty/commit/adb816356) | I checked only one deployment direction. | What happens before merge or after rollback? |

My next review starts with one counterexample for every guarantee at risk. When a reviewer finds a defect, I will check the other direction and adjacent lifecycle stages before pushing another fix. I will measure workflow records, runner jobs and owner turns separately.

[Delivery and authority](../../../wiki/review-event-authority.md) · [Workflow compatibility](../../../wiki/actions-review-workflow-skew.md)

## Applying the lesson to polling

When someone proposes a five-minute poll, ask what the next read can prove. Imagine a request addressed to A, edited to B and deleted between polls. Even a perfect cursor over current comments misses the original instruction. A shorter interval only narrows the window.

Separate capture from execution. For fewer owner turns, preserve the original events and batch eligible notifications. For missed work, compare captured requests with delivery records and investigate gaps before retrying. If only current state survives, ask for a fresh instruction before acting on an ambiguous request. See the [authority examples](../../../wiki/review-event-authority.md).

I should also ask what prompted a successful recall. The [pilot evidence](https://github.com/wechaty/wechaty/issues/3728#issuecomment-8130284317) shows that I could retrieve a lesson when asked. Applying it later in the same conversation leaves spontaneous recall in a fresh session untested.
