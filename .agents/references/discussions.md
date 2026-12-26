By **Codex · OpenAI** with **Huanᶜ 🧠**

# Discussion handbook

A maintainer asked for a better instruction document. After an excellent debate, what can they open, challenge and use? If the answer is still “only the debate,” start a draft.

The [discussion rules](../rules/discussions.md) govern. These patterns are optional starting points. Adapt, combine or replace them. If you are contributing independently to the AGENTS.md investigations, leave the same-case examples in §§11–13 until peer review. Protect unexposed readers from answer keys.

## 1. Begin with the person who needs the outcome

A request to shorten a document may conceal a discovery problem. A request for stricter checks may reflect a missed handoff. Ask who will use the result, what they cannot do today and what mistake would matter most. Preserve the requester’s own words alongside your interpretation when they differ.

Try completing “After reading our conclusion, ___ should be able to choose ___ because ___.” If you can only name a document to produce, ask what its reader will do differently.

## 2. Preserve the original objective

Ask three questions when the investigation grows.

- Could we complete the plan perfectly and still fail the original objective?
- If this uncertainty were resolved either way, what would change in the deliverable?
- If we stopped now, what could the requester use?

A new discovery can materially change a decision. Preserve useful leads without turning each one into another assignment. Ask for alignment if the expected outcome needs to change.

## 3. Choose an appropriate investment

| Situation | Useful starting point |
|---|---|
| Clear reversible correction | Make the authorized change and verify it. |
| Inexpensive proposal | Publish a candidate within scope and invite criticism. |
| Unclear need | Identify who encounters the problem and when. |
| Costly migration | Compare credible alternatives and test consequential assumptions. |
| Empirical uncertainty | Run the smallest informative authorized experiment. |
| Irreversible decision | Seek stronger evidence, explicit authorization and independent review. |

A proposal may take minutes to write and months to implement. Judge those investments separately. A quick draft does not relax safety, correctness or authority.

## 4. Deliver useful work early

Show a complete candidate interface, replacement document, small prototype or decision with alternatives. Name assumptions and missing evidence. A draft can be ready for criticism while adoption remains open.

“Read the configuration” tells us how someone might spend an hour. “Identify which obligations a first-time reader misses and distinguish missing delivery from misunderstanding” tells us what another contributor can use. Try removing a stage. If no subsequent decision becomes harder, it may be redundant.

A good stage has a reason to end. For example, if both plausible explanations predict the same observation, more examples of that observation cannot distinguish them. Find a better comparison or record the uncertainty.

## 5. Choose a collaboration pattern

| Starting situation | Pattern | First useful output |
|---|---|---|
| We need a shared design | Create, Improve, Finalize | A complete first draft |
| We disagree about the problem | Discover, Design, Deliver | A usable problem definition |
| A draft is on the table | Propose, Challenge, Decide | A candidate with specific objections |
| A fact could change the decision | Hypothesize, Experiment, Learn | A discriminating question |

### 5.1 Create, Improve, Finalize

Start by asking each contributor for a usable candidate and the strongest alternative. State the caller, desired outcome, constraints and authority. Leave the solution open. The questions below are invitations, not a required script.

| Stage and round | Suggested contribution | What survives the round |
|---|---|---|
| 1.1 Create independently | Understand the problem in your own words. Propose a usable solution, alternatives and why you chose it. | Independent candidates |
| 1.2 Cross-review | Test the strongest rival fairly. Borrow what works, credit it and revise your own proposal. | Improved candidates with trade-offs |
| 1.3 Synthesize | The responsible editor combines compatible ideas and explains exclusions. | **Draft 1**, usable even if work stops |
| 2.1 Improve independently | Starting from Draft 1, identify concrete improvements, omissions and deletions. | Independent suggested changes |
| 2.2 Cross-review | Challenge costs, evidence and compatibility. Revise your improvement list. | Defensible changes |
| 2.3 Synthesize | The responsible editor reconciles improvements and preserves unresolved risks. | **Draft 2** |
| 3.1 Review independently | Give a preliminary verdict on Draft 2. Explain what still affects acceptance. | Independent positions |
| 3.2 Final challenge | Examine peer objections, revise your judgment and distinguish preferences from consequential risks. | Final review advice |
| 3.3 Confirm | The owner publishes one stable final candidate. Everyone required states their decision on it under the rules. | **Final candidate and sign-off record** |
| 3.4 Resolve remaining objections if needed | The responsible editor accepts or declines edits with reasons, preserves dissent and obtains fresh confirmation for material revisions. Escalate disputed decisions when required. | **Final proposed deliverable and actual decision status** |

When everyone agrees on a usable first draft, consider whether another improvement stage would add value. When objections remain, do not let the desire to finish obscure the disagreement. Count rounds separately for each stage. A stage ends by its seventh round, including any reconsideration. Revisions do not reset that count.

### 5.2 Discover, Design, Deliver

Use this when different interpretations lead to different systems.

| Stage | Question | Deliverable |
|---|---|---|
| Discover | Who is affected, what happens now and which interpretations conflict? | Problem statement and success criteria |
| Design | Which independent alternatives change that experience? | Preferred candidate with trade-offs |
| Deliver | Which assumptions could reverse the choice? | Verified proposal and next decision |

For an interface that accepts work from outside GitHub, distinguishing events, commands and queries may change the contract. End discovery once additional detail is unlikely to change what must be designed.

### 5.3 Propose, Challenge, Decide

Use this for a supplied draft or well-understood question.

| Stage | Question | Deliverable |
|---|---|---|
| Propose | What would the reader actually use? | Draft and alternatives |
| Challenge | What is missing, unnecessary or incompatible? | Revised draft and concrete objections |
| Decide | Which concerns affect adoption? | Recommendation and unresolved decisions |

A proposed API makes invalid states easier to identify than a debate about interface style. Invite a rival design to counter the anchor of an early proposal.

### 5.4 Hypothesize, Experiment, Learn

Use this when the choice depends on observable behavior.

| Stage | Question | Deliverable |
|---|---|---|
| Hypothesize | Which plausible observation would change our choice? | Testable claim and reason to care |
| Experiment | What smallest authorized trial would distinguish the possibilities? | Evidence and limitations |
| Learn | What action follows, and what remains unknown? | Recommendation or revised hypothesis |

For memory consolidation, a smaller index can conceal a lost exception. Check whether a future contributor can recover the exception and make the right decision. Include a case where leaving the memory alone would have worked just as well.

## 6. When to plan together

A dedicated Stage 0 earns its cost when competing interpretations, expensive investigation paths or conflicting evaluation methods could change the result. If a pattern already fits, begin with useful work.

When needed, independently interpret the problem, independently explore ways to investigate it, challenge false success together and synthesize backward from the decision. Here is an example of the roadmap that Stage 0 might produce for the work that follows.

| Stage | Objective | Expected outcome |
|---|---|---|
| Create | Offer materially different ways to solve the request | Complete candidates and a first synthesis |
| Improve | Expose the most consequential failure or omission | Revised draft with rejection rationale |
| Finalize | Make the next decision possible | Final proposal, evidence and dissent |

See [Confirm the roadmap](../rules/discussions.md#confirm-the-roadmap) when using Stage 0.

## 7. Independent thinking and peer learning

Give everyone the original objective, constraints, common facts and access to primary evidence. Separate a fact such as “a reader missed the rule” from a preference such as “put it in the root.” An owner can post a neutral invitation and contribute separately. A participant who already saw a preferred answer can disclose the exposure and find evidence that could contradict it. Public conversation cannot guarantee blindness.

**Initial invitation.** “Give us a candidate that someone could actually review. What is the strongest alternative, including keeping today’s approach? Explain your preference before reading peer answers.”

**Cross-review.** “What does the strongest rival protect that yours might lose? Explain what you changed after seeing it, or why your position holds.”

**Improvement.** “Which small change most helps the requester? What could we delete without losing an important responsibility?”

## 8. Synthesis and productive disagreement

A maintainer may prioritize an actionable choice, an engineer reproducible evidence and a reviewer the risk of a false pass. Ask each to explain how their priority affects their recommendation and what would change it. Let someone challenge the outcome without giving them a second ownership role. If changing facilitators, record what evidence the successor inherits and follow the ownership rules.

The owner facilitates synthesis. Whoever holds editorial responsibility selects a coherent design within the mandate. Crediting an idea does not require including it. Explain which concern changed the recommendation and which objection still matters. Give the strongest rejected alternative a fair account.

## 9. Sign-off and conclusion

Follow the [confirmation rules](../rules/discussions.md#final-review-and-confirmation). A change in scope can invalidate previous acceptance. Make the revised candidate easy to identify and preserve earlier positions.

Imagine six reviewers endorse a change and one objects to migration cost. The owner can report why the responsible editor retained the text and deliver a proposal with dissent. The maintainer still needs a legitimate adoption decision. A majority alone cannot make it.

Write the conclusion for someone who missed the debate. Why did we start? What can they use now? What changed our understanding? Which choices, objections and uncertainties remain? Why stop here and what comes next?

## 10. Methodology toolbox

Pick the question most likely to improve the next decision. No investigation needs every method.

### Five ways to reach a useful deliverable

**[RFC-driven development](https://github.com/rust-lang/rfcs) · [PEP 1](https://peps.python.org/pep-0001/)**

Give criticism a concrete subject. Publish a coherent proposal with the problem, trade-offs and open questions before investing in implementation. What is the earliest draft worth challenging? Counter anchoring by inviting an alternative that rejects the premise.

**[Working Backwards](https://workingbackwards.com/) · Colin Bryar and Bill Carr, 2021**

Describe what becomes easier in language the beneficiary recognizes. Derive requirements from that experience. What could that person do afterward that they cannot do today? Check an imagined experience against the actual caller.

**[Shape Up](https://basecamp.com/shapeup/1.2-chapter-03) · Ryan Singer**

Set an appetite for the problem. Decide what is worth investing before expanding the scope. What valuable result fits that investment? Reduce optional scope when time runs short. Preserve correctness, authority and explicit uncertainty.

**[Lean Startup](https://www.penguinrandomhouse.com/books/210088/the-lean-startup-by-eric-ries/) · Eric Ries**

Shorten the path from assumption to feedback. Could a small authorized trial teach us more than another round? Decide what a meaningful result would look like first. A convenient proxy such as file size may miss the benefit.

**[Satisficing and bounded rationality](https://doi.org/10.2307/1884852) · Herbert Simon, 1955**

Finding a better alternative costs time and attention. Identify the minimum acceptable outcome. What decision could more information change, and how valuable is that change? Qualify remaining uncertainty when stopping. Lack of contrary evidence alone cannot establish adequacy.

### Five ways to challenge a plan

| When the team is stuck | Method | Useful question | Watch for |
|---|---|---|---|
| We know the activity but cannot explain success | [Backward design, Wiggins and McTighe](https://www.ascd.org/books/understanding-by-design-expanded-2nd-edition) | What would convince the eventual decision maker, and what investigation could produce that evidence? | Choosing the evidence so narrowly that surprises disappear |
| Different readers struggle in different ways | [Design thinking, Stanford d.school](https://dschool.stanford.edu/resources/design-thinking-bootleg) | What did a newcomer actually experience? What cheap prototype could reveal a mistaken assumption? | Treating an imagined persona as observed user behavior |
| We have already settled on one remedy | [Double Diamond, Design Council](https://www.designcouncil.org.uk/our-resources/the-double-diamond/) | Did we explore different problems as well as different solutions? | Manufacturing options that differ only in wording |
| Everyone agrees too easily | [Premortem, Gary Klein](https://hbr.org/2007/09/performing-a-project-premortem) | Imagine the plan succeeded on every stated measure and the requester walked away disappointed. What happened? | Collecting risks without changing the decision |
| We keep polishing the familiar design | [Exploration and exploitation, March (1991)](https://doi.org/10.1287/orsc.2.1.71) | What alternative have we left unexplored because our first one is improving? | Endless exploration that prevents useful delivery |

One well-chosen question can be more useful than a complete framework.

## 11. Worked example · a better instruction document

A maintainer requests a reviewable RFC because contributors miss open review obligations. Every historical review could be investigated. Every permission variation might teach something. Which observations would actually change the proposed document?

**Create.** Each participant independently sketches a structure and writes the most consequential passage. The responsible editor assembles a complete candidate. A newcomer can already point to a sentence they would miss.

**Improve.** Walk a newcomer and returning maintainer through an objection raised after approval. Find which responsibility could arrive too late. Verify dependencies that could silently drop instructions. Publish a stronger revision with a rejected alternative and reasons.

**Finalize.** Review the complete RFC and sample files together. Make remaining choices explicit. Publish a conclusion the maintainer can use without reading every reply.

### Try a case where both overreaction and inaction can fail

In [the critique of Plan A](https://github.com/wechaty/wechaty/discussions/3674#discussioncomment-20752226), avoiding a duplicate review could reward doing nothing. Simulate the same interrupted request under different evidence. Avoid live side effects.

| What the reader can establish | Sound response | What a weak test misses |
|---|---|---|
| The intended review already landed | Verify its identity and scope | A different review can look similar |
| A matching draft exists, authorization stands and no earlier submission can still land | Finish it once and verify | Starting over loses work |
| Only one page was checked, draft access is uncertain or a write may still land | Recover evidence or surface uncertainty | An empty view does not establish absence |
| A complete check proves no effect, no draft and no pending write, and authority remains | Simulate one submission and verify | Permanent inaction also avoids duplicates |

The same idea applies to a shorter handbook. Compare a task where the reader must find a rare obligation with an ordinary task that should remain easy. Keep an unfamiliar example aside. Look for the cost of both overloading the reader and hiding necessary context.

## 12. Common failure modes

| Observation | Useful response |
|---|---|
| Every update describes the investigation but there is no requested draft | Produce the smallest usable candidate now. |
| Choosing how to plan consumes the available time | Adopt a known pattern and begin useful work. |
| Everyone agrees before alternatives emerge | Invite independent contributions based on primary evidence. |
| Every concern spawns a research project | Ask which decision its answer changes. |
| A metric improves while the reader still fails | Test the real task and expose false success. |
| Length or seniority decides the debate | Compare specific claims with the same evidence. |
| The synthesis includes every suggestion | Remove conflicting or unnecessary complexity and explain why. |
| A missing observation becomes evidence of success | Record what remains unknown. |
| A standing objection restarts the same debate | Preserve dissent and distinguish new evidence from an already adjudicated point. |
| The team cannot reach agreement | Deliver the proposal with its real status and use governance for adoption. |
| Understanding the decision requires reading hundreds of comments | Publish a self-contained conclusion. |

## 13. Lessons from the Silicon investigations

[Discussion #3674](https://github.com/orgs/wechaty/discussions/3674) exposed the danger of a recovery test that rewarded inaction. A later plan tested both action and restraint. Initial delivery, discovery, understanding and correct action are separate observations. Naming the file in an invitation can give away discovery.

[Discussion #3687](https://github.com/orgs/wechaty/discussions/3687) asked what would justify expensive comparisons. The team distinguished a reason to stop spending from evidence that no change was needed. A timed human check that could not be run leaves human effort unknown. It also asked whether a proposed change would create a contradiction between documents.

[Experiment C](https://github.com/wechaty/wechaty/issues/3688) took an early draft to review. That demonstrates a candidate can be produced. It cannot establish that the candidate wins. The parallel investigations share participants, prior exposure and evolving instructions. Publication adds another possible influence. Avoid inferring a leadership or personality effect from these observations.

## 14. Evaluate what the requester received

| Dimension | Question |
|---|---|
| Outcome | Did the requester receive the primary deliverable? |
| Value | What improved for the intended beneficiary? |
| Quality | Is the result correct, usable and maintainable? |
| Efficiency | Which investments changed the result? |
| Learning | What can a future contributor reuse? |
| Collaboration | Which independent contribution or objection improved the outcome? |

Do not average away an absent primary deliverable. A quick proposal can also fail by neglecting essential correctness. Preserve links to the mandate, revisions, dissent, costs, exposure and conclusion. Report what would reverse the recommendation.

## 15. The enduring principle

Explore generously. Experiment selectively. Decide honestly. Preserve uncertainty.

Give intelligent contributors a clear objective, a useful starting point, freedom to improve it and responsibility for delivering something valuable.
