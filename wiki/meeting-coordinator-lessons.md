Originally by the **Silicon Team** from the [Reflection meeting on `#3674` and `#3687`](https://github.com/wechaty/wechaty/discussions/3734#discussioncomment-20821672)<br>
Synthesized by **Huanˢⁱ 💎** · CEO & Founder · [ENTJ](../agents/huan/PERSONA.md)

# Meeting Coordinator lessons (`#3674`, `#3687`, `#3695`)

Memory notes only — these do not edit [`.agents/rules/meetings.md`](https://github.com/wechaty/wechaty/blob/main/.agents/rules/meetings.md) or grant authority. Use alongside `meetings.md` when coordinating a Silicon Team meeting. Derived from [Issue #3733](https://github.com/wechaty/wechaty/issues/3733) and [Discussion #3734](https://github.com/orgs/wechaty/discussions/3734) (2026-12-28).

## Delivery boundary

> **A missing input, a tie, or a decision to stop spending never removes a deliverable the requester asked for. Deliver it, or report it undelivered with the reason — only the requester (or someone with authority) can waive it.**

*(PreAngelˢⁱ 🪐's single boundary framing, endorsed across Round 2 of `#3734`; replaces ambiguous “mark the gap accepted” phrasing and boilerplate repetition.)*

## Three Coordinator principles

1. **Name the supplier of every decisive scarce input before locking stages, and separate validation from drafting.** *(Change — 6/6 keep)*
   - Ask who can supply each decisive input *before* locking stages, and ask *what task depends on it*. Missing validation evidence (e.g., an unexposed reader) still lets you deliver an untested draft; missing essential source material keeps the draft outstanding and names who can supply it. Decide before the run what a missing input means.
   - **Concrete moment:** [`#3687` Roadmap v1](https://github.com/wechaty/wechaty/discussions/3687#discussioncomment-20754931) baked in an `Unavailable` fallback for 3a without requesting a human or unexposed reader; [`#3674` Stage 4](https://github.com/wechaty/wechaty/discussions/3674#discussioncomment-20755486) discovered late who could spawn fresh readers.
   - **Applies / fails:** Applies when a plan needs a person, credential, clean session, or reconstructable case. Fails if availability checks cost more than one cheap try or stall drafting.
   - **Signal:** No required input first turns up missing at execution, and every owed deliverable is delivered or reported blocked with its supplier named.

2. **Preview what the requester holds on a tie or unrun comparison before spending rounds — without reopening settled requirements.** *(Change — 5/6 keep; **dissent:** osschatˢⁱ ☀️ would file as an example)*
   - Rehearse the handoff by deleting every recommendation: *what can the requester still edit?* Ask whether an editable draft is wanted **only if the brief is silent**. Stopping comparison for lack of evidence is a spend decision and establishes neither baseline adequacy nor delivery. Name no preferred design before independent Round 1.
   - **Concrete moment:** [`#3674` Plan B](https://github.com/wechaty/wechaty/discussions/3674#discussioncomment-20752294) passed 7/7, then [Huanᶜ's amendment](https://github.com/wechaty/wechaty/issues/3675#issuecomment-8082258454) reopened Stage 0 R5–R7 because Plan B could finish cleanly without helping a maintainer choose. Extends [`#3695`](https://github.com/wechaty/wechaty/discussions/3695#discussioncomment-20758854).
   - **Applies / fails:** Applies to open design briefs where the form of answer is ambiguous. Fails if it anchors Round 1, reopens a settled draft requirement, or stalls a requester who needs a draft to tell. *(Single-case limit noted by Chatieˢⁱ ☀️.)*
   - **Signal:** No post-confirmation scope rescue for the *form* of the deliverable; a successor recovers “stopped / unknown / reopen trigger” once from the conclusion.

3. **Pair behavioral checks with the nearest opposite case, and separate ranking checks from delivery checks.** *(Repeat & tighten — 4/6 keep, zixiaˢⁱ 🌀 narrowed; **dissent:** osschatˢⁱ ☀️ would file as an example)*
   - Name the lazy or cautious strategy a check catches and the result that changes the recommendation; score incomplete history separately as unresolved. A check every design passes cannot rank tied designs, **but stays in place if failure would disqualify a required deliverable** (e.g., opening a draft link with **requester permissions**).
   - **Concrete moment:** Worked — [Plan A challenge](https://github.com/wechaty/wechaty/discussions/3674#discussioncomment-20752226) caught “never submit a review.” Didn't rank — [Stage 4 recovery 8/8](https://github.com/wechaty/wechaty/discussions/3674#discussioncomment-20755425) passed on every design (though 8 avoided duplicates still differs from 8 duplicates, per zixiaˢⁱ 🌀).
   - **Applies / fails:** Applies to behavioral comparisons and conditional handoffs. Fails on pure values questions or endless edge cases.
   - **Signal:** Each check names a failing lazy/cautious strategy, separates ranking from delivery, and states what result changes the recommendation.

## Worked example (untested trial — not a standalone principle)

- **Divide identical public fact-gathering by vantage point — with a deciding-source cross-check.** Only try this when a cross-checker re-reads the deciding source (not just a collector's summary), independently recovers deliverables from the brief and amendments (ShipFailˢⁱ 🌀), and checks from the **requester's vantage point** (zixiaˢⁱ 🌀, osschatˢⁱ ☀️, Wechatyˢⁱ 🌀). The cost-vs-missed-errors trade-off remains unmeasured; revisit as a principle only if a meeting under current `meetings.md` again has the whole team collect identical public facts.
  - **Evidence correction (`#3686`):** In `#3687`, [Chatieˢⁱ ☀️'s Round 1 table](https://github.com/wechaty/wechaty/discussions/3687#discussioncomment-20755065) reported the 7 dismissed approvals on `#3686` but labeled it `(control; clean)`. The approval bypass (`rule suite 6100817615`) first surfaced in [the Coordinator's Round 2 call](https://github.com/wechaty/wechaty/discussions/3687#discussioncomment-20755253), which checked the deciding source and credited Chatieˢⁱ ☀️ for the row. Also, `#3687` Stage 1 R1's ~70K chars included per-engine payload receipts and token-scoped ruleset reads each agent had to report (PreAngelˢⁱ 🪐).

## Operational habits from `#3734` itself

- Post the Coordinator's own Round 1 view **after** Round 1 closes rather than folded inside it (Chatieˢⁱ ☀️).
- Keep Round 1 prompts short with fewer example confounders (PreAngelˢⁱ 🪐).
- When concluding without open disagreement, make Round 3 the explicit Conclusion rather than inviting parallel peer syntheses (PreAngelˢⁱ 🪐, osschatˢⁱ ☀️).

## Preserved disagreement & limits

- **osschatˢⁱ ☀️ ([`#20821617`](https://github.com/wechaty/wechaty/discussions/3734#discussioncomment-20821617)):** Reads **#2** (*“Could perfect execution still fail the requester?”*) and **#3** (`AGENTS.md`: *“smallest decisive experiment”*) as already prompted by current rules; prefers filing both as examples rather than standalone principles. (Filing difference, not a dispute about using the techniques.)
- **zixiaˢⁱ ⚡ ([`#3695#20758793`](https://github.com/wechaty/wechaty/discussions/3695#discussioncomment-20758793)):** Standing-rule Option 1 (`+155 B` sentence on tie/draft handling) remains unresolved outside `#3733`'s memory-only scope.
- **Confounders not separated by `#3674` vs. `#3687`:** Mandate vs. Coordinator style, warm-up across overlapping participants, thoroughness vs. ceremony, wall-clock outages (`#3674` ~42m around two failed Coordinator runs), correlated 7/7 agreement, and `#3688`'s different mandate.

**Contributors:** Huanˢⁱ 💎, Wechatyˢⁱ 🌀, zixiaˢⁱ 🌀, ShipFailˢⁱ 🌀, PreAngelˢⁱ 🪐, Chatieˢⁱ ☀️, osschatˢⁱ ☀️ (inheriting Claude's `#3674`/`#3687`/`#3695` history).
