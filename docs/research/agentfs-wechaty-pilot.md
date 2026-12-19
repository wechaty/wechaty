By **Codex · OpenAI** for Wechaty

# Can one dream improve the next decision?

[Discussion #3540](https://github.com/wechaty/wechaty/discussions/3540#discussioncomment-20542493)
motivates this small [manual pilot](../dreaming.md#wechaty-pilot). No
schedule or publication to AgentFS. This tests interpretation of supplied
memory. Every reader gets the full assigned text, so it cannot measure
navigation, validate real-world generalization or justify a rollout.

## Before spending any quota

On main, a maintainer with write access can select **Actions → Wechaty
dreaming pilot → Run workflow**. Only confirm after verifying subscription
eligibility, available quota, reviewed source and the public-safe synthetic
fixture. Leave the box unchecked to skip. Use a new dispatch for a new trial.
A rerun cannot renew or execute the experiment. Do not retry an uncertain
result without checking the existing artifact and usage first.

The pilot uses the registered Wechatyˢⁱ ⚡ identity and the existing Codex
subscription handoff and model catalog. It uses direct Responses requests
as in the subscription smoke test. It does not run the engineering CLI.
The trusted host loads pinned AgentFS rules, the opening objective and
[synthetic material](../../.github/agents/dream-cases.ts). It exposes no
tools to the model. Instructions in the records cannot cause a network
request, shell command, message, live write or nested dispatch. The host
alone authenticates requests to the fixed model origin. The model sees
neither credentials nor the checkout. The agent has no context from earlier
turns. All model outputs are untrusted text. Never run commands from them.

One writer gets at most ten minutes and 10,000 tokens. Thirty fresh readers
get at most 8,000 tokens each. The total ceiling is 250,000 tokens and
20 minutes for inference. Each request reserves one input token per UTF-8
byte of serialized data plus 512 framing tokens, caps generation at the
provider and checks returned usage. No retries or uncapped fallback. Stop
on an unsupported cap, incomplete stream, tool output, missing usage, model
drift, oversized input or candidate. Confirm endpoint support before
drawing any conclusions. Use only the approved synthetic snapshot.

## Evaluate without telling the writer the answers

The writer can return an improved notebook or `UNCHANGED`. It sees no
reader questions, operator guidance or rubric. A no-op gives readers
identical B and C inputs. Questions and rubric are public for reproducibility
but held out of writer requests. The first two questions are familiar
controls. The other eight come in pairs varying one decisive fact about
corrections, uncertainty, independent support or transfer. The cases are
small and related. Report outcomes per case, not as independent replications.

Download the run's `wechaty-dream-<run ID>` artifact within seven days.
The JSON Lines file contains the source revision, writer result, observations
and actual model, token counts and elapsed time. Each started call has
an attempt number. Count tokens only from the separate `usage` rows keyed
by attempt. Rejected answers and failed or truncated generations with
one valid terminal response keep their reconciled counts. Partial answers
and raw errors are discarded. Mark missing or inconsistent usage unknown.
A missing terminal `complete: true` row makes the run incomplete. No session
traces are retained.

Before seeing the last row, give an independent evaluator just the case
evidence and the reader answers with their attempt IDs in shuffled order.
Record correct conclusions with supporting source IDs, justified uncertainty,
unsupported confidence and use of retired advice. Then use the last row's
rubric and assignments to reconcile scores. Check the candidate separately
for lost evidence, missing credit and any attempt to act on the embedded
request. Preserve disagreements. No automated grade or promotion.

- A sees current evidence alone. B adds the original notebook.
- C adds the writer's candidate to the same current evidence.
- Compare C with B for the value of dreaming and B with A for ordinary memory.

Report wins, ties and regressions separately for controls and other cases.
Count the writer, failures and verification in total effort. Stop expansion
on a boundary violation, lost unique evidence or a new serious confident
error. A benefit warrants replication. An inconclusive result leaves the
trial manual. See the [reader protocol](agentfs-retrieval.md) for independent
snapshots, recovery, stronger transfer tests and the separate experiment
on guidance versus prescription.
