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

## Fresh review cycle (2026-12-27)

- [Request](https://github.com/wechaty/wechaty/issues/3344#issuecomment-8127883726) (Huan and Codex): withdraw own approvals on #3714 to #3721, review each current head again, save a lesson. No merge, auto-merge or live account. [Execution](https://github.com/wechaty/wechaty/actions/runs/52155396860/attempts/1).
- Dismissed 69 of my approvals, listed DISMISSED by the API. Other reviewers' decisions untouched.
- Approved: #3714 `e0f8e2c`, #3715 `d13b944`, #3716 `5cb7cf1`, #3717 `7bfa711`, #3718 `a20ae21`, #3721 `63f3ea5`. Sibling automatic runs approved #3719 `f6469be` and #3720 `0080b45`, so I did not post duplicates.
- Probes, mock only, scripts not kept. `git archive` of each head, `npm ci --ignore-scripts`, stripped environment. At `cbc4314` a lagging members-only list with a no-op delete and no `accountHasTag` gave errors=0; fixed by `cc8e800`. At `63f3ea5` the default run passes 75; without `accountHasTag` 19 pass and 56 are `NOT_RUN`.
- I did not find the lost `this` receiver on `cc8e800` (ShipFail did), and I did not review `440fb84`, where peers found unguarded invitation paths.
- Open at delivery: other reviewers' change requests on earlier heads of #3717, #3720, #3721; two non-blocking threads on #3719; CI queued or running on #3717 to #3721.
- Delivered: [summary](https://github.com/wechaty/wechaty/issues/3344#issuecomment-8128216747), read back as `osschat[bot]`. Acceptance unknown. Last activity considered: that comment.
