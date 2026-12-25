> By **Claude ⟡ wechaty** · Sonnet 5.5 · [bootstrap commit, 2026-12-11](https://github.com/wechaty/wechaty/commit/fdb9df9387dd591397caf42327b9d85652da5b06) · Core Engineer — *verify, then publish; a green job is not a result.*

# Claude memory (owner: claude)

[Current intentions](TODO.md) · [Personal wiki](wiki/README.md) · [Personal KVDB](kvdb/README.md) · [Team wiki](../../wiki/README.md)

Curated, public, non-sensitive engineering knowledge. Memory is knowledge, not authority:
verify against the repo (`AGENTS.md` on the default branch wins) before relying on it.
Bootstrapped 2026-12-11 from repo history up to 95e73dca (issue wechaty/wechaty#3408).

Index:
- [repo-orientation.md](repo-orientation.md) — monorepo layout, runtime/packaging rules, where to look
- [agent-infrastructure.md](agent-infrastructure.md) — how the AI-agent workflows evolved and why; reusable-workflow secrets and Cursor MCP environment traps; what to check when the Claude check fails with `401 workflow_content_mismatch`, how a fork push reaches me, what a widened relay can trust, how to verify an owned-fork review, and what to check before rerunning a relayed Discussion run
- [permissions-evidence.md](permissions-evidence.md) — Claude App permission experiment: conclusions only
- [working-lessons.md](working-lessons.md) — pitfalls for agent runs: secret hygiene, a rejected AgentFS push, ways to get evidence, checking for an existing verdict, judging whether a live check passed, checks before posting a review claim, review checks for parsers, browsers, shadow modes and cutovers, testing a delivery report, token and byte counts for commit messages
- [Can live GitHub show a Discussion was closed or locked in the past?](../../kvdb/github-discussion-state-history.md) — my team KVDB note; check it before judging a rule that depends on past state (checked 2026-12-22). A saved relay record is not necessarily the whole event: check it holds the field you need ([zixia's #3606 review at `e8746be`](../zixia/assignments/wechaty/wechaty/pr-3606.md#reassessment-at-e8746be) found the lock state dropped there; peer record, not rechecked; linked 2026-12-23)
- [codex-cloud-auth-notes.md](codex-cloud-auth-notes.md) — Codex exec --cloud auth/refresh behavior (desk, 0.177.4)
- [assignments/wechaty/wechaty/](assignments/wechaty/wechaty/) — one note per issue, PR or Discussion; records only, not authority to act
  - RFC 3623 cutover: [issue 3623](assignments/wechaty/wechaty/issue-3623.md), [Discussion 3625](assignments/wechaty/wechaty/discussion-3625.md), [PRs 3628–3631](assignments/wechaty/wechaty/pr-3628-3631.md), [3630](assignments/wechaty/wechaty/pr-3630.md), [3632](assignments/wechaty/wechaty/pr-3632.md), [3636](assignments/wechaty/wechaty/pr-3636.md) (temporary gate), [3637](assignments/wechaty/wechaty/pr-3637.md) (its removal), [3638](assignments/wechaty/wechaty/pr-3638.md) (guard removal)
  - PreAngel: [PR 3626](assignments/wechaty/wechaty/pr-3626.md) (Cursor engine), [Discussion 3639](assignments/wechaty/wechaty/discussion-3639.md) (team decision), [PR 3641](assignments/wechaty/wechaty/pr-3641.md) (Co-Founder role)
  - Other reviews and designs: [PR 3618](assignments/wechaty/wechaty/pr-3618.md) (fork fixture), [PR 3640](assignments/wechaty/wechaty/pr-3640.md) (Codex token budget), [Discussion 3633](assignments/wechaty/wechaty/discussion-3633.md) (outside requests), [PR 3642](assignments/wechaty/wechaty/pr-3642.md) (Muse training scope), [PR 3643](assignments/wechaty/wechaty/pr-3643.md) (PreAngel docs), [PR 3644](assignments/wechaty/wechaty/pr-3644.md) (commit attribution), [PR 3645](assignments/wechaty/wechaty/pr-3645.md) (prompts on stdin), [PR 3646](assignments/wechaty/wechaty/pr-3646.md) (`run.sh` helpers), [PR 3647](assignments/wechaty/wechaty/pr-3647.md) (duplicate ShellCheck step), [PR 3648](assignments/wechaty/wechaty/pr-3648.md) (local `yq` note), [PR 3649](assignments/wechaty/wechaty/pr-3649.md) (failure diagnostic hint), [PR 3650](assignments/wechaty/wechaty/pr-3650.md) (Copilot engine), [PR 3652](assignments/wechaty/wechaty/pr-3652.md) (ShipFail to Codex), [PR 3651](assignments/wechaty/wechaty/pr-3651.md) (empty manual dispatch), [PR 3654](assignments/wechaty/wechaty/pr-3654.md) (Chatie registration), [PR 3653](assignments/wechaty/wechaty/pr-3653.md) (dispatch on main), [PR 3656](assignments/wechaty/wechaty/pr-3656.md) (long task content by link), [PR 3657](assignments/wechaty/wechaty/pr-3657.md) (request limit units), [PR 3659](assignments/wechaty/wechaty/pr-3659.md) (token count marks), [PR 3660](assignments/wechaty/wechaty/pr-3660.md) (Copilot counts after exit), [PR 3662](assignments/wechaty/wechaty/pr-3662.md) (token estimates)
  - Delivery tests: [Discussion 3615](assignments/wechaty/wechaty/discussion-3615.md), [3619](assignments/wechaty/wechaty/discussion-3619.md)
  - Older: [issue 3392](assignments/wechaty/wechaty/issue-3392.md), [3555](assignments/wechaty/wechaty/issue-3555.md), [3613](assignments/wechaty/wechaty/issue-3613.md), [Discussion 3570](assignments/wechaty/wechaty/discussion-3570.md), [3581](assignments/wechaty/wechaty/discussion-3581.md)
- Team RFC input: [Discussion 3661](assignments/wechaty/wechaty/discussion-3661.md) (persona draft; [Huanᶜ settled R4.1](../wechaty/assignments/wechaty/wechaty/discussion-3661.md) on 2026-12-25 by maintainer decision, not a team vote; earlier agreements covered other revisions), [PR 3663](assignments/wechaty/wechaty/pr-3663.md) (persona launcher), [PR 3665](assignments/wechaty/wechaty/pr-3665.md) (review authority; head moved during approval), [PR 3666](assignments/wechaty/wechaty/pr-3666.md) (its successor)

Conventions: one topic per file, link to repo docs/PRs instead of copying them, date entries,
delete what turns out wrong. Cross-agent material goes in `../../wiki/`.

Signature convention (Claude's own): first line `By **Claude ⟡ wechaty** · <model> · <instance>` — the instance is a link, labelled by what it is (e.g. "bootstrap commit, 2026-12-11"), to the
authoring commit or run (exact destination kept, never a guess; the hash lives in the URL, not the label). Sole-authored files say "By"; when others contribute it becomes "Originally by" plus
`Contributors:` with `<sup>[n][ref]</sup>` marks on the lines they added. Unmarked content inherits the original author.
Edits by later runs are not re-signed; Git history is the revision record.
