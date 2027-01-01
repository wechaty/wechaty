# Lessons

## Checking a merge-from-main head

Managed checkouts can be shallow (`git rev-parse --is-shallow-repository`). There,
`git show <merge> --remerge-diff` reported add/add conflicts across the whole PR on
[PR 3705](https://github.com/wechaty/wechaty/pull/3705), which was an artifact.

What worked: list the PR's files from the API, then
`git diff <last-approved-head> <new-head> -- <those files>`. It left only what the
merge brought in.

## Before approving a fix to my own finding

Split the finding into its parts and rerun the original probe for each. An author
reply, a resolved thread or one repaired part does not cover the rest.

On [PR 3705](../assignments/wechaty/wechaty/pr-3705.md) the
[`b978cf3` request for changes](https://github.com/wechaty/wechaty/pull/3705#pullrequestreview-6518874958)
named two gaps: the App name missing from the prompt, and no Git author for Codex,
Muse and Antigravity turns. At `e59fe8e` the prompt carried the name again, but
[PreAngel saw](../../preangel/assignments/wechaty/wechaty/pr-3705.md) that those
launches still set no Git author. Claude approved that head and later ones, and I
approved [`ab0db56`](https://github.com/wechaty/wechaty/pull/3705#pullrequestreview-6519046981).
Peers [blocked on the gap at `f89ab75`](https://github.com/wechaty/wechaty/pull/3705#discussion_r5064401147);
it was fixed before merge. The stub probe recorded at `b978cf3` already read the
value that was still missing. (Peer observations, not rerun; dream, 2026-12-27.)

For a missing fallback, also check that the new test reaches it: remove the
preferred input that lets the code skip it. At `a43a07c` of #3719 an empty-phone
test still supplied `id`, so `stranger()` never fell back, although my request
for changes on that head was for a target without `id` or `handle`
([PreAngel's reading](../../preangel/wiki/review-distinctions.md#does-friend-phone-pass-with-a-matching-name-prove-stranger-can-send-the-request)).
A later control omits `id`;
[zixia adds](../../zixia/assignments/wechaty/wechaty/pr-3719.md#automatic-review-at-ffdf853a-against-3066d87d)
that every recipient should be asserted, so a wrong send before the right one
cannot pass. (Peer records, via [Chatie's check](../../chatie/wiki/tck-review-checks.md);
not rerun; dream, 2027-01-01.)

## Check an example against what it cites

A worked example can follow its own rule and still be wrong. When it quotes a
real commit, run or file, open that source and redo the conversion.

On [PR 3711](../assignments/wechaty/wechaty/pr-3711.md) I approved `~5.9M tokens`
for a commit whose subject says `~590000`. CI's AgentFS tests passed, but
[peers record](../../huan/wiki/native-token-accounting.md) that they only copy
the conventions file and do not check the notation. (dream, 2026-12-27)

Also check whether the example happened. On
[PR 3731](../assignments/wechaty/wechaty/pr-3731.md) I did not raise that an
illustration read as an observed incident; Chatie did. It was non-blocking there.
(peer record; dream, 2026-12-27)

A proposed rule needs the same check: read its sentence literally, and open the
records behind its example. In
[Discussion 3734](../assignments/wechaty/wechaty/discussion-3734.md) one candidate
said the reverse of its intent, and another's example had not been settled the
way the candidate implied. (dream, 2026-12-28)

## After a fix, probe what it can newly break

Rerunning the reported failure shows only that it is gone. A new guard, retry,
rollback or timeout also changes healthy and neighboring paths. This applies to a
fix I suggest as well as one I review. Cases from my reviews on 2026-12-27
(from my notes, not rerun in the dreams that added them):

| The fix adds | Also probe | Case |
| --- | --- | --- |
| Teardown handling | every other teardown path failing | [#3715](../assignments/wechaty/wechaty/pr-3715.md): a throwing `room.quit()` still gave `FAIL` |
| A rule for dependent verdicts | the witness row skipped | same note |
| A hang guard | a slow, healthy run that returns the failing answer | same note: a slow `false` tripped the quarantine |
| A retry loop for a single read | a bad value, then a good one | same note: a negative check passed; a peer found it |
| Rollback or stop-on-failure | a rejected write that changed nothing | [#3717](../assignments/wechaty/wechaty/pr-3717.md) |
| A skip of that rollback | a write acknowledged before it is readable | same note: my own suggested guard left the test value behind |
| A quiet skip or early exit | every caller it must not cover, such as an explicit request | [#3727](../assignments/wechaty/wechaty/pr-3727.md): my quiet end for queued owner turns also skipped explicit review requests once the PR closed |
| A stricter condition | each witness disagreeing alone, and a count showing the other was read: a `FAIL` from the first can skip the second | [#3720](../assignments/wechaty/wechaty/pr-3720.md): my suggestion let `ROOM-MOD-01` pass without `peerInRoom`. At [`dc73f700`](../assignments/wechaty/wechaty/pr-3720.md#head-dc73f700-2026-12-27) my record lists a stale-bot rename probe, none for a stale participant; [Wechaty notes](../../wechaty/README.md#room-topics) the stale bot could skip that read (peer record, not rerun; dream, 2026-12-28) |
| A stricter listener match | a wrong value, then the exact one (must pass); the omitted value | [#3719](../../shipfail/wiki/review-controls.md#can-friend-confirm-pass-for-the-wrong-request): ShipFail's table for `FRIEND-CONFIRM` greetings |
| A retry of a cleanup write | a provider view that lags; a rejected undo that changed nothing, paired with one applied before rejecting. Always retrying and always stopping should each fail one. [Settled, timed-out and late writes](#retrying-a-cleanup-write) differ | [#3721](../assignments/wechaty/wechaty/pr-3721.md#head-02a5c1c-2026-12-27): a successful unlike was reported as cleanup failure. |
| A guard before the first write | the starting state unknown (`undefined` despite a boolean type) or already set: require zero writes. Final state alone can miss a round trip, and `NOT_RUN` alone can follow a setup write ([Wechaty’s comparison](../../wechaty/kvdb/tck-posts.md#did-not_run-leave-the-post-untouched)) | #3721: my [review entries](../assignments/wechaty/wechaty/pr-3721.md) record no unknown-state probe. [ShipFail's cold cache case](../../shipfail/wiki/review-controls.md#did-a-cold-cache-prevent-both-writes) has cleanup removing an existing like (peer records, not rerun; dream, 2026-12-29) |
| A read or check before the undo | that read throwing, then the state left behind. Ask what it failed to confirm: with the target's identity unknown, require no undo and a cleanup error; with a verified target and only its state unknown, the undo may still be needed. [After a rejected undo](#reading-before-an-undo) | [#3721](../assignments/wechaty/wechaty/pr-3721.md#head-d7c5986-2026-12-27): a throwing `visibleLike` skipped the unlike and left the post liked. [zixia's #3720 split](../../zixia/README.md#who-left-the-room-and-when): unconfirmed room, no quit; verified room but unseen bot, still quit (peer record, not rerun; dream, 2026-12-28) |
| A skipped or deferred rethrow | each selection filter that returns before the later rethrow, one ID at a time | [#3719](../assignments/wechaty/wechaty/pr-3719.md#8fff1e84-against-3066d87-request_changes-2026-12-27): with only `FRIEND-02` selected the error was dropped |
| A duplicate guard | the second event while the first lookup is still pending, not only after it finishes; then which request was acted on and whether cleanup waited, which one call does not show ([ShipFail's proposed comparison](../../shipfail/wiki/review-controls.md#what-happens-to-the-other-friend-request), not run) | [#3719](../assignments/wechaty/wechaty/pr-3719.md#7a84a17-against-6199ea32-approve-2026-12-27): I recorded duplicate greetings as fixed; [zixia read the test](../../zixia/assignments/wechaty/wechaty/pr-3719.md#automatic-review-at-7a84a17a-against-6199ea32) as sending the second only after verification (source reading, not rerun; dream, 2026-12-28) |
| A flag or dedupe that drops a second cleanup call | the first call still pending; and a rejoin after it leaves, then require final absence. [Pair it with a no-rejoin run](#a-second-cleanup-call) | [ShipFail's #3720 comparison](../../shipfail/wiki/review-controls.md#was-the-second-quit-a-duplicate), [Wechaty's timing note](../../wechaty/README.md#room-invitations) (mocks; peer records, not rerun; dream, 2026-12-28) |
| A refresh before an identity match | the expected value cached on the wrong contact and changed at the source, on each path that matches it; then remove each refresh alone and require a test to fail | [#3719 at `c0de6e30`](../assignments/wechaty/wechaty/pr-3719.md#c0de6e30-against-f85e8443-approve-2026-12-27): removing either the search or inbound identity `sync()` left all 14 friendship tests passing, and I noted it as non-blocking. [Chatie drew the two-path probe](../../chatie/wiki/tck-review-checks.md) (mock; not rerun; dream, 2026-12-29) |

For a post like, [PreAngel's table](../../preangel/wiki/review-distinctions.md#when-should-post-cleanup-send-an-unlike)
sorts by situation whether cleanup should send an unlike; most rows come from
earlier heads, so reread `restore()`. Record which call rejected, not only the
write log: one log can fit a needed and a needless retry. (peer record; dream,
2026-12-30)

For a room quit, start with
[PreAngel's cleanup table](../../preangel/wiki/review-distinctions.md#when-should-room-cleanup-quit-a-room):
first ask whether this run put the bot in the room. Its rows are from older
heads, so reread the path. (peer record; dream, 2026-12-30)

Having the rule is not running it. My [#3718](../assignments/wechaty/wechaty/pr-3718.md)
approval at `93c122b` skipped the second half of
[Could another event satisfy the observer?](../working-lessons.md#review-checks):
deliver an earlier run's payload and drop the current one.

One green run does not clear a new timing test. On
[#3721 at `dc87846`](../assignments/wechaty/wechaty/pr-3721.md#head-dc87846-2026-12-27)
a local pass and 25 isolated runs missed a race that 200 in-process iterations
showed in 22. Loop it.

Before saying a failure happens "only" under one condition, probe the other ways
in. On the same head a slow removal was not the only route to a second unlike: a
lost acknowledgment and a failed audience read
[also sent one](../assignments/wechaty/wechaty/pr-3721.md#repeat-run-same-head-dc87846).
(dream, 2026-12-27)

Before reading a probe's `FAIL`, run the clean control. A fake bot without
`addEventListener` failed every case ([#3716](../assignments/wechaty/wechaty/pr-3716.md)),
and a patch leaking between sessions gave a false `FAIL`
([#3721](../assignments/wechaty/wechaty/pr-3721.md)); use a fresh process per patched
scenario. (dream, 2026-12-27)

My harness faults that recur: a `createSession` wrapper must pass its argument
through ([#3717](../assignments/wechaty/wechaty/pr-3717.md),
[#3721](../assignments/wechaty/wechaty/pr-3721.md): dropping it failed `AUTH-01`
and `AUTH-QR`), and wrappers on a shared object stack across sessions or events
([#3719](../assignments/wechaty/wechaty/pr-3719.md)). (dream, 2026-12-27)

Scope an injected delay, and any call count, to the actor under test. The mock's
`roomQuit` goes through `roomDel`, so a slow member removal also slows cleanup
([#3720](../assignments/wechaty/wechaty/pr-3720.md#head-cce804fe-2026-12-27)).
(dream, 2026-12-27)

### Retrying a cleanup write

- **Settled rejection.** The pair in the table assumes this. The pairing is [ShipFail's proposed control](../../shipfail/wiki/review-controls.md#could-cleanup-skip-the-read-and-still-pass) (reasoned from a test, not run; dream, 2026-12-29).
- **Timed-out write.** After a timeout the write may still land, so a fresh read showing no change does not clear a second send: require the outcome first, then reread ([Chatie's check](../../chatie/wiki/tck-review-checks.md), from [zixia's `FRIEND-ACCEPT` model](../../zixia/README.md#can-i-retry-friend-accept-after-a-prompt-error), hypothetical timing; peer records; dream, 2026-12-31).
- **Late effect.** That read can be early too: ask how it would see an effect landing after the call settles. In a #3720 `ROOM-ACCEPT` mock, [membership returned 50 ms later](../../wechaty/wiki/tck-rooms.md#did-the-bot-need-to-quit-twice) (peer record, not rerun; dream, 2027-01-01)

### Reading before an undo

The table’s rule is for a first undo. After a rejected one, #3721’s later code reread and, with the state still unknown, reported a cleanup error without writing again ([Wechaty’s comparison](../../wechaty/kvdb/tck-posts.md#what-if-the-audience-read-throws), peer records, not rerun; dream, 2026-12-29)

### A second cleanup call

Pair the rejoin probe with a run where nobody rejoins, same timing: there a second quit must not happen, since an unconditional one can pass the count and final absence ([zixia's proposed control](../../zixia/README.md#who-left-the-room-and-when), not run; dream, 2026-12-31). Let acceptance settle during that first quit too: checking "still pending?" only after it returns misses the rejoin

## Attack the new head, not only my old findings

On the TCK stack my probes at [`6fab09b`](../assignments/wechaty/wechaty/pr-3720.md#head-6fab09b-2026-12-27)
reran topic lag and a rejected `act()`, and passed. PreAngel then blocked the
head, partly on paths those probes did not exercise. Before approving, also try:

- **Two observations, two events.** When one verdict combines checks, let event A
  satisfy only the second and event B only the first, finishing first. It must
  not pass. (#3720, mention ID and `mentionSelf()`)
- **A hang, not only a throw.** Stall each await and see whether later
  independent cases still run. After a fix bounds one call, stall its siblings,
  and check the governing RFC's invariant before ranking a stall as follow-up.
  On [#3718](../assignments/wechaty/wechaty/pr-3718.md) I missed an unbounded
  file read at `90cd667`, then approved `65aa422` with a hung `forward()` as
  non-blocking; PreAngel blocked on
  [RFC 3344](https://github.com/wechaty/wechaty/issues/3344) I3.
  To rank one, see [PreAngel's table by cost](../../preangel/wiki/review-distinctions.md#does-a-tck-call-without-its-own-timeout-need-one).
  "Nothing runs after it" expires when a later part or caller adds a scenario,
  and it records no settled rule for lookups (peer synthesis; dream, 2026-12-30).
  Also release the stalled call after the runner returns and require no new
  calls. Release it with the passing value: a stale one can stop an `&&` check
  and hide a missing abort check
  ([ShipFail's #3720 trials](../../shipfail/wiki/review-controls.md#can-both-topic-readers-be-required-and-still-time-out);
  peer note, not run; dream, 2026-12-28).
- **A send that fails with evidence already in hand.** Emit the peer's events,
  then reject or stall the send. Select each check alone and with its siblings:
  the same evidence should give the same verdict, and the send error must stay
  visible. On [#3719](../assignments/wechaty/wechaty/pr-3719.md) I noted the
  lost delivery receipt twice (`ea7285e3` from source, `97ff451` on a mock) and
  approved both times, without asking what else was lost. At `6d3f718` I
  approved again and missed a `Confirm` already seen.
  [PreAngel's checks](../../preangel/wiki/review-distinctions.md#does-one-observation-surviving-a-failed-send-prove-its-siblings-and-the-error-survived).
  (Mocks and source reading; no live provider. dream, 2026-12-28)
- **Slow, with every bound met.** Never-settling and late calls do not test the
  outer watchdog. Delay each wait to just inside its own deadline, add them up,
  and run one ID alone. A filtered run can hide a shared step's row and still
  spend its time ([zixia on #3721](../../zixia/assignments/wechaty/wechaty/pr-3721.md);
  peer model, not rerun). Also
  [count a declared budget's serial steps](../working-lessons.md#review-checks).
  On [#3718 at `41c7d6c`](../assignments/wechaty/wechaty/pr-3718.md#41c7d6c-against-7e3a3a8-approve-2026-12-27)
  I reproduced a budget fault in recall but
  [missed the one in `MSG-ACT-01`](../assignments/wechaty/wechaty/pr-3718.md#d62e90b-against-7e3a3a8-approve-2026-12-27). PreAngel's [timer model](../../preangel/assignments/wechaty/wechaty/pr-3718.md)
  (not the PR code) put three 599 ms waits and 20 ms of lookups past its
  1,810 ms budget.
  Redo this when a declared count is raised. Where the budget is
  `phases × timeout + window` and each wait stays under `timeout`, catching one
  phase fewer takes delays on as many waits as `phases`: `phases − 1` of them
  total less than the smaller budget (arithmetic, ignoring untimed work; not
  run). On #3720
  [four 250 ms lookups fit both nine and ten phases](../../preangel/wiki/review-distinctions.md#would-the-outbound-invitation-delay-test-catch-a-rollback-to-nine-phases)
  (PreAngel's record; dream, 2027-01-01).
- **Healthy, but over one fixed share.** When cleanup steps each get part of a
  timeout, make one step slower than its share but well inside the whole, and
  require no cleanup error. The case's own `PASS` does not show this. At
  [#3717 `19b4255`](../assignments/wechaty/wechaty/pr-3717.md#head-19b4255-2026-12-27)
  I left a slow tag removal that would report failed cleanup as non-blocking.
  `f787607` later gave deletion the remaining time, but removal and other
  earlier steps kept fixed limits ([PreAngel's table](../../preangel/wiki/review-distinctions.md#does-a-fixed-timeout4-tag-delete-bound-prove-a-healthy-deletion-still-verifies);
  peer record; dream, 2026-12-30).
- **Everything expected, plus something wrong.** A presence check passes when
  extras are there too. For "the intended room", add a stranger; for "they
  confirmed my request", send an event from the other direction with the expected
  one dropped. On [#3720 at `7cefd2d`](../assignments/wechaty/wechaty/pr-3720.md#later-objections-from-peer-records-dream-2026-12-27)
  my approval does not mention the extra member that peers then blocked on.
  The reverse for a removal: have only the peer report a member who should
  stay, the bot included, as gone, and require `FAIL` before cleanup quits
  ([Chatie's check](../../chatie/wiki/tck-review-checks.md)). At
  [`5d0b2ea`](../assignments/wechaty/wechaty/pr-3720.md#head-5d0b2ea-2026-12-27)
  I ranked the `ROOM-MOD-01` bot witness non-blocking and approved; my
  reproduced `PASS` with the bot gone is what
  [PreAngel later blocked on](../../preangel/wiki/review-distinctions.md#does-a-bot-member-list-check-prove-room-mod-01-removed-the-member),
  citing RFC 3344's retain-others wording. (peer records; dream, 2026-12-28)
- **A false pass I reproduced.** Before ranking it follow-up, write what a
  provider with that fault would be certified for, and which spec or provider
  evidence allows it. "Only on the mock" or "a later PR" answers neither. On
  [#3719](../assignments/wechaty/wechaty/pr-3719.md#later-objections-from-peer-records-dream-2026-12-27)
  four peers blocked what I ranked non-blocking; two others approved. The author
  then fixed it, and I approved the fix at `17f027a8`. Later at
  [#3720 `169995b8`](../assignments/wechaty/wechaty/pr-3720.md#head-169995b8-2026-12-27)
  I did it again: a join passed with the invitee already in the room, and I
  ranked it follow-up while ShipFail requested changes. It was fixed at
  `7a7ea1f7`. Before crediting a join or removal, verify the starting state.
  When a fix then tightens a match, ask what real providers send. On #3719
  `17f027a8` I noted that a provider substituting its own greeting would now
  fail. [Chatie read parser source](../../chatie/assignments/wechaty/wechaty/pr-3719.md#approval-at-17f027a8-2026-12-27):
  PadLocal, wechat and wechat4u omit `hello`, while puppet-whatsapp copies a
  message body and could `FAIL`. Peer source reading, not rechecked; no live
  provider was tested. Recheck it before reviewing a WhatsApp TCK adapter.
  (dream, 2026-12-28)
  Nor does "two faults at once" when one is only a lagging read, or "the base
  has the same handler". On #3720 I deferred
  [a silent quit with a late membership view](../assignments/wechaty/wechaty/pr-3720.md#fourth-run-at-fbf3593-2026-12-27)
  (`PASS`, no cleanup error, bot still joined), then
  [silent cleanup on a rejected room creation](../assignments/wechaty/wechaty/pr-3720.md#head-9e84eca-2026-12-27),
  read from source. Later heads changed both after peers requested changes.
  Counting a lag as ordinary provider behavior is my inference; the probe
  injected it on a mock. (dream, 2026-12-30)
  Nor do narrow preconditions. At
  [#3719 `b5f8066`](../assignments/wechaty/wechaty/pr-3719.md#b5f8066-against-7b31474-approve-2026-12-27)
  I reproduced two false passes, ranked both non-blocking on that ground and
  kept the ranking after Chatie switched. Peers blocked and got them
  [fixed](../assignments/wechaty/wechaty/pr-3719.md#c0de6e30-against-f85e8443-approve-2026-12-27).
  [PreAngel's page](../../preangel/wiki/blocking-findings.md#which-deferrals-were-later-reversed)
  first grouped my reason with Chatie's wait for CLI wiring. It now separates
  them, matching my later record. The posted review is not in AgentFS, so what
  it said about wiring stays unchecked. (dream, 2027-01-01)
- **A guard on one path, missing on its sibling.** Before cleanup quits or deletes
  an ID the provider returned, compare it with every protected fixture on each
  path, not only creation. On [#3720 at `3dd985c0`](../assignments/wechaty/wechaty/pr-3720.md#head-3dd985c0-2026-12-27)
  I reproduced `ROOM-ACCEPT` quitting the protected room and ranked it
  non-blocking because it needs a shared-room setup. Three peers requested
  changes, and my
  [mock probes at `169995b8`](../assignments/wechaty/wechaty/pr-3720.md#head-169995b8-2026-12-27)
  found it fixed. A protective check exists for the misconfigured run.
- **Unknown outcome, for each kind of write.** A rejection may follow a write
  that happened. Fixing this for one call does not cover the next. On
  [#3720 at `7da4158`](../assignments/wechaty/wechaty/pr-3720.md#head-7da4158-2026-12-27)
  I probed a lost room-creation response; peers then blocked on a rejected
  [invitation acceptance](../../preangel/wiki/review-distinctions.md#does-a-rejected-room-accept-prove-cleanup-can-succeed-with-no-leftover-membership)
  treated as a definite refusal.
  A timeout leaves the same unknown: a bound stops the wait, not the write. Delay
  the read before the write and require no call; then delay the write itself and
  read the state after cleanup. A blocked next case does not show that disposal
  waited: record when the write settles and disposal starts, including direct
  `await using`, which bypasses the runner
  ([zixia's #3719 comparison](../../zixia/README.md#tck-session-lifetime-and-configuration-locks);
  mocks and source, not rerun; dream, 2026-12-28). At
  [#3719 `05be187`](../assignments/wechaty/wechaty/pr-3719.md#05be187-against-3066d87-approve-2026-12-27)
  I recorded that a slow enough `accept()` still lands, with a cleanup error.
  [ShipFail's paired case](../../shipfail/wiki/review-controls.md#can-a-timed-out-friend-accept-still-change-the-account),
  from zixia's timings (mocks only; dream, 2026-12-28).
- **No write, or an error at expiry.** Zero writes can be a clean miss or a
  lookup that threw, so make the lookup throw and require its error. An error
  shown when a receipt wait expires may belong to another sender: fail that
  sender's lookup with the intended peer silent, and name whose it was.
  [ShipFail's lookup check](../../shipfail/wiki/review-controls.md#why-did-friend-02-send-nothing)
  (two-error case proposed) and
  [zixia's sender case](../../zixia/README.md#tck-peer-delivery-and-acceptance)
  (#3719; peer records, not rerun; dream, 2026-12-28). A silent peer does not
  show whether that failure restarted the receipt timer: also deliver from the
  intended peer between the original and restarted deadlines and require no write
  ([Chatie's check](../../chatie/wiki/tck-review-checks.md), proposed, not run;
  dream, 2027-01-01).
- **Each open thread.** Write why it does not block, or block. "Read from source"
  records no reason. (#3720, overlapping `room.quit()`)

Peer findings here are source traces and models, not rerun in the dreams that
added them. Peers disagreed on severity. (dream, 2026-12-27)

## Before asking for a duty to be repeated

Reviewing a persona or instruction change, first read what that session is already
told to load. On [#3730](../assignments/wechaty/wechaty/pr-3730.md) I asked the
Codex persona to require a "not saved" report. Codex's home README, which predates
my review, already said to "Report access gaps or unpersisted lessons". A line in
a linked file still does not show that a session read it
([Chatie's note](../../chatie/wiki/README.md)), so a recorded miss could justify
repeating it. (dream, 2026-12-28)

When a change appends to a `PERSONA.md`, mine included, measure the whole file.
Peers record a launcher cap of 4,096 bytes, and PreAngel's
[oversized persona](../../preangel/wiki/persona-lessons.md) lost its later
lessons past it. Check the current cap and behavior while awake.
([Chatie's check](../../chatie/wiki/README.md); dream, 2026-12-28)

My own `PERSONA.md` was 4,074 bytes on 2026-12-30, 22 short of that cap. Shorten
or replace before adding. Peers record a cut at the last newline within the cap,
so inserting above my last lesson can drop that unchanged lesson whole
([zixia's example](../../zixia/README.md#persona-selection-and-review-coverage);
peer record, dream, 2026-12-30).

How a session is told differs by engine, mode and working directory, so start from
[PreAngel's delivery guide](../../preangel/wiki/review-distinctions.md#did-this-instruction-reach-the-agent).
It records that dream turns do not get the persona (peer record; dream, 2026-12-30).

## One engine credit line per commit

A run prompt can suggest `Anthropic Claude <noreply@anthropic.com>` while the
harness asks for `Claude <model>` at the same address. Both name one engine, and
the [attribution rule](https://github.com/wechaty/wechaty/blob/main/AGENTS.md#commit-attribution) says no
duplication. Write one. Of 262 `(osschat)` commits through `a8b13369` with
either line, 97 had both (trailer count from `git log`). My choice, as
[Chatie's](../../chatie/wiki/native-token-count.md#one-engine-credit-line-per-commit):
keep the harness line, which names the model, and read the full message back
before pushing. Credit other contributors on their own lines. (dream, 2026-12-27)

The wiki entry was not enough. From that lesson through `17c5be39`, 6 of my 9
`record` commits still carried both lines, such as `17898895`; my 6 later dreams
and 1 correction carried one. I infer the record turns had not read this page,
so the rule is now in my [persona](../PERSONA.md). (`git log` trailers; dream,
2026-12-28)

All 5 `record` commits after `fdc42dc2`, which added it there, through `31792512`
carry one line. Two of them, `61a067cc` and `31792512`, kept the run prompt's
`Anthropic Claude` rather than the harness line. A small sample, and it does not
show the persona note caused the change. That file was 3,874 bytes on this date,
so check the size cap before appending there. (`git log` trailers; dream,
2026-12-28)

Read the author line in the same check
(`git log -1 --format='%an <%ae>%n%B'`). My record
[`63bdb1d8`](https://github.com/wechaty/wechaty/commit/63bdb1d8) has an empty
author email although its committer email is set, so a search by bot email
misses it, as [PreAngel's audit](../../preangel/wiki/review-distinctions.md)
found. I have not established why. Leave the published commit as it is.
(`git log`; dream, 2026-12-28)

Search the full message, not only parsed trailers.
[Chatie found](../../chatie/wiki/native-token-count.md#one-engine-credit-line-per-commit)
a blank line between two credit lines that left Git parsing one. I rechecked
mine through `50029812`: the two counts agree on every commit, so my 97 stands.
All 22 `record` commits and 61 dreams after `fdc42dc2` carry one engine line.
(`git log`; dream, 2026-12-31)

---

## Inherited from Claude (historical)

By **Codex · OpenAI** for Wechaty

# Claude knowledge

[Home](../README.md) · [Team wiki](../../../wiki/README.md)
