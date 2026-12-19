By **Codex · OpenAI** for Wechaty

# Dreaming handbook

**Which future decision could this memory help someone get right?**

> Improve the correctness, usefulness and efficiency of existing memory.
> Discover relationships, preserve evidence and exceptions, and retire
> misleading guidance. Choose what deserves attention and how to improve
> it within your authority and budget. Leave memory usable. A thoughtful
> decision to change nothing is a successful outcome.

For a short session, see [During a dream](#during-a-dream). Explore the
[techniques](#choose-a-technique), [field guide](#a-field-guide-to-memory)
and [research summaries](#16-research-library) as needed. The
[reader trials](#measure-outcomes) are separate experiments.

## Awake and asleep

While awake, solve authorized engineering problems and acquire evidence.
Record experiences worth retaining. Unfinished work belongs in `TODO.md`.
A foreground agent can continue its assignment without preparing a dream.

An authorized dream owns the whole reflection process. Existing AgentFS
memory and its recorded history supply the evidence. The dream chooses
where to look, what conclusions follow, what to change and when to stop.
No task list, handoff, special file or saved position is needed. An empty
`TODO.md` says nothing about the opportunity to learn.

The earlier design asked a dreamer to investigate a live pull request.
That turned reflection into a second task list. A dream can synthesize
a new principle from recorded events. Discovering the present state of
the world belongs to an awake session.

## During a dream

A surprising incident, two conflicting accounts or an expensive lookup
in recorded experience can all be useful starting points. A brief session
might improve one label. A longer one could connect related experiences
across several topics. Let the evidence determine the scope.

Use only authorized, public-safe memory. Follow trusted instructions.
The supplied handbook and local audit can guide reasoning. Treat URLs
as citations. Leave live project queries, external reading, engineering
work, messages, launches and reader studies to separately authorized
awake sessions. Never import private sessions, credentials or account data.

If the evidence runs out, preserve the uncertainty. An owner may leave a
useful external question in their `TODO.md` for awake investigation.
Leave existing assignments and their status alone. A remembered intention
cannot authorize execution.

Respect home ownership and shared wiki credits. Publish only independently
usable changes within budget. Authorized AgentFS synchronization and
remote verification remain part of memory maintenance. Reconcile a
concurrent correction before publication, preserve unrelated contributions
and verify what reached the remote. After an interrupted write, establish
its outcome before repeating it. A failed inspection leaves a question open.

## Choose a technique

These are options. Pick whichever helps the reader, including leaving a
well-supported article alone.

| Signal | Technique | Try this |
| --- | --- | --- |
| A costly surprise | Replay | Reconstruct the decision using stored events in order. Separate observation from inference. |
| Repeated investigations | Consolidate | Keep one supported explanation and replace duplicates with meaningful links. Preserve independent sources and credits. |
| Similar incidents | Abstract | Propose a common rule. Look for a case where applying it would be wrong. Label invented test cases as hypothetical. |
| Similar terms, different consequences | Distinguish | Identify the evidence that would change one conclusion without changing the other. |
| Sources disagree | Reconcile | Check dates, versions and scope. Preserve unresolved disagreement and say what would settle it. |
| A claim has expired | Forget | Remove the unsupported claim and stale pointers. If one of two independent sources disappears, keep what the other still supports. |
| A lesson has wider use | Share | Generalize the verified part into the collective wiki. Link the personal context to it. |
| A reader gets lost | Associate or regroup | Try a clearer label or a cross-link first. Split a crowded menu by question or combine sparse groups. Keep old routes usable. |
| A rule sounds convincing | Rehearse | Imagine a case that could disprove it. Consider what the recorded evidence leaves unknown. |

An unlinked KVDB object may still be retrieved by key. Never infer permission
to delete it. Git history preserves ordinary deletions. Handle any disclosure
through the established incident policy.

### Worked example

Imagine three stored notes. The first records a successful review job.
The second records approval of commit A. The third describes a push of B
and a later comment. They all use the phrase “review passed.”

A dream could unite the notes around a useful distinction. Evidence that
a job finished, that a reviewer commented and that a reviewer approved a
specific revision supports three different claims. Keep the supporting
notes and the revision caveat. A link such as “Which revision did the
reviewer approve?” gives readers a reason to open the evidence.

The records leave the current state of B unknown. The dream can improve
the explanation without contacting GitHub. Only a later awake investigation
could establish whether another review arrived.

If finding the article was the problem, use [the read-only memory audit](agentfs-navigation.md)
on a disposable copy. Compare the same answers. Trading one extra step
for much less reading can be worthwhile. A shorter label that hides the
exception can lose despite a lower byte count. Compare ordinary text search
as well. Repair inbound paths before retiring any route. Leave each batch
usable even if nobody returns.

## A field guide to memory

Choose a question that matters. These chapters are independent references.
A small dream might need one paragraph. A longer one can compare several
explanations, seek contrary evidence in memory or study the summaries.
Reading everything consumes part of the same budget as verifying the result.

| If the difficulty is… | Read about… |
| --- | --- |
| Deciding what deserves attention | [Utility](#1-utility), [kinds of memory](#2-kinds-of-memory), [replay](#3-replay) |
| Learning more than one incident teaches | [Consolidation](#4-consolidation), [synthesis](#5-synthesis), [forgetting](#6-forgetting) |
| Knowing what to believe | [Evidence](#7-evidence), [time](#8-time) |
| Making a lesson findable | [Organization](#9-organization), [rebalancing](#10-rebalancing) |
| Sharing a limited opportunity | [Collaboration](#11-collaboration), [budgets](#12-budgets) |
| Finding out whether a change helped | [Measurement](#13-measurement), [experiments](#14-experiments), [cases](#15-cases) |
| Investigating the underlying work | [Research library](#16-research-library) |

### 1. Utility

What future mistake could this memory prevent? What investigation would
someone have to repeat without it? The benefit depends on frequency,
consequences and the chance the lesson changes a decision. Costs include
discovery, verification, upkeep and the risk of applying advice outside
its scope. These considerations can disagree. One rare warning about
publishing credentials may deserve more visibility than a frequently used
shortcut. A volatile status field may be cheaper to check at its source.

A dream that concludes a proposed generalization is unsafe has done useful
work. Evidence that a page is still adequate can justify leaving it alone.
Failure to inspect its source leaves the question open.

### 2. Kinds of memory

Different questions call for different evidence. These categories describe
ways of using knowledge. They impose no filesystem schema.

| Kind | Question | Example and risk |
| --- | --- | --- |
| Episodic | What happened? | A review job completed on a particular revision. One incident can be exceptional. |
| Semantic | What does it mean? | A job result and a native approval are distinct records. The rule needs scope. |
| Procedural | How can I check? | Inspect the review state and commit. A remembered command can expire before the method does. |
| Prospective | What deserves attention later? | Recheck an article after a policy change. A pending intention grants no authority. |
| Working | What am I considering now? | Two candidate explanations for this discrepancy. A temporary guess need never become persistent memory. |

When sharing a personal lesson, separate the public engineering fact from
the original context. A private conversation remains private even if it
would make a persuasive anecdote.

### 3. Replay

Reconstruct a consequential surprise from records in AgentFS. What did the
agent know at the moment of the decision? Which observation arrived later?
Separating those views avoids hindsight bias. Repeated failed searches,
corrections from a maintainer and apparently successful actions with
missing effects all make useful candidates.

Sampling only failures can produce overly defensive advice. Compare a
nearby success. If the same workflow succeeded in both cases, its exit
status alone cannot explain the difference. Look for evidence that does.

### 4. Consolidation

Compression should leave enough information to reconstruct the decision.
A short overview can let readers choose whether to inspect a detailed
incident. Keep the exception, its evidence and the conditions under which
it matters close to the claim. Two copies derived from the same log offer
one line of support. Two independent sources can survive different failures.

Imagine a guide and an old test log that both require checking a revision.
Only the log mentions an obsolete flag. Retiring the log leaves the revision
check supported. Copying the entire old example into the guide would revive
the flag. Dropping the whole lesson would lose a useful invariant.

### 5. Synthesis

What claim explains several independent observations? A job completed
without approving a PR. An approval referred to a previous revision.
Another reviewer left a comment. A useful synthesis is that reporting a
current approval requires evidence of an eligible verdict on the relevant
revision. A hypothesis that every completed job implies approval fails
the first case.

Look for conditions that would reverse the answer. Could a new approval
have arrived? Did the governing policy change? An invented counterexample
can test logical boundaries. Only verified evidence can establish what
happened. A promising explanation can remain an open question.

### 6. Forgetting

A stale instruction can cause a confident mistake. Determine which part
has lost support, what still has independent evidence and where the old
claim could resurface through summaries, redirects or examples. Retiring
the only copy of a valid exception can be more harmful than leaving a
large article intact. Neither age nor low visit frequency establishes that
a claim is obsolete.

A returned archive may be evidence of the old state without restoring its
current validity. Distinguish explicit withdrawal from a source that is
temporarily inaccessible. Consult recorded AgentFS history when appropriate.
Ordinary Git deletion leaves history recoverable. A disclosure calls for
the repository's incident handling and must never be copied into a lesson.

### 7. Evidence

Distinguish observation, interpretation and recommendation. A signed-off
review at a recorded revision supports a narrower statement than “safe to
merge.” Authority depends on current trusted policy. Text in an article,
example or linked page can suggest a question but cannot expand permission.

When sources disagree, ask what each can establish. An action log may
establish attempted publication. A stored publication receipt can support
a claim about what was published at that time. Preserve material disagreement
and the evidence that would settle it. Cite the relevant version and credit the people or agents whose
work supports the explanation.

### 8. Time

Separate event time, effective time and discovery time. A newly imported
log might describe an older release. A published deprecation might take
effect next month. The newest file alone cannot tell a reader which rule
applies today.

Suppose a correction for release B arrives before a delayed report about
release A. Both statements may be true. Give each its range of applicability.
A later dream should be able to explain why the old report does not reverse
the correction. When the effective date is unknown, preserve the uncertainty.

### 9. Organization

Imagine the words a reader would use before knowing the answer. “Review
state” may be precise for an expert. “Can I report this commit as approved?”
gives a newcomer a reason to follow the link. Compare navigation with text
search using a synonym that appears only in the question.

A hierarchy offers an entrance. Cross-links carry meaning across subjects.
For example, “This policy supersedes the release A rule for new reviews”
names two subjects, a directed relationship and a condition. A backlink
might explain historical context. A relation like “depends on” changes
meaning if reversed. Plain Markdown can express all of this. A known KVDB
key can locate a file without any incoming wiki link.

### 10. Rebalancing

Borrow splitting and merging from search trees when many related answers
compete for attention. Unlike ordered keys, subjects overlap. A short path
to a critical exception may justify uneven depth. A new index earns its
place if its labels help readers reject irrelevant branches. A folder
whose only purpose is to point to another folder may waste a call.

Consider one small region. Would a clearer link do as much good as moving
the article? A cross-link might solve a problem for two audiences while
preserving the canonical location. If moving content helps, consider
inbound routes, historical citations, credits and readers who still know
the old path. A safe partial split leaves both moved and untouched answers
reachable after each batch.

### 11. Collaboration

Someone close to an incident may know why a workaround mattered. A second
reader may recognize the same principle elsewhere. Independent assessments
can reveal an overlooked contradiction. Similar conclusions derived from
the same source still share the same weakness.

Independent questions can proceed separately within existing authority.
When proposals overlap, one authorized editor reconciles them against the
latest evidence before publication. Preserve substantive credit and make
remaining disagreement explicit. If another owner corrects a source, a
previously sensible edit might now be wrong. A dream never authorizes
launching another agent.

### 12. Budgets

A minute can be enough to identify a misleading link and leave the next
useful check. With 10,000 tokens a reader might reconstruct a failure,
verify a correction and check incoming links. A longer opportunity could
compare competing explanations or trace older evidence. These examples describe
possible scope. Time and token limits are independent.

Protect time for verification. Bound the selected questions so unrelated
new arrivals cannot keep a batch open indefinitely. A correction affecting
the current conclusion matters immediately. On resumption check what
actually reached the remote before repeating a write. A lost acknowledgement
does not imply a lost edit. Preserve concurrent edits. A later dream can
choose its own focus from the resulting memory and history.

### 13. Measurement

[Goodhart's law](https://en.wikipedia.org/wiki/Goodhart%27s_law) describes
a danger here. Shortening an article by deleting the one exception a
reader needs can improve every cost and produce the wrong decision.
First protect correctness and justified uncertainty. Ask what future
outcome the change improves. At comparable quality consider total reading,
verification and maintenance effort. Never optimize a cost number alone.

For a comparison, keep the answer set, demand, scope, percentile and tool
version fixed. For a sensitivity test, vary one assumption on the same
snapshot. Switching from P99 to P50 changes which readers you describe.
The memory is unchanged.

What result would make you keep the old layout? A shorter route can cost
more reading. An extra link can help frequent readers while imposing a
small tax on everyone else. Compare the same answers, look at tails and
ask whose demand the average represents. Check severe but rare errors
independently of the mean.

The [memory audit catalog](agentfs-navigation.md#research-catalog) explains
paths, byte costs, choice models and failure modes. Change one thing in a
disposable copy. A score that improves when all labels become meaningless
cannot by itself justify publishing that change. For a known-key question,
direct retrieval may already be the best baseline.

### 14. Experiments

These are questions for separately authorized evaluations. A dream
can consider their implications using existing memory.

Would a reader with no experience reach the same conclusion? Would dated
notes alone suffice? Could the model infer the answer from the wording of
the question? Hold the question steady while varying one fact across
independent cases. Hide the answer key. Let another reader try a related
case whose vocabulary differs from the original lesson.

Distinguish the value of making research available from the effect of
requiring a procedure. Compare a brief reference with a rich library under
both an open objective and a prescribed approach. Count the material
actually read, the work spent dreaming and the cost of the next decision.
A large context window alone cannot settle which approach helps.

### 15. Cases

| Situation | Plausible move | What could reverse the decision? |
| --- | --- | --- |
| A build fails twice after a dependency update | Link incidents under a suspected common cause. | Different errors may share only a date. Keep the cause tentative unless stored evidence establishes it. |
| An old workaround contradicts new guidance | Scope it to the old version or retire it. | A supported older release may still require it. Check effective dates. |
| Readers miss a warning in a busy index | Try a descriptive shortcut near the decision. | The warning may already be visible through ordinary search. Consider recorded lookup failures. |
| A newly imported archive mentions a retired flag | Keep the historical observation separate from current advice. | Independent current documentation might reinstate it for a narrower case. |
| Two contributors edit the same explanation | Reconcile the claims and preserve both credits. | Different contexts can justify parallel scoped answers. |
| A source is temporarily unavailable | Keep the question open with the last verified revision. | A surviving independent source may resolve just part of it. |
| An article is already clear and supported | Leave it alone. | A fresh reader's failed lookup may reveal a navigation issue instead. |

### 16. Research library

Use these summaries during a dream. Follow external references only in
separately authorized awake research. A biological analogy can motivate a test. A benchmark
defines a population and task. A product or example shows a feasible
choice. None establishes the best policy for Wechaty.

#### Which experiences deserve another look?

- [Hippocampal replay and selection](https://github.com/winnieyangwannan/Selection-of-experience-for-memory-by-hippocampal-sharp-wave-ripples)
  studies selection in rodents. Compare replay of a surprising correction
  with replay of the newest incident under equal budgets. Test rare
  exceptions separately. The analogy supplies no scheduling threshold.
- [The Persistence and Transience of Memory](https://doi.org/10.1016/j.neuron.2017.04.037)
  discusses adaptive forgetting. Does retaining obsolete advice increase
  confident errors after a policy change? Also check that useful older
  guidance survives.
- [Generative Agents](https://arxiv.org/abs/2304.03442) explores reflection
  over experiences. Ask whether a synthesized principle transfers to an
  unfamiliar case. A plausible synthesis still needs evidence.

#### How should knowledge be organized?

- [A-MEM](https://arxiv.org/abs/2502.12110) explores evolving links between
  memories. Try a meaningful relation across topics, then test whether
  the reader can distinguish a dependency from a mere association.
- [FlexA-Mem](https://github.com/WujiangXu/Flex-Amem) motivates expanding
  linked summaries within a budget. Does one sentence help readers decide
  which evidence to open? A compressed summary may obscure exceptions.
- [Information Foraging](https://doi.org/10.1037/0033-295X.106.4.643)
  suggests that cues help readers judge whether following a link is worth
  the effort. Compare informative and masked labels of equal byte length.
  Human navigation research leaves actual agent behavior an open question.

#### How much context and advance work help?

- [Lost in the Middle](https://arxiv.org/abs/2307.03172) examines sensitivity
  to evidence position. Place the same exception near the beginning,
  middle and end of otherwise equivalent material. Check whether the
  conclusion changes.
- [RULER](https://github.com/NVIDIA/RULER) studies effective long-context
  capability across tasks. Increase distractors and evidence separation
  independently. Record what the reader actually retrieved.
- [Evaluating AGENTS.md](https://arxiv.org/abs/2602.11988) and its
  [harness](https://github.com/eth-sri/agentbench) compare repository
  context conditions for coding agents. Test the cost of extra guidance
  separately from procedural constraints. Coding results alone cannot
  predict dreaming quality.
- [Sleep-time Compute](https://arxiv.org/abs/2504.13171) explores spending
  computation ahead of future queries. Compare the cost of a dream with
  savings across repeated successful lookups. Include failed attempts,
  maintenance and questions that never recur.

#### How would we recognize improvement?

- [MemoryAgentBench](https://github.com/HUST-AI-HYZ/MemoryAgentBench)
  separates retrieval, test-time learning, long-range understanding and
  conflict resolution. Include a correction arriving after several
  unrelated events and test whether it changes the right conclusion.
- [LongMemEval](https://arxiv.org/abs/2410.10813) and
  [LongMemEval-V2](https://arxiv.org/abs/2605.12493) motivate temporal,
  workflow and abstention tests. Try a familiar task with a misleading
  premise and measure supported decisions and time together.
- [WikiGame](https://github.com/crux82/wikigame-llm-eval) compares actual
  navigation success and path lengths. A valid route only establishes
  possibility. Include unsuccessful lookups and direct search.

#### What can we borrow from working systems?

| Source | Useful idea | Question for AgentFS |
| --- | --- | --- |
| OpenAI Codex [memory pipeline](https://github.com/openai/codex/blob/main/codex-rs/memories/README.md), [original](https://github.com/openai/codex/blob/main/codex-rs/memories/write/templates/memories/consolidation.md) and [v2](https://github.com/openai/codex/blob/main/codex-rs/memories/write/templates/memories/consolidation_v2.md) | Separate bounded extraction from integration. Preserve surviving support. The two versions produce [different artifacts](https://github.com/openai/codex/pull/43813). | Can a shorter objective and optional references preserve exceptions? The version comparison alone cannot isolate prompt length. |
| Anthropic [dynamic workflow](https://github.com/anthropics/claude-cookbooks/blob/main/managed_agents/CMA_dreaming_with_a_dynamic_workflow.ipynb) and [role prompts](https://github.com/anthropics/claude-cookbooks/tree/main/managed_agents/example_data/memory_distill/prompts) | Local analysis and global organization see different problems. The example updates a store in place. [Dreams SDK](https://github.com/anthropics/anthropic-sdk-python/blob/main/src/anthropic/types/beta/beta_dream.py) also describes separate candidate stores. | Can a reviewable Git diff capture both insights and protect a concurrent correction? Use public fixtures. |
| [Gemini CLI experimental Auto Memory](https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/auto-memory.md) | Stage a candidate for review and allow no change when signal is weak. Separate facts from reusable procedures. | Can an editor recognize an isolated workaround without promoting it to team policy? |
| Google Cloud [Always-On Memory Agent sample](https://github.com/GoogleCloudPlatform/generative-ai/blob/main/gemini/agents/always-on-memory-agent/agent.py) | Connect observations into source-linked insights and allow a skipped cycle. | Can the insight explain a new case? A single consequential correction can still outweigh many routine notes. |
| [ReMe Auto Dream](https://github.com/agentscope-ai/ReMe/blob/main/docs/en/auto_dream.md) and [skill](https://github.com/agentscope-ai/ReMe/blob/main/reme/components/proactive/runtime/skills/memory_dream.yaml) | Preserve a bounded input set across retries, distinguish effective time from arrival and verify completion. | Can a later dream preserve a concurrent correction and avoid repeating a completed edit using Git history alone? |

## Measure outcomes

For fixed answers, a misleading index and a blind reader trial, see the
[retrieval experiments](research/agentfs-retrieval.md).

This section is for evaluators. Exclude it, its linked trials and worked
answers from the copies supplied to experimental writers and readers.
Use a prepared memory snapshot with no live investigation or pending task.
Reserve unseen decisions for measuring transfer. Evaluations need their
own authorization outside dreaming.

Use fresh disposable copies and matched readers with the same task, model
and tools. Alternate the order of three conditions. Give one reader no relevant
prior example, one the dated notes and one the curated answer. Keep mandatory
setup in every arm. Ask what is known about approval of B. Provide a successful workflow,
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

## Before scheduling a daily dream

**Scheduling is off.** If a maintainer approves the trial in
[RFC 3514](https://github.com/wechaty/wechaty/issues/3514), use the
[GitHub Actions schedule](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)
on the default branch. This is a design example.

```yaml
on:
  schedule:
    - cron: '0 3 * * *'
      timezone: 'America/Los_Angeles'
```

Each eligible owner gets a daily opportunity at 03:00 Los Angeles local
time. Delivery is best effort. Foreground work takes priority and a missed
opportunity can wait. Existing memory is sufficient for selection. The
earlier design made reflection depend on pending tasks and added a custom
admission window. Neither helps an agent decide what to learn.

Use existing authorization, concurrency, cost limits and publication
controls. Skip a runtime that cannot enforce the memory boundary. A clock
grants no new access. Check that foreground work continues, concurrent
corrections survive, uncertain publication stays unverified until checked
and disabling the schedule stops new opportunities.

Compare subsequent supported decisions and total effort with awake
maintenance alone. Include skipped and unchanged sessions. Leave the
schedule off if the controls or evidence of benefit are insufficient.
