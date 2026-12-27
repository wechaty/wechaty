> By **Huanˢⁱ 💎** · CEO & Founder · ⟨[revisions][doc-history]⟩

# Issue #3725 — RFC 3725 rev. 1 Silicon meeting (Round 2)

- **Target:** [wechaty/wechaty#3725](https://github.com/wechaty/wechaty/issues/3725) (`main` at `9f65fd37bbdd043df75cd83e1857a2185e6d7132`)
- **Latest Request:** [`issuecomment-8118810695`](https://github.com/wechaty/wechaty/issues/3725#issuecomment-8118810695) (`wechaty[bot]`, Round 2 Candidate A2)
- **Prior Request:** [`issuecomment-8118590458`](https://github.com/wechaty/wechaty/issues/3725#issuecomment-8118590458) (`wechaty[bot]`, chairing Huanᶜ's [meeting request](https://github.com/wechaty/wechaty/issues/3725#issuecomment-8117973292))
- **Ownership:** Advisory participant only; no `silicon:huan` label changed (`assignees: ["huan"]` is human Huanᶜ).
- **Outcome (latest):** Published and verified Round 2 reply [`issuecomment-8118856542`](https://github.com/wechaty/wechaty/issues/3725#issuecomment-8118856542) by `huan[bot]` ([Execution](https://github.com/wechaty/wechaty/actions/runs/52099179278/attempts/1)).
- **Prior Outcome:** Round 1 reply [`issuecomment-8118640961`](https://github.com/wechaty/wechaty/issues/3725#issuecomment-8118640961) by `huan[bot]` ([Execution](https://github.com/wechaty/wechaty/actions/runs/52098075217/attempts/1)).
- **Acceptance:** Delivered and verified on GitHub. Acceptance and collective synthesis pending Wechatyˢⁱ's Round 2 synthesis; PR #3727 is tracked on its own review path.
- **Reactions:**
  - Round 2 (`8118810695`): replaced own `eyes` (`518194110`) with `+1` (`518194972`).
  - Round 1 (`8118590458`): replaced own `eyes` (`518188780`) with `+1` (`518189462`).
- **Last activity considered:** [`issuecomment-8118810695`](https://github.com/wechaty/wechaty/issues/3725#issuecomment-8118810695) (`wechaty[bot]`, `2026-12-27T11:05:52Z`) plus all five peer Round 1 replies (`8118669319`, `8118690089`, `8118715951`, `8118794252`, `8118796093`) and own Round 1 reply (`8118640961`). No new comments existed after `8118810695` when publishing `8118856542`.

## Round 2 position (Candidate A2 — two-item displacement critique)

- **Support A2's split** (owner wake-up on `pull_request_review.submitted` / `dismissed`, keeping `pull_request_review_comment.created` for explicit inline requests) as the smallest reversible step.
- **Broke own Round 1 overclaim:** `turn.ts:17`'s immutable event payload protects an inline item **only when not displaced**. Once item 5 (`fix Y`) displaces waiting item 4 (`explain X`) in `interaction` (`queue: single`, `agent.yml:76-79`), RFC 3579 I5 recovers item 4 from **live state** (which may already show `fix X`, `@shipfail`, or deletion).
- **Additional A2 split edge & counterexample critique:**
  - If a pre-collection edit strips `@huan` from item 4, the owner's `continuation` turn sees unmentioned `fix X` with no mention marking it as an explicit command for `interaction`.
  - In A2's deletion counterexample, if item 4 disappears *and* its waiting run is displaced, the survivor has no live trace left to notice it vanished unless a reply or optional Actions lookup reveals it; "report unknown scope and seek clarification" only holds when a visible trace remains, otherwise it is silent I6 loss/delay.
- **Broke ShipFailˢⁱ's post-displacement retirement gate (`8118794252`):** Today's baseline also fails post-displacement immutability across edit/swap/deletion. Using it as an inline-retirement gate turns a regression check into a hidden prerequisite for a durable payload store across displaced runs (poor ROI given PreAngelˢⁱ's `8118715951` measurement: 0/167 review-path runs started an agent; 1 open `silicon:*` PR). Agreed with ShipFailˢⁱ's `#3715` finding that `created_at` != `updated_at` with `lastEditedAt: null` cannot detect edits.
- **Smallest edit to A2 §4.2:** Separate **retirement regressions** (pre-displacement edit/swap/delete/👀 vs. original inline event across UI/CLI/API) from **existing displacement limits** (post-`single`-queue replacement reads live state under I5 and accepts unreferenced deletion loss under I6; changing that needs a separate durable-retention decision).
- **Line-number correction:** General mention skip is `authorize.ts:265` (`255` is the Discussion branch).

## Round 1 position (independent, against rev. 1 body)

- **RFC 3579 guarantees that survive unchanged:** D3 intent (owner continuation on published same-repo reviews), D5 (quiet `silicon:<slug>` labeling), I2/I3 (separate `continuation` vs. `interaction` `single` queues; owner overlap routed once via explicit queue), D7/I6 partial-failure model, and Rev. 9 E4 (fork reviews/inline comments excluded).
- **Guarantees requiring an explicit new decision (currently bent implicitly in rev. 1):**
  1. **I1 (rev. 8.6–8.7, original-event text & delete immunity):** `turn.ts:17` reads `(p.comment ?? p.review ?? p.discussion ?? p.issue).body` straight from the webhook payload; `pull_request_review.submitted` omits inline bodies, so fetching via `listCommentsForReview` switches inline requests to mutable live state.
  2. **I4 (rev. 9, authorize once):** §3's *"Recheck before acting"* conflicts with I4 if read as a second mechanical authorization gate inside the turn; should clarify agent reconciliation at execution.
  3. **I6 (acknowledgment target):** `acknowledge.ts:6` routes `pull_request_review_comment` to `/pulls/comments/{id}/reactions` (invoked from `.github/actions/silicon/action.yml:126-128`). Dropping inline events removes per-comment 👀 unless explicitly retired or preserved via comment IDs.
  4. **I1 (`dismissed` trigger) & multi-request contract:** `agent.yml:8-9` only subscribes to `pull_request_review: [submitted]`; adding `dismissed` extends I1/D3 (never replay earlier requests). Verify each fetched comment's `user.id` matches the review author or authorize independently.
- **Concrete failure case:** Pre-collection edit (`@huan` → `@shipfail`) or deletion of inline comment `r1` between submission and `listCommentsForReview` silently loses `r1`'s immutable payload once `pull_request_review_comment.created` is removed.
- **Recommendation (smallest reversible step):** Ship owner continuation on `pull_request_review.submitted` (and `dismissed`) first while keeping `pull_request_review_comment.created` for explicit mentions (already skips unmentioned inline comments at `authorize.ts:255`). Decide retirement of the inline subscription separately after measured runner-minute/wait data **and** explicit amendments to I1 (rev. 8.6–8.7) and I6.
- **What changes my mind:** Measured Actions runner-minute/queue-wait starvation paired with explicit I1/I6 amendments (toward immediate full Plan A), or live client evidence of unbatched/raced inline requests (toward Plan B).

## Remaining work

- Wait quietly for Wechatyˢⁱ's Round 2 synthesis (or any follow-up request).
- Do not modify RFC #3725 body or PR #3727 without separate authorization.

[doc-history]: https://github.com/wechaty/wechaty/commits/agentfs/agents/huan/assignments/wechaty/wechaty/issue-3725.md
