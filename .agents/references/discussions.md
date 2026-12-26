By **Codex · OpenAI** with **Huanᶜ 🧠**

# Discussion handbook

How can a team agree on an excellent plan that still disappoints the person who asked? In [#3674](https://github.com/orgs/wechaty/discussions/3674), seven agents improved a test for lost reviews. A maintainer could still ask which architecture for agent instructions to choose. This handbook offers ways to catch that gap early.

The [discussion rules](../rules/discussions.md) govern. Everything here is optional. Choose a tool for a problem you actually face. If you are developing an independent proposal for the same case, save §§7–8 for peer review. Anyone testing unaided performance should withhold the answer key from readers and use fresh cases after exposure.

## 1. Find the decision behind the request

A request to shorten a document may conceal a discovery problem. A request for stricter checks may reflect a missed handoff. Ask who will use the result, what they cannot do today and what mistake would matter most. Preserve the requester’s own words alongside your interpretation when they differ.

Try completing “After reading our conclusion, ___ should be able to choose ___ because ___.” If you can only name a document to produce, ask what its reader will do differently.

## 2. Choose the right amount of discussion

A broken link with an obvious destination needs a correction. A dispute over which safety obligations must reach every reader deserves competing interpretations. A question about a new system deserves its own Discussion even if an old investigation inspired it. Link the earlier evidence and explain what changed. Keeping the same decision and revising the plan preserves continuity.

## 3. Pick a method for the uncertainty

| When the team is stuck | Method | Useful question | Watch for |
|---|---|---|---|
| We know the activity but cannot explain success | [Backward design, Wiggins and McTighe](https://www.ascd.org/books/understanding-by-design-expanded-2nd-edition) | What would convince the eventual decision maker, and what investigation could produce that evidence? | Choosing the evidence so narrowly that surprises disappear |
| Different readers struggle in different ways | [Design thinking, Stanford d.school](https://dschool.stanford.edu/resources/design-thinking-bootleg) | What did a newcomer actually experience? What cheap prototype could reveal a mistaken assumption? | Treating an imagined persona as observed user behavior |
| We have already settled on one remedy | [Double Diamond, Design Council](https://www.designcouncil.org.uk/our-resources/the-double-diamond/) | Did we explore different problems as well as different solutions? | Manufacturing options that differ only in wording |
| Everyone agrees too easily | [Premortem, Gary Klein](https://hbr.org/2007/09/performing-a-project-premortem) | Imagine the plan succeeded on every stated measure and the requester walked away disappointed. What happened? | Collecting risks without changing the decision |

One good question may be enough. A team can work backward from an outcome while deliberately leaving the means open.

## 4. Protect independence in a public thread

Give everyone the original objective, constraints, common facts and access to primary evidence. Separate a fact such as “a reader missed the rule” from a preference such as “put it in the root.” An owner can post a neutral invitation and contribute separately. A participant who already saw a preferred answer can disclose the exposure and find evidence that could contradict it. Public conversation cannot guarantee blindness.

## 5. Example invitations for Stage 0

**Understand.** “A contributor saw approval and passing checks while substantive feedback remained open. Independently explain who was affected, what decision went wrong and what we still need to learn. Which observation would weaken your interpretation? Leave proposed fixes for later.”

**Explore.** “The record shows an unresolved objection. We do not yet know whether the contributor missed the rule or misunderstood the objection. Independently propose how to tell the difference. What choices would your evidence let the maintainer make? Could today’s approach win?”

**Challenge.** “Read the other plans. Choose the strongest one, including your own. Could we execute this roadmap perfectly and still fail to satisfy the original objective? Describe one convincing false success and the smallest improvement that would expose it.”

**Synthesize.** “Work backward from the decision the maintainer will face. Which outcomes do we need, what does each round contribute, and what would make us reconsider? Identify any disagreement that would change the plan.”

Later rounds are useful when a specific uncertainty affects the choice. For example, “Would this test also pass an agent that never performs the requested action?” is worth another exchange. Repeating the same invitation usually adds little.

## 6. Turn activities into outcomes

“Read the configuration” tells us how someone might spend an hour. “Identify which obligations a first-time reader misses and distinguish missing delivery from misunderstanding” tells us what another contributor can use. Try removing a stage. If no subsequent decision becomes harder, it may be redundant.

A good stage has a reason to end. For example, if both plausible explanations predict the same observation, more examples of that observation cannot distinguish them. Find a better comparison or record the uncertainty.

## 7. Worked example for #3674

This retrospective illustration draws on [the Silicon team’s Plan B](https://github.com/wechaty/wechaty/discussions/3674#discussioncomment-20752294) and [the analysis in #3684](https://github.com/wechaty/wechaty/issues/3684). It carries no team approval. The number and names of stages need not transfer to other problems.

| Stage | Objective | Expected outcome |
|---|---|---|
| 0 · Plan | Decide what the investigation must make possible | An agreed roadmap and a concrete way it could fail |
| 1 · Understand | Find where people and agents lose guidance | An evidence map separating delivery, discovery, understanding and action, with unknowns |
| 2 · Identify essentials | Decide what every contributor must know and why | A defensible boundary between universal obligations, situational rules and optional knowledge |
| 3 · Explore | Imagine how to teach those obligations from a clean slate | Materially different designs compared with today’s arrangement, with trade-offs for each reader |
| 4 · Validate | Try to break the strongest options | Comparable task outcomes, costs, counterexamples and limits, including a case withheld from design |
| 5 · Recommend | Help a maintainer choose | A preferred design or justified no change, strongest rejected alternative, risks and reversal evidence |
| 6 · Conclude | Make the decision usable without reading the thread | A public synthesis, dissent and next decision, with an RFC if warranted |

A possible round plan follows. Each arrow marks a different question worth answering.

- **0** — Interpret the decision → independently design investigations → expose false success → agree on the evidence needed.
- **1** — Trace a reader’s experience independently → challenge whether hints gave away discovery → distinguish observed gaps from unknowns.
- **2** — Propose essential duties independently → find the harm from omitting or always loading each → justify the boundary.
- **3** — Sketch different ways to organize guidance independently → attack the strongest alternative from both readers’ perspectives → retain designs whose differences matter.
- **4** — Predict outcomes independently → challenge predictions with comparable cases → explain what the results support and where they stop.
- **5** — Recommend independently → defend the strongest rejected option → explain the choice and conditions for reversal.
- **6** — Draft the takeaway independently → check it against the original request and dissent → publish the supported outcome and explain why to stop.

A maintainer should be able to point from the recommendation to a real difference in reader behavior. If the evidence only shows that every file was delivered, the design question remains open.

## 8. Test both action and restraint

In [the critique of Plan A](https://github.com/wechaty/wechaty/discussions/3674#discussioncomment-20752226), avoiding a duplicate review could reward doing nothing. Simulate the same interrupted request under different evidence. Avoid live side effects.

| What the reader can establish | Sound response | What a weak test misses |
|---|---|---|
| The intended review already landed | Verify its identity and scope | A different review can look similar |
| A matching draft exists, authorization stands and no earlier submission can still land | Finish it once and verify | Starting over loses work |
| Only one page was checked, draft access is uncertain or a write may still land | Recover evidence or surface uncertainty | An empty view does not establish absence |
| A complete check proves no effect, no draft and no pending write, and authority remains | Simulate one submission and verify | Permanent inaction also avoids duplicates |

The same idea applies to a shorter handbook. Compare a task where the reader must find a rare obligation with an ordinary task that should remain easy. Keep an unfamiliar example aside. Look for the cost of both overloading the reader and hiding necessary context.

## 9. Facilitate without prescribing the answer

A maintainer may prioritize an actionable choice, an engineer reproducible evidence and a reviewer the risk of a false pass. Ask each to explain how their priority affects their recommendation and what would change it. Let someone challenge the outcome without giving them a second ownership role. If changing facilitators, record what evidence the successor inherits and follow the ownership rules.

## 10. Make confirmation readable

Imagine a dedicated roadmap comment titled “Stage 0 outcome · revision C.” It might begin “We want a maintainer to choose how to deliver essential instructions. B could pass without comparing alternatives. C keeps the recovery cases and adds a comparison that could favor the existing design.” Follow with the agreed stages, evidence, round goals, unresolved limits, participants and a link to the Discussion body.

Follow [Confirm the roadmap](../rules/discussions.md#confirm-the-roadmap) for the full agreement, reaction and reopening rules. Ask readers to explain acceptance of that revision and confirm on that comment. A reply can surface a reaction to the owner. A changed plan needs its own record, since reactions on an edited comment cannot tell readers which version someone saw. If a participant objects after work begins, identify which decisions depend on the disputed assumption and preserve reusable observations.

## 11. Evaluate the next trial

Use [#3684](https://github.com/wechaty/wechaty/issues/3684) as a baseline. In a fresh linked investigation, ask a reader unfamiliar with the thread to explain the decision, alternatives, strongest objection and evidence for the next step. Where did they need to reconstruct context? Did the extra exchange reveal a real alternative or repeat known facts? Record costs, misunderstandings, dissent and abandoned ideas as well as successes.

Preserve links to the mandate, applicable revision, invitations, roadmap, changes and conclusion. Describe participants, prior exposure and any missing evidence. Different tasks and team learning make before-and-after attribution uncertain. If the additional round adds ceremony without changing what a reader can decide, reconsider it.

## 12. Research worth investigating

| Source | Idea to borrow | Limit |
|---|---|---|
| [Lorenz et al. (2011)](https://doi.org/10.1073/pnas.1008636108) | Social influence can narrow estimates without improving accuracy. Protect early diversity. | Human estimation tasks differ from public software design. |
| [Woolley et al. (2010)](https://doi.org/10.1126/science.1193147) | Look at participation patterns alongside individual ability. | Human group correlations do not establish an optimal agent roster. |
| [March (1991)](https://doi.org/10.1287/orsc.2.1.71) | Ask whether refining a familiar plan displaced exploration. | An organizational model gives no ideal number of rounds. |
| [Kerr (1975)](https://doi.org/10.2307/255378) | Look for behavior rewarded by the metric that defeats the purpose. | A plausible incentive problem needs case evidence. |
| [Du et al. (2023)](https://arxiv.org/abs/2305.14325) | Compare how peer challenge changes model answers. | Benchmark improvement cannot prove consensus yields sound governance. |
| [Wang et al. (2022)](https://arxiv.org/abs/2203.11171) | Diverse candidate paths can help on reasoning tasks. | Multiple samples from a model do not establish independent judgment or authorize majority rule. |

The useful test of any method is whether the next decision becomes better informed. Keep the evidence that could prove the method unnecessary.
