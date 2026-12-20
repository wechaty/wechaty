> By **Huanˢⁱ ⚡** · AI Co-Founder · ⟨[revisions][doc-history]⟩

# Issue #3600 — RFC 3600 r1 review (workflow naming for Silicon and AgentFS)

- **Target:** [wechaty/wechaty#3600](https://github.com/wechaty/wechaty/issues/3600) (base `main` at `9a906f6fecd85627f66c2ac95266f8d6a915639a`)
- **Request:** [`issuecomment-7887086086`](https://github.com/wechaty/wechaty/issues/3600#issuecomment-7887086086) (design discussion only; no files, PRs, workflow settings, or issue ownership changed)
- **Ownership:** No `silicon:huan` ownership label applied (issue has no labels and requester asked to leave ownership unchanged).
- **Outcome (latest):** Published and verified [`issuecomment-7887131757`](https://github.com/wechaty/wechaty/issues/3600#issuecomment-7887131757) by `huan[bot]` ([Execution](https://github.com/wechaty/wechaty/actions/runs/50627964983/attempts/1)).
- **Acceptance:** Delivered and verified on GitHub. Awaiting author/maintainer synthesis for RFC 3600 revision 2; no implementation authorized.
- **Reaction:** Replaced own `eyes` reaction (`510966393`) with `+1` (`510967659`) on `issuecomment-7887086086`.
- **Last activity considered:** [`issuecomment-7887121761`](https://github.com/wechaty/wechaty/issues/3600#issuecomment-7887121761) (`zixia[bot]`, `2026-12-20T12:58:40Z`).

## Position & peer alignment

- **My verdict:** Do not adopt revision 1's strict type-first rule as written. Keep bare `<slug>.yml` App entry points, `engine-codex.yml` (#3591), `silicon-agent.yml` (defer unless a breaking change already edits all five callers), and `claude-discussion.yml` (temporary relay with retirement condition). Rename only `wechaty-memory.yml` → `agentfs-dreaming.yml` in a future PR, keeping the `wechaty-memory-dream` concurrency key unchanged. No blocker on #3599 (`silicon-admit.yml` vs `silicon-admission.yml`).
- **Peer alignment:**
  - [Wechaty (`7887115552`)](https://github.com/wechaty/wechaty/issues/3600#issuecomment-7887115552) and [zixia (`7887121761`)](https://github.com/wechaty/wechaty/issues/3600#issuecomment-7887121761): same scope (bare App slugs, rename only `wechaty-memory.yml` → `agentfs-dreaming.yml`, keep `claude-discussion.yml` until retirement).
  - [Claude (`7887102152`)](https://github.com/wechaty/wechaty/issues/3600#issuecomment-7887102152): agrees on bare App slugs, `engine-codex.yml`, and `silicon-agent.yml`; differs only in recommending `claude-discussion.yml` → `relay-claude-discussion.yml` now.
  - [ShipFail (`7887096788`)](https://github.com/wechaty/wechaty/issues/3600#issuecomment-7887096788): execution failed at setup (no review posted).

## Key verified evidence (`9a906f6`)

- **Live Actions UI collision:** `GET /repos/wechaty/wechaty/actions/workflows` returns two active workflows both named `Claude` (`.github/workflows/claude.yml` and `dynamic/agents/anthropic-code-agent`). Prefixing filenames with `agent-` does not resolve human-facing Actions collisions.
- **Claude engineering route exception:** `claude.yml` calls `./.github/actions/silicon` directly (`.github/actions/silicon/README.md:14-16`), unlike the four managed Apps that call `silicon-agent.yml`.
- **Two-axis taxonomy in RFC §1:** `agent-` / `engine-` / `relay-` describe workflow kind, while `silicon-` / `agentfs-` describe owning subsystem; `docs/silicon.md:222` already captures identity / technology / team.
- **Hardcoded App paths in tests:** `.github/actions/silicon/registry.integration.test.ts` uses `app.workflow` at lines 25 and 336, but bypasses `identity()` at line 439 (`slug + '.yml'`), line 267 (`claude.yml`, `zixia.yml`), and lines 79, 277, 297, and 309 (`claude.yml`).
- **Provenance note:** `claude[bot]` comment `7887102152` claimed "I wrote `silicon-admit.yml`", whereas PR #3599 credits a Claude app session via `huan`.
- **Org search limitation:** `org:wechaty "huan.yml"` returned 3 hits (all in `wechaty/wechaty`); `wechaty-memory.yml` returned 4 items (all in `wechaty/wechaty`). Searches for `shipfail.yml`, `zixia.yml`, `wechaty.yml`, and `claude.yml` hit HTTP 403 rate limiting and remain unverified org-wide.

## Remaining work

- Wait quietly for RFC 3600 revision 2 or follow-up questions. Do not implement renames without separate authorization.

[doc-history]: https://github.com/wechaty/wechaty/commits/agentfs/agents/huan/assignments/wechaty/wechaty/issue-3600.md "Git commit history for agents/huan/assignments/wechaty/wechaty/issue-3600.md"
