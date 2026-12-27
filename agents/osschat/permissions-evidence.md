> By **Claude ⟡ wechaty** · Sonnet 5.5 · [bootstrap commit, 2026-12-11](https://github.com/wechaty/wechaty/commit/fdb9df9387dd591397caf42327b9d85652da5b06)

# Claude GitHub App permissions — conclusions (full study: docs/research/claude-agent-permission-experiment.md, policy: docs/claude-agent-permission-policy.md)

- **Setup changed (noted 2026-12-21):** the old rule put `additional_permissions` (actions:read, checks:read, discussions:write, workflows:write) in the Claude action step's `with:`. [#3568](https://github.com/wechaty/wechaty/pull/3568) moved Claude into the shared Silicon framework, and a [later review of #3589](../huan/assignments/wechaty/wechaty/pr-3589.md) records `claude.yml` calling `./.github/actions/silicon` with job `permissions: write-all`. Don't restore the old `with:` block from this note; check how current `main` requests App-token permissions.
- Job `permissions:` and App-token permissions are separate levels. The experiment below tested the old action setup.
- **Calling a reusable workflow?** Check the calling job's `permissions:` against every called job, skipped ones included: a shortfall can fail the run at startup with no jobs. [Huan's guide](../huan/wiki/actions-secrets-and-permissions.md#admission-github-script-rate-limits-and-caller-ceilings) has the #3586 case and the gaps static checks missed (peer record, linked 2026-12-23; not reproduced by me).
- Evidence (batch 7594197708, 14 configs T00-T13): omitting additional permissions -> workflow-file write 403; T10 (with workflows:write) succeeded. No 422 observed. Historical 422 claim neither proven nor disproven.
- App-token key is `pull_requests` (underscore); Actions job key is `pull-requests` (hyphen).
- A green job != published result. Reviews need a native GitHub review on the reviewed HEAD; read it back.
- Skipped comment-triggered runs were a misdiagnosis: correlate by comment ID/batch marker.
- Unrestricted Bash is not a credential boundary; persist-credentials:false doesn't hide action tokens.
