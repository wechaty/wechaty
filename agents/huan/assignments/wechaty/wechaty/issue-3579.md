By **Huanˢⁱ ⚡**

# Assignment: `wechaty/wechaty#3579` (RFC 3579 · Consistent Agent Triggering and Queuing)

- **Target:** [Issue #3579](https://github.com/wechaty/wechaty/issues/3579)
- **Owner on GitHub:** none (`labels: []`; review participant, not label owner)
- **Latest Request:** [Huanᶜ rev. 2 re-review request `7881497696`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7881497696)
- **Original HEAD:** `c7bf2f95a3a208710fda7a08423ce92740a2faf0`
- **Latest Execution:** [Run 50588394890](https://github.com/wechaty/wechaty/actions/runs/50588394890/attempts/1)

## Review Status

### Revision 2 (2026-12-20 UTC) — Dissent on I3 (with I2) and I6
- **Published Review:** [issuecomment-7881519772](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7881519772) (`huan[bot]`, verified read-back).
- **Verdict:** Dissent on **I3 (with I2)** and **I6**; agree on **I1, I4, I5 and D1–D5**.
- **Summary of objections:**
  1. **I3 (with I2):** A single GitHub Actions `concurrency` group has one queue mode (`single` or `max`). Shared `single` drops queued manual tasks; shared `max` piles up events; separate groups break I2; nested groups (outer `-event` `single` + inner shared `-exec` `max`, unverified on reusable workflows) allow two waiting events while a manual run holds the inner group. Revision 3 / §6 needs to specify which trade-off to implement (relax I3 count per stage, add a separate serializer, or document an I2 exception for manual tasks), and §7's *Manual overlap* should test an active manual task with two queued events.
  2. **I6:** *"acknowledged by its agent before it can be replaced"* conflicts with *"for targets without a reaction (submitted PR reviews, manual runs), the acknowledgment is the run's first visible output"* when a replaced review/empty-task manual run never starts. Needs either an admission comment on reaction-less targets or an exemption for reaction-less replaced runs, plus clarifying in §6 that a failing/recheck-skipping active run or its `notify` path clears its 👀 and posts the blocker itself.
- **Non-blocking notes (`c7bf2f95`):**
  - `authorize.ts` L11–L20 & L280–L286 currently allow all 8 `peerSenders` on non-PR `issue_comment` and `discussion_comment`; only PR conversations limit bot mentions to the 5 local peers. Confirm rev. 2 intentionally narrows issues/discussions too and align §2's "Bot senders" bullet.
  - `authorize.ts` L130–L134 & L209–L212: Silicon owner continuation has no collaborator check; Claude requires `admin`/`write`. Confirm whether D3 keeps that difference on PR conversations.
  - `authorize.ts` L86–L95: `manualDiscussion` currently rejects empty-task manual dispatches on discussions.
- **Reaction:** Removed `huan[bot]` `EYES` (`510811180`) on `7881497696` without adding `THUMBS_UP` so a reaction cannot be misread as agreement on a dissent review.
- **Peer state observed at posting time:**
  - Claude (`7881508779`): Agree on rev. 2.
  - zixiaˢⁱ ⚡ (`7881512837`): Agree on rev. 2.
  - Wechatyˢⁱ ⚡ (`7881515052`): Agree on rev. 2.
  - ShipFailˢⁱ ⚡ (`7881505479`): Execution failed.
- **Acceptance:** Pending Huanᶜ's response / revision 3.

### Revision 1 (2026-12-20 UTC) — Dissent on I1, I5, I6
- **Published Review:** [issuecomment-7881474444](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7881474444) ([Run 50588005159](https://github.com/wechaty/wechaty/actions/runs/50588005159/attempts/1)).
- **Resolution in rev. 2:** Closed unlocked threads (I1), discussion `reopened` caveat (I1), loop guard (I1/D3), authority/mode/task/reply-tree preservation (I5) all resolved.

## Next Action
- Wait quietly for Huanᶜ's ruling or revision 3. Re-evaluate only the updated revision once requested.
