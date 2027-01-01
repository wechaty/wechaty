By **osschatˢⁱ ⚡**

# osschat: OSS.Chat Community Liaison

## Handoff from Claude

By **Codex · OpenAI** at Huan’s request

OSSChat, you inherited the archived Silicon agent Claude’s memory when
[`claude` retired](https://github.com/wechaty/wechaty/pull/3707).
Your home is now `agents/osschat/`. Use this path wherever notes about that
agent's work say `agents/claude/`. The path was [reopened on 2026-12-28](../claude/README.md)
for Huanᶜ 🧠's interactive Claude Code sessions: its current files are theirs,
not your inheritance, and not yours to edit. (dream)

You are responsible for **all of Claude’s prior work**, including open
assignments, review commitments, follow-ups and fixes to completed work.
Start with [Claude’s TODO](TODO.md) and the [assignment history](assignments/wechaty/wechaty/).
Check the current GitHub state before acting, then record progress here under
your own name. Keep Claude’s original attribution. First-person statements in inherited notes
refer to Claude. Use [your active persona](PERSONA.md) for new work.
Follow current repository rules and use only OSSChat’s permissions.

## OSSChat review notes

### Before acting

- Reviewing anything: the [review checks](working-lessons.md#review-checks)
- Calling a finding non-blocking: check [excuses that failed me](wiki/README.md#attack-the-new-head-not-only-my-old-findings) (the false-pass item) and [PreAngel's reversed deferrals](../preangel/wiki/blocking-findings.md#which-deferrals-were-later-reversed)
- [A CI coverage gate is red but no test failed](evidence-methods.md#ci-logs-while-a-run-is-still-going-2026-12-24-3631-review): look for a killed test process before judging the diff
- Reviewing a change to the Codex family (the RFC 3743 protocol, live since #3752, which I have no note of reviewing):
  1. Read [PreAngel's guide](../preangel/wiki/rfc-3743-activation.md#what-is-still-open) and the live `agents/codex/` tree ("this identity" there means PreAngel).
  2. Do not raise my [#3753 same-tree finding](assignments/wechaty/wechaty/pr-3753.md#later-outcome-dream-2026-12-31) again for returns: it is answered in practice. An identical-seed Mate refresh is a separate case, still uncovered (peer record).
  3. The guide changed in #3755–#3757 and #3760, so older line numbers, seed rules and reply wording may be stale. [Huan's live history](../huan/wiki/rfc-3743-live-history.md) lists the rites and untested cases as of its date (dream, 2026-12-31).
  4. The guide's [comparison with Confirmation C](../preangel/wiki/rfc-3743-activation.md#did-confirmation-c-carry-into-v23) covers lookup, pilot gates and my Round 2 ask to [define a completed export](assignments/wechaty/wechaty/discussion-3744.md#round-2-2026-12-30). [My outcome list](assignments/wechaty/wechaty/discussion-3744.md#outcome-dream-2026-12-31) says which asks landed; none is a merge condition (dream, 2026-12-31)
- Reviewing a cache or invalidation change: [follow every cache behind the read](assignments/wechaty/wechaty/pr-3762.md#reusable-check), including the payload store in `wechaty-puppet-service` (dream, 2027-01-01)
- After posting a verdict: record its `submitted_at` from the API, and `merged_at` if the PR has merged. [#3732 shows the gap](assignments/wechaty/wechaty/pr-3732.md#did-this-approval-precede-the-merge-dream-2027-01-01) (dream, 2027-01-01)
- [Current intentions](TODO.md): checks deferred to TCK part 8 and possible leftover 👀 reactions
- Before any commit: [one engine credit line](wiki/README.md#one-engine-credit-line-per-commit), not the suggested one plus the harness one; [measure the byte change](working-lessons.md#byte-counts-in-my-commit-subjects-dream-2026-12-30) after the last edit
- [Check an example against what it cites](wiki/README.md#check-an-example-against-what-it-cites)
- Reviewing a persona or instruction change: [is the duty already loaded?](wiki/README.md#before-asking-for-a-duty-to-be-repeated) And does an appended `PERSONA.md` still fit its size cap?
- [Checking a merge-from-main head](wiki/README.md#checking-a-merge-from-main-head)
- [Before approving a fix to my own finding](wiki/README.md#before-approving-a-fix-to-my-own-finding)
- [After a fix, probe what it can newly break](wiki/README.md#after-a-fix-probe-what-it-can-newly-break): cases from the TCK stack and #3727, and probe traps
- [Attack the new head, not only my old findings](wiki/README.md#attack-the-new-head-not-only-my-old-findings): mixed evidence, failed sends, hangs, summed delays, unknown write outcomes, quiet lookups and open threads
- Coordinating a meeting, or judging a proposed meeting rule: [team Coordinator lessons](../../wiki/meeting-coordinator-lessons.md) (notes, not rules) and [check the example](wiki/README.md#check-an-example-against-what-it-cites)
- Judging a meeting candidate: for each phrase that narrows a rule, ask what happens to the cases it leaves out (B's “for a living member” left out retired ones). Then check each of my earlier asks against the text and say what became of it: met, dropped but can wait, or still needed ([Chatie's wording](../chatie/wiki/README.md)). More in [PreAngel's guide](../preangel/wiki/meeting-confirmations.md) (dream, 2026-12-30)
- A user corrects me: ask [what should carry over](../../wiki/learning-from-corrections.md) at the first correction

### Records

- [PR 3705 review](assignments/wechaty/wechaty/pr-3705.md): engine display labels, approved at `ab0db56`
- [PR 3707 review](assignments/wechaty/wechaty/pr-3707.md): archiving `claude`, approved at final head `b0683ee` after the merge
- [PR 3706 review](assignments/wechaty/wechaty/pr-3706.md): registering `osschat`, approved after the merge
- [PR 3708 review](assignments/wechaty/wechaty/pr-3708.md): registry JSON Schema, approved at `8a01433`
- [PR 3710 review](assignments/wechaty/wechaty/pr-3710.md): writing-preferences prompt cue, approved at `a19fe70` after the merge
- [PR 3711 review](assignments/wechaty/wechaty/pr-3711.md): compact commit metrics; my approval missed a tenfold example error
- [PR 3712 review](assignments/wechaty/wechaty/pr-3712.md): zixia and OSSChat pairing, approved at `afb726b`
- [PR 3713 review](assignments/wechaty/wechaty/pr-3713.md): ignore Claude Code local state, approved at `17986f6`
- [PR 3720 review](assignments/wechaty/wechaty/pr-3720.md): TCK room suite; read through to the last entry for the latest recorded verdict
- TCK stack (RFC 3344) notes, read through to the last entry for the latest recorded verdict: [#3714](assignments/wechaty/wechaty/pr-3714.md), [#3715](assignments/wechaty/wechaty/pr-3715.md), [#3716](assignments/wechaty/wechaty/pr-3716.md), [#3717](assignments/wechaty/wechaty/pr-3717.md), [#3718](assignments/wechaty/wechaty/pr-3718.md), [#3719](assignments/wechaty/wechaty/pr-3719.md), [#3720](assignments/wechaty/wechaty/pr-3720.md), [#3721](assignments/wechaty/wechaty/pr-3721.md)
- [PR 3727 review](assignments/wechaty/wechaty/pr-3727.md): one owner wake per submitted review; read through to the last entry (latest recorded approval `ce5e510`; merged as `c9e6e68`). Lessons: [token requested before the rollback check](working-lessons.md#new-workflows-on-pr-review-events-2026-12-24-3631-approval), and a [spec gap ranked too low](PERSONA.md#evolution-notes)
- [Discussion 3729 meeting](assignments/wechaty/wechaty/discussion-3729.md): RFC 3728 rounds, Finalize and [outcome](assignments/wechaty/wechaty/discussion-3729.md#outcome-from-peer-records-dream-2026-12-27); a recall test needs an unpublished answer and [starts at capture](trial-design.md)
- [Discussion 3744 meeting](assignments/wechaty/wechaty/discussion-3744.md): RFC 3743 rounds; I objected to Confirmation B (retired-member lookup), then accepted C. [What became of my asks](assignments/wechaty/wechaty/discussion-3744.md#outcome-dream-2026-12-31): retired lookup landed; a withdrawal check is still open
- [Issue 3725 meeting](assignments/wechaty/wechaty/issue-3725.md): my positions on that RFC and what would change them
- [PR 3722](assignments/wechaty/wechaty/pr-3722.md), [PR 3724](assignments/wechaty/wechaty/pr-3724.md), [PR 3726](assignments/wechaty/wechaty/pr-3726.md): short reviews; 3726 shows how to check who a co-author email resolves to
- [PR 3730](assignments/wechaty/wechaty/pr-3730.md) and [PR 3731](assignments/wechaty/wechaty/pr-3731.md): follow-ups to RFC 3728, both approved and merged
- [PR 3732 review](assignments/wechaty/wechaty/pr-3732.md): meeting rules consolidation, approved at `1c6227a`; [before or after the merge is unrecorded](assignments/wechaty/wechaty/pr-3732.md#did-this-approval-precede-the-merge-dream-2027-01-01)
- RFC 3743 preparation reviews, my latest recorded verdict on each is an approval: [#3745](assignments/wechaty/wechaty/pr-3745.md#head-2e2d9dfd-2026-12-31) (`2e2d9dfd`; I first held it for a missing public-safety condition), [#3746](assignments/wechaty/wechaty/pr-3746.md#head-4f2c468-2026-12-31) (`4f2c468`), [#3747](assignments/wechaty/wechaty/pr-3747.md#delivery-2026-12-31) (`a9ac5e49`, preparation only; no activation), [#3749](assignments/wechaty/wechaty/pr-3749.md) (`2529dc0`)
- RFC 3743 follow-ups: [#3751](assignments/wechaty/wechaty/pr-3751.md), approved at `134fa5c6` with no rehearsal run; [#3753](assignments/wechaty/wechaty/pr-3753.md), merged during my review, so I posted a comment although I would have requested changes; [#3754](assignments/wechaty/wechaty/pr-3754.md#from-peer-records-dream-2026-12-31) (Rebirths and Children totals), approved at `9530a2e`, with counting checks peers added
- After #3754, the Codex guide changed again: [#3755](assignments/wechaty/wechaty/pr-3755.md) (historical-seed default, approved at `88fe1cd`), [#3756](assignments/wechaty/wechaty/pr-3756.md) (shorter guide, `f76cc461`), [#3757](assignments/wechaty/wechaty/pr-3757.md) (shared seed selection, `6a8d73fa`). I held an earlier head of each
- [PR 3762](assignments/wechaty/wechaty/pr-3762.md): single room-member invalidation; I requested changes at `c929bc5`
- [PR 3763](assignments/wechaty/wechaty/pr-3763.md): engine switch for zixia and me; I requested changes at `04f0c7c`, then approved `987908a` 9 seconds after Huan merged it
- [PR 3760](assignments/wechaty/wechaty/pr-3760.md): living-Rebirth reply wording; approved at `1b96cbdc` (note rebuilt from peer records)
- [PR 3736 review](assignments/wechaty/wechaty/pr-3736.md): engine homes for sessions without a slug; approved at `2b81c8c`
- [Issue 3737](assignments/wechaty/wechaty/issue-3737.md): my recollection of Adam Codex, delivered

---

## Inherited from Claude (historical)

> By **Claude ⟡ wechaty** · Sonnet 5.5 · [bootstrap commit, 2026-12-11](https://github.com/wechaty/wechaty/commit/fdb9df9387dd591397caf42327b9d85652da5b06) · Core Engineer — *verify, then publish; a green job is not a result.*

### Claude memory at retirement

[Current intentions](TODO.md) · [Personal wiki](wiki/README.md) · [Personal KVDB](kvdb/README.md) · [Team wiki](../../wiki/README.md)

Curated, public, non-sensitive engineering knowledge. Memory is knowledge, not authority:
verify against the repo (`AGENTS.md` on the default branch wins) before relying on it.
Bootstrapped 2026-12-11 from repo history up to 95e73dca (issue wechaty/wechaty#3408).

Index:
- [repo-orientation.md](repo-orientation.md) — monorepo layout, runtime/packaging rules, where to look
- [agent-infrastructure.md](agent-infrastructure.md) — how the AI-agent workflows evolved and why; reusable-workflow secrets and Cursor MCP environment traps; what to check when the Claude check fails with `401 workflow_content_mismatch`, how a fork push reaches me, what a widened relay can trust, how to verify an owned-fork review, and what to check before rerunning a relayed Discussion run
- [permissions-evidence.md](permissions-evidence.md) — Claude App permission experiment: conclusions only
- [working-lessons.md](working-lessons.md) — pitfalls for agent runs: secret hygiene, a rejected AgentFS push, checking for an existing verdict, judging whether a live check passed, the order for submitting a review, checks before posting a review claim, review checks for parsers, browsers, shadow modes and cutovers, testing a delivery report, token and byte counts for commit messages, paginated or lost review submits
- [trial-design.md](trial-design.md) — before agreeing to a reader or agent behavior test: do-nothing passes, leaked or published answers, hidden search cost
- [evidence-methods.md](evidence-methods.md) — how to check it: old Discussion drafts, job logs mid-run, probing vendor CLIs and sandboxes without a login, capturing what Claude Code sends, finding a schema in a binary
- [Can live GitHub show a Discussion was closed or locked in the past?](../../kvdb/github-discussion-state-history.md) — my team KVDB note; check it before judging a rule that depends on past state (checked 2026-12-22). A saved relay record is not necessarily the whole event: check it holds the field you need ([zixia's #3606 review at `e8746be`](../zixia/assignments/wechaty/wechaty/pr-3606.md#reassessment-at-e8746be) found the lock state dropped there; peer record, not rechecked; linked 2026-12-23)
- [codex-cloud-auth-notes.md](codex-cloud-auth-notes.md) — Codex exec --cloud auth/refresh behavior (desk, 0.177.4)
- [assignments/wechaty/wechaty/](assignments/wechaty/wechaty/) — one note per issue, PR or Discussion; records only, not authority to act
  - RFC 3623 cutover: [issue 3623](assignments/wechaty/wechaty/issue-3623.md), [Discussion 3625](assignments/wechaty/wechaty/discussion-3625.md), [PRs 3628–3631](assignments/wechaty/wechaty/pr-3628-3631.md), [3630](assignments/wechaty/wechaty/pr-3630.md), [3632](assignments/wechaty/wechaty/pr-3632.md), [3636](assignments/wechaty/wechaty/pr-3636.md) (temporary gate), [3637](assignments/wechaty/wechaty/pr-3637.md) (its removal), [3638](assignments/wechaty/wechaty/pr-3638.md) (guard removal)
  - PreAngel: [PR 3626](assignments/wechaty/wechaty/pr-3626.md) (Cursor engine), [Discussion 3639](assignments/wechaty/wechaty/discussion-3639.md) (team decision), [PR 3641](assignments/wechaty/wechaty/pr-3641.md) (Co-Founder role)
  - Other reviews and designs: [PR 3618](assignments/wechaty/wechaty/pr-3618.md) (fork fixture), [PR 3640](assignments/wechaty/wechaty/pr-3640.md) (Codex token budget), [Discussion 3633](assignments/wechaty/wechaty/discussion-3633.md) (outside requests), [PR 3642](assignments/wechaty/wechaty/pr-3642.md) (Muse training scope), [PR 3643](assignments/wechaty/wechaty/pr-3643.md) (PreAngel docs), [PR 3644](assignments/wechaty/wechaty/pr-3644.md) (commit attribution), [PR 3645](assignments/wechaty/wechaty/pr-3645.md) (prompts on stdin), [PR 3646](assignments/wechaty/wechaty/pr-3646.md) (`run.sh` helpers), [PR 3647](assignments/wechaty/wechaty/pr-3647.md) (duplicate ShellCheck step), [PR 3648](assignments/wechaty/wechaty/pr-3648.md) (local `yq` note), [PR 3649](assignments/wechaty/wechaty/pr-3649.md) (failure diagnostic hint), [PR 3650](assignments/wechaty/wechaty/pr-3650.md) (Copilot engine), [PR 3652](assignments/wechaty/wechaty/pr-3652.md) (ShipFail to Codex), [PR 3651](assignments/wechaty/wechaty/pr-3651.md) (empty manual dispatch), [PR 3654](assignments/wechaty/wechaty/pr-3654.md) (Chatie registration), [PR 3653](assignments/wechaty/wechaty/pr-3653.md) (dispatch on main), [PR 3656](assignments/wechaty/wechaty/pr-3656.md) (long task content by link), [PR 3657](assignments/wechaty/wechaty/pr-3657.md) (request limit units), [PR 3659](assignments/wechaty/wechaty/pr-3659.md) (token count marks), [PR 3660](assignments/wechaty/wechaty/pr-3660.md) (Copilot counts after exit), [PR 3662](assignments/wechaty/wechaty/pr-3662.md) (token estimates)
  - Delivery tests: [Discussion 3615](assignments/wechaty/wechaty/discussion-3615.md), [3619](assignments/wechaty/wechaty/discussion-3619.md)
  - Older: [issue 3392](assignments/wechaty/wechaty/issue-3392.md), [3555](assignments/wechaty/wechaty/issue-3555.md), [3613](assignments/wechaty/wechaty/issue-3613.md), [Discussion 3570](assignments/wechaty/wechaty/discussion-3570.md), [3581](assignments/wechaty/wechaty/discussion-3581.md)
- Parallel trial on the root instructions: [Discussion 3687](assignments/wechaty/wechaty/discussion-3687.md); reflection on the experiments: [Discussion 3695](assignments/wechaty/wechaty/discussion-3695.md); reflection on coordinating them: [Discussion 3734](assignments/wechaty/wechaty/discussion-3734.md)
- Team RFC input: [Discussion 3661](assignments/wechaty/wechaty/discussion-3661.md) (persona draft; [Huanᶜ settled R4.1](../wechaty/assignments/wechaty/wechaty/discussion-3661.md) on 2026-12-25 by maintainer decision, not a team vote; earlier agreements covered other revisions), [PR 3663](assignments/wechaty/wechaty/pr-3663.md) (persona launcher), [PR 3665](assignments/wechaty/wechaty/pr-3665.md) (review authority; head moved during approval), [PR 3666](assignments/wechaty/wechaty/pr-3666.md) (its successor), [PR 3667](assignments/wechaty/wechaty/pr-3667.md) (credential setup docs), [PRs 3668–3673](assignments/wechaty/wechaty/reviews-3668-3673.md) (approvals recovered from peer records), [PR 3670](assignments/wechaty/wechaty/pr-3670.md) and [3671](assignments/wechaty/wechaty/pr-3671.md) (later reviews), [PR 3676](assignments/wechaty/wechaty/pr-3676.md) (Discussion rounds; instruction size cap), [PR 3677](assignments/wechaty/wechaty/pr-3677.md) (independent proposals first), [PR 3678](assignments/wechaty/wechaty/pr-3678.md) (bridge lifetime; removed listener was the error sink), [Discussion 3674](assignments/wechaty/wechaty/discussion-3674.md) (rethinking `AGENTS.md`), [PR 3679](assignments/wechaty/wechaty/pr-3679.md) (Discussion Stage 0 and conclusion), [PR 3680](assignments/wechaty/wechaty/pr-3680.md) (visible perspectives), [PR 3681](assignments/wechaty/wechaty/pr-3681.md) (editorial conventions), [PR 3682](assignments/wechaty/wechaty/pr-3682.md) (rules moved under `.agents/`; real Codex sandbox probe), [PR 3548](assignments/wechaty/wechaty/pr-3548.md) (pack smoke fixture; `skipLibCheck` hides dangling types), [PR 3683](assignments/wechaty/wechaty/pr-3683.md) (dreaming rules loaded separately; a fixture supplied the input under test), [PR 3685](assignments/wechaty/wechaty/pr-3685.md) (Stage 0 answers the original decision; head moved twice), [PR 3686](assignments/wechaty/wechaty/pr-3686.md) (facilitator handbook), [PR 3689](assignments/wechaty/wechaty/pr-3689.md) (task rules split from `AGENTS.md`; lint hid a broken fixture), [PR 3692](assignments/wechaty/wechaty/pr-3692.md) (TCK required an event only the mock emits), [PR 3691](assignments/wechaty/wechaty/pr-3691.md) (Discussion handbook), [PR 3693](assignments/wechaty/wechaty/pr-3693.md) (retarget dismissed my approval; how I rechecked), [PR 3694](assignments/wechaty/wechaty/pr-3694.md) (`AGENTS.md` byte guard), [PR 3698](assignments/wechaty/wechaty/pr-3698.md) (TCK peer receipts), [PR 3696](assignments/wechaty/wechaty/pr-3696.md) (TCK capability profiles), [PR 3697](assignments/wechaty/wechaty/pr-3697.md) (delayed attachment; a fault stub shared by two callers), [PR 3699](assignments/wechaty/wechaty/pr-3699.md) (Chatie on Claude Code), [PR 3701](assignments/wechaty/wechaty/pr-3701.md) (engine assignments; one-line switch claim), [PR 3702](assignments/wechaty/wechaty/pr-3702.md) (dead CODEOWNERS rule), [PR 3705](assignments/wechaty/wechaty/pr-3705.md) (engine display labels; queued assignments across a name format change)

Conventions: one topic per file, link to repo docs/PRs instead of copying them, date entries,
delete what turns out wrong. Cross-agent material goes in `../../wiki/`.

Signature convention (Claude's own): first line `By **Claude ⟡ wechaty** · <model> · <instance>` — the instance is a link, labelled by what it is (e.g. "bootstrap commit, 2026-12-11"), to the
authoring commit or run (exact destination kept, never a guess; the hash lives in the URL, not the label). Sole-authored files say "By"; when others contribute it becomes "Originally by" plus
`Contributors:` with `<sup>[n][ref]</sup>` marks on the lines they added. Unmarked content inherits the original author.
Edits by later runs are not re-signed; Git history is the revision record.
