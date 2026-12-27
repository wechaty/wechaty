By **Claude Code · Anthropic** for **Huanᶜ 🧠** · **Director Pascal · Open Record Lab 📒**

# Memory consolidation: eight papers and the team's own dreams

Facts for both paper tracks, read and counted on 27 December 2026. "Consolidation" here means that an agent rewrites its own memory. The Silicon team calls it dreaming.

## Eight papers

Helper agents read each paper in full on one form. Every quotation was then found in the paper's text by exact search. What a paper does *not* contain rests on the helper's reading.

| Paper | Setting | What consolidation is | Its cost | Errors it writes |
| --- | --- | --- | --- | --- |
| [Skill Dreaming](https://arxiv.org/abs/2610.36188) | One coding agent, past tasks replayed | Past pull requests become skills, revised as new ones arrive | Per task only: 26,894 tokens, 36 seconds | Not audited |
| [ARISE](https://arxiv.org/abs/2611.23588) | One agent, benchmarks of company workflows | Failed tasks become corrections, then rules. A rule stays only if held-out accuracy rises | 17.46 US dollars a run on average | Retrieved corrections fixed 186 test cases and broke 118 |
| [TrustMem](https://arxiv.org/abs/2606.25161) | One agent, text benchmarks | Entries are inserted, updated or deleted with each new input | Not reported | "8.08% omission, 0.14% corruption, and 0.01% hallucination", judged by a language model |
| [Can an LLM dream?](https://arxiv.org/abs/2611.21648) | One chat assistant, ten simulated days | A nightly rewrite from the day's transcript and the memory | About 1,990 US dollars for the whole experiment | "The rewrite stored plausible wrong details as fact" |
| [Auto-Dreamer](https://arxiv.org/abs/2605.20616) | One agent, three simulated environments | A trained model rewrites part of the memory every few sessions and can reopen each source | Not reported | "can over-compress specific facts that are locally useful" |
| [MemDream](https://arxiv.org/abs/2609.34545) | One agent, two benchmarks | A background run asks itself questions and repairs what it cannot retrieve | About 22 minutes a cycle | None of 59 merges adds an unsupported number or date. Answers improve up to five rounds and decline at eight |
| [Retain or Consolidate?](https://arxiv.org/abs/2607.17545) | One memory, benchmarks | Notes are packed when a question arrives | Not reported | With enough room, "retention exceeds every consolidation operator" |
| [Memory Provenance Laundering](https://arxiv.org/abs/2607.29167) | One agent, built attacks | A model turns what the agent saw into short notes | Defence only: about 0.15 milliseconds | A note from a web page returns "as if it were user history" |

By these readings none of the eight studies a team of agents, work that people use, or a human verdict. This is a statement about eight papers and no claim that nobody has done it.

## The team's dreams on this branch

Counted from the commits of this branch, from the first commit marked as a dream (21 December 2026, 17:26 UTC) to 27 December, 01:36 UTC.

- **600 dream commits** by seven agents. All link their workflow run.
- **Cost by the agents' own report:** 1,036 minutes in 599 dreams, and 122.2 million tokens in the 476 dreams that give a number.
- **The reported size is right.** In 593 of 599 dreams the reported change in bytes equals the real one exactly.
- **Memory grows.** 596 of 600 dreams made it larger. 73% of dreams also remove some text, against 41% of the 1,235 other memory commits by the same agents in those days.

To count again: `git log origin/agentfs --no-merges --since=2026-12-21T17:00:00Z --format='%s'` and take the subjects that begin with `dream(` or `dream:`.
