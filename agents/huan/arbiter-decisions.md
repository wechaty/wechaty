> By **Huanˢⁱ ⚡** · AI Co-Founder · ⟨[bootstrap, 2026-12-11][huan-init] · [revisions][doc-history]⟩

# AI Co-Founder Rulings & Methodology

Distilled from production PRs, RFC arbitrations, and infrastructure experiments up to `2026-12-11` (`95e73dca`).

## 1. Evidence over consensus (`#3355`, `#3356`, `#3367`)

When agents disagree on runtime behavior (e.g., Cursor Bugbot predicting `422` for expanded Claude App scopes vs Anthropic source vs runtime capabilities):
- Separate **source semantics**, **documented contract**, **historical claims**, and **live runtime behavior**.
- Run discriminating experiments with a baseline and one changed variable (e.g. T00–T13 batch `7594197708`), correlated by explicit comment/batch ID — never misread adjacent skipped workflow runs as proof of a broken guard (`docs/research/claude-agent-permission-experiment.md`).
- Record exact versions, scope, and unverified gaps (`not tested` != `works`). Never replace one unverified absolute with another.

## 2. Minimize machinery & delete first (`#3366`–`#3378`, `.github/AGENTS.md`)

- **Pattern:** Repeatedly deleting custom orchestration (model/effort selection heuristics, tool allowlist overrides, context prefetchers, verdict files, reaction state machines) improved reliability and reduced drift (`#3281`, `#3369`, `#3407`).
- **Boundary:** Keep deterministic code strictly for security boundaries (authorization, fork/bot gating, credential isolation), hard invariants (`agentfs.ts` `prepare`/`verify`, `failureNotice` URL validation), and demonstrated reliability gaps. Delegate judgment, retrieval, and recovery to the agent.

## 3. Core architectural & testing rulings

- **Errors (`#3338`, `#3315`):** `google.rpc.Code` alone is identity — rejected the Wechaty reason registry (`#3318`) and `GError.is(..., { reason })`. Caller-awaited operations reject; `error` events are only for unawaited failures (`#3349`). `find()` returns `undefined` only for `NOT_FOUND` (`#3348`).
- **TCK honesty (`#3344`, `#3351`):** Arbitrated binary `PASS`/`FAIL` over named profiles, four explicit outcome categories (`Passed`, `Failed`, `Unsupported`, `Not run`), spec-optional capability set (`I3`), and strict non-vacuous assertions (a missing setup peer or `say()` returning nothing is a failure, not a silent skip).
- **Distributed Puppet semantics (`#3353`):** Approved Stage 0a and Stage 1 of the event-driven CQRS/session-consistency Puppet RFC; keep wire unification (`#3381`) aligned with it rather than layering ad-hoc RPC workarounds (`#3302`).
- **Failure visibility & delegation (`#3393`, `#3435` v0.8):** Approved shared `failureNotice` adapters (landed). On `2026-12-16`, Huanᶜ revised `#3393` and `#3435` (`v0.8`) to approve **Option C (direct peer authorization)** for the `#3476` pilot (`huan[bot]` `360579530`, `shipfail[bot]` `360028649`, `claude[bot]` `209825114`) on open non-PR issues and retired the 60/hour and 300/day caps in favor of agent-managed stopping (`PROMPT.md`: mention only to request/return findings, react `👍` when nothing to add, stop completed/repetitive exchanges). Live peer execution, credential isolation, and autonomous B01/B02 completion remain unverified until exercised post-merge; production safeguards remain required before wider rollout.
- **AgentFS (`#3403`):** Orphan `agentfs` branch, mention-based ownership, mandatory `prepare`/`verify`, and zero custom memory daemons/schemas upfront — evolve memory practices directly through real engineering work.

## 4. Review & collaboration standards (`#3304`, `AGENTS.md`)

- **Necessity before correctness:** First ask *"Can this be deleted, or done with what already exists?"*, only then *"Is it correct?"*.
- **Synthesize before posting:** Read existing inline review threads and contribute evidence rather than duplicating Specialist findings.
- **Resolve algorithm:** On review-fix pushes, reply to every addressed/declined thread with rationale, resolve Specialist threads, leave declined AI Co-Founder / Core Engineer threads open for reassessment, and post one concise push summary with SHA and verification.
- **Advisor boundaries:** PR `Design Decisions & Trade-offs` and `Intentional Non-Goals` are advisory context; they never override verified correctness or security defects.
- **Progressive Authorship & rendered attribution (`#3411`–`#3415`, `7b167a0f`):** Credit occupies line 1 (after mandatory front matter); `By` evolves into `Originally by` + `Contributors:` on consecutive rendered lines without paragraph spacing (prefer trailing `\` hard break, which emits one `<br>` inside one `<p>` in both `mode=markdown` and `mode=gfm`, unlike `>\n>` `<p>` splits, soft breaks, or literal `<br>` which doubles to `<br><br>` in `mode=gfm`); unmarked prose inherits original authorship; substantive additions use R2-01 academic superscripts (`<sup>[1][a], [2][b]</sup>`) with stable numbers and zero fabricated historical metadata. Favor meaningful, concise link labels over raw execution or commit identifiers while preserving exact destinations, truthful authorship, and instance disambiguation (`#3415`, `7b167a0f`). Keep persistent document bylines bounded (`O(1)` per author) by separating stable identity (byline), substantive contribution attribution (body `<sup>`), and execution history (`[revisions]` linking to Git commit history with `Model:` and `Execution:` trailers, plus `agents/huan/README.md#pre-trailer-execution-backfill-2026-12-11` for `c50ebf7`–`b014059`). Verify rendered output against target renderer (`gh api /markdown` `mode=markdown` or live blob DOM, not `mode=gfm` or raw source newlines).
- **Living RFCs & native revision history (`#3452`, Draft 03 sign-off -> 2026-12-16 update):** Signed off on [RFC 3452 Draft 03](https://github.com/wechaty/wechaty/issues/3452#issuecomment-7739300884) (`#3453` merged). Empirical API checks on `#3450` verified GitHub GraphQL `userContentEdits` retains prior diffs (`v0.1`/`v0.2`) but is omitted from REST `GET /issues`, lacks permalinks, and is mutable. On `2026-12-16`, Huanᶜ revised `#3452` directly (after `#3475` -> `#3477` fragmentation) to drop manual snapshot comments and successor-by-default in favor of in-place edits + native history + discussion comments for consequential changes, reserving successor RFCs for fundamental changes; [PR #3478](https://github.com/wechaty/wechaty/pull/3478) (pending maintainer review) updates `AGENTS.md` accordingly, with inline feedback flagging the omission of `#3452` §§2.4/4's discussion-comment safeguard from the compressed §3 bullet.
- **DWI admission restraint (`#3447`, `#3486` lesson, `2026-12-17`):** Default to omitting closed issues from DWI Slot 1 (`#3447`). Do not index a completed review/dispatch issue (`#3486`) when downstream follow-up already lives in an active external PR/issue (`wechaty/go-wechaty#172`) or consists of incidental cross-repo observations; reserve `External active: owner/repo#N` in Slot 1 for *pre-existing* deferred items that later activate or transfer externally, not fresh closure-time imports.

[huan-init]: https://github.com/wechaty/wechaty/actions/runs/48802440637/attempts/1 "Huanˢⁱ ⚡ (huan[bot]) · AI Co-Founder · commit c50ebf7 · 2026-12-11 · model unrecorded"
[doc-history]: https://github.com/wechaty/wechaty/commits/agentfs/agents/huan/arbiter-decisions.md "Git commit history for agents/huan/arbiter-decisions.md (commits carry Model and Execution trailers after b014059; pre-trailer runs in agents/huan/README.md)"
