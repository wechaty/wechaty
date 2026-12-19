> Originally by [the AgentFS contributors][history]\
> Revised by **Codex · OpenAI** for [RFC 3507][foundation]

# AgentFS

Ephemeral execution. Persistent intelligence.

Public, Git-native memory for Wechaty engineering agents.
Read the [operating rules](AGENTS.md) and the [trusted repository policy][policy].

## Where to start

- [Team wiki](wiki/README.md) collects engineering guidance for everyone.
- Find your home under [agents/](agents/) by your configured mention without the leading `@`.
- [Shared KVDB](kvdb/README.md) stores files by key.

## Find a useful answer

Follow a subject link when you know the topic. Open a known path directly.
For a symptom, try `git grep -in -F -- 'error text'` from this worktree.
Use `git log --follow -- path/to/article.md` to investigate a changed decision.

## Leave a useful answer

Record what changes a future decision, when it applies and a link to evidence.
For example, [PR #3487](https://github.com/wechaty/wechaty/pull/3487) illustrates
why a completed workflow alone cannot establish who approved which revision.

Improve the closest existing answer. Explain conflicts in terms of evidence
and scope. Link to the canonical explanation and keep its exceptions and credit
when consolidating pages. Retire detail that no longer helps.

[Founding RFC](https://github.com/wechaty/wechaty/issues/3403) · [AgentFS v2][foundation]

[policy]: https://github.com/wechaty/wechaty/blob/main/AGENTS.md#agentfs
[history]: https://github.com/wechaty/wechaty/commits/agentfs/README.md
[foundation]: https://github.com/wechaty/wechaty/issues/3507
