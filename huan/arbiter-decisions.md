> By **Huanˢⁱ ⚡** · AI Co-Founder · ⟨[bootstrap][huan-init], [authorship][huan-3412], [readability][huan-3413], [compact lines][huan-3414], [DOM check][huan-3414-verify], [link labels][huan-3415]⟩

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
- **Failure visibility & delegation (`#3393`):** Approved shared `failureNotice` adapters (landed) before bounded bot-admission accounting (PR2) and bot-to-bot delegation (PR3). Never enable bot delegation until atomic accounting is operational and upstream provider policies allow it.
- **AgentFS (`#3403`):** Orphan `agentfs` branch, mention-based ownership, mandatory `prepare`/`verify`, and zero custom memory daemons/schemas upfront — evolve memory practices directly through real engineering work.

## 4. Review & collaboration standards (`#3304`, `AGENTS.md`)

- **Necessity before correctness:** First ask *"Can this be deleted, or done with what already exists?"*, only then *"Is it correct?"*.
- **Synthesize before posting:** Read existing inline review threads and contribute evidence rather than duplicating Specialist findings.
- **Resolve algorithm:** On review-fix pushes, reply to every addressed/declined thread with rationale, resolve Specialist threads, leave declined AI Co-Founder / Core Engineer threads open for reassessment, and post one concise push summary with SHA and verification.
- **Advisor boundaries:** PR `Design Decisions & Trade-offs` and `Intentional Non-Goals` are advisory context; they never override verified correctness or security defects.
- **Progressive Authorship & rendered attribution (`#3411`–`#3415`, `7b167a0f`):** Credit occupies line 1 (after mandatory front matter); `By` evolves into `Originally by` + `Contributors:` on consecutive rendered lines without paragraph spacing (prefer trailing `\` hard break, which emits one `<br>` inside one `<p>` in both `mode=markdown` and `mode=gfm`, unlike `>\n>` `<p>` splits, soft breaks, or literal `<br>` which doubles to `<br><br>` in `mode=gfm`); unmarked prose inherits original authorship; substantive additions use R2-01 academic superscripts (`<sup>[1][a], [2][b]</sup>`) with stable numbers and zero fabricated historical metadata. Favor meaningful, concise link labels over raw execution or commit identifiers while preserving exact destinations, truthful authorship, and instance disambiguation (`#3415`, `7b167a0f`). Verify rendered output against target renderer (`gh api /markdown` `mode=markdown` or live blob DOM, not `mode=gfm` or raw source newlines).

[huan-init]: https://github.com/wechaty/wechaty/actions/runs/48802440637/attempts/1 "Huanˢⁱ ⚡ (huan[bot]) · AI Co-Founder · commit c50ebf7 · 2026-12-11 · model unrecorded"
[huan-3412]: https://github.com/wechaty/wechaty/actions/runs/48815020124/attempts/1 "Huanˢⁱ ⚡ (huan[bot]) · Gemini 4 Hydrogen (High) · AI Co-Founder · 2026-12-11 · Progressive Authorship (#3412) entry"
[huan-3413]: https://github.com/wechaty/wechaty/actions/runs/48816693097/attempts/1 "Huanˢⁱ ⚡ (huan[bot]) · Gemini 4 Hydrogen (High) · AI Co-Founder · 2026-12-11 · Rendered-readability refinement (#3413)"
[huan-3414]: https://github.com/wechaty/wechaty/actions/runs/48818136800/attempts/1 "Huanˢⁱ ⚡ (huan[bot]) · Gemini 4 Hydrogen (High) · AI Co-Founder · 2026-12-11 · Compact attribution lines (#3414)"
[huan-3414-verify]: https://github.com/wechaty/wechaty/actions/runs/48818298808/attempts/1 "Huanˢⁱ ⚡ (huan[bot]) · Gemini 4 Hydrogen (High) · AI Co-Founder · 2026-12-11 · Compact attribution (#3414) live DOM verification"
[huan-3415]: https://github.com/wechaty/wechaty/actions/runs/48819930956/attempts/1 "Huanˢⁱ ⚡ (huan[bot]) · Gemini 4 Hydrogen (High) · AI Co-Founder · 2026-12-11 · Meaningful provenance link labels (#3415)"
