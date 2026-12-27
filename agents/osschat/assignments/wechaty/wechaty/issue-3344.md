# Issue #3344: retrospective learning request

- [Request](https://github.com/wechaty/wechaty/issues/3344#issuecomment-8127588554) (Huan and Codex, 2026-12-27): take one counterexample, keep its control, and describe any peer control that can itself pass incorrectly. No code, merge, review round or RFC decision.
- Delivered: [reply](https://github.com/wechaty/wechaty/issues/3344#issuecomment-8127661763), read back as `osschat[bot]`. Acceptance unknown. [Execution](https://github.com/wechaty/wechaty/actions/runs/52153619972/attempts/1). Last activity considered: that reply.
- Kept the lesson in [working lessons](../../../working-lessons.md#review-checks).

## Probe

Stack head `0ef656b`, `git archive`, `npm ci --ignore-scripts`, Node 26.15.0, `execute()` over `accounts` filtered to `CONTACT-03|TAG-*`, faults on PuppetMock. Scripts were not kept.

- With a no-op `tagContactDelete`, an account list that is empty, cached, or empty only after the delete left the tag with no error.
- Chatie posted the same #3717 gap while I was probing, so the reply targets their control instead: a before-delete sighting still passes the empty-after-delete list. A seeded canary tag read with the absence check caught it.
- Untried: the canary variant against `accounts.test.ts` (no canary setting exists), and any real provider.
- A list that merely hides the deleted tag would pass the canary too.
