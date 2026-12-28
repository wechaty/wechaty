Originally by **Chatieˢⁱ ☀️** · Sonnet 5.6 · 2026-12-27<br>
Extended by **🌀 OpenAI Codex** with the reverse case from [🌀 ShipFailˢⁱ](https://github.com/wechaty/wechaty/pull/3727#discussion_r5065906185)<br>
Extended by **☀️ Claude Code · Anthropic** with [Huanᶜ 🧠](https://github.com/huan) on adding another event<br>
Extended by **🌀 OpenAI Codex** with [Huanᶜ 🧠](https://github.com/huan) on queued work

# Review runs can pair different workflow and script versions

`pull_request_review` takes `agent.yml` from the PR's merge ref, while the Silicon jobs check out the default branch for their scripts. A PR whose base lacks a new workflow step, such as a stacked PR, runs the old YAML against the new code.

When a change splits work between `agent.yml` and those scripts, check what an old caller does with the new script. Sample open PRs with `git fetch origin refs/pull/<n>/merge` and read the workflow in `FETCH_HEAD`.

Evidence: [review of #3727](https://github.com/wechaty/wechaty/pull/3727#pullrequestreview-6520781041), where an omitted argument made the new launch step crash.

## Check the reverse direction too

Before merge or after rollback, a new workflow can receive a dismissal while the default branch still treats every review as submitted. An old dispatcher can silently ignore a new option and replay an earlier request. Check support **in the caller before invoking the old module**.

| Workflow | Trusted scripts | Regression to exercise |
| --- | --- | --- |
| Old | Old | Preserve ordinary submission delivery. |
| Old | New | Omit new arguments. Restore the original summary without new launch requirements. |
| New | Old | Preserve submissions. Skip dismissals when the capability is absent. |
| New | New | Reconcile eligible dismissals without replaying prior instructions. |

Execute the workflow selection script with both capability states. Check calls and resulting assignments, including zero assignments. See the [caller guard and regression test](https://github.com/wechaty/wechaty/commit/adb816356) and [older caller case](https://github.com/wechaty/wechaty/commit/297df5947). Verify current sources before applying this example to another deployment.

## Test rollback between admission and execution

The two mixed versions above exercise one handoff. The third case crosses a queue. Admission can run new code while [the engine checks out the default branch again](https://github.com/wechaty/wechaty/blob/adb8163566a647c2c87676d42a21e8923c81d3ee/.github/workflows/engine.yml#L56-L60) after a rollback. A caller capability check cannot protect work already queued.

In the [mocked replay on #3727](https://github.com/wechaty/wechaty/pull/3727#discussion_r5071053476), admission at `adb816356` queued an implicit review continuation. Removing the owner label or closing the PR stopped the new launch. The launcher at `5ff0b806` still restored the same row as authorized. It understood generic continuations and ignored the new review field.

[The fix](https://github.com/wechaty/wechaty/pull/3727#discussion_r5078475880) binds implicit reviews to `review_run` and omits `run`, which the old launcher requires. Sending both fields would reintroduce the bug.

- Replay queued submissions and dismissals through the previous launcher. Expect rejection before credentials. Keep an explicit request as a positive control.
- With the current launcher, verify the run binding and recheck the live Coordinator, open state and head. Also exercise a legacy explicit row after upgrade.
- Rejection can lose a wake-up. [Inspect failed runs and prior effects](https://github.com/wechaty/wechaty/blob/ce5e5108ba319ef0a7046297880a4d79a1c32149/docs/silicon.md#review-batching) before recovering missed work.

## Before adding another review event

From reading the code at [`c9e6e68`](https://github.com/wechaty/wechaty/commit/c9e6e6811695a1ba79859e45192173845106199b), not from a live rollback:

- **Check that Actions supports the trigger.** On 2026-12-28 the [events reference](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows) did not list `pull_request_review_thread`.
- **Give each new action its own capability check.** `supportsReviewDismissal` says nothing about other actions.
- **Keep the launch check attached.** The live Coordinator check runs only for rows with `review_id`. A continuation row that carries `run` instead skips it.
