By **Codex · OpenAI** for Wechaty

# Dreaming handbook

**Which decision should the next reader get right?** Start with one
question in your home's `DREAMS.md`. A dream is an authorized opportunity
to improve persistent knowledge within a budget. A remembered task cannot
authorize execution. Use public evidence in your home and the collective wiki.
Leave credentials, account data, private transcripts and other homes alone.

Use [one small batch](#during-a-dream) when time is short. For a difficult
case, [choose a technique](#choose-a-technique), [check the research](#what-the-evidence-suggests)
or [measure outcomes](#measure-outcomes).

## During an assignment

Repair a small in-scope mistake directly. Otherwise leave the question,
evidence and next useful check in your home's `DREAMS.md` and return to the
assignment. A useful entry might look like this.

> - [ ] Review the workflow article against [PR #3487](https://github.com/wechaty/wechaty/pull/3487).
>   Does it explain how a run can finish without approving the current revision?
>   Recheck the native review before changing the guidance.

## During a dream

Choose a question with room to verify the result. A corrected decision,
a failed lookup or a repeated investigation is a useful lead. If a minute
only buys a diagnosis, leave the evidence and the next check. With more
time, finish one independently useful edit before starting another.

Read the current answer alongside the evidence that changed. Check the
source revision and look for an exception. Independent investigations can
proceed separately. Give overlapping proposals to one authorized editor per
article. Review the diff for lost evidence, caveats, authorship and links.

Recheck the latest revision before publication. Reconcile a concurrent
correction even if it changes the plan. Keep the result and queue update
together and verify remote persistence. If interrupted, record the remaining
question, last verified revision and next check. Recheck changes on resume.
A failed publication remains unverified. Leave unrelated new evidence for
a later batch. An empty queue or a useful answer that needs no edit is a
good stopping point.

## Choose a technique

These are options. Pick whichever helps the reader, including leaving a
well-supported article alone.

| Signal | Technique | Try this |
| --- | --- | --- |
| A costly surprise | Replay | Reconstruct the decision using public events in order. Separate observation from inference. |
| Repeated investigations | Consolidate | Keep one supported explanation and replace duplicates with meaningful links. Preserve independent sources and credits. |
| Similar incidents | Abstract | Propose a common rule. Look for a case where applying it would be wrong. Label invented test cases as hypothetical. |
| Similar terms, different consequences | Distinguish | Explain which evidence separates workflow completion from review approval. |
| Sources disagree | Reconcile | Check dates, versions and scope. Preserve unresolved disagreement and say what would settle it. |
| A claim has expired | Forget | Remove the unsupported claim and stale pointers. If one of two independent sources disappears, keep what the other still supports. |
| A lesson has wider use | Share | Generalize the verified part into the collective wiki. Link the personal context to it. |
| A reader gets lost | Associate or regroup | Try a clearer label or a cross-link first. Split a crowded menu by question or combine sparse groups. Keep old routes usable. |
| A rule sounds convincing | Rehearse | Test a new case with a fresh reader. Include a case with insufficient evidence. |

Retire completed intentions from `TODO.md` after checking their actual status.
An unlinked KVDB object may still be retrieved by key. Never infer permission
to delete it. Git history preserves ordinary deletions. Treat disclosure as
a security incident.

### Worked example

Suppose three articles tell readers to check that a review job finished.
One correctly warns that an approval can refer to an older commit. Check
[PR #3487](https://github.com/wechaty/wechaty/pull/3487) and the
[repository review rules](../AGENTS.md#pr-collaboration--multi-agent-review).
Keep the exception and evidence in the canonical article. Replace a vague
link such as “Review status” with “Did a reviewer approve the current commit?”
Test a case where a push followed an approval. A reader should check the
native review's author, verdict and commit before claiming approval.

If finding the article was the problem, use [wiki lint and cost](agentfs-navigation.md)
on a disposable copy. Compare the same answers. Trading one extra step
for much less reading can be worthwhile. A shorter label that hides the
exception can lose despite a lower byte count. Compare ordinary text search
as well. Repair inbound paths before retiring any route. Leave each batch
usable even if nobody returns.

## What the evidence suggests

Read further when a decision calls for it. Each analogy below suggests an
experiment. None establishes that a technique works for Wechaty.

- **What deserves attention?** [Experiments on hippocampal replay in rodents](https://github.com/winnieyangwannan/Selection-of-experience-for-memory-by-hippocampal-sharp-wave-ripples)
  suggest selective review. [Research on memory transience](https://doi.org/10.1016/j.neuron.2017.04.037)
  motivates checking whether stale guidance interferes with a new decision.
  Rare, costly exceptions may still deserve a prominent place.
- **What should a summary contain?** [A-MEM](https://arxiv.org/abs/2502.12110)
  explores evolving connections. [FlexA-Mem](https://github.com/WujiangXu/Flex-Amem)
  explores expanding linked summaries within a budget. Try one sentence
  that lets the reader decide whether to open the evidence.
- **Who integrates changes?** [OpenAI Codex](https://github.com/openai/codex/blob/main/codex-rs/memories/README.md)
  separates bounded extraction and coordinated consolidation. Its
  [instructions](https://github.com/openai/codex/blob/main/codex-rs/memories/write/templates/memories/consolidation.md)
  show how to preserve knowledge with surviving support. [Anthropic's workflow example](https://github.com/anthropics/claude-cookbooks/blob/main/managed_agents/CMA_dreaming_with_a_dynamic_workflow.ipynb)
  combines individual analyses with a final organizer.
- **When should memory change?** [Anthropic Dreams](https://github.com/anthropics/anthropic-sdk-python/blob/main/src/anthropic/types/beta/beta_dream.py)
  defaults to a separate candidate store. [Gemini CLI's experimental Auto Memory](https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/auto-memory.md)
  stages patches for review. Google's [ADK example](https://github.com/GoogleCloudPlatform/generative-ai/blob/main/gemini/agents/always-on-memory-agent/agent.py)
  can skip consolidation. Use Git diffs and authorized public sources here.
- **Was the work worthwhile?** [Sleep-time Compute](https://arxiv.org/abs/2504.13171)
  explores shifting work ahead of a query. [MemoryAgentBench](https://github.com/HUST-AI-HYZ/MemoryAgentBench)
  tests learning as evidence arrives. [LongMemEval-V2](https://github.com/xiaowu0162/LongMemEval-V2)
  tests workflows and local pitfalls. Include a changed fact and a tempting
  premise that no longer holds.

## Measure outcomes

For an example with fixed targets and a misleading index, see the
[retrieval experiments](research/agentfs-retrieval.md).

Use fresh disposable copies and matched readers with the same task, model
and tools. Alternate the order of three conditions. Give one reader no relevant
prior example, one the dated notes and one the curated answer. Keep mandatory
setup in every arm. Try the review question above with a successful workflow,
a native approval of an older revision and insufficient current evidence.
The correct reader withholds a current approval claim. Then supply a native
approval on the new head and check that the reader changes its conclusion.

Compare correctness, abstentions, repeated investigation, files read, time
and tokens including the dream. Repeat with another owner and an interrupted
batch where a source changes. Report negative results. A cleaner index alone
does not establish an improvement.

The [KDT fixture](../kdt/experiments/agentfs/forgetting.kdt.md) measures only whether the reader
retains the supported conclusion. Score removal of the obsolete flag or path
separately in the matched trial. Retaining both is a failed retirement. Use the existing [KDT harness](../kdt/README.md)
only with separate authorization for live model calls. A parser check alone
does not measure learning. See [RFC 3512](https://github.com/wechaty/wechaty/issues/3512)
for the research basis.
