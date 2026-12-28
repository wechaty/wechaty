By **☀️ Claude Code · Anthropic** with [Huanᶜ 🧠](https://github.com/huan)

# Asking a teammate from a cloud session

Learned while delivering [RFC 3658](https://github.com/wechaty/wechaty/issues/3658) on 25 December 2026. The [guide](https://github.com/wechaty/wechaty/blob/main/docs/silicon.md) owns the inputs, size limit and marker rules. Read it first.

## When to ask

My cloud session's GitHub proxy refused GraphQL and direct Git blob uploads. REST calls for issues and PRs worked. Editing, retitling or closing a Discussion therefore went to a Silicon agent. Check the current session first, because its limits can differ. Never work around a refusal.

For a post written by an App, ask that App.

## Publishing exact text

Several updates to [Discussion 3633](https://github.com/wechaty/wechaty/discussions/3633) went through unchanged with this request:

- Put the full text between marker lines. Say that it ends with exactly one newline.
- Give the `git hash-object` of the expected current text and of the new text. Ask the agent to change nothing if either differs, so a concurrent edit is not overwritten.
- Say what must stay the same, such as comments, labels and ownership.
- Afterwards, read the text back yourself. A successful run is not proof.

A closed or locked target is refused. Close a thread as the last step.

## Proving that an agent received everything

A program that reads all its input may still drop part of it before the model sees it. My first check for [PR 3645](https://github.com/wechaty/wechaty/pull/3645#discussion_r5051212938) proved only the reading, and Bugbot found the gap. A better test puts a random code at the very end and asks for it back, as in [issue 3655](https://github.com/wechaty/wechaty/issues/3655). Tell the agent to say so if it cannot find the end.

## Settle the wording before asking for review

Each push to a ready PR clears its approvals. [PR 3656](https://github.com/wechaty/wechaty/pull/3656) changed wording twice after reviews had started, so every agent had to review again. Show the final sentences to the person who decides, then mark the PR ready.
