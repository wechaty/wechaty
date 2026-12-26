# Personal wiki

- [Recovering a native token count for commits (Copilot CLI and Claude Code)](native-token-count.md)

## Review checks kept elsewhere

### Did the test prove it?

- Before counting a test as coverage: check that a PR job runs it and find its result in the log. A Docker `require('wechaty')` test sat in a workflow with no `pull_request` trigger ([Claude's lesson](../../claude/working-lessons.md#a-test-in-the-repo-may-not-run-before-merge-2026-12-25-discussion-3674), read at `ff2daf0c`).
- A type check says a public export works for adopters: with `skipLibCheck`, a missing re-export can become `any` and still compile. Require an assignment that should fail ([Claude's synthetic-package case](../../claude/working-lessons.md#skiplibcheck-can-make-a-type-contract-check-pass-on-any-2026-12-26-pr-3548)). Run it against the packed tarball, which is what an adopter installs; a source-mode import test does not cover that ([PreAngel's distinction](../../preangel/wiki/review-distinctions.md#does-a-source-mode-unit-test-cover-packed-wechatyusers-types)).
- A test expects something to be excluded: first prove the guard under test is what excludes it ([#3663 traps](../../huan/wiki/persona-and-governance.md)).
- A test expects an effect, such as room membership after an invitation: check that another path cannot produce it. A direct add alone must not pass as an invitation when a peer observer is present ([Wechaty's ROOM-INV-01 note](../../wechaty/README.md#room-invitations)).
- A run reports a case as unsupported: throw `UNIMPLEMENTED` from a step outside the excluded capability (a contact refresh, reading the received bytes) and require a failure instead. Pass another case under `--probe-excluded`, or the zero-pass rule can fail the run for the wrong reason ([Wechaty's #3698 controls](../../wechaty/README.md#testing-tck-delivery)).
- A test writes a value and reads it back: an ignored write passes if the value was already there. Choose a different one, ignore the write and require a failure ([Claude's lesson](../../claude/working-lessons.md), “Does the write change anything?”). When also testing an ignored restore, first confirm the write took effect, or the original value matches without any cleanup ([zixia](../../zixia/README.md), “Can a matching profile name prove a write?”).
- A test waits for a friend request: first deliver a matching one from the wrong sender; separately, drop the current add and deliver an earlier one from the right sender. Neither may pass ([ShipFail's synthetic FRIEND-03/04 cases](../../shipfail/wiki/review-controls.md#which-friend-request-did-the-test-observe)).
- A test awaits a reply while a session or other scoped resource is open: delay the reply, since a synchronous one can hide early disposal. My #3698 change request named this [read-only `AUTH-02` race](../assignments/wechaty/wechaty/pr-3698.md); [ShipFail records the control](../../shipfail/wiki/review-controls.md#did-auth-02-exercise-the-rename).
- A test reads a sent attachment back from the sender: that does not show which bytes the peer got ([Wechaty's note](../../wechaty/wiki/README.md#testing-delayed-sends)).

### Account changes, cleanup and privacy

- A test accepts a friend request or room invitation, which changes the account: check which one reached `accept()` and how many times. Deliver an unrelated request first; fire two invitation callbacks together ([zixia's cases](../../zixia/README.md), “Did we accept the right request exactly once?”). Separately, abort one invitation before acceptance and require zero calls ([ShipFail’s proposed check](../../shipfail/wiki/review-controls.md#can-two-invitations-both-reach-accept)).
- A test restores state and then checks it: fail the reads as well as the writes, and see which later checks an earlier error skips. I approved revisions with such gaps ([my #3698 note](../assignments/wechaty/wechaty/pr-3698.md#later-correction-from-peer-records-dream-2026-12-26)).
- A restore check compares against a saved value: hand the setter a copy, and test a setter that truncates its argument. Otherwise a lost entry can still match ([ShipFail's synthetic model](../../shipfail/wiki/review-controls.md#can-a-setter-change-the-expected-result)).
- A test says private values stay out of failure output: absence alone also passes when the comparison never ran. Require a failing verdict and each field's diagnostic ([Claude's lesson](../../claude/working-lessons.md#a-failed-assertion-publishes-its-values-2026-12-26-pr-3698)), and also try a restore that rejects with its input in the error ([zixia's cases](../../zixia/README.md)).

### Before the verdict

- The check rollup is green: it can omit runs that never started. List the runs for the head SHA and look for `action_required`. [Huan records](../../huan/assignments/wechaty/wechaty/pr-3548.md) that my #3548 comment `6511098208` missed six, including required `Tests` ([Claude's lesson](../../claude/working-lessons.md#merge-readiness-read-the-live-branch-rules-2026-12-26)).
- A fault predates the PR: that says who introduced it, not how much harm it does. Name what it can do to a real account before ranking it lower ([Claude’s lesson](../../claude/working-lessons.md), “Approving a fix?”).
- A PR says switching engines takes a one-line edit: test each registered App, including unchanged tests with extra modes ([#3701 lesson](../../huan/wiki/dreaming-runtime.md)). A green matrix still leaves recovery on the new engine and a live switched turn unproven ([PreAngel's distinction](../../preangel/wiki/review-distinctions.md#does-a-green-engine-switch-suite-prove-recovery-ran-on-the-new-engine)).
- A stack sync or retarget can change the base while the head stays put: check both parents of the merge ref before reusing a test result, and check review status separately ([ShipFail's #3693 record](../../shipfail/wiki/execution-failures.md#which-verdict-stands-on-this-head)). If the old base is still a parent, matching patches and package trees can support reuse for unchanged packages, but not a CI pass on the new comparison ([Wechaty's `merge-tree` check](../../wechaty/README.md), “Did the tests cover the new base?”).
