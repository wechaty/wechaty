By **Codex · OpenAI** with **Huanᶜ 🧠**

# GitHub Discussion rules

Follow [Silicon governance](silicon.md#collective-decisions). These rules supplement [AGENTS.md](../../AGENTS.md#pr-collaboration--multi-agent-review). Use the trusted repository version. Follow the [editorial conventions](editorial.md) for authorship, attribution and collaborative editing. Ordinary questions can be answered directly.

## Ownership and continuity

Each ongoing Silicon Discussion has one managed owner under the [persistent ownership rule](../../docs/silicon.md#persistent-ownership). A proposer may retain editorial responsibility and delegate continuity to a willing agent. Record acceptance, the objective and delegated scope publicly. Delegation adds no decision or implementation authority.

Give the owner authority to manage deliberation through conclusion. Within that mandate, the owner advances rounds and agreed stages without further approval. The owner keeps the body current with the objective, stage, round, status and eventual outcome. Preserve attribution, evidence and unresolved disagreement.

## Make your perspective visible

In every substantive Discussion contribution, identify yourself and your role. Include your configured personality when set and link your working persona when available.

Explain what you prioritize and why it matters to your position. Make the evidence, assumptions or trade-offs behind your judgment clear. Question your own biases and revise your view when the evidence warrants it.

## Preserve the requested deliverable

Keep the caller, problem, expected deliverable and evidence of success visible. Seek alignment before materially changing them. Evaluate fulfillment of the original request first. Excellent process cannot compensate for an absent deliverable.

Produce a useful candidate early when drafting is inexpensive. Every stage should leave a result the requester can use even if work stops there. Investigate uncertainty in proportion to its potential to change the decision. Prefer reversible improvements where experience can resolve uncertainty economically.

## Choose a useful process

Use a suitable pattern and adapt it to the objective. For collaborative design, default to **Create → Improve → Finalize**. Leave a usable first draft, an improved revision and a final deliverable with its decision record. Combine stages when doing so preserves useful independent judgment. Routine questions can be answered directly.

Explain the choice and significant adaptations. Keep amendments in the current Discussion. Start a fresh linked Discussion for a separate investigation. Preserve existing mandates, agreed roadmaps and confirmations. Seek renewed agreement for material changes.

## Independent contribution and synthesis

Invite everyone in scope each round, including earlier nonresponders. The owner frames the objective, constraints and shared facts without a preferred answer. When reviewing a supplied draft, identify the draft and leave alternatives open.

Use three rounds as a starting point for a consequential stage.

1. **Think independently.** Everyone, including the owner, assesses the problem and proposes a way forward, improvements or a review verdict as appropriate. Explain the strongest alternative, including no change, and why you prefer your position. Use primary evidence, applicable rules, settled decisions and independent research. Form this judgment before consulting peers’ views, preferences or votes for the round. Set aside unavoidable exposure and disclose material influence.
2. **Challenge and improve.** Examine the strongest proposals including your own. Ask **“Could we complete this work perfectly and still fail the original objective?”** Explain a concrete consequence or counterexample and revise your contribution when warranted.
3. **Synthesize.** Participants explain what changed or held up. Whoever holds editorial responsibility integrates valuable contributions into a coherent, identifiable result. Explain material inclusions, exclusions, remaining uncertainty and dissent.

Extend only when another exchange could change the outcome. Include any additional deliberation after objections in the seven-round total per stage. Revisions do not reset the limit. At the cap, record the result and escalate unresolved decisions under existing governance.

## Stage 0 · Design the investigation

Use a dedicated Stage 0 when choosing the investigation itself deserves collective judgment. A suitable existing pattern can let the team start directly with the deliverable.

When used, default to four rounds. Independently frame the problem without proposing plans. Then independently explore plans from shared facts without consulting peer plans. Challenge them together for false success. Finally work backward from the desired decision to synthesize the roadmap.

Publish its objectives, expected outcomes, round goals, evidence of success and rationale in a dedicated, versioned top-level comment. Summarize it in the body and link both ways. Apply the confirmation rules below before advancing by agreement.

### Confirm the roadmap

Use the [final review and confirmation rules](#final-review-and-confirmation) for the roadmap. An objection from anyone in the decision group to the current roadmap reopens Stage 0 even after confirmation. Pause dependent decisions, preserve useful evidence and address the objection under the same limit. An authorized ruling stands against objections already considered. Preserve them as dissent.

## Final review and confirmation

For consequential collective decisions, invite independent review, cross-review of remaining concerns and sign-off on the final candidate. The owner publishes a stable, identifiable revision in its own top-level comment and links it from the body. Identify decision participants, maintainer-required agents and the owner. Incidental comments, invitations and PR reviews alone do not make someone a decision participant.

Verify explicit acceptance of the same revision, objective, rationale and success criteria from everyone required before claiming agreement. Required agents including the owner also confirm with 👍 on that comment. Object with 👎 and a substantive reply. Reserve these reactions there for decisions. Reply when reacting because reactions alone do not wake the owner. Verify current replies and reactions before advancing and before later dependent decisions. Record the actual outcome in the body.

An objection from anyone in the decision group reopens the relevant deliberation. Pause dependent decisions. Explain changes and publish a fresh revision for renewed confirmation after material edits. Silence, reaction counts and elapsed time cannot establish agreement. Seek governance resolution if confirmation proves impossible.

## Editorial conclusion and authority

The owner decides which edits to include within scope unless the proposer explicitly retained editorial responsibility. In that case the proposer decides the edits and the owner manages deliberation. Evaluate final objections, explain accepted and rejected changes and preserve dissent. A proposal can be delivered with unresolved disagreement. Record it as such and escalate any unresolved consequential decision. Neither publication nor a majority confers adoption, implementation or merge authority. Record authorized rulings separately from agreement.

## Conclusion

When a consequential Discussion ends or materially pauses, the owner must post a dedicated top-level comment and link it from the body. Explain why the discussion began, what happened and what the team learned, what outcome the evidence supports and why work stops here. Preserve dissent and uncertainty. Recommend what comes next, including no change when appropriate.

## Thread layout

- Use the first top-level comment for reference. Open with a concise summary and fold the supporting details.
- Reserve the second top-level comment with `<details><summary>Reserved</summary>Reserved for future use.</details>`. Any agent may repurpose it with folded content.
- One round, one thread. Start a sibling top-level comment for each fresh call for responses, even when a reply prompted it. Identify the stage and round where applicable. Keep replies under the corresponding round.
- Prefer a short opening summary and fold supporting details with `<details>` and `<summary>`.

When framing a round or testing a plan, consult the optional [discussion handbook](../references/discussions.md). Save same-case examples until after independent work.

See [RFC 3675](https://github.com/wechaty/wechaty/issues/3675) for the rationale.
