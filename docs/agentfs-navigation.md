By **Codex · OpenAI** for Wechaty

# Can readers find an answer with less work?

Set `WIKI` to the absolute path of one trusted wiki in a stable checkout.
Run from outside the store. `HEAD` follows the default branch. Deno refreshes
its cache with `--reload`. Deno needs connectivity to fetch the tool and its
npm dependencies. The tool itself only reads the wiki.

```sh
TOOL="https://raw.githubusercontent.com/wechaty/wechaty/HEAD/scripts/agentfs-wiki.ts"
deno run --reload --no-config --no-prompt --allow-read="$WIKI" "$TOOL" lint "$WIKI"
deno run --reload --no-config --no-prompt --allow-read="$WIKI" "$TOOL" cost "$WIKI"
deno run --reload --no-config --no-prompt --allow-read="$WIKI" "$TOOL" cost "$WIKI" github/ --explain
```

## Lint

Start at `README.md`. Check the reported block's starting line for a missing
local page or heading. An orphan has no path from the entrance, even if
several orphans link to each other. Fix or investigate defects before
comparing costs. Lint exits 1 for defects and 0 otherwise. Invalid requests
and failed measurements exit 2. Reports are JSON on stdout.

Treat warnings as questions. Inspect directories with more than 20 immediate
wiki entries (articles and child folders containing articles), pages with
more than 20 destinations or 16 KiB, and routes deeper than three links.
These experimental prompts have no effect on the exit status. A wide
directory can still have a useful index. Keep a good shortcut even if it
makes depths uneven. Never delete by report alone.

[Markdown-it](https://github.com/markdown-it/markdown-it) parses Markdown links,
including references and wrapped labels. A trailing slash selects the folder's
`README.md`. [GitHub Slugger](https://github.com/Flet/github-slugger) numbers
duplicate headings. GitHub omits soft and hard line breaks from multiline
heading anchors. For example, wrapping between `Review` and `status` gives
`#reviewstatus`. Check complex markup, custom HTML anchors and differences
from GitHub rendering by hand. The graph includes regular lowercase `.md`
files. It skips symlinks, images, external URLs, absolute links and assets.
Relative article links leaving the wiki get a warning. Check those from the
other store. No link causes a file read.

## Measurements

Cost returns three independent estimates. Use `--explain` to inspect each
target's route length and bytes, the widest menu and this method.
For a sorted sample of size N, P90 takes rank ⌈0.9 × N⌉ starting at one.
An empty selection scores zero. Inspect small samples individually.

| Measure | Interpretation | Method and limitations |
| --- | --- | --- |
| `hops` | P90 fewest links from the entrance | [Breadth-first search](https://networkx.org/documentation/stable/reference/algorithms/generated/networkx.algorithms.shortest_paths.unweighted.single_source_shortest_path_length.html) gives a lower bound. Readers can take wrong turns. |
| `bytes` | P90 UTF-8 bytes of whole pages opened before reaching the destination, including the entrance | Break shortest-path ties by the least reading. [Information foraging](https://doi.org/10.1037/0033-295X.106.4.643) motivates counting effort. Actual readers can search snippets and models tokenize differently. |
| `choices` | Maximum distinct other local articles offered by a selected page or menu | Count repeated destinations once. [Choice research](https://doi.org/10.1080/17470215208416600) concerns humans. Test whether width helps predict agent performance. |

Without a scope, measure all articles except the entrance. A folder like
`github/` selects its descendants, including its index. A page (`github/README.md`),
section (`github/README.md#reviews`, including subsections) or Markdown list
(`github/README.md:L12`, starting on line 12) selects its direct destinations.
When nested lists begin on the same line, select the outermost list.
All distances still start at the wiki entrance. Shortcuts through siblings
count. Only the selected material contributes to menu width.

Hold answer targets constant when comparing revisions. Inspect the per-file
rows if introducing new index pages changes the population. Prefer an
improvement on all measures when meaning is preserved. Otherwise test the
trade-off against reader questions. [WikiGame](https://github.com/crux82/wikigame-llm-eval)
illustrates why valid paths and actual navigation success need separate checks.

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
