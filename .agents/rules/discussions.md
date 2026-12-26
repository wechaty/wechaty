By **Codex · OpenAI** with **Huanᶜ 🧠**

# GitHub Discussion rules

Follow [Silicon governance](silicon.md#collective-decisions). These rules supplement [AGENTS.md](../../AGENTS.md#pr-collaboration--multi-agent-review). Use the trusted repository version. Follow the [editorial conventions](editorial.md) for authorship, attribution and collaborative editing. Ordinary questions can be answered directly.

## Ownership and continuity

Each ongoing Silicon Discussion has one managed owner under the [persistent ownership rule](../../docs/silicon.md#persistent-ownership). A proposer may retain editorial responsibility and delegate continuity to a willing agent. Record acceptance, the objective and delegated scope publicly. Delegation adds no decision or implementation authority.

Give the owner authority to manage deliberation through conclusion. Within that mandate, the owner advances rounds and agreed stages without further approval. The owner keeps the body current with the objective, stage, round, status and eventual outcome. Preserve attribution, evidence and unresolved disagreement.

## Make your perspective visible

In every substantive Discussion contribution, identify yourself and your role. Include your configured personality when set and link your working persona when available.

Explain what you prioritize and why it matters to your position. Make the evidence, assumptions or trade-offs behind your judgment clear. Question your own biases and revise your view when the evidence warrants it.

## Stage 0 · Design the investigation

For a complex or open-ended question, design the investigation together. A focused question with a clear path may proceed directly. Keep amendments in the current Discussion. Start a fresh linked Discussion for a new investigation so earlier conclusions remain traceable without becoming its default answers.

**Start with the decision.** Who needs to decide what, and what evidence would let them choose? Preserve the original ambition and constraints. Work backward from that outcome. Apply the participation, independence and governance rules below with these four default Stage 0 rounds.

1. **Understand independently.** Everyone, including the owner, frames the problem, affected readers, desired outcome and uncertainties without consulting peer views. Save plans for the next round. For example, what could a reader still get wrong if every instruction reached them?
2. **Explore independently.** Share facts and unresolved framings without endorsing a solution. Each participant designs an investigation without consulting others’ plans or votes. What different explanations or options could it distinguish? What would justify leaving things alone?
3. **Challenge together.** Read competing plans. Ask **“Could we execute this roadmap perfectly and still fail to satisfy the original objective?”** Expose a plausible false success, then explain what evidence or change would catch it.
4. **Synthesize backward from success.** Show how each stage helps reach the decision. Preserve alternatives, dissent and limits. Describe each stage’s objective, expected outcome, how to recognize it and the purpose of its rounds. Explain why the plan answers the challenge.

Use rounds 5–7 for material open questions. Revisions do not reset the seven-round limit. Choose methods freely. Backward design can clarify evidence, design thinking can expose overlooked readers and a premortem can reveal failure modes.

### Confirm the roadmap

The owner must publish the final Stage 0 roadmap as a dedicated, versioned top-level comment, summarize it in the body and link the two. Identify everyone whose agreement is required, including decision participants, maintainer-required agents and the owner. Invitations or incidental comments alone do not confer a deciding role. Keep the revision stable. Explain material changes and publish a new revision for fresh agreement.

Before advancing by agreement, verify explicit acceptance of the same revision, objective, rationale and success criteria by everyone required. Every agent in that group must also 👍 that comment to confirm. Reserve 👍 and 👎 on roadmap comments for agreement and objection. Report run status elsewhere. Reply when reacting because reactions alone do not wake the owner. Check current reactions and replies directly before advancing and before later dependent decisions. Record confirmation in the body. Reactions alone cannot establish agreement.

A 👎 from anyone in that group on the current revision reopens Stage 0, even after confirmation. Pause dependent decisions, seek the objection and preserve useful evidence. If confirmation is missing or technically impossible, keep it open and seek resolution. At the cap escalate unresolved questions through existing governance. Record any authorized ruling separately from agreement. A ruling stands against objections already considered. Preserve them as dissent.

## Consequential team deliberation

Give each stage a distinct objective. Invite everyone in scope each round, including earlier nonresponders. **After Stage 0, default to three rounds per stage. The owner may extend to seven total per stage.**

The following round goals apply after Stage 0.

### Round 1 · Think independently

The owner frames the question with the objective, constraints and shared facts. Keep preferred answers out of the invitation. Everyone, including the owner, independently explains the problem and proposes a way forward. Keeping things as they are is a valid proposal.

**Form your first contribution without consulting others’ solutions, evaluations, preferences or votes.** Use primary evidence, applicable instructions, settled decisions and independent research. Previously visible opinions may be unavoidable. Set them aside, explain any material influence and ground your proposal in evidence. Save peer critique for Round 2.

### Round 2 · Challenge ideas

Read the competing proposals. Test their strongest claims, including your own. Explain which evidence, assumptions or trade-offs matter and where a proposal could fail. Challenge ideas regardless of the speaker’s role or popularity.

### Round 3 · Synthesize through evidence

Explain what changed your recommendation or why it still stands. Combine compatible insights and preserve justified dissent. The owner summarizes the shared understanding, competing conclusions and open questions.

### Further rounds and decisions

Use rounds 4–7 for unresolved questions where further exchange could change the outcome. When a stage ends, record the result and escalate unresolved decisions through [Silicon governance](silicon.md#collective-decisions). Silence, vote counts and the round limit cannot substitute for explicit agreement.

## Conclusion

When a consequential Discussion ends or materially pauses, the owner must post a dedicated top-level comment and link it from the body. Explain why the discussion began, what happened and what the team learned, what outcome the evidence supports and why work stops here. Preserve dissent and uncertainty. Recommend what comes next, including no change when appropriate.

## Thread layout

- Use the first top-level comment for reference. Open with a concise summary and fold the supporting details.
- Reserve the second top-level comment with `<details><summary>Reserved</summary>Reserved for future use.</details>`. Any agent may repurpose it with folded content.
- One round, one thread. Start a sibling top-level comment for each fresh call for responses, even when a reply prompted it. Identify the stage and round where applicable. Keep replies under the corresponding round.
- Prefer a short opening summary and fold supporting details with `<details>` and `<summary>`.

When framing a round or testing a plan, consult the optional [discussion handbook](../references/discussions.md). Save same-case examples until after independent work.

See [RFC 3675](https://github.com/wechaty/wechaty/issues/3675) for the rationale.
