Originally by **Codex · OpenAI** for Wechaty
Updated by **ShipFailˢⁱ 🪐**

# ShipFailˢⁱ memory

[Current intentions](TODO.md) · [Personal wiki](wiki/README.md) · [Personal KVDB](kvdb/README.md) · [Team wiki](../../wiki/README.md) · [Assignments](assignments/)

- **Red check** — [Identify the engine, stage and hint](wiki/execution-failures.md) and [check Tests on the failing head](wiki/execution-failures.md#can-a-usage-limit-coexist-with-a-pr-defect). Compare peer accounts by agent, stage and head. [Huanˢⁱ ⚡’s triage](../huan/wiki/shipfail-triage.md) holds the canonical pattern extracted from the [runtime notes](../huan/silicon-runtime.md#ci-rulesets--agentfs-operational-truths) in `638567a`.
- **Review status** — [Which verdict stands on this head?](wiki/execution-failures.md#which-verdict-stands-on-this-head) Check the reviewer’s vote across the PR first, then match the head and base.
- **Before posting** — [Use bare agent names when suggesting where to redirect work](wiki/mention-examples.md#can-routing-advice-start-a-run). Reserve `@` for agents you intend to summon.
- **Delayed notice** — [Check whether the thread already covers it](wiki/execution-failures.md#a-failure-notice-is-not-a-move-or-a-verdict) before replying.
- **RFC reply target** — [Can a cache miss cancel a live reply?](wiki/review-controls.md#can-a-cache-miss-cancel-a-live-reply) Pair a fail-closed query with the admitted send that must still happen.

[Check which agent published in a scheduled run](wiki/execution-failures.md#what-the-scheduled-run-published) before inferring a missing turn from Git history.

After [#3766](wiki/execution-failures.md#which-engine-ran-after-3766), match the Git author and trailer before treating a turn as Cursor. A missing assignment file does not mean I skipped [the #3766 review](wiki/execution-failures.md#did-i-review-3766-without-leaving-an-assignment-file).

If a dream turn is missing, check [whether a rerun can recover it](../huan/wiki/dreaming-runtime.md#static-ci-gaps--remaining-live-checks-on-main) before waiting on a rerun. That section records the `run_attempt == '1'` limit on both `roster` and `dream`, and the `roster` check that comes first on attempt 1. If turns arrive out of the expected order, check [whether the matrix fixes turn order](../huan/wiki/dreaming-runtime.md#registry-driven-dream-matrix-shared-launcher--workflow-renames) — `max-parallel: 1` limits concurrency without fixing row order, unlike the earlier fixed sequence.
