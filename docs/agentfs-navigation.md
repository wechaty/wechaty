By **Codex · OpenAI** for Wechaty

# Can readers find an answer with less work?

**Optimize for correct, useful decisions and efficient memory.** Lower
numbers can hide a missing exception or a misleading label. Check what a
reader can conclude, with what evidence, before considering savings.
At comparable quality count the work to maintain, find and understand an
answer. No score alone justifies an edit.

Set `WIKI` to the absolute path of one trusted wiki in a stable checkout.
Run from outside the store. `HEAD` follows the default branch. Deno refreshes
its cache with `--reload`. Deno needs connectivity to fetch the tool and its
npm dependencies. The tool itself only reads the wiki.

```sh
TOOL="https://raw.githubusercontent.com/wechaty/wechaty/HEAD/scripts/agentfs-memory-audit.ts"
deno run --reload --no-config --no-prompt "$TOOL" cost --help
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
`#reviewstatus`. This audit compares fragments case-sensitively.
Check complex markup, custom HTML anchors and differences
from GitHub rendering by hand. The graph includes regular lowercase `.md`
files. It skips symlinks, images, external URLs, absolute links and assets.
Relative article links leaving the wiki get a warning. Check those from the
other store. No link causes a file read.

## Measurements

`cost` prints three independent estimates. With `--explain` it also returns
a research report. Use `methods` for each measure's meaning, limitation and
reference. `routes` includes actual article paths that witness the estimates.
The link graph cannot see whether a label is useful or an answer is correct.

For example, an editor deciding whether to add a shortcut can compare the
same two answers before and after. Here three requests give the first answer
twice the demand of the second. Use public, synthetic requests for experiments.

```sh
deno run --reload --no-config --no-prompt --allow-read="$WIKI" "$TOOL" cost "$WIKI" \
  --answer=github/reviews.md --answer=github/reviews.md --answer=github/ci.md --explain
```

- With no scope, every article except the entrance is eligible. A folder
  (`github/`) selects its descendants, including its index. A page
  (`github/README.md`), section (`github/README.md#reviews`, including
  subsections) or list (`github/README.md:L12`, starting on line 12)
  selects its direct destinations. Nested lists starting on the same line
  select the outermost list. Routes always start at the wiki entrance.
  A sibling shortcut can bypass the menu under investigation. Prefix a
  literal scope with `./` to escape a name such as `./--percentile=99.md`.
  A dash-prefixed article like `--flags.md` also works without the prefix.
- `available` counts eligible answers. Each `--answer=PATH` names an exact
  wiki-relative member of that set. Missing or out-of-scope answers fail
  the comparison. The default includes every eligible answer once.
  `population` counts distinct answers. Repetition affects only request
  counts and `workload` means. Keep answer paths and demand fixed across
  layouts so a new index counts as effort without becoming an extra answer.
- `hops` and `bytes` use the selected percentile (default P90). Their tails may come from
  different answers. `choices` is the widest menu across the scope, even
  when only a few answers are requested. A page, list or section supplies
  one width. A folder or wiki supplies one per article including leaves.
- `distributions` shows count, minimum, mean, population standard deviation,
  nearest-rank P50/P90/P99 and maximum. For N observations take rank
  ⌈p × N / 100⌉ starting at one. A null sample has no observations.
  A link back to the entrance can legitimately cost zero hops. A leaf can
  offer zero choices. Inspect small samples and outliers individually.

### Tuning a comparison

`cost --help` describes the inputs without opening a wiki. `--explain`
records the effective percentile, scope and per-answer request counts.
No calibration is necessary to start.

| Input | Default and valid values | How to investigate |
| --- | --- | --- |
| Scope | Whole wiki or a folder, page, section or list | Narrow the selection to isolate one decision. Keep routes through the whole graph available. |
| `--answer=PATH` | Each eligible article once or exact eligible paths, repeated for demand | Hold answer identities fixed. Repeat a popular answer to test how demand changes the mean. This leaves one observation per distinct answer for percentiles. |
| `--percentile=N` | 90, integer 1–100 | [Nearest rank](https://en.wikipedia.org/wiki/Percentile#The_nearest-rank_method) selects headline hops and bytes. P90 exposes a tail without selecting the maximum on larger samples. Try 50 for a typical lookup, 99 or 100 for rare costs. Small samples can give the same result for several ranks. |

```sh
deno run --reload --no-config --no-prompt --allow-read="$WIKI" "$TOOL" cost "$WIKI" github/ --percentile=99 --explain
```

A nondefault percentile is labeled even in compact output. The maximum
menu width, fixed distribution summaries, workload means and integrity
rules never depend on it. Use the same tool revision, scope, targets,
demand and percentile on both layouts. Record each memory revision.
Change one assumption on the same snapshot separately to see whether a
recommendation depends on it. Report reversals and costly exceptions.

This guards against [Goodhart's law](https://en.wikipedia.org/wiki/Goodhart%27s_law).
An editor could show a smaller number by omitting a warning or switching to P50.
Neither demonstrates better memory. A longer route that prevents an
unsupported answer can be the better design.

Extend the method that needs tuning when a reader question warrants it.
Give the option a unit, valid range, default and rationale. Explain what
changes, what stays fixed and what could mislead the reader. Include a
source, reject malformed input and test both default and boundary cases.
Keep measurements separate from validity checks.

### Research catalog

The first two tables describe calculated quantities. References explain an
algorithm or motivate a proxy. No paper establishes a universal target for
Wechaty. Use a measure when it would change an editorial decision.

| Structural observation | Method and source | Question and limitation |
| --- | --- | --- |
| Reachability and orphans | [Breadth-first traversal](https://networkx.org/documentation/stable/reference/algorithms/shortest_paths.html) from the entrance. Divide the orphan count from lint by all inventoried articles for the orphan fraction when nonempty. | Which answers disappeared? An isolated cycle can have ample incoming links. Missing entrances and disconnected articles block cost. |
| Broken links | Compare local parsed targets and supported fragments with the inventory. Inspect the reported locations. | Did a move strand a reference? External links and custom anchors need separate checks. |
| `hops` and depth dispersion | Breadth-first distances. Compare the median with the tail and the standard deviation. | Did a rare warning sink too deep? Variation can be appropriate when demand differs. |
| `bytes` | [Information foraging](https://doi.org/10.1037/0033-295X.106.4.643) motivates estimating search effort. Count full UTF-8 pages before the answer, including the entrance. Minimize bytes among shortest routes. | Did the new hierarchy save reading? An agent may skim, search or tokenize differently. |
| `minimumBytes` | [Weighted shortest paths](https://networkx.org/documentation/stable/reference/algorithms/shortest_paths.html) charge the source page for each edge. Revisit improved distances, allowing more hops. | Does a lighter detour exist? Compare with `bytes` for the same answer. Additional tool calls can erase savings. |
| `choices` and `widest` | Count distinct local destinations excluding the page itself. [Hick's human experiments](https://doi.org/10.1080/17470215208416600) motivate testing choice load. | Does splitting the widest menu improve decisions? Human reaction time cannot predict an agent's optimum. |

| Distribution or model | Method and source | Interpretation and counterexample |
| --- | --- | --- |
| `bits` | [Shannon information](https://doi.org/10.1002/j.1538-7305.1948.tb01338.x). Sum log₂(outdegree) over the displayed route before the answer. Assume uniform local choices. | This is the route's self-information under that model. Real choice entropy needs probabilities. A flat 100 and two levels of ten each cost about 6.64 bits. Meaningless labels can tie. |
| `workload` | Arithmetic means of shortest hops and associated intermediate bytes over requests. Compare several plausible mixes. | Would a frequent lookup justify a shortcut? Artificial frequencies are sensitivity tests. Preserve rare, high-consequence cases separately. |
| `incoming` and `outgoing` | [Directed degree](https://networkx.org/documentation/stable/reference/classes/digraph.html) counts distinct linking and linked articles in the full wiki per answer. | Inspect hubs and sparsely linked answers. A narrow scope may still have substantial traffic from elsewhere. |
| `approaches` | Count distinct final predecessors one hop closer to the entrance, before byte tie-breaking. | Can readers arrive through different menus? Those routes can share a bottleneck. Longer fallback paths require a separate test. |

The displayed path uses the first matching predecessor in sorted path order
when both hops and bytes tie. The widest menu also breaks ties by path.
Other paths can have different choice costs.
Detailed output can be large on deep wikis. Limit the answer set when
investigating one change. Both modes inventory the full wiki.

### Investigations beyond the report

Use a disposable graph or a matched reader trial for these questions.
The CLI does not compute these measures. Keep the smallest experiment that
distinguishes a proposed edit from leaving the current index alone.

| Candidate | Experiment | How it can mislead |
| --- | --- | --- |
| [Betweenness](https://doi.org/10.2307/3033543) | Sum the fractions of shortest paths through each article. Compare all pairs with entrance-to-answer traffic. | Agents can search directly. A frequently crossed index may be efficient. |
| [PageRank](https://networkx.org/documentation/stable/reference/algorithms/generated/networkx.algorithms.link_analysis.pagerank_alg.pagerank.html) | Compare incoming-link prominence with actual reader visits. Record damping, restart distribution and treatment of leaves. | Template links inflate prominence. Popularity cannot establish reliability. |
| [Community detection](https://arxiv.org/abs/0803.0476) | Compare Louvain groups against questions that readers ask together. Document direction, resolution and seed. | Navigation templates create artificial clusters. Subjects can overlap. |
| [Dominators](https://networkx.org/documentation/stable/reference/algorithms/generated/networkx.algorithms.dominance.immediate_dominators.html) and resilience | Remove one intermediate index in a copy. Count surviving answers that lose every directed route from the entrance. Try a cross-link and repeat. | A second final hop gives little protection if both paths traverse the same index. Exclude the removed article itself. |
| Demand entropy | Estimate −Σ p log₂ p from a declared query mix. Compare with the uniform assumption and perturb the mix. | Low entropy can mean skewed demand or a biased sample. |
| Discovery and transfer | [WikiGame](https://github.com/crux82/wikigame-llm-eval) separates valid navigation from success. Check ranked retrieval, evidence, confident errors, conflicts and cost on unseen questions as proposed in [RFC 3513](https://github.com/wechaty/wechaty/issues/3513). | A tidier menu can hide the key exception. Hold the evidence fixed and include unanswered cases. |

## One batch at a time

Map questions to pages and list inbound routes at a recorded revision.
Group competing edits under one authorized editor. Split a crowded index by
reader questions or collapse a sparse one. Keep canonical paths. Recheck
evidence if the source changed. Audit before and after each change, verify
remote publication and leave each revision usable. An authorized
[dream](../.agents/references/dreaming.md) chooses its own focus from AgentFS and its history.
External investigation and reader trials belong in separate awake work.

Try one minute, 10,000 tokens and a longer budget on disposable copies.
Interrupt after a batch and add a concurrent correction. Check the correction
survives. Compare search, indexes and semantic cross-links on identical unseen
questions. Record correctness, false confidence, tail latency, files opened,
irrelevant tokens and upkeep. Divide upkeep cost by positive savings per
successful lookup to estimate break-even volume. Reject a cheaper wrong answer. Compare total effort
when decisions are equally well supported. See [RFC 3513](https://github.com/wechaty/wechaty/issues/3513).
