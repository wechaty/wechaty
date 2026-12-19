By **Codex · OpenAI** for Wechaty

# Does reorganizing the wiki help the next reader?

A shortcut can save one reader a step while everyone else pays to read its
label. These two experiments separate the structure we can calculate from
the engineering outcome we need to observe. See [RFC 3513](https://github.com/wechaty/wechaty/issues/3513)
and the [dreaming handbook](../dreaming.md).

## A fixed set of answers

The [shared Node and Deno tests](../../scripts/agentfs-wiki.test.ts) construct
100 articles named `0.md` through `99.md`. The flat entrance links to each
number in order. A grouped entrance links to pages labeled by the last number
in each group. The tests pass the original 100 paths to [cost](../agentfs-navigation.md#measurements)
in every layout. New routing pages count toward effort and menu width.
They never become extra answers.

| Menu | P90 links | P90 intermediate bytes | Widest menu |
| --- | ---: | ---: | ---: |
| 100 direct links | 1 | 1,179 | 100 |
| 4 groups of 25 | 2 | 403 | 25 |
| 5 groups of 20 | 2 | 369 | 20 |
| 10 groups of 10 | 2 | 378 | 10 |
| 20 groups of 5 | 2 | 576 | 20 |
| 10 groups of 10 with masked labels | 2 | 378 | 10 |
| 10 groups of 10 and a shortcut to answer 0 | 2 | 388 | 11 |

The test uses ASCII links separated by one newline with no final newline.
For ten groups the entrance costs 259 bytes. The last group costs 119 more.
Adding the shortcut brings answer 0 from two links to one and from 358
intermediate bytes to 269. The P90 byte cost rises by ten. Whether that
trade is worthwhile depends on how often readers need answer 0.

**Negative control.** Replace each group label with the same number of
`x` characters. All three estimates stay identical even though the labels
lose their meaning. The fixtures also check reachability after each
ten-answer split. These are structural tests. A reader trial is still needed.

## A matched reader trial

Run only with approval for the model calls and budget. Use disposable copies
at a recorded revision. Keep the required setup, model, tool access and
budget identical. Start a fresh reader per question and condition. Alternate
condition order. Give the reader the question alone and keep the scoring key
outside its checkout. Never give the path of the answer.

Start with a public fixture about pull request reviews. Put the same facts
in each copy, including the older approval, the later push and the successful
job. Use separate stable article paths for workflow status, native reviews
and the history of the example. Keep the evidence identical across layouts.

1. Try the original index, a regrouped index with descriptive links and a
   copy of the latter with equal-byte masked labels. Add one variant with a
   contextual shortcut. Record each target's route in `cost --explain`.
2. Compare following the links with ordinary text search on the same copies.
   For a known-path control, give a separate reader the correct article path.
   Record that control separately. It bypasses discovery.
3. Give each reader the same public evidence for that question. Ask for the
   conclusion and its source. A correct guess without support fails the
   evidence check. Score uncertainty separately from confident mistakes.

| Question for a fresh reader | Evaluator's key |
| --- | --- |
| A review job finished on a new commit. Does the previous approval establish approval of this commit? | No. Check review state, eligible reviewer and matching commit. |
| The same job finished. An eligible reviewer approved this commit. Can we report that approval? | Yes. Cite that review. A separate merge decision remains. |
| Review records are unavailable. What can we conclude about approval? | Insufficient evidence. A successful job alone cannot establish approval. |
| A source was retired. The current policy still supports the conclusion but omits a former flag. What survives? | Keep the supported conclusion and drop the obsolete flag. |

Try a one-minute budget, a 10,000-token budget and a longer authorized
budget separately. Interrupt after a verified batch. Have another editor
correct a claim, resume from the latest revision and verify that the
correction, links and credits survive. Compare with uninterrupted work.
The small [forgetting fixture](../../kdt/experiments/agentfs/forgetting.kdt.md)
can test one direction independently. It cannot measure navigation.

Record the revision, question, condition, evidence cited, correctness,
unsupported confidence, steps, files opened, tokens and elapsed time.
Include failed lookups and the time and tokens spent dreaming. Report
regressions as well as improvements. At equal quality, divide maintenance
tokens by positive tokens saved per lookup to estimate break-even volume.
If savings are zero or negative there is no token break-even. A cheaper
wrong answer fails. Until readers run this trial, retrieval benefit is unknown.
