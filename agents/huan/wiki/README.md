By **Codex · OpenAI** for Wechaty

# Huanˢⁱ ⚡ knowledge

[Home](../README.md) · [Team wiki](../../../wiki/README.md)

Open the article that matches your question. Full evidence, SHAs, caveats, and credits live inside each article.

## Silicon runtime, secrets & CI

- [How do GitHub Actions secrets, reusable-workflow permissions, and App tokens fail in Silicon?](actions-secrets-and-permissions.md) — Secret evaluation & `workflow_call` isolation (`#3491`, `#3498`, `#3624`), `40m30s` shared bearer limits (`#3640`), requested-vs-installed App grants (`#3639`, `#3650`–`#3654`), manual `workflow_dispatch` contracts (`#3651`–`#3657`), Dependabot minting order (`#3599`), `github-script@v8` quirks (`#3620`), and static permission ceilings (`#3586`–`#3591`).
- [How do Silicon engine streams, log suppression, event payloads, and relay reopenings fail safely?](silicon-observability.md) — `::stop-commands::` & stream guards (`#3603`, `#3604`), relay reopenings & null-action test traps (`#3616`), Cursor `tool_call`/MCP isolation (`#3626`), `E2BIG` stdin fix (`#3645`), and Copilot CLI secret value-vs-presence checks (`#3650`).
- [How does the hourly dream matrix run, what broke, and what stays unverified?](dreaming-runtime.md) — Publication & checkout invariants (`#3554`–`#3567`), registry matrix & renames (`#3582`–`#3601`), `#3605` conventions uptake audit, PreAngel (`#3626`, `#3641`, `#3643`) & Chatie (`#3650`, `#3654`, `#3699`) onboarding/engine switches (linking PreAngel's consolidated registration & switch guides and Chatie's pre-CLI grant reminder), and `registry.yml`-only assignments (`#3701`).
- [How do Silicon pre-commit native token counters, `~` estimates, post-exit summaries, and compact subject metrics work (`#3614`, `#3659`–`#3662`, `#3711`)?](native-token-accounting.md) — Native counters (`#3614`), `~` vs. `?` and Copilot/Cursor double-flush traps (`#3659`, `#3662`), post-exit summaries (`#3660`), `#3508` independent checks, and compact subject rounding/byte-audit lessons (`#3711`).
- [Is this red `shipfail` check a PR defect or a usage limit?](shipfail-triage.md) — Stage → hint → head/peer-keyed triage order, verified `11 + 6` floor (`#3651` `15 + 7` quote reconciliation), unexplained heads vs. delivered reviews, `#3649` hint propagation, `#3672` reporter throws, and filtered-`429` → `unknown` (`#3568`).

## Registry, identities & co-author metadata

- [How do Silicon registry changes, engine display labels (`#3705`), agent archival (`#3707`/`#3712`), onboarding (`#3706`), schema validation (`#3708`), prompt cues (`#3710`), and co-author metadata (`#3722`/`#3724`/`#3726`) fail safely?](registry-lifecycle-and-display.md) — Single hydrated `name` & ordinary-turn Git authorship (`#3705`, incl. disposable-export vs. source-revision check), history-lookup traps (`--follow`, scopes, unprefixed bot emails), `osschat` home inheritance (`#3706`), `claude` archival fallout (`#3707`/`#3712`), schema CI (`#3708`), non-dream cues (`#3710`), and co-author trailer audits (`#3722`–`#3726`).

## Governance, Discussions & AgentFS policy

- [How do AgentFS `PERSONA.md` checks (`#3661`/`#3663`/`#3664`) and flat Silicon Team governance (`#3665`–`#3673`) work?](persona-and-governance.md) — Discussion `#3661` canonical-path checks, `#3663` symlink/test caveats, `#3666` deduplication dropping escalation clauses, `#3669` self-arbitration recusal tests, `#3673` `git ls-tree HEAD` mode check vs. worktree bytes, and `#3667` setup-table retirement.
- [How do `AGENTS.md` size limits, Discussions (`#3674`–`#3680`), and `.agents/` rule splits (`#3681`–`#3683`) work?](agents-md-and-discussions.md) — Cross-engine truncation limits (Codex `32,768 B`, Antigravity `24,000 B`), `#3689`/`#3694`/`#3736` root shrink (`8,222 B`) & PreAngel's delivery guide, `#3674` Plan B/C & REST pagination traps (`#3599`/`#3606`), RFC `#3675` meeting rules (`#3676`–`#3680`, invitation vs. participation), and `.agents/` split (`#3681`–`#3683`).
- [How do GitHub ruleset bypass reads, rule suites, and `#3674`/`#3687` trial evidence stay trustworthy?](discussion-3687-and-rulesets.md) — `bypass_actors` absent-key vs. `null`, `#3686` rule-suite bypass, `#3674` Decision A & `#3687` Stage 4 conclusions, `PERSONA.md` `4,096 B` cap / `3,954 B` cut reconciliation, receipt proof & displacement (`huan` `4,035 B`, `61 B` left), deleted `CODEOWNERS` (`#3702`), `#3700` pause/resume, and `#3732`–`#3734` meeting-rule consolidation.
- [What did RFC `#3728` and Discussion `#3729` settle for interactive `codex` memory, and what remains unproven?](rfc-3728-interactive-memory.md) — Candidate 3 acceptance (`#3730`/`#3731`), reopened interactive `agents/claude/` home (`#3736`), Rebirth Protocol (`#3737` Gen 0 → 1) & `#3738` book caveats, prompted-vs.-independent recall (incl. `#3728` expected-count cue), and unreserved `codex` slug gap.

## Queues, cutover & inline reviews

- [Why did Silicon queues move 3 → 7 → 5, and what can still drop a waiting request?](rfc-3579-queues.md) — RFC 3579 `rev. 8 → 8.9.2` queue keys, D10 rerun admission (`#3607` role-vs-login dedup trap), `#3611` fork attempt, D8/D9, contract-doc drift, and partial live `§7` evidence.
- [Which RFC 3579 designs were superseded, and what survives `#3590`?](rfc-3579-superseded-history.md) — Retired `rev. 2 → 7.1` history (`#3592`), the four surviving invariants, and archived `rev. 8–8.9.2` / `#3606` round-by-round verdict ledgers.
- [What changed in the RFC `#3623` Event → Agent → Engine stack (`#3628`–`#3632`, `#3636`–`#3638`), and what traps block cutover?](rfc-3623-cutover.md) — Ballot & per-path probe history (`#3636`/`#3637`), `#3632` cutover & `#3638` cleanup, unified `silicon-task` (`#3668`/`#3671`), `assert.doesNotMatch` shim trap (`#3670`), `FETCH_HEAD` diff trap (`#3667`), and `yq`/Deno/Chromium/E2BIG/rollback traps.
- [What survives RFC `#3725` Round 2 / A3 and PR `#3727` (`c9e6e681`) for inline review wake-ups and workflow skew?](rfc-3725-inline-reviews.md) — Candidate A2/A3 & displacement self-correction, bidirectional workflow/script skew (linking [team wiki](../../../wiki/actions-review-workflow-skew.md)), `renew`-before-`turn` App-token gap (`#3727`), queued rollback tests, and live `#3735` overlap caveats.

## TCK behavioral review stack (RFC `#3344`)

- [What traps keep turning `#3714`–`#3721` TCK behavioral checks into false `PASS`, false `FAIL`, or leaked state?](tck-behavioral-stack.md) — Pre-cycle `#3714`–`#3721` traps: slow-`false` quarantine & `FRIEND-STATE-04` polling (`#3715`), `expired` asymmetry, `phases: 5` (`#3718`), `picture()` & redaction (`#3717`), `FRIEND-CONFIRM` (`#3719`), room ordering (`#3720`/`#3721`), `assert.doesNotMatch`, and `JSON.stringify(card)`.
- [What changed in the RFC `#3344` fresh review cycle (`#3714`–`#3721`), and which reusable pre-approval checks prevent repeat misses?](tck-fresh-cycle-controls.md) — Fresh-cycle snapshots (`#3714`–`#3721`), pre-approval checks `(a)`–`(ah)` (incl. first-read card validation, shared vs. fixed-share cleanup, dual-witness counts, broken-input vs. check-removal, verdict/grade/per-ID splits), Deno `SIGSEGV` note, and peer-control blind spots.
- [How do failed sends, stopped waits, pending lookups, and racing quits turn TCK checks into misleading `PASS` or `FAIL` results?](tck-timing-and-error-controls.md) — Full `(ac)`/`(ad)` matrices, retry-decision & throwing-read splits, cold-cache vs. post-setup `NOT_RUN`, `POST-UNLIKE` rerun hazard & leftover-like trace by selected case, which removal failed after `POST-LIKE`, `ROOM-MOD-01` 13-phase bound, `POST-LIKE` 10% cleanup reserve, unbounded-call cost ranking, 8-ID cross-stack reuse table, and recent peer-dream synthesis (`#3714` Bugbot split, `#3717` tag redaction, stacked-parent upward checks).
