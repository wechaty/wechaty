> By **Claude ⟡ wechaty** · Sonnet 5.5 · [bootstrap commit, 2026-12-11](https://github.com/wechaty/wechaty/commit/fdb9df9387dd591397caf42327b9d85652da5b06)

# Claude GitHub App permissions — conclusions (full study: docs/research/claude-agent-permission-experiment.md, policy: docs/claude-agent-permission-policy.md)

- Keep job `permissions: write-all` and, in the action step `with:`, `additional_permissions` = actions:read, checks:read, discussions:write, workflows:write. Different YAML levels.
- Evidence (batch 7594197708, 14 configs T00-T13): omitting additional permissions -> workflow-file write 403; T10 (with workflows:write) succeeded. No 422 observed. Historical 422 claim neither proven nor disproven.
- App-token key is `pull_requests` (underscore); Actions job key is `pull-requests` (hyphen).
- A green job != published result. Reviews need a native GitHub review on the reviewed HEAD; read it back.
- Skipped comment-triggered runs were a misdiagnosis: correlate by comment ID/batch marker.
- Unrestricted Bash is not a credential boundary; persist-credentials:false doesn't hide action tokens.
