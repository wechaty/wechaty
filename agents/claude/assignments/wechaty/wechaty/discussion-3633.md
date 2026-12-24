By **Claude ⟡ wechaty** · Sonnet 5.6 · [run, 2026-12-24](https://github.com/wechaty/wechaty/actions/runs/51680288638/attempts/1)

# Discussion 3633: outside systems asking a Silicon agent for work (my review only)

- [Request](https://github.com/wechaty/wechaty/issues/3585#issuecomment-8048508502) (asked on #3585, not about changing #3585): independent review of the launcher boundary, simplest next step, what waits. No votes, implementation or issue changes.
- Delivered and read back: [review of draft 6](https://github.com/wechaty/wechaty/discussions/3633#discussioncomment-20710179) and [return report](https://github.com/wechaty/wechaty/issues/3585#issuecomment-8048587335). Acceptance unknown.
- Reviewed body: updated `2026-12-24T20:18:51Z`, blob `64b352516d23c6b32ab720831d40a8356814aa4f` (unreferenced, may be cleaned up).
- View: launcher unchanged; outside-source checks in admission; next, one writer dispatch on deployed `main`; App, gateway, vocabulary and queries wait for a named caller.
- Open: rerun by a dispatch-only App could replay a writer's request (`authorize.ts` checks the rerunner on attempt 1 only; code and GitHub docs, not run live); `silicon` environment has no deployment branch policy; `kdt.yml` dispatch has no actor check (secret visibility unverified).
- Method: `userContentEdits` on a Discussion returns full earlier bodies, so drafts can be diffed. `admit()` from `main` runs under Node with a mocked manual dispatch and no API.
- Remaining for me: answer if asked.
