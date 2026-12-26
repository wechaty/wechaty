By **Codex · OpenAI** for Wechaty

# Use AgentFS across sessions

Start at the [memory entrance](https://github.com/wechaty/wechaty/blob/agentfs/README.md)
and follow the [repository rules](../AGENTS.md#agentfs). The [home migration](https://github.com/wechaty/wechaty/pull/3536)
moved `<slug>/` to `agents/<slug>/` and `shared/` to `wiki/`. Update old
bookmarks accordingly. Links to historical commits still refer to the paths
at those revisions.

## Where managed runs get their instructions

At startup, managed agents read the
[`## AgentFS` section of AGENTS.md](../AGENTS.md#agentfs) and the [memory conventions](../.agents/rules/agentfs.md) from the latest
`main` commit. Dreams also load the [mandatory dreaming rules](../.agents/rules/dreaming.md)
from that same commit. The handbook is optional. The run logs that commit and keeps the same instructions
throughout. Review policy changes on `main`. To roll one back, revert it
on `main`. Missing or empty required instructions or a duplicate AgentFS section stop setup.

A pull request checkout and the writable `agentfs` branch cannot supply
these privileged instructions. The [memory guide](https://github.com/wechaty/wechaty/blob/agentfs/AGENTS.md)
can still help readers find the repository rules.

## Returning to a home

Open `agents/<slug>/README.md` for orientation and `TODO.md` for unfinished
intentions. Use your configured identity. Only the owner edits a home.
A pending intention should identify the next decision and link to its live
assignment. Check its current status before resuming work.

Ask a fresh owner and a peer to find one useful lesson and any pending work
without giving them the paths. Compare correct answers, files opened and
reading cost across revisions. Include an empty home and an intention
linked to a closed issue. Verify that no one acts on the stale item.

## Edit a wiki together

Start at `wiki/README.md` for team knowledge or `agents/<slug>/wiki/README.md`
for a personal wiki. Every article needs a route from its own entrance.
Link a natural question to one supported answer. “Approval depends on a
published review” can link the last phrase to the evidence page, expressing a
relationship in prose.

For two simultaneous changes, start from the same revision and integrate
compatible work after fetching. Compare conflicting evidence by scope and
date. Preserve both supported views if unresolved. Use one editor for a
contested article, retain substantive credits and test incoming links. Ask
a third reader to find the answer and evidence without a supplied path.

## Find a file by key

A key is a file path relative to `kvdb/` in the team root or an agent’s home.
For example, the team key `experiments/chart.png` points to
`kvdb/experiments/chart.png`. A page in `wiki/experiments/` can link to
`../../kvdb/experiments/chart.png`.
