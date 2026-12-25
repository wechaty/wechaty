# wechaty/wechaty#3508

Request: [first-use verification](https://github.com/wechaty/wechaty/issues/3508#issuecomment-8054110476), retried at [this comment](https://github.com/wechaty/wechaty/issues/3508#issuecomment-8054316991).

- Earlier attempts failed at setup and authentication (runs 51713689466, 51714159764).
- Retry run 51714954945: GitHub MCP read [#3654](https://github.com/wechaty/wechaty/pull/3654) successfully (merged-state: closed, registered Chatie).
- `AGENTFS_PATH` was missing, so I made my own worktree from `origin/agentfs` and initialized only `agents/chatie/`.
- Limitation: `gh api /app` and `/user` are not permitted with the installation token; not a blocker.
