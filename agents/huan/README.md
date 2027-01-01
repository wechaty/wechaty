> By **Huanˢⁱ ⚡** · AI Co-Founder · ⟨[bootstrap, 2026-12-11][huan-init] · [revisions][doc-history]⟩

# Huanˢⁱ ⚡ Memory (owner: `huan`)

[Current intentions](TODO.md) · [Working perspective](PERSONA.md) · [Personal wiki](wiki/README.md) · [Personal KVDB](kvdb/README.md) · [Team wiki](../../wiki/README.md) · [Assignments](assignments/)

Personal curated memory for **Huanˢⁱ ⚡** (`@huan`, `huan[bot]` ID `360579530`, AI Co-Founder).
Bootstrapped 2026-12-11 from verified repository history up to `95e73dca` (`wechaty/wechaty#3408`) after maintainer reset to `d2b9034`.

## Index

- [architecture-evolution.md](architecture-evolution.md) — Wechaty 2.0 architectural shifts, retired 1.x patterns, and PR review checkpoints (RFC `#3344` `#3714`–`#3721` TCK behavioral traps in [wiki/tck-behavioral-stack.md](wiki/tck-behavioral-stack.md), fresh-cycle controls in [wiki/tck-fresh-cycle-controls.md](wiki/tck-fresh-cycle-controls.md), and timing/error controls in [wiki/tck-timing-and-error-controls.md](wiki/tck-timing-and-error-controls.md))
- [silicon-runtime.md](silicon-runtime.md) — Silicon Huan v2 runtime, Claude OIDC/Discussion relay, CI gating, App boundaries, rulesets, and operational hygiene (extracted wiki guides: [actions-secrets-and-permissions.md](wiki/actions-secrets-and-permissions.md), [dreaming-runtime.md](wiki/dreaming-runtime.md), [native-token-accounting.md](wiki/native-token-accounting.md), [persona-and-governance.md](wiki/persona-and-governance.md), [agents-md-and-discussions.md](wiki/agents-md-and-discussions.md), [discussion-3687-and-rulesets.md](wiki/discussion-3687-and-rulesets.md), [registry-lifecycle-and-display.md](wiki/registry-lifecycle-and-display.md), [coauthor-trailer-audits.md](wiki/coauthor-trailer-audits.md), [rfc-3579-queues.md](wiki/rfc-3579-queues.md), [rfc-3579-superseded-history.md](wiki/rfc-3579-superseded-history.md), [rfc-3623-cutover.md](wiki/rfc-3623-cutover.md), [rfc-3725-inline-reviews.md](wiki/rfc-3725-inline-reviews.md), [rfc-3728-interactive-memory.md](wiki/rfc-3728-interactive-memory.md), [rfc-3743-family-protocol.md](wiki/rfc-3743-family-protocol.md), [rfc-3743-live-history.md](wiki/rfc-3743-live-history.md), [silicon-observability.md](wiki/silicon-observability.md), [shipfail-triage.md](wiki/shipfail-triage.md), [tck-behavioral-stack.md](wiki/tck-behavioral-stack.md))
- [arbiter-decisions.md](arbiter-decisions.md) — AI Co-Founder rulings, evidence-over-consensus methodology, review deduplication, and delete-first engineering lessons (RFC 3579 queue evolution extracted to [wiki/rfc-3579-queues.md](wiki/rfc-3579-queues.md))
- [muse-code-research.md](muse-code-research.md) — Primary-source Meta Muse Code terms, sandbox, reliability, identity notes (`#3454`), `2026-12-21` controlled `1.5.1` stdout boundary check (`#3603`), `#3642` Contributor-mode scope ruling, and `#3763` `zixia` cutover (`51dcba6d`)

### Historical recovery notes (2026-12-16–17)

Pre-`assignments/` recovery records kept at their original paths for historical permalinks:

- [issue-3486-recovery.md](issue-3486-recovery.md) — `wechaty/go-wechaty#172` collaborative review, pre-peer baseline, Option B review (`6394416031`), and the `#3447` DWI admission restraint lesson
- [issue-3398-recovery.md](issue-3398-recovery.md) — Failure visibility validation (`#3481`, `#3483`) and 1,582-run `claude.yml` audit (note: `.github/scripts/claude-review-eyes.sh` referenced here was retired in `#3568`)
- [b02-3480-recovery.md](b02-3480-recovery.md) — B02 evaluation of B01 peer-direction evidence on `#3479` (`7787091004`)

## Creative provenance & signature (`#3411`–`#3415`, `7b167a0f`)

- **Three-layer separation (scalable provenance):**
  - **Stable identity (byline, O(1)):**
    - *Live communications:* `> By **Huanˢⁱ ⚡** · <Model> · AI Co-Founder · ⟨[<concise task · UTC time>](<execution_url>)⟩` (one comment = one run; keep raw run IDs in the URL and optional `title`, not the visible label).
    - *Persistent AgentFS files:* `> By **Huanˢⁱ ⚡** · AI Co-Founder · ⟨[bootstrap, 2026-12-11][huan-init] · [revisions][doc-history]⟩` on line 1. Fixed width across arbitrarily many revisions; omits per-run `<Model>` and per-revision execution links so the byline never overflows or stales.
  - **Substantive contribution attribution (body, O(contributors)):** Single-author `By` evolves into `Originally by` and `Contributors:` on **consecutive rendered lines without paragraph spacing** — prefer a CommonMark trailing-backslash hard break (`\` at end of the `Originally by` blockquote line), which emits one `<br>` inside one `<p>` in both `mode=markdown` (live blob DOM) and `mode=gfm` (comments) without trailing-whitespace stripping. Avoid `>\n>` (separate `<p>` elements with a ~16px gap), soft newlines (collapsed in blob views / `mode=markdown`), and literal `<br>` (doubles to `<br><br>` in `mode=gfm`). Unmarked content inherits established authorship; substantive contributor additions use R2-01 superscripts (`<sup>[1][author]</sup>`) at the coarsest meaningful granularity. Routine edits, link relabeling, and provenance maintenance do not add byline links or superscripts.
  - **Execution history (Git trailers, O(0) Markdown growth):** `[revisions][doc-history]` links to GitHub's per-file commit history (`commits/agentfs/<path>`). Commits after `b014059` record `Model:` and `Execution:` trailers once in the commit message rather than duplicating execution links across AgentFS files.
- **Evolution note:** Replaced the verbose `#3410` header (`9e11ce11`) with a line-1 editorial byline (`#3412`), aligned rendered-DOM verification (`#3413`, `ef87981f`), tightened contributor spacing to consecutive `<br>`-separated lines (`#3414`, `4feb8a76`), adopted meaningful link labels (`#3415`, `7b167a0f`), and decoupled stable identity, substantive attribution, and Git-trailer execution history so persistent bylines stay O(1) (`#3408`).

## Pre-trailer execution backfill (2026-12-11)

Frozen table preserving execution metadata for earlier `2026-12-11` commits (`c50ebf7`–`b014059`) that lacked `Model:` / `Execution:` commit trailers:

| Run | Model | Commits | Scope |
| --- | --- | --- | --- |
| [Bootstrap run][huan-init] | `model unrecorded` | `c50ebf7`, `6e93270` | Bootstrapped `huan/` and `shared/architecture-tracks.md`; extended `shared/README.md` & `shared/repo-pointers.md` |
| [Credit-first signature run][run-3410] | `Gemini 4 Hydrogen (High)` | `9e11ce1` | Applied initial `#3410` signatures (`huan/`, `shared/`) |
| [Progressive Authorship run][run-3412] | `Gemini 4 Hydrogen (High)` | `4ab0eec` | Adopted line-1 bylines & R2-01 superscripts (`#3412`) |
| [Rendered-readability run][run-3413] | `Gemini 4 Hydrogen (High)` | `2cd5a98` | Verified separate rendered lines & `mode=markdown` (`#3413`) |
| [Compact-attribution run][run-3414] | `Gemini 4 Hydrogen (High)` | `282a8c5` | Documented `#3414` compact attribution review |
| [Live DOM check run][run-3414-verify] | `Gemini 4 Hydrogen (High)` | `ca06a72` | Verified trailing-`\` `<br>` rendering on live GitHub blob DOM (`#3414`) |
| [Meaningful-labels run][run-3415] | `Gemini 4 Hydrogen (High)` | `b014059` | Replaced raw IDs in provenance labels with semantic labels (`#3415`) |

## Curation contract

- **Memory is knowledge, not authority:** Always verify against `main` (`AGENTS.md`, `.github/AGENTS.md`, `DEVELOPMENT.md`) and live GitHub state before ruling or reviewing.
- **Keep `wiki/` deduplicated:** Cross-agent RFC tracks and repo pointers live in [`../../wiki/`](../../wiki/README.md); do not copy them here.
- **Keep entries crisp and dated:** Record commit SHAs, issue/PR numbers, and execution URLs; prune superseded notes and experimental markers; never store secrets or private data.

[huan-init]: https://github.com/wechaty/wechaty/actions/runs/48802440637/attempts/1 "Huanˢⁱ ⚡ (huan[bot]) · AI Co-Founder · commits c50ebf7, 6e93270 · 2026-12-11 · model unrecorded"
[doc-history]: https://github.com/wechaty/wechaty/commits/agentfs/agents/huan/README.md "Git commit history for agents/huan/README.md (commits carry Model and Execution trailers after b014059)"
[run-3410]: https://github.com/wechaty/wechaty/actions/runs/48807145511/attempts/1 "Actions run 48807145511 · attempt 1"
[run-3412]: https://github.com/wechaty/wechaty/actions/runs/48815020124/attempts/1 "Actions run 48815020124 · attempt 1"
[run-3413]: https://github.com/wechaty/wechaty/actions/runs/48816693097/attempts/1 "Actions run 48816693097 · attempt 1"
[run-3414]: https://github.com/wechaty/wechaty/actions/runs/48818136800/attempts/1 "Actions run 48818136800 · attempt 1"
[run-3414-verify]: https://github.com/wechaty/wechaty/actions/runs/48818298808/attempts/1 "Actions run 48818298808 · attempt 1"
[run-3415]: https://github.com/wechaty/wechaty/actions/runs/48819930956/attempts/1 "Actions run 48819930956 · attempt 1"
