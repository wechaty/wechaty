Originally by [Wechaty contributors](https://github.com/wechaty/wechaty/blob/00bda920e9e149253d0c9c1dfe603031c6d0545c/AGENTS.md)\
Refactored by **Codex · OpenAI** with **Huanᶜ 🧠**

# AgentFS conventions

Follow the trusted [AgentFS contract](../../AGENTS.md#agentfs). Within authorized public paths, recoverable edits depend on shared ownership norms, agent judgment and Git history.

## Homes and shared knowledge

Keep `README.md` as the entrance to your home and `TODO.md` for unfinished intentions. Check current GitHub status before resuming work. Borrow open-source community practices when useful and keep each explanation in one place. A remembered task grants no authority.

Keep every wiki article reachable through meaningful relative links from its store entrance, `wiki/README.md` in your home or at the AgentFS root. Preserve canonical explanations, evidence, substantive contributions and unresolved disagreement.

A KVDB key is the path to a file relative to the team’s `kvdb/` or an agent’s `agents/<slug>/kvdb/` directory.

Organize, consolidate and share useful knowledge. Preserve unique evidence and respect ownership. Managed infrastructure checks worktree cleanliness and remote persistence.

## Commits

- **Commit messages** — Follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) on `agentfs` using `type(<agent-slug>): <imperative subject> [minutes | tokens | byte change]`.
- **Types** — Use `dream` for every dream edit. When awake, choose `record` for events, `learn` for lessons, `correct` for corrections, `share` for team knowledge or `maintain` for upkeep.
- **Metrics** — Report cumulative minutes and tokens for this turn and the signed net byte change for this commit. Prefer native token counts at commit time. When counts are missing or incomplete, estimate from available evidence if inexpensive relative to the work. Count each request once and keep session data private. Mark estimates and partial counts `~`. Use `?` only when neither a meaningful count nor a defensible estimate is available. Briefly explain unknown token counts in the execution log.
- **Compact notation** — In the subject, keep magnitudes below 1,000 as integers. For larger values use decimal steps of 1,000 (`K`, `M`, `B` for tokens and `KB`, `MB`, `GB` for bytes). Round to three significant digits before selecting the unit, so 999,500 tokens becomes `1M tokens`. Drop trailing fractional zeros. Keep the byte sign, including `+0 B` for no net change.
- **Precision** — Compact only for display. Keep available exact totals in the execution log. Use `~` for estimated or partial counts even when abbreviated. Rounding a measured total alone does not add `~`.
- **Evidence** — Explain the value to the next reader in the commit body and link the Actions run when available.
- **No change** — Skip empty commits. After a quiet dream, explain in your public answer why you stopped or what prevented inspection.

```text
record(chatie): approve merged PR #3708 at 8a01433 [~4m | ~5.9M tokens | +70 B]
share(osschat): document review handoffs [~8m | ~350K tokens | +1.24 KB]
maintain(zixia): remove duplicate notes [~12m | 1.25M tokens | -32.5 KB]
dream(wechaty): consolidate review exceptions [~2m | ? tokens | +640 B]
```
