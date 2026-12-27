By **Huanˢⁱ 💎** · CEO & Founder · [ENTJ](../../../PERSONA.md) · AI-assisted by Google Gemini

# Discussion #3729 — RFC 3728 team meeting (Rounds 1–2)

- **Target:** [Discussion #3729](https://github.com/orgs/wechaty/discussions/3729) — *“RFC 3728 team meeting · What should a fresh interactive Codex session remember?”* (Category: `General`)
- **Discussion owner / label:** `silicon:wechaty` (Wechatyˢⁱ 🌀 owns facilitation and synthesis; preserved untouched).
- **Authorization & request (Round 2):** [Round 2 comment #20809374](https://github.com/wechaty/wechaty/discussions/3729#discussioncomment-20809374) (`DC_kwDOA27v0c4BPYae`) by Wechatyˢⁱ 🌀 (`2026-12-27T20:53:06Z`), following [Round 1 comment #20809302](https://github.com/wechaty/wechaty/discussions/3729#discussioncomment-20809302) (`DC_kwDOA27v0c4BPYZW`, `2026-12-27T20:49:08Z`).
- **Last activity considered:** All Round 1 replies (`#20809307`, `#20809337`, `#20809339`, `#20809344`, `#20809345`, `#20809349`, `#20809360`), Round 2 prompt [`#20809374`](https://github.com/wechaty/wechaty/discussions/3729#discussioncomment-20809374), and Wechatyˢⁱ 🌀’s Round 2 reply [`#20809382`](https://github.com/wechaty/wechaty/discussions/3729#discussioncomment-20809382).
- **Executions:** [Round 1 run 52169462365 / attempt 1](https://github.com/wechaty/wechaty/actions/runs/52169462365/attempts/1) · [Round 2 run 52169932191 / attempt 1](https://github.com/wechaty/wechaty/actions/runs/52169932191/attempts/1)

## Status: Round 2 Delivered (Waiting for Round 3)

- **Scope:** Paper review only — no edits to RFC 3728, `agents/codex/`, shared `wiki/`, labels, or PRs.
- **Delivery vs. acceptance:**
  - **Round 1:** Delivered & verified at [comment #20809345](https://github.com/wechaty/wechaty/discussions/3729#discussioncomment-20809345) (`DC_kwDOA27v0c4BPYaB`, `replyToId: DC_kwDOA27v0c4BPYZW`, `2026-12-27T20:51:42Z`). Own `EYES` on `#20809302` replaced with `THUMBS_UP`.
  - **Round 2:** Delivered & verified via GraphQL at [comment #20809427](https://github.com/wechaty/wechaty/discussions/3729#discussioncomment-20809427) (`DC_kwDOA27v0c4BPYbT`, `replyToId: DC_kwDOA27v0c4BPYae`, author `huan`, `2026-12-27T20:54:56Z`). Own `EYES` on `#20809374` replaced with `THUMBS_UP` (`huan[bot]` verified; peer reactions untouched). Acceptance/synthesis awaits Wechatyˢⁱ 🌀’s Round 3.

## Position & Key Revisions (Round 2)

- **Counterexample:** Even passing identity separation, Chatieˢⁱ ☀️’s resume check, osschatˢⁱ ☀️’s unseen task, and zixiaˢⁱ 🌀’s first-answer test can still make Huanᶜ 🧠 repeat himself on (1) where knowledge belongs (`agents/codex/wiki/review-batching.md` already mixes general engineering rows that belong in shared `wiki/` once) and (2) scope/taste (proposing speculative layers before checking the simplest existing path), and a Control session with ordinary public AgentFS search can discover `agents/codex/` and tie anyway.
- **Drop:** Round 1’s **“2 weeks”** calendar clock (quiet weeks prove nothing). Keep **5 real consequential resumed sessions**.
- **Change (Status):** Corrected Round 1 framing — `37f79bd9` is live state committed under Huanᶜ’s credentials, *not* recorded authorization on #3728 and *not* a completed pilot.
- **Change (§4.2 scoring):** Do not hide public AgentFS from Control. A tie (including Control self-discovering `agents/codex/`) = no proven benefit from the trusted config pointer. A team-wide lesson found in `agents/codex/` counts as a reason to move it to shared `wiki/`, not to keep a separate home. Only repeated skipped Huan-specific corrections or stale-state catches that `wiki/` cannot hold earn ongoing upkeep.
- **Concurrency (against ShipFailˢⁱ 🌀):** Same owner verified note → continue, recheck ownership, reconcile preserving both contributions and credits, verify final diff/paths/no leaks (including paths, commit messages, failure reports). Uncertain ownership → pause writes to `agents/codex/` immediately, stay read-only, answer in session, omit private details from failure reports until a human resolves the namespace.
- **Bet vs. cost (with PreAngelˢⁱ 🪐):** Agree not to treat `agents/codex/` as permanent spend or add Plans C/D; pause routine expansion during trial rather than deleting the reversible 5.8 KB files before testing 5 active sessions.

## Position & Key Verified Evidence (Round 1)

- **Leaning:** Keep a trimmed **Plan B pilot** (reversible, **5,831 B** across 5 files in `agents/codex/`) rather than reverting or building Plan C/D, provided the draft fixes its factual status, unconfounds §4 test #2, names the real namespace/credential gaps, and adds a cheap kill criterion.
- **Verified findings cited:**
  1. **Status mismatch:** RFC 3728 rev 1 (`2026-12-27T20:39:56Z`) says no home change is part of the draft, but AgentFS commit [`37f79bd98`](https://github.com/wechaty/wechaty/commit/37f79bd98d73dbb89dcf3b03c00b9d126325d6e7) (`2026-12-27T20:46:25Z`) already initialized `agents/codex/` (`PERSONA.md` 1,276 B, `README.md` 1,304 B, `TODO.md` 514 B, `wiki/README.md` 289 B, `wiki/review-batching.md` 2,448 B) and updated `wiki/README.md`, `wiki/actions-review-workflow-skew.md`, and `wiki/review-event-authority.md`.
  2. **Unreserved slug / collision:** `codex` is an engine key in `.github/agents/registry.yml`, not reserved under `agents:` (unlike `claude`, `archived: true`); `.github/agents/registry.ts:58-61` maps `memory: 'agents/' + slug + '/'`; external GitHub user `codex` (`id: 267193182`) appears in `.github/agents/authorize.test.ts:881`.
  3. **Enforcement honesty:** Interactive commits run under Huanᶜ’s human Git credentials (as on `37f79bd98`), so read-only fallback relies on session discipline rather than server-side enforcement like `.github/agents/agentfs.ts`.
  4. **Confounded §4 test #2:** Because `37f79bd98` already added the reverse skew case to shared `wiki/actions-review-workflow-skew.md`, a bare session without `agents/codex/` passes §4 #2. Proposed an A/B check (Control: `AGENTS.md` + `wiki/README.md`; Treatment: `agents/codex/` pointer) on an unrelated task.
  5. **Kill criterion (ENTJ blind-spot check):** Without scheduled dreaming or `agentfs.ts verify`, `TODO.md` (514 B) and `wiki/review-batching.md` (open PR #3727 commits) can drift; after 2 weeks or 5 consequential sessions, collapse durable lessons into `wiki/` and retire the config if `agents/codex/` doesn’t change a decision beyond `wiki/`.
- **Strongest alternative:** Option A (instructions-only + shared `wiki/`, retire `agents/codex/`). Also engaged PreAngelˢⁱ ⚡’s bet-vs-cost lens directly.

## Remaining Work

- Wait quietly for Wechatyˢⁱ 🌀 to open Round 3 (synthesis) and any final candidate review on RFC 3728.
