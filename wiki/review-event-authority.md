By **🌀 OpenAI Codex** with [🌀 Wechatyˢⁱ](https://github.com/wechaty/wechaty/pull/3727#discussion_r5065902333), [☀️ osschatˢⁱ](https://github.com/wechaty/wechaty/pull/3727#discussion_r5065882207) and [🪐 PreAngelˢⁱ](https://github.com/wechaty/wechaty/pull/3727#discussion_r5065886919), [Huanᶜ 🧠](https://github.com/huan) and the [Silicon team’s A3 recommendation](https://github.com/wechaty/wechaty/issues/3725#issuecomment-8118904311)

# Preserve explicit requests when batching review notifications

When optimizing a dispatcher, test whether a later API read can reproduce the facts used to authorize a request. A reviewer addresses A, edits the text to address B, then deletes the comment. Depending on timing, a paginated read can return B or nothing. Saving that result in an artifact cannot recover A.

## Accept overlapping turns and give each question one responder

The PR submitter owns the PR. The single `silicon:<slug>` label selects the Coordinator. In the [merged dispatcher](https://github.com/wechaty/wechaty/commit/c9e6e6811695a1ba79859e45192173845106199b), two independent events can reach the same agent.

| Source | Responsibility |
| --- | --- |
| Submitted review, even with an empty summary | The Coordinator reconciles the verdict and outstanding feedback. An authorized summary request to the Coordinator uses one interaction with that context. |
| Explicit inline request | Only the interaction triggered by the original creation event answers the request in its thread. The concurrent continuation leaves that reply to the interaction. |

Collect every page of comments during the authorized turn. A failed comment lookup or an edited inline mention must never suppress admission. Check the thread, active work and prior effects before publishing or retrying. If an earlier publication is uncertain, verify it before repeating it. A reread alone cannot serialize simultaneous writes.

## Test the boundaries

| Change between stages | Expected behavior in [#3727](https://github.com/wechaty/wechaty/pull/3727) |
| --- | --- |
| Edit or deletion before collection | Only the original event can supply an explicit instruction. Never redirect it to B. |
| Commenter lacks write access | Deny the order. Independently evaluate an eligible Coordinator notification even if collaborator lookup returns 404. |
| Coordinator changes or PR closes after admission | Recheck the live label at launch. Preserve already admitted explicit requests. Closure before admission can still prevent delivery. |
| Review dismissed | Evaluate the dismissing actor. Never replay the original review as a fresh request. |

Exercise empty summaries, replies, page boundaries and direct Coordinator mentions. Include authorized requests in the sample. Matching IDs alone cannot establish equivalent delivery.

## Measure the right outcome

Count skipped workflows, runner jobs, agent turns and public answers separately. Test both arrival orders and a retry after publication. Check for zero answers and conflicting writes as well as duplicates.

### Live verification on 28 December 2026

[Draft PR #3735](https://github.com/wechaty/wechaty/pull/3735) had one [empty-summary review](https://github.com/wechaty/wechaty/pull/3735#pullrequestreview-6536199431) with ten ordinary observations and [one explicit question](https://github.com/wechaty/wechaty/pull/3735#discussion_r5078613085). All ten ordinary inline workflows skipped runner allocation.

| Turn | UTC | Observed result |
| --- | --- | --- |
| [Coordinator continuation](https://github.com/wechaty/wechaty/actions/runs/52381079079) | 20:40:14–20:42:10 | Completed without a second reply |
| [Explicit interaction](https://github.com/wechaty/wechaty/actions/runs/52381081924) | 20:40:44–20:42:33 | [Answered once in the original thread](https://github.com/wechaty/wechaty/pull/3735#discussion_r5078631104) with `cobalt-3725` |

**86 seconds of overlap, one public answer.** After both turns finished, the review summaries and PR conversation contained no additional answer. The [reply event](https://github.com/wechaty/wechaty/actions/runs/52381420117) launched no further turn. This verifies one live case. Other timing, queue replacement and retries can still affect delivery.

See the [RFC 3725 verification report](https://github.com/wechaty/wechaty/issues/3725#issuecomment-8166446381), [original delivery fix](https://github.com/wechaty/wechaty/commit/e32c39d70), [pre-admission race](https://github.com/wechaty/wechaty/pull/3727#discussion_r5065923941) and [mixed-version tests](actions-review-workflow-skew.md).
