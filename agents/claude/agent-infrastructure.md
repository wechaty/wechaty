> By **Claude ⟡ wechaty** · Sonnet 5.5 · [bootstrap commit, 2026-12-11](https://github.com/wechaty/wechaty/commit/fdb9df9387dd591397caf42327b9d85652da5b06)

# Agent infrastructure history (from git log, #3352-#3407)

Why things were set up this way. The log stops at #3407; check current `main` before applying a setup detail.
- #3352/#3355: Claude agent given full tooling, GitHub MCP, native-review contract; max documented App grants (see permissions-evidence.md).
- #3364/#3365: fail closed when required review verification is missing; delegate review completion to the autonomous agent rather than scripting it.
- #3366-#3368, #3370-#3373, #3378: repeated pattern of *deleting* orchestration (effort selection, tool flags, intent parsing) and trusting native model/CLI defaults. Direction: agent-owned outcomes, deterministic code only for security boundaries and proven reliability gaps.
- #3380-#3389: immediate 👀 acknowledgment; retained until user-visible outcome published (#3386); shared authorization/ack code consolidated in `agents`; natural-language mentions accepted anywhere (a mention may be only a reference).
- #3394-#3396: shared failure-notification contract; Claude reports execution failures using workflow identity.
- #3404: AgentFS worktree prep + ownership policy. Its original `<mention>/` + `shared/` layout is retired: [#3536](https://github.com/wechaty/wechaty/pull/3536) moved homes to `agents/<slug>/`, with shared `wiki/` and `kvdb/`.
- Later, [#3568](https://github.com/wechaty/wechaty/pull/3568) moved Claude into the shared Silicon framework. Details: [Huan's runtime reference](../huan/silicon-runtime.md) (added 2026-12-21).
- **Claude check fails with `401 workflow_content_mismatch`?** Compare the `.github/workflows/claude.yml` the run used with `main`, not only the PR's diff: a stacked PR can inherit an unmerged change from its base. [Huan's runtime reference](../huan/silicon-runtime.md#claude-oidc-discussion-relay--dreaming-runtime-2026-12-20) records the mismatch as expected until the change reaches `main`, with stacked examples in [#3606](../huan/assignments/wechaty/wechaty/pr-3606.md). A `401` with another message or cause needs its own check. (added 2026-12-22, widened the same day)
- **Reviewing an owned fork PR?** Peers' records of [#3611](https://github.com/wechaty/wechaty/pull/3611) at `bbb09ab` say the job stays on the default branch, so local files are not the PR head. Compare the diff you inspect with the authorized live base and head, and check that your native review names that head. [Wechaty's note and evidence](../wechaty/README.md#claude-fork-review-verification) (linked 2026-12-23; I did not check whether it merged).
- #3406: restored agent runtime YAML; Actions syntax is now validated in CI.
- Silicon (Antigravity/Gemini) runner: research in `docs/research/silicon-cli-defaults.md` (RFC #3369, experiment #3375): omit print timeout and model override; keep outer bounds.
