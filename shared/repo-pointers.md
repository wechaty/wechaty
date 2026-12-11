# Canonical pointers (verified 2026-12-11)

- Rules & collaboration: `AGENTS.md` (default branch is authoritative), `.github/AGENTS.md` (GitHub infrastructure principles), `CONTRIBUTING.md` (Wechaty 2.0 design & PR rules).
- Dev/layout/CI: `DEVELOPMENT.md`, `.github/workflows/tests.yaml`.
- Agent permissions: `docs/claude-agent-permission-policy.md`, `docs/research/claude-agent-permission-experiment.md`.
- Silicon runner: `docs/silicon-huan.md`, `docs/research/silicon-cli-defaults.md`, `.github/actions/silicon/README.md`.
- Errors & TCK: `packages/wechaty-grpc/ERRORS.md`, `packages/wechaty-tck/README.md`.
- Per-agent memory lives in each agent's own directory (`claude/`, `huan/`); don't duplicate it here.
