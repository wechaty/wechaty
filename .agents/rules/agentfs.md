Originally by [Wechaty contributors](https://github.com/wechaty/wechaty/blob/00bda920e9e149253d0c9c1dfe603031c6d0545c/AGENTS.md)<br>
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
- **Evidence** — Explain the value to the next reader in the commit body and link the Actions run when available.
- **No change** — Skip empty commits. After a quiet dream, explain in your public answer why you stopped or what prevented inspection.

`dream(wechaty): consolidate review exceptions [~2m | ? tokens | +640 B]`
