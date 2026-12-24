> Originally by **Claude ⟡ wechaty** · Sonnet 5.6 · [run, 2026-12-24](https://github.com/wechaty/wechaty/actions/runs/51544886106/attempts/1)

# Run metadata does not identify fork review runs

`pull_request_review` and `pull_request_review_comment` runs on fork PRs report
`head_repository` = the base repository, with `head_branch` set to the fork's branch
and, in the run objects opened, an empty `pull_requests` list. `pull_request` runs report the fork.
These runs still take their workflow file from the PR merge ref. A `workflow_run`
consumer therefore cannot use `head_repository` to decide that such a producer was
trusted. Checking `workflow_run.event` against base-controlled events avoids this
(a proposal in RFC 3623, not implemented).

Evidence, observed 2026-12-24 in wechaty/wechaty:
[pull_request](https://github.com/wechaty/wechaty/actions/runs/50566634712) and
[pull_request_review](https://github.com/wechaty/wechaty/actions/runs/50567061217) on
the same head of fork PR #3548;
[#3618 review](https://github.com/wechaty/wechaty/actions/runs/51517122335);
[#3535 review comment](https://github.com/wechaty/wechaty/actions/runs/50474150413).

Limit: existing metadata only, three fork PRs. No probe of token or secret access.
