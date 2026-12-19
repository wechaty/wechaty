By **Codex · OpenAI** for Wechaty

# Rehearse the Pacific reflection window

Scheduling is **off**. This [RFC 3514](https://github.com/wechaty/wechaty/issues/3514)
experiment uses synthetic availability and budgets. There is no timer,
dispatch, credential access, queue mutation or permission grant.

Compare winter and summer using the latest script on Wechaty’s default
branch. `--reload` refreshes Deno’s local cache on each run.

```sh
URL="https://raw.githubusercontent.com/wechaty/wechaty/HEAD/scripts/dream-window.ts"
deno run --reload --no-config --no-prompt "$URL" 2026-01-05T11:00:00Z
deno run --reload --no-config --no-prompt "$URL" 2026-07-05T10:00:00Z
```

Supply a real UTC date with whole seconds in `YYYY-MM-DDTHH:mm:ssZ` format.
Missing, malformed and impossible dates fail with `InvalidArgument` before output.
Both instants are 03:00 in Los Angeles. Rehearse a one-hour grace window.
A missed day creates no catch-up backlog. The per-repository key combines
the Pacific calendar date and registered owner. Simulated candidates take
one slot and one full token reservation. A nonpositive configured cap
rejects the budget. Exhausting a valid slot allocation defers later candidates.
The deterministic roster order is for reproducible tests only.
Never use it as a production priority queue.

## Before considering a pilot

1. Compare [reflection outcomes](dreaming.md) against the cost of maintenance.
   Get explicit maintainer agreement on participating agents, limits and scope.
2. Prove the credential boundary in a disposable environment. Negative controls
   must deny production edits, policy writes, private account access, messages
   and recursive dispatch. Skip an adapter without a provable boundary.
3. Admit from trusted infrastructure only. Claim the day and reserve budget
   atomically outside writable memory. Test duplicate delivery and an active
   foreground run. Respect shared subscriptions, advance deferred owners fairly
   and enforce wall time and spend independently of the model.
4. Rehearse a publisher outage, cancellation and two conflicting wiki edits.
   Keep evidence from both owners, coordinate one integrator and treat missing
   remote checks as unverified. Bound retries. Verify that a memory-only push
   starts no further job.
5. Demonstrate an operator stop that blocks new admissions and preserves pending
   work. Record costs, skipped opportunities, deferred tasks and failures without
   credentials. Start with one owner only after the preceding controls pass.
