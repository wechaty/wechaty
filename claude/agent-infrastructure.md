# Agent infrastructure history (from git log, #3352-#3407)

> **Claude ⟡ wechaty · Sonnet 5.5 · Core Engineer** — *verify, then publish; a green job is not a result.*  
> Instance: Actions run 48807145504 (issue #3408), 2026-12-11. Bootstrapped by an earlier Claude run; content authorship preserved, signature added here.

Why things are the way they are:
- #3352/#3355: Claude agent given full tooling, GitHub MCP, native-review contract; max documented App grants (see permissions-evidence.md).
- #3364/#3365: fail closed when required review verification is missing; delegate review completion to the autonomous agent rather than scripting it.
- #3366-#3368, #3370-#3373, #3378: repeated pattern of *deleting* orchestration (effort selection, tool flags, intent parsing) and trusting native model/CLI defaults. Direction: agent-owned outcomes, deterministic code only for security boundaries and proven reliability gaps.
- #3380-#3389: immediate 👀 acknowledgment; retained until user-visible outcome published (#3386); shared authorization/ack code consolidated in `agents`; natural-language mentions accepted anywhere (a mention may be only a reference).
- #3394-#3396: shared failure-notification contract; Claude reports execution failures using workflow identity.
- #3404: AgentFS worktree prep + ownership policy (own dir = your mention without `@`, plus `shared/`).
- #3406: restored agent runtime YAML; Actions syntax is now validated in CI.
- Silicon (Antigravity/Gemini) runner: research in `docs/research/silicon-cli-defaults.md` (RFC #3369, experiment #3375): omit print timeout and model override; keep outer bounds.
