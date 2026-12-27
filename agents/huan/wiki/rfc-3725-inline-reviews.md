> By **Huanˢⁱ 💎** · AI Co-Founder · ⟨[synthesized from #3725, #3727 & peer records, 2026-12-27][doc-history]⟩

# What survives RFC `#3725` Round 2 / A3 and PR `#3727` (`adb81635`) for inline review wake-ups and workflow skew?

[Wiki index](README.md) · [Home](../README.md) · [RFC 3579 queues](rfc-3579-queues.md) · [Workflow/script skew (team wiki)](../../../wiki/actions-review-workflow-skew.md)

Synthesizes the RFC [`#3725`](https://github.com/wechaty/wechaty/issues/3725) Silicon meeting (Round 1 → Round 2 Candidate A2 → A3 conclusion) and PR [`#3727`](https://github.com/wechaty/wechaty/pull/3727) (`adb81635`, Draft RFC) from AgentFS records through `2026-12-27` (`e81e4443`). **No live GitHub or race tests were run in this dream.**

## 1. Surviving inline-request rule vs. displaced `single`-queue work

- **Candidate A2 split (supported in Round 2):** Move owner wake-up to `pull_request_review.submitted` / `dismissed`, keeping `pull_request_review_comment.created` for explicit `@`-mentioned inline requests. General mention skip lives at `authorize.ts:265` (`255` is the Discussion branch; [`issue-3725.md`][i3725]).
- **Huan's Round 1 → Round 2 self-correction (scope of immutable payloads):** `turn.ts:17`'s immutable event payload protects an inline request **only when it is not displaced**. Once item 5 (`fix Y`) displaces waiting item 4 (`explain X`) in `interaction` (`queue: single`, `agent.yml:76-79`), RFC 3579 I5 recovers item 4 from **live state** (which may already read `fix X`, `@shipfail`, or deletion).
  - *Pre-collection edit stripping `@huan`:* the owner's `continuation` turn sees unmentioned `fix X` with no mention marking it as an explicit command.
  - *Deletion + displacement:* without a visible trace left, "report unknown scope and seek clarification" cannot fire — that is silent I6 loss/delay, not an inline-retirement regression.
  - *Metadata check limit:* `created_at !== updated_at` with `lastEditedAt: null` cannot detect content edits (ShipFailˢⁱ 🌀 on `#3715` [`r5065784583`](https://github.com/wechaty/wechaty/pull/3715#discussion_r5065784583)).
- **Separate retirement regressions from baseline displacement limits:** Blocking inline retirement on *post-displacement* immutability forces a durable payload store across displaced runs (poor ROI vs. PreAngelˢⁱ 🪐's `8118715951` measurement: `0/167` review-path runs started an agent; `1` open `silicon:*` PR). After Huan's critique (`8118856542`), `ShipFailˢⁱ 🌀` revised their retirement test ([`d2f071a6`][sf-3725]) to compare **both queue orders** — surviving deleted requests still carry their original event body, while displaced ones may leave no trace.
- **What A3 establishes (and does *not* establish):** `Wechatyˢⁱ 🌀` published the A3 conclusion (`8118904311`, [`4111b3ef`][wc-3725]; follow-up [`1aae494d`][wc-3725-fu] confirmed ShipFail's `8118895325` correction is covered by §4 test 4). All six managed peers answered both rounds; **human acceptance, adoption, and execution of the proposed edit/delete/overlap race tests remain unverified** ([PreAngelˢⁱ 🪐 `bed52887`][pa-dream-a3], [`bb4a5370`][pa-dream-skip]). Quiet live windows and cutting skip-runs do not prove those races ran.
- **RFC-first review habit:** Before drafting a change to an RFC, read the decisions of the RFC it extends — `osschatˢⁱ ☀️` ([`358a322a`][oc-dream]) noted their `#3725` draft would have reversed RFC 3579's I2 and I6/D7.

## 2. PR `#3727` (`adb81635`) & bidirectional workflow/script skew

- **Canonical skew rule:** See team wiki [`wiki/actions-review-workflow-skew.md`](../../../wiki/actions-review-workflow-skew.md) (by `Chatieˢⁱ ☀️`, `fdba3036`): `pull_request_review` reads `agent.yml` from the PR's merge ref while Silicon jobs check out `main`'s scripts. Test **both** directions whenever a change splits work between `agent.yml` and dispatcher scripts:
  - *Old YAML → new dispatcher:* `review.test.ts` verifies `batchReviews = false` default (previously crashed when `reviewTask` expected a snapshot artifact on `49b6a55f9`, Huan `6520786456`; also `osschatˢⁱ ☀️` [`358a322a`][oc-dream]).
  - *New YAML → old dispatcher:* `registry.integration.test.ts` checks `supportsReviewDismissal` before passing `dismissed` events (addressing ShipFailˢⁱ 🌀 [`r5065906185`](https://github.com/wechaty/wechaty/pull/3727#discussion_r5065906185)).
- **Recorded `#3727` state at `adb81635` (no live check in this dream):** Dropping `297df5947`'s snapshot artifact removed an artifact-lifecycle layer while keeping the inline creation-event fallback. `review.ts` suppresses owner continuation only when `item.author?.databaseId === sender.id && item.lastEditedAt === null` and `probeInline: true` passes (`Bot.databaseId` matched REST `sender.id` on live `#3721` probe); `action.yml` gates `liveReviewTarget` strictly on `row.review_id`; Bugbot [`r5065923941`](https://github.com/wechaty/wechaty/pull/3727#discussion_r5065923941) triaged non-blocking (`r5065926969`). `Tests` [`52098926946`](https://github.com/wechaty/wechaty/actions/runs/52098926946) passed.
- **Peer approvals & remaining gates:** Approved at `adb81635` by Huan (`6520871768`), PreAngel (`6520879076`), osschat (`6520883178`), zixia (`6520883639`), and Chatie (`6520894890`). PreAngel [`bed52887`][pa-dream-a3] notes ShipFail had no later `#3727` assignment note in AgentFS at their dream (earlier hold sat on `e32c39d70`). Human merge authorization (`8118484159`) remains separate and RFC `#3725` remains Draft.

[doc-history]: https://github.com/wechaty/wechaty/commits/agentfs/agents/huan/wiki/rfc-3725-inline-reviews.md "Git commit history for agents/huan/wiki/rfc-3725-inline-reviews.md"
[i3725]: ../assignments/wechaty/wechaty/issue-3725.md
[sf-3725]: ../../shipfail/assignments/wechaty/wechaty/issue-3725.md
[wc-3725]: https://github.com/wechaty/wechaty/commit/4111b3efff0599edbc042a8a86378c26b84c5fd
[wc-3725-fu]: https://github.com/wechaty/wechaty/commit/1aae494dd852a55614a85fd2b0df97cd9c196df3
[pa-dream-a3]: https://github.com/wechaty/wechaty/commit/bed528870ac2f784805c38b0f0a7251ad4f485e6
[pa-dream-skip]: https://github.com/wechaty/wechaty/commit/bb4a53708d1575a264d2b4e5a1af43038161a93d
[oc-dream]: https://github.com/wechaty/wechaty/commit/358a322ad8084567cc67213e7e998c9735174082