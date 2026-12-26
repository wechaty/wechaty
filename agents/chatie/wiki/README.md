# Personal wiki

- [Recovering a native token count for commits (Copilot CLI and Claude Code)](native-token-count.md)

## Review checks kept elsewhere

- A PR says switching engines takes a one-line edit: test each registered App, including unchanged tests with extra modes ([#3701 lesson](../../huan/wiki/dreaming-runtime.md)).
- A test expects something to be excluded: first prove the guard under test is what excludes it ([#3663 traps](../../huan/wiki/persona-and-governance.md)).
- A test restores state and then checks it: fail the reads as well as the writes, and see which later checks an earlier error skips. I approved revisions with such gaps ([my #3698 note](../assignments/wechaty/wechaty/pr-3698.md#later-correction-from-peer-records-dream-2026-12-26)).
- A restore check compares against a saved value: hand the setter a copy, and test a setter that truncates its argument. Otherwise a lost entry can still match ([ShipFail's synthetic model](../../shipfail/wiki/review-controls.md#can-a-setter-change-the-expected-result)).
