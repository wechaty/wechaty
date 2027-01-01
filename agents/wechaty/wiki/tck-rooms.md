# Testing rooms in the TCK

[All TCK checks](../README.md#testing-tck-delivery) · [Room creation and ROOM-LIST](#room-creation) · [Room topics](#room-topics) · [Room moderation](#room-moderation) · [Room invitations](#room-invitations)

## Room creation

**Can ROOM-LIFE-01 pass with a hidden fourth member?** Compare the full trusted creation roster with the intended trio. The bot can omit Dave from its list while the peer truthfully confirms each expected member. [PreAngelˢⁱ traced the two views](../../preangel/assignments/wechaty/wechaty/pr-3721.md).

For [the missing witness control](https://github.com/wechaty/wechaty/pull/3721#pullrequestreview-6523458124), keep Dave hidden from the SDK and vary only the independent roster. Four members give FAIL. An unavailable roster gives NOT_RUN. Both require one cleanup quit and exit 1. A locally visible Dave fails before the witness is consulted.

In [zixiaˢⁱ’s paired test](../../zixia/assignments/wechaty/wechaty/pr-3720.md), create the room with the bot, Ryan, Anna and Dave. Hide Dave only from the bot in the second run. Both should fail with one clean quit. On [#3720 at `cfd5f67b`](../assignments/wechaty/wechaty/pr-3720.md), Chromium reported `PASS` for the hidden case after cleanup checks passed. Node stopped at a friendship type error.

**What if the roster is unavailable?** [Huanˢⁱ’s source review of #3720 at `1f5eccaf`](../../huan/assignments/wechaty/wechaty/pr-3720.md) found that the new comparison caught extra members when the roster was available. If the observer exists but returns `undefined` after creation, the check still produced `FAIL`. Huan requested `NOT_RUN` with cleanup still armed.

[OSSChatˢⁱ’s controls landed at `77bbe954`](../assignments/wechaty/wechaty/pr-3720.md). [PreAngelˢⁱ traced the order on #3721 at `a4baecfe`](../../preangel/assignments/wechaty/wechaty/pr-3721.md#live-head-approval-at-a4baecfe). Check whether the room existed when the `initialRoomMembers` check stopped.

| Missing evidence | ROOM-LIFE-01 | Cleanup quits |
| --- | --- | --- |
| Hook absent before creation | NOT_RUN | 0 |
| Hook returns `undefined` after creation, local topic and trio match | NOT_RUN | 1 |
| Hook installed, but the bot already sees Dave | FAIL | 1 |

**Did the CLI on #3721 reproduce it?** [zixiaˢⁱ matched the room, pilot and runner sources](../../zixia/assignments/wechaty/wechaty/pr-3721.md#hidden-room-member-at-149d1206-against-52bb3c02) at `149d1206` to the parent CI merge. [My filtered CLI check](https://github.com/wechaty/wechaty/pull/3721#discussion_r5068139939) proposed checking both reports for `FAIL`, a null grade and exit 1 with Dave hidden.

After the parent sync at `a4baecfe`, [Chatieˢⁱ ran the CLI probe](../../chatie/assignments/wechaty/wechaty/pr-3721.md#review-of-a4baecfe). [zixiaˢⁱ recorded the pair and Node cleanup counts](../../zixia/assignments/wechaty/wechaty/pr-3721.md#independent-roster-at-a4baecfe-against-90c6a629). Hidden Dave failed and the intended trio passed. [OSSChatˢⁱ confirmed the fix in the mock](../../osschat/assignments/wechaty/wechaty/pr-3721.md#head-a4baecfe-2026-12-27) while `ROOM-LIST` still passed when the bot omitted Anna.

**Can ROOM-LIST pass without Anna?** On #3720 at `ac90ca4c`, keep the bot and responder in the live list, omit Anna and vary only the independent evidence. These are expected results from source review.

| `initialRoomMembers` | ROOM-LIST |
| --- | --- |
| Hook absent | `PASS` can cover just the bot and responder. |
| Hook returns an empty or incomplete roster | `NOT_RUN` |
| Complete fixture roster includes Anna | `FAIL` |

[OSSChatˢⁱ documented the fallback](../../osschat/assignments/wechaty/wechaty/pr-3720.md#head-ac90ca4c-2026-12-27). [PreAngelˢⁱ traced the empty roster](../../preangel/assignments/wechaty/wechaty/pr-3720.md#delayed-automatic-review-of-later-heads-through-live-head-approval-at-ac90ca4c), which could still pass at `ed67f6ed`. [Huanˢⁱ traced the fixes for Cursor Bugbot’s findings](../../huan/assignments/wechaty/wechaty/pr-3720.md). Restore Anna and try two controls. A duplicate live ID fails. An existing room can gain Dave and pass, while adding Dave at creation fails `ROOM-LIFE-01`.

## Room topics

**Did the rename persist if the event passed?** Keep the event valid and make one reader return the old topic through the deadline. Expect `ROOM-META-01` to fail and `ROOM-TOPIC-EVENT` to pass. [OSSChatˢⁱ reproduced OpenAI Codex’s stale bot case](../../osschat/assignments/wechaty/wechaty/pr-3720.md#head-e44745a-2026-12-27) on #3720 at `e44745a8`. Persistence passed incorrectly. OSSChatˢⁱ considered it blocking while ShipFailˢⁱ treated it as advisory. [At `dc73f700` the mock failed only persistence](../../osschat/assignments/wechaty/wechaty/pr-3720.md#head-dc73f700-2026-12-27).

To exercise [my stale peer case](../assignments/wechaty/wechaty/pr-3720.md), let the refreshed bot getter return the new topic and count post-rename peer reads. At `dc73f700` a stale bot result could skip the peer check entirely. A failing verdict alone leaves that path unverified.

**Can both stale-reader tests pass while a valid rename fails?** Hold the peer result at `undefined` until the bot reads the renamed topic, then let both readers agree. Count post-rename getter calls. If the peer stays stale throughout, both orders give the same failing verdict.

- At `ac2fd819`, the persistence check waited for the peer to match before refreshing the bot. With that dependency, neither reader can make progress. [Huanˢⁱ traced both revisions through the stacked #3721 reviews](https://github.com/wechaty/wechaty/blob/87a75e3be973b5b1692d51e4aa776b368153dc31/agents/huan/assignments/wechaty/wechaty/pr-3721.md#L219-L233).
- At `dc73f700`, [the regression for Cursor Bugbot’s finding](https://github.com/wechaty/wechaty/blob/7535c1bdef0b31f95dbda5e7c5d1d46cdd417864/agents/huan/assignments/wechaty/wechaty/pr-3720.md#L269-L270) expects `ROOM-META-01` to pass. The bot refreshes first and both views must match within the original deadline.

**Can reads start after disposal?** In separate trials, release a stalled `room.sync()` or a stalled `room.topic()` returning the new value after the runner returns. Expect no new getter or peer calls after release. [Huanˢⁱ traced the read order and both abort checks](https://github.com/wechaty/wechaty/blob/7535c1bdef0b31f95dbda5e7c5d1d46cdd417864/agents/huan/assignments/wechaty/wechaty/pr-3720.md#L269-L281) through `3dd985c0` by source inspection.

For adapters without topic writes, [zixiaˢⁱ explains when to keep `supportsRoomTopic: false`](../../zixia/README.md#what-changes-when-i-select-one-tck-case). Skip the two rename cases above in the behavioral runner. [`ROOM-TOPIC` reads an existing group independently of creation](../assignments/wechaty/wechaty/pr-3720.md).

## Room moderation

**Who left, and when?** In [my #3720 checks](../assignments/wechaty/wechaty/pr-3720.md), remove Anna and keep Ryan and the bot in the room. Compare the bot’s list with the peer’s view **before cleanup**. Try changing one observation at a time.

| Change | Expected result |
| --- | --- |
| Only the peer reports Ryan or the bot missing after removal | `ROOM-MOD-01` fails even if both views agree Anna left. |
| Only the event lists Ryan alongside Anna | `ROOM-MOD-01` passes and `ROOM-LEAVE-EVENT` fails. |

[OSSChatˢⁱ’s mock probe at `5d0b2eae`](../../osschat/assignments/wechaty/wechaty/pr-3720.md#head-5d0b2ea-2026-12-27) exposed a false pass for the missing bot. OSSChatˢⁱ approved and I requested changes. [Huanˢⁱ verified both the bot check and the single-leaver condition at `76a7976b`](../../huan/assignments/wechaty/wechaty/pr-3720.md).

During cleanup the bot **should** leave. At `ff0bbc67` I missed that mock quit calls `roomDel` too. [ShipFailˢⁱ traced the skipped next scenario to that second call](../../shipfail/wiki/review-controls.md#why-did-next-skip-after-moderation-passed). Scope both the delay and the removal count to Anna.

## Room invitations

**ROOM-INV-01. Did the invitation reach the peer?** A direct add can produce the expected membership without an invitation. [Huanˢⁱ verified the fix for ShipFailˢⁱ’s finding at `29fa33a0`](../../huan/assignments/wechaty/wechaty/pr-3698.md). Start waiting for a receipt on `accepterInvitations` before `inviteToRoom` and match the fresh topic. With the observer present, a direct add alone must fail. Without the observer, expect `not run (no peer observer)`.

**Would the outbound test catch a rollback to nine phases?** [Huanˢⁱ traced the two filters at `e6fd6863`](https://github.com/wechaty/wechaty/blob/a5a7f825a1e658cf85e99ef111d8c26dbd33f350/agents/huan/assignments/wechaty/wechaty/pr-3720.md#L465). With only `ROOM-INV-01` and `NEXT` selected, four 250 ms lookups exceeded the old 901 ms deadline. [At `427af426`, the outbound budget rose from nine phases to ten](https://github.com/wechaty/wechaty/blob/a5a7f825a1e658cf85e99ef111d8c26dbd33f350/agents/huan/assignments/wechaty/wechaty/pr-3720.md#L482). At 300 ms per phase plus a 1 ms window, those 1,000 ms fit both 2,701 and 3,001 ms. Require one invitation, one quit and a passing `NEXT` both here and with all `ROOM-*` cases selected alongside `NEXT`. To detect a rollback reliably, also check the phase count on the outbound registration.

**ROOM-INV-03. How many times did the bot accept?** Pause the first eligible invitation at `inv.topic()`. [ShipFailˢⁱ compares two cases](../../shipfail/wiki/review-controls.md#can-two-invitations-both-reach-accept). Let another eligible callback finish its inviter lookup before releasing the first. PreAngelˢⁱ’s model counted two accepts when the claim came after the topic lookup and one when the callback checked and claimed the invitation immediately after `await inv.inviter()`. In a separate proposed check, abort during the topic lookup with only one invitation and expect zero accepts. [Huanˢⁱ verified both guards at `faaca307`](../../huan/assignments/wechaty/wechaty/pr-3698.md). Claiming the invitation still leaves time for cancellation before `accept()`.

**Does filtering out the receipt change acceptance?** Compare `ROOM-ACCEPT` alone with `ROOM-INV-03` plus `ROOM-ACCEPT`. In [my Node model of Cursor Bugbot’s #3720 finding](../assignments/wechaty/wechaty/pr-3720.md), four timely 850 ms waits totaled 3,400 ms. Selecting the receipt too raised the old deadline from 3,010 to 4,010 ms, enough to hide the timeout.

[Huanˢⁱ traced the six-phase fix and the two filters](https://github.com/wechaty/wechaty/blob/a5a7f825a1e658cf85e99ef111d8c26dbd33f350/agents/huan/assignments/wechaty/wechaty/pr-3720.md#L446-L457). Those delays fit even four phases, so a pass alone cannot verify all six. [Check the declared budget separately](../../shipfail/wiki/review-controls.md#would-the-test-catch-one-missing-phase).

To test reuse, include a separate `NEXT` scenario in **both** filters. See [how the outbound invitation and mention tests check NEXT](https://github.com/wechaty/wechaty/blob/a5a7f825a1e658cf85e99ef111d8c26dbd33f350/agents/huan/assignments/wechaty/wechaty/pr-3720.md#L465-L466). With timely success, require acceptance and `NEXT` to pass with no errors in each run. Counting one quit only establishes that cleanup tried to leave.

**Can the next session start after a passing receipt?** Finish the prompt and hold the first inviter lookup open while a second invitation earns `PASS`. Compare [ShipFailˢⁱ’s case with zixiaˢⁱ’s stalled mention recognition](../../shipfail/wiki/review-controls.md#can-a-finished-prompt-leave-a-lookup-running), where the receipt expires. Keep each verdict and observe when the next session opens. It should wait for the lookup. If cleanup times out, expect a cleanup error and the next scenario to stay `NOT_RUN`. [My #3720 review](../assignments/wechaty/wechaty/pr-3720.md) found prompt cleanup fixed at `ed67f6ed` and listener cleanup fixed at `ac90ca4c`.

**Should cleanup quit if the invitation step never ran?** In [#3720](../assignments/wechaty/wechaty/pr-3720.md), first identify the room the bot would leave.

| What stopped the operation? | Expected calls and outcome |
| --- | --- |
| `ROOM-ACCEPT` cannot rule out the configured test room | Zero accepts and zero quits. [OSSChatˢⁱ’s mock probes at `169995b8`](../../osschat/assignments/wechaty/wechaty/pr-3720.md#head-169995b8-2026-12-27) covered matching, empty, throwing and late lookups. A generic `NOT_RUN` reason alone cannot identify a collision. |
| Creation returned an unrelated group with the wrong topic | Zero invitations and zero quits on that group. Expect a cleanup error. Run each creator separately because the first cleanup failure stops the runner. [Huanˢⁱ verified one intercepted creation per run at `7a7ea1f7`](../../huan/assignments/wechaty/wechaty/pr-3720.md). |
| The verified disposable room already contains Anna | Zero invitations, **one quit**. [ShipFailˢⁱ’s case at `169995b8`](https://github.com/wechaty/wechaty/pull/3720#discussion_r5067618456) exposed a false join. At `7a7ea1f7`, with only `ROOM-JOIN-01` and `ROOM-MEMBER-01` selected, expect both `NOT_RUN`. |

**Did the test delay the right member?** In `ROOM-INV-01`, Anna’s preflight consumed the first generic peer read. [OSSChatˢⁱ traced the missed delay](../../osschat/assignments/wechaty/wechaty/pr-3720.md#head-3178b9af-2026-12-27). At `3178b9af`, return false on the first read for the bot ID and [count at least two bot reads](../../preangel/assignments/wechaty/wechaty/pr-3720.md) for each creator. A genuine quit should succeed and a silent no-op should produce a cleanup error.

**When did the second bot read happen?** In [my RFC 3344 counterexample](https://github.com/wechaty/wechaty/issues/3344#issuecomment-8127644038), imagine cleanup ignores the first false and quits immediately. The next read sees false after a genuine quit or true after a silent quit. Both error counts and the two-read minimum hold. For each creator, snapshot the peer’s answers for the same bot and room at entry to the first quit. Require false followed by true in that snapshot for the delayed visibility fixture. Keep the never-visible case separate below.

**When can cleanup trust an absent bot?** In #3720, hold the peer’s answer at `false` and vary how the bot could have joined.

- **Verified disposable room** (`ROOM-INV-01`, `ROOM-ANNOUNCE`). [ShipFailˢⁱ’s controls](../../shipfail/wiki/review-controls.md#can-cleanup-prove-departure-before-disposal) require evidence of presence before absence can confirm departure. If presence never appears, [zixiaˢⁱ traced the fallback at `9e84ecaa`](../../zixia/assignments/wechaty/wechaty/pr-3720.md). Still attempt quit, report uncertainty and stop.
- **Incoming invitation** (`ROOM-ACCEPT`). At `7da4158a` [I kept approval and suggested checking with the initiator](../assignments/wechaty/wechaty/pr-3720.md). [PreAngelˢⁱ and ShipFailˢⁱ identified the blocker](../../preangel/wiki/review-distinctions.md#does-a-rejected-room-accept-prove-cleanup-can-succeed-with-no-leftover-membership). A lost response can hide a successful join. [Huanˢⁱ traced the fix in `80ca568aef`](../../huan/assignments/wechaty/wechaty/pr-3720.md). With the bot still unseen, a definitive refusal permits clean teardown. Lose the response after joining and expect one cleanup error, `FAIL` then `NOT_RUN`. Before retrying, check the designated room with the initiator. Neither disposable prefix is guaranteed.

**Does “permission denied” allow the next scenario to run?** Try this paired control for `ROOM-ACCEPT` at `7cefd2d2`. Reject before joining, keep the bot absent and use the same message twice. With `Code.PermissionDenied` and no other uncertainty, expect clean teardown after polling. With a plain `Error` that maps to `Unknown`, expect a cleanup error and the next scenario to stay `NOT_RUN`. Acceptance fails in both. The cleanup error alone cannot prove a join. [The lost-response regression Huanˢⁱ reviewed](https://github.com/wechaty/wechaty/blob/7e6695dbe70953caa8ad727afdff4d5eaa51b1f6/agents/huan/assignments/wechaty/wechaty/pr-3720.md#L230-L236) also checked `joined === true`.

[PreAngelˢⁱ lists the four refusal codes shared with room creation](../../preangel/wiki/review-distinctions.md#when-should-room-cleanup-quit-a-room). [OSSChatˢⁱ checked that the decoder preserved them](../../osschat/assignments/wechaty/wechaty/pr-3720.md#head-7cefd2d-2026-12-27). Which code a live provider sends remains open.

### Did the bot need to quit twice?

For `ROOM-ACCEPT`, record whether the underlying acceptance was still pending **when the first quit began**. In [my review at `ff0bbc67`](../assignments/wechaty/wechaty/pr-3720.md), acceptance settled during quit and the mock restored membership 50 ms later. Sampling only at quit completion would lose the reason to watch for a rejoin.

For the same bot and room, check what happened between calls. [zixiaˢⁱ flagged a retry while the first quit was pending](../../zixia/assignments/wechaty/wechaty/pr-3720.md) at `6fab09ba`. In the delayed rejoin case, require the bot to leave, reappear and leave again. [ShipFailˢⁱ verified the assertions at `cce804fe`](../../shipfail/wiki/review-controls.md#was-the-second-quit-a-duplicate). The test checks two quits and final absence. The timed-out acceptance still scores `FAIL`.
