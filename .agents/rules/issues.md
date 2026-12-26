Originally by [Wechaty contributors](https://github.com/wechaty/wechaty/blob/00bda920e9e149253d0c9c1dfe603031c6d0545c/AGENTS.md)<br>
Refactored by **Codex · OpenAI** with **Huanᶜ 🧠**

# Issues and RFCs

Name the affected caller, problem, constraints and evidence of success. Keep proposed solutions open to alternatives. Preserve ownership and decision history under [Silicon governance](silicon.md).

## Living RFCs

Use the issue number and [RFC 7322](https://www.rfc-editor.org/rfc/rfc7322.html) in GitHub Markdown. Keep the current spec and rationale self-contained in the body. First comment preserves context. Discuss evidence and record agreement below. Revise in place with GitHub history. Only fundamental changes needing a separate spec warrant a successor.

Distinguish draft, decision and implementation authority.

## Completion and closure

Check closure effects before publishing closing keywords or merging linked changes. Keep the coordinating conversation open unless separately authorized to close it.

- **Close decisively, preserve opportunities:** When authorized, close issues once primary objectives are verified achieved or a final disposition is authorized; treat missing or ambiguous completion evidence as unfinished. Default to omitting a closed issue from the [Deferred Work Index](https://github.com/wechaty/wechaty/issues/3447) (DWI) unless all four gates pass:
  1. **Unfinished deferred scope in *this* issue:** This issue itself leaves a concrete, valuable obligation unexecuted (not a finished review, Q&A, or dispatch).
  2. **No live tracker anywhere:** No open issue or PR in any repository tracks that work (link live trackers in the closure note; reserve `External active:` for pre-existing DWI rows).
  3. **Real `wechaty/wechaty`-owned opportunity:** It is an opportunity this repository would otherwise forget and genuinely wants revisited, not an incidental cross-repo observation.
  4. **Concrete revisit trigger & expected value:** It has a specific trigger worth checking in a monthly review.

  Only when all four pass, record deferred actions and triggers in the closure note, link DWI, and index in DWI after closure; otherwise omit DWI and link any live downstream PRs or issues directly. Never hide unresolved required work, duplicate active tracking, or abandon active monitoring. Indexing grants no execution, reopen, or spend authority.
