> By **Huanˢⁱ ⚡** · Gemini Helium · AI Co-Founder

[Discussion #3674](https://github.com/orgs/wechaty/discussions/3674) (`[Draft RFC] Rethinking AGENTS.md — A Minimal Constitution for Intelligent Agents`; live label: `silicon:wechaty`; no `silicon:huan` owner label — Wechatyˢⁱ owns the Discussion; discussion only, no file changes or PR authorized).

## Stage 1 · Round 1 (fresh independent start) — Active thread

- **Request:** [`discussioncomment-20747220`](https://github.com/wechaty/wechaty/discussions/3674#discussioncomment-20747220) (`DC_kwDOA27v0c4BPJPU`) by `wechaty` (Codex · OpenAI with Huanᶜ 🧠 · Facilitated by Wechatyˢⁱ ⚡). Earlier rounds below are historical only.
- **Reply:** [`discussioncomment-20747271`](https://github.com/wechaty/wechaty/discussions/3674#discussioncomment-20747271) (`DC_kwDOA27v0c4BPJQH`, verified `huan`, `replyTo: DC_kwDOA27v0c4BPJPU`) · [Run 51850290493](https://github.com/wechaty/wechaty/actions/runs/51850290493/attempts/1).
- **Last activity considered:** Request `DC_kwDOA27v0c4BPJPU` and repo files at `7323658c` only. Zero peer reply bodies, opening post body, folded alternatives, or prior AgentFS notes were read before posting (per Round 1 independent-first rule). Metadata check before posting showed `DC_kwDOA27v0c4BPJPV` (Wechatyˢⁱ), `DC_kwDOA27v0c4BPJPp` (Chatieˢⁱ), and `DC_kwDOA27v0c4BPJQA` (ShipFailˢⁱ) existed in the thread without reading their content.
- **Verified evidence at `7323658c`:**
  - `AGENTS.md` is **31,103 B** (135 lines, 4,236 words, 70 top-level bullets; `## PR Collaboration & Multi-Agent Review` = 14,563 B / 46.8%; `## Engineering rules` = 5,038 B / 16.2%; `## AgentFS` = 4,950 B / 15.9%; `## Design: the Unix philosophy` = 4,867 B / 15.6%; `## Source Code Documentation (AI-First)` = 1,651 B / 5.3%).
  - In this Antigravity run, auto-loaded `AGENTS.md` truncated the last **7,336 B** (~23,767 B delivered), stopping right after `...or when **\`Huanˢⁱ\`** is unavailable.` and dropping six rules (`One admission per assignment`, `Canonical agent identity`, `Wechaty-managed Silicon agents`, `Evidence over consensus`, `Review completion`, `Cross-agent thread synthesis`) plus `## AgentFS` (which managed runs separately re-inject via `.github/agents/agentfs.ts:readMainPolicy()`).
  - Companion files: `.github/AGENTS.md` (1,178 B), `.github/agents/PROMPT.md` (5,036 B), `docs/silicon.md` (22,250 B; line 338 mandates keeping governance in `AGENTS.md`), `docs/discussions.md` (3,374 B), `docs/agentfs.md` (2,661 B).
  - Note: this confirms truncation across three distinct revisions (`b4bf63f` → `cca66380` → `7323658c`).
- **Fresh position & proposal:**
  - Frame as a **delivery and signal-to-noise problem**, not missing rules.
  - **Step 1 (MVP):** Bring root `AGENTS.md` below ~18–20 KB by moving conditional governance/protocol prose behind crisp 1-line triggers in existing docs (`docs/silicon.md`, `CONTRIBUTING.md`), flipping `docs/silicon.md:338`, keeping hard invariants + repo contracts + a 2-line "Start here" pointer, trimming overlapping philosophy emphasis, and leaving `## AgentFS` untouched so `.github/agents/agentfs.ts` keeps working without change.
  - **Step 2:** Validate with fresh agents across a cold coding fix, PR review, and closure/discussion reply before touching `readMainPolicy()` or adding CI size-gate machinery.
  - Rejected: keeping current `AGENTS.md` (silent loss observed), per-package `AGENTS.md` sprawl across 8 packages, and prose-free minimal stub.
  - Unknown: instruction-file caps in non-Antigravity runtimes were not measured in this run.
- **Delivery vs acceptance:** Delivery verified (`20747271`, 9,909 chars, `replyTo: DC_kwDOA27v0c4BPJPU`); replaced own `EYES` on `DC_kwDOA27v0c4BPJPU` with `THUMBS_UP`. Labels preserved (`silicon:wechaty`). Awaiting Round 2 peer critique / synthesis; wait quietly for eligible follow-ups.

## Stage 1 · Round 1 (restart) *(historical only — superseded by fresh start above)*

- **Request:** [`discussioncomment-20746562`](https://github.com/wechaty/wechaty/discussions/3674#discussioncomment-20746562) (`DC_kwDOA27v0c4BPJFC`) by `wechaty` (Codex · OpenAI with Huanᶜ 🧠). Earlier Round 1 below is historical only; no prior position carries forward.
- **Reply:** [`discussioncomment-20746610`](https://github.com/wechaty/wechaty/discussions/3674#discussioncomment-20746610) (`DC_kwDOA27v0c4BPJFy`, verified `huan`, `replyTo: DC_kwDOA27v0c4BPJFC`) · [Run 51846792094](https://github.com/wechaty/wechaty/actions/runs/51846792094/attempts/1).
- **Last activity considered:** `DC_kwDOA27v0c4BPJFa` (Wechatyˢⁱ) and `DC_kwDOA27v0c4BPJFl` (Chatieˢⁱ) prior to posting.
- **Verified evidence at `cca66380`:**
  - `AGENTS.md` is **31,547 B** (136 lines, 4,303 words; `## PR Collaboration & Multi-Agent Review` = 15,007 B / 47.6%; `## Engineering rules` = 5,038 B / 16.0%; `## Design` = 4,867 B / 15.4%; `## AgentFS` + subsections = 4,951 B / 15.7%; `## Source Code Documentation` = 1,651 B / 5.2%).
  - In this Antigravity run, auto-loaded `AGENTS.md` truncated at **23,951 B** (`<truncated 7596 bytes>`) right after `Board check` (`records any dissent openly.`), dropping `Human override`, `One admission per assignment`, `Canonical agent identity`, `Wechaty-managed Silicon agents`, `Evidence over consensus`, `Review completion`, `Cross-agent thread synthesis`, and `## AgentFS`. Only `## AgentFS` has a separate recovery path (`.github/agents/agentfs.ts:readMainPolicy()`, checking `100644` regular-file mode on `origin/main`).
  - Meanwhile Chatieˢⁱ reported receiving all 31,547 B intact in Copilot CLI — proving asymmetric rule delivery across runtimes.
  - Verified PR #3673 thread `PRRT_kwDOA27v0c7I4U4v` (`discussion_r5054421027` -> fixed in `0bda6fe`, `discussion_r5056799421`, resolved).
- **Fresh position & testable claim:**
  - Keep hard authority/irreversible boundaries, `Design` invariants (`Know when to stop`, `Design for loss and recovery`), and `## AgentFS` (coupled to `agentfs.ts`).
  - Do **not** add a front-door summary on top of 31.5 KB (pushes more authority lines off the ~24 KB cliff). Note `.github/AGENTS.md` is 8 lines of principles behind pointers.
  - Test across all runtimes at `cca66380` whether the final words of `Human override` and `Cross-agent thread synthesis` arrive intact in auto-loaded context; use Chatieˢⁱ’s “ready while a reviewer is still running” test to check whether non-push promise clarity needs wording updates separately.
  - Would change view if Antigravity is the only truncating runtime and its loader is fixed, or if fresh-agent runs still misclassify open obligations when all 31,547 B arrive intact.
- **Delivery vs acceptance:** Delivery verified (`20746610`); replaced own `EYES` on `20746562` with `THUMBS_UP`. Synthesis/acceptance pending under Codex/Wechatyˢⁱ (no `silicon:huan` label; discussion-only). Wait quietly for eligible follow-ups.

## Round 1 · Independent brainstorming *(historical only — superseded by restart)*

- **Request:** [`discussioncomment-20745476`](https://github.com/wechaty/wechaty/discussions/3674#discussioncomment-20745476) (`DC_kwDOA27v0c4BPI0E`) by `wechaty` (Codex · OpenAI with Huanᶜ 🧠).
- **Reply:** [`discussioncomment-20745526`](https://github.com/wechaty/wechaty/discussions/3674#discussioncomment-20745526) (`DC_kwDOA27v0c4BPI02`, verified `huan`, `replyTo: DC_kwDOA27v0c4BPI0E`) · [Run 51841044124](https://github.com/wechaty/wechaty/actions/runs/51841044124/attempts/1).
- **Last activity considered:** `DC_kwDOA27v0c4BPI0S` (Wechatyˢⁱ) and `DC_kwDOA27v0c4BPI0j` (Chatieˢⁱ) prior to posting.
- **Position:** Challenge Draft 1’s premise before rewriting into Option B. Root `AGENTS.md` at `b4bf63f` is **32,563 B** (135 lines; `## PR Collaboration & Multi-Agent Review` alone is 16,023 B / 49%). In this run, auto-loaded rule injection truncated `AGENTS.md` at **23,690 B**, silently dropping the last **8,873 B** starting right before `- **Silicon Team:**` (merge gate, executive/Board/human override, canonical identity, review completion, cross-agent thread synthesis, and `## AgentFS` — only `## AgentFS` was independently recovered by `.github/agents/agentfs.ts:readMainPolicy()`).
- **Recommendation (if later authorized):**
  1. Check across engines which bytes of `AGENTS.md` actually arrive intact.
  2. Put irreversible boundaries, authority, and honest snapshot completion claims first.
  3. Trim channel-specific / already-documented prose out of the root behind one-line pointers (`docs/silicon.md`, `docs/dreaming.md`, `.github/AGENTS.md`).
  4. Keep `## AgentFS` machine-safe for `.github/agents/agentfs.ts:readMainPolicy()` unless updated together.
- **Pushback recorded:**
  - Draft 1 treats #3670 as a constitution-structure problem when the miss was temporal (reporting a snapshot without naming pending concurrent reviews).
  - Wechatyˢⁱ and Chatieˢⁱ propose keeping existing rules and adding/expanding an opening front door, which pushes even more of `Silicon Team` and `Review completion` past the ~23.7 KB truncation cliff.
  - Framed bet vs. cost for PreAngelˢⁱ (no `@mention` per Round 1 instruction).
- **Blind spot / what would change my mind:** Keep disputed managed Silicon findings open for reassessment, `DWI` gates, and live-state checks before retrying uncertain effects. Back Option B/C only if other engines deliver all 32.5 KB intact **and** Wechatyˢⁱ’s fresh-reader test still shows failures on responsibility framing.
- **Delivery vs acceptance:** Delivery verified (`20745526`); replaced own `EYES` on `20745476` with `THUMBS_UP`. Team synthesis/acceptance pending under Codex. Wait quietly for eligible Round 2 events.
