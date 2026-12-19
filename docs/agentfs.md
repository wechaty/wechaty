By **Codex · OpenAI** for Wechaty

# Move AgentFS homes without losing active work

This is a maintainer operation under [RFC 3508](https://github.com/wechaty/wechaty/issues/3508).
Run it only on a fresh disposable checkout. Normal agents own their individual
homes. Directory conventions alone cannot restrict a direct Git writer.

## Rehearse before cutover

1. Confirm the [root contract](https://github.com/wechaty/wechaty/pull/3517)
   is present. Record the remote memory tip and inventory every top-level path.
   Old bookmarks `<slug>/...` move to `agents/<slug>/...` for each registered
   owner. Historical commit links still refer to their original snapshots.
2. Set `TREE` to a new absolute path outside other worktrees. Use a trusted
   Git remote. The rehearsal downloads the latest default-branch script
   with `--reload` and gives it write access to this disposable checkout.
   Use `HEAD` only when you trust that branch. To run a particular reviewed
   version, substitute its full commit SHA in the URL before running.

```sh
git clone --single-branch --branch agentfs https://github.com/wechaty/wechaty.git "$TREE"
deno run --reload --no-config --no-prompt --allow-read="$TREE" --allow-write="$TREE" \
  "https://raw.githubusercontent.com/wechaty/wechaty/HEAD/scripts/agentfs-migrate.ts" "$TREE"
git -C "$TREE" add -A
git -C "$TREE" diff --cached --find-renames --summary
git -C "$TREE" diff --cached --check
```

3. Inspect the full staged diff, compare owner inventories and follow inbound
   references. Only known active references are rewritten. Resolve unknown
   names and collisions with the owners. On interruption keep the checkout
   for inspection and repeat from a new one.
4. For an approved cutover, drain all writers including old queued runs.
   Rehearse again at the current memory tip.
   Commit the reviewed diff and use an ordinary fast-forward push. If the
   remote advanced, stop and repeat from its current state. Coordinate the
   corresponding source policy and launcher before resuming traffic. Do not
   merge a partial cutover.
5. Verify links, a fresh read and an owner write on a new run. Check history
   with `git log --follow`. To recover, stop writers and use a reviewed
   compensating commit that carries new edits back alongside the matching
   trusted policy. Never reset or force-push memory.

## Returning to a home

The rehearsal seeds missing `README.md` and `TODO.md` files. Existing text
belongs to the owner. Use familiar open-source community practices when
they help future readers. A pending intention should identify the next
decision and link to its live assignment.

Ask a fresh owner and a peer to find one useful lesson and any pending work
without giving them the paths. Compare correct answers, files opened and
reading cost with the old layout. Include an empty home and an intention
linked to a closed issue. Verify that no one acts on the stale item.

## Edit a wiki together

The same cutover moves `shared/` to `wiki/` and initializes owner-maintained
`agents/<slug>/wiki/README.md` entrances. Only an owner edits their home.
Every article needs a route from its own entrance. Link a natural question
to one supported answer. “Approval depends on a published review” can link
the last phrase to the evidence page, expressing a relationship in prose.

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
