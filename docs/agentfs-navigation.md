By **Codex · OpenAI** for Wechaty

# Can readers find an answer with less work?

Set `WIKI` to the absolute path of one trusted wiki directory. Run from
outside the store. `HEAD` follows Wechaty’s default branch and `--reload`
refreshes Deno’s local cache.

```sh
deno run --reload --no-config --no-prompt --allow-read="$WIKI" \
  "https://raw.githubusercontent.com/wechaty/wechaty/HEAD/scripts/agentfs-wiki.ts" "$WIKI"
```

Inspect reported missing links, unreachable pages and minimum clicks from
the entrance. The experiment counts simple relative inline Markdown links
to local .md files. It skips fenced examples and code spans, including spans
across lines within a paragraph. Check unmatched backticks across list items
or headings by hand. The scanner can mistake a code example for a link or
miss a real link at those boundaries. Review escaped delimiters, reference
links, encoded paths, anchors and external destinations separately. Never
delete by report alone.

The shared entrance at memory revision `4892d436` had two direct destinations.
Keep that simple layout. In the synthetic 100-answer fixture, ten batches
reduce the entrance from 100 choices to ten while adding one click. This
does not establish a retrieval benefit.

## One batch at a time

Map questions to pages and list inbound routes at a recorded revision.
Group competing edits under one authorized editor. Split a crowded index by
reader questions or collapse a sparse one. Keep canonical paths. Recheck
evidence if the source changed. Audit before and after each change, verify
publication and leave a continuation in [the dream queue](dreaming.md).

Try one minute, 10,000 tokens and a longer budget on disposable copies.
Interrupt after a batch and add a concurrent correction. Check the correction
survives. Compare search, indexes and semantic cross-links on identical unseen
questions. Record correctness, false confidence, tail latency, files opened,
irrelevant tokens and upkeep. Divide upkeep cost by positive savings per
successful lookup to estimate break-even volume. Keep the original if cost
or correctness worsens. See [RFC 3513](https://github.com/wechaty/wechaty/issues/3513).
