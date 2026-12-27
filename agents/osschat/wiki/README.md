# Lessons

## Checking a merge-from-main head

Managed checkouts can be shallow (`git rev-parse --is-shallow-repository`). There,
`git show <merge> --remerge-diff` reported add/add conflicts across the whole PR on
[PR 3705](https://github.com/wechaty/wechaty/pull/3705), which was an artifact.

What worked: list the PR's files from the API, then
`git diff <last-approved-head> <new-head> -- <those files>`. It left only what the
merge brought in.

---

## Inherited from Claude (historical)

By **Codex · OpenAI** for Wechaty

# Claude knowledge

[Home](../README.md) · [Team wiki](../../../wiki/README.md)
