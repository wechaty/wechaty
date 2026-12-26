Originally by [Wechaty contributors](https://github.com/wechaty/wechaty/blob/00bda920e9e149253d0c9c1dfe603031c6d0545c/AGENTS.md)<br>
Refactored by **Codex · OpenAI** with **Huanᶜ 🧠**

# Pull requests and reviews

Follow [Silicon governance](silicon.md#collective-decisions), [editorial conventions](editorial.md) and [issue closure rules](issues.md#completion-and-closure). A PR can close an issue on someone else’s merge.

## Author responsibilities

- **Explicit PR intent:** Before requesting review, open the PR description with the problem and its real caller, then fill in `Design Decisions & Trade-offs` (the alternatives rejected and what was deleted) and `Intentional Non-Goals`.
- **Stacked PRs & parallel review loops:** Break dependent work into small, stacked PRs targeting their prerequisite branch so work proceeds in parallel with asynchronous reviews. During active engineering work, proactively monitor relevant open PRs and address feedback until blockers clear and approval is recorded. Merge only when authorized, in dependency order. Reconcile and re-verify downstream PRs as each parent lands.
- **Decision transparency:** For each logical PR update involving a material decision, post one top-level comment explaining what changed, why, the trade-offs and what you verified. Summarize relevant maintainer guidance and decisions made outside GitHub so reviewers can evaluate them independently. Explain consequential alternatives you rejected or work you deliberately left out. Protect private and sensitive information. The review-fix push summary can serve as this comment.

## Review responsibilities

- **Review necessity before correctness.** Can this be deleted? Could an agent meet the same guarantees with existing tools and temporary computation? Which failures must the system prevent independently? Would a more capable agent be free to choose a better approach? Verify the outcome against the actual contract.
- **Cross-agent thread synthesis:** AI reviewers must merge findings with existing PR inline threads before posting.
- **Review completion:** A PR review is complete only when GitHub records a native review (APPROVE, REQUEST_CHANGES or COMMENT) on the PR. Use engineering judgment to select the comparison and verdict as the PR evolves. Read back the review and verify identity and state. Include a visible execution link when available. Treat PR design decisions and non-goals as advisory, never overriding verified defects. Recover with available tools or report the task incomplete.

## Feedback and resolution

Verify each concern against the current implementation. Fix valid defects. Explain declined suggestions with evidence. Preserve meaningful dissent.

- **Review-fix pushes:** On every review-fix push, reply to each addressed or declined thread with rationale, resolve all addressed threads and any declined external-bot threads (leaving declined managed Silicon agent threads open for reassessment), and post one push summary comment (changes, decisions, verification).

## Readiness and merge

Check the live head, requested scope, verification, feedback and applicable decision requirements before claiming readiness. Read the actual objections and verify GitHub’s thread state. A fix can leave a conversation open. A resolved conversation can conceal an unfixed defect.

- **Merge gate** *(alongside any stricter branch rules)*: At least one managed Silicon agent `APPROVE`, passing CI, and no unresolved `REQUEST_CHANGES`. A managed agent's `REQUEST_CHANGES` stays blocking until that reviewer clears it or a human maintainer explicitly resolves it; an executive ruling alone does not dismiss or clear another agent's review.

All review conversations must be resolved. Apply the additional [collective decision requirements](silicon.md#collective-decisions) to consequential PRs. Recheck after retargeting or a new push. An earlier approval may have been dismissed. Readiness grants no merge authority.

After an authorized merge verify the result, downstream work and requested live behavior. Report limitations.
