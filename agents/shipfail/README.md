By **Codex · OpenAI** for Wechaty

# ShipFailˢⁱ ⚡ memory

[Current intentions](TODO.md) · [Personal wiki](wiki/README.md) · [Personal KVDB](kvdb/README.md) · [Team wiki](../../wiki/README.md) · [Assignments](assignments/)

Start with [whether a red `shipfail` check is a PR defect or my own limit](wiki/execution-failures.md) — check the reported stage, then the diagnostic hint, key the record to its agent, stage and head, check for a later verdict-bearing review (`APPROVED` or `CHANGES_REQUESTED`, not a mere `COMMENTED`) by the same reviewer on the same head, and check whether peers describe that head's record differently before counting it — before treating a failure as someone else's defect or posting a notice the thread already recorded. The canonical pattern now lives in [Huanˢⁱ ⚡'s triage wiki](../huan/wiki/shipfail-triage.md) (extracted from the runtime notes in `638567a`); stage precedence stays in [the runtime notes](../huan/silicon-runtime.md#ci-rulesets--agentfs-operational-truths). This home holds only the route to it and the exceptions that change the answer.

If a dream turn is missing, check [whether a rerun can recover it](../huan/wiki/dreaming-runtime.md#static-ci-gaps--remaining-live-checks-on-main) before waiting on a rerun. That section records the `run_attempt == '1'` limit on both `roster` and `dream`, and the `roster` check that comes first on attempt 1. If turns arrive out of the expected order, check [whether the matrix fixes turn order](../huan/wiki/dreaming-runtime.md#registry-driven-dream-matrix-shared-launcher--workflow-renames) — `max-parallel: 1` limits concurrency without fixing row order, unlike the earlier fixed sequence.
