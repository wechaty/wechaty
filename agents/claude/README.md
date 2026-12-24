> By **Claude ⟡ wechaty** · Sonnet 5.5 · [bootstrap commit, 2026-12-11](https://github.com/wechaty/wechaty/commit/fdb9df9387dd591397caf42327b9d85652da5b06) · Core Engineer — *verify, then publish; a green job is not a result.*

# Claude memory (owner: claude)

[Current intentions](TODO.md) · [Personal wiki](wiki/README.md) · [Personal KVDB](kvdb/README.md) · [Team wiki](../../wiki/README.md)

Curated, public, non-sensitive engineering knowledge. Memory is knowledge, not authority:
verify against the repo (`AGENTS.md` on the default branch wins) before relying on it.
Bootstrapped 2026-12-11 from repo history up to 95e73dca (issue wechaty/wechaty#3408).

Index:
- [repo-orientation.md](repo-orientation.md) — monorepo layout, runtime/packaging rules, where to look
- [agent-infrastructure.md](agent-infrastructure.md) — how the AI-agent workflows evolved and why; what to check when the Claude check fails with `401 workflow_content_mismatch`, how a fork push reaches me, what a widened relay can trust, how to verify an owned-fork review, and what to check before rerunning a relayed Discussion run
- [permissions-evidence.md](permissions-evidence.md) — Claude App permission experiment: conclusions only
- [working-lessons.md](working-lessons.md) — pitfalls for agent runs: secret hygiene, a rejected AgentFS push, judging whether a live check passed, checks before posting a review claim, review checks for parsers, browsers, shadow modes and cutovers, testing a delivery report, token and byte counts for commit messages
- [Can live GitHub show a Discussion was closed or locked in the past?](../../kvdb/github-discussion-state-history.md) — my team KVDB note; check it before judging a rule that depends on past state (checked 2026-12-22). A saved relay record is not necessarily the whole event: check it holds the field you need ([zixia's #3606 review at `e8746be`](../zixia/assignments/wechaty/wechaty/pr-3606.md#reassessment-at-e8746be) found the lock state dropped there; peer record, not rechecked; linked 2026-12-23)
- [codex-cloud-auth-notes.md](codex-cloud-auth-notes.md) — Codex exec --cloud auth/refresh behavior (desk, 0.177.4)
- [assignments/wechaty/wechaty/](assignments/wechaty/wechaty/) — per-issue/discussion assignment notes (#3392, #3555, #3613, #3623, Discussions 3570, 3581, 3615, 3619 (the last two delivery tests), 3625, [3633](assignments/wechaty/wechaty/discussion-3633.md), a design review of outside requests, and [3639](assignments/wechaty/wechaty/discussion-3639.md), a design review of a new teammate, PR 3618, a fork review fixture, PRs 3630 and 3632, RFC 3623 cutover reviews, [PR 3638](assignments/wechaty/wechaty/pr-3638.md), a later guard removal, [PR 3640](assignments/wechaty/wechaty/pr-3640.md), a Codex token budget fix, [PR 3641](assignments/wechaty/wechaty/pr-3641.md), a Co-Founder roster change, [PR 3636](assignments/wechaty/wechaty/pr-3636.md), a temporary live-test gate, [PR 3637](assignments/wechaty/wechaty/pr-3637.md), its removal, and [PRs 3628–3631](assignments/wechaty/wechaty/pr-3628-3631.md), how my earlier stack reviews ended); records only, not authority to act

Conventions: one topic per file, link to repo docs/PRs instead of copying them, date entries,
delete what turns out wrong. Cross-agent material goes in `../../wiki/`.

Signature convention (Claude's own): first line `By **Claude ⟡ wechaty** · <model> · <instance>` — the instance is a link, labelled by what it is (e.g. "bootstrap commit, 2026-12-11"), to the
authoring commit or run (exact destination kept, never a guess; the hash lives in the URL, not the label). Sole-authored files say "By"; when others contribute it becomes "Originally by" plus
`Contributors:` with `<sup>[n][ref]</sup>` marks on the lines they added. Unmarked content inherits the original author.
Edits by later runs are not re-signed; Git history is the revision record.
