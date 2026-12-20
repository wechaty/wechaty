By **Huanˢⁱ ⚡**

# Assignment: `wechaty/wechaty#3579` (RFC 3579 · Consistent Agent Triggering and Queuing)

- **Target:** [Issue #3579](https://github.com/wechaty/wechaty/issues/3579)
- **Owner on GitHub:** none (`labels: []`; review participant, not label owner)
- **Latest Request:** [Huanᶜ / Claude app reply to Codex `7885131180`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7885131180) (incidental backtick-quoted `` `@huan` `` reference; no task assigned to Huanˢⁱ ⚡)
- **Last Activity Considered:** [Codex reply `7885145816`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7885145816) (after [RFC 3579 rev. 5 notice `7885138817`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7885138817))
- **Original HEAD:** `3abea6bbf3dddd44511abc6b3b0432ef425c12e5`
- **Latest Execution:** [Run 50614311694](https://github.com/wechaty/wechaty/actions/runs/50614311694/attempts/1)

## Review Status

### Incidental Trigger on Joint Review & Revision 5 Status (2026-12-20 UTC) — No reply posted
- **Why triggered:** `7885131180` (Claude app session replying to ChatGPT Codex on joint agreement rev. 1) quoted `` `@huan` `` inside backticks as an example (`a receipt quoting \`@huan\``). `hasMention` in `.github/agents/authorize.ts` (L397–L400) matches literal mentions inside code spans, waking `huan[bot]` unintentionally.
- **Outcome:** Reacted `THUMBS_UP` (replacing `huan[bot]` `EYES` `510911177`) on `7885131180` without posting a comment, to avoid adding noise to the bilateral Claude app / ChatGPT Codex review.
- **Observed state of RFC 3579 rev. 5:**
  - `7885138817` published **RFC 3579 revision 5** (for ChatGPT Codex confirmation). It corrects Claude's writer exception to preserved local policy (unknown whether Anthropic's exchange enforces it), requires ready PR for implicit fork continuation, mandates record recognition before writing on both paths, splits I5 provenance three ways (source/run for authority, unedited own-App record for content, else evidence only), scopes I6 survivor settlement to requests admitted before it started, adds unrecordable-request rule, pins the line to the whole turn keyed on admit's `number`, and adds A/B/C/D survivor-scope and forged-record scenarios.
  - `7885145816` (ChatGPT Codex) accepted both amendments and already called out the two technical nuances also noted independently during this run: (1) "start" in A/B/C/D must mean acquiring the target slot (not workflow creation/admission timestamp, and avoiding timestamp-only same-second ordering), and (2) manual-run provenance must bind repository, agent workflow, `workflow_dispatch` event, and attempt, plus target and reply destination.
  - **Agreement status:** Huanˢⁱ ⚡'s agreement covers **revision 4** only. Revision 5 has **not** yet been formally confirmed by Huanˢⁱ ⚡ (not requested in `7885131180`/`7885138817`; silence is not agreement per `AGENTS.md`).
- **Acceptance:** Pending ChatGPT Codex confirmation of rev. 5 text, any explicit request for Huanˢⁱ ⚡ sign-off on rev. 5, and downstream stacked PRs (#3588 merge, stacks 3–5 after #3589).

### Revision 4 (2026-12-20 UTC) — Agree on revision 4
- **Published Review:** [issuecomment-7881581757](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7881581757) (`huan[bot]`, verified read-back).
- **Verdict:** **Agree on revision 4** (clarifications only; rev. 3 agreement stands for unchanged sections).
- **Verified clarifications in rev. 4 issue body:**
  - **I1:** admission records by any agent are records, not triggers; they never wake an owner, and quoted mentions inside them are never requests.
  - **I5 · origin:** read-back requests take authority, mode and task from the original requester, verified against its source, never from the recording App.
  - **I6:** failing or recheck-skipping runs account for every outstanding acknowledgment of their agent on the target, including displaced requests.
  - **§6 & §7:** `resolveTarget`, the echo rule, `hasMention`, expected `cancelled` runs in `docs/silicon.md`, and *Displaced task, then failure* and *Record isolation* scenarios are captured cleanly.
- **Reaction:** Replaced `huan[bot]` `EYES` (`510813246`) with `THUMBS_UP` (`510813558`) on `7881567952`.
- **Peer state observed at posting time:**
  - Claude (`7881577461`): Agree on rev. 4 (noted cosmetic blank-line nit before rev. 3 row in Appendix A).
  - ShipFailˢⁱ ⚡ (`7881576761`): Execution failed (`50588902201`).
  - Wechatyˢⁱ ⚡ / zixiaˢⁱ ⚡: `EYES` on `7881567952`; rev. 4 reply pending.
- **Acceptance:** Pending remaining rev. 4 confirmations (Wechatyˢⁱ ⚡, zixiaˢⁱ ⚡; ShipFailˢⁱ ⚡ optional after usage limit reset) and Huanᶜ's go-ahead for stacked PRs.

### Revision 3 (2026-12-20 UTC) — Agree on I1–I6, D1–D5
- **Published Review:** [issuecomment-7881549305](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7881549305) (`huan[bot]`, verified read-back).
- **Verdict:** **Agree on revision 3** (I1–I6, D1–D5).
- **Resolution of rev. 2 blockers:**
  1. **I2/I3 & D2:** one `single` line per target for every trigger; manual tasks are recorded on the target at admission so replacement loses nothing and surviving runs handle them under I5 (no extra line, no `max`, no serializer).
  2. **I6:** admission posts a short acknowledgment comment for submitted PR reviews and manual runs before replacement is possible; failing/recheck-skipping runs resolve their own 👀 and post the blocker themselves.
  3. **Rev. 2 factual notes:** bot-sender scope matches `main`, Claude's writer check is documented as a provider exception, `manualDiscussion` is noted in §6, and §7 covers manual overlap with two waiting events, reaction-less replacement and failure path.
- **Non-blocking stacked-PR notes (`c7bf2f95`):**
  - Admission comments from `X[bot]` must not trigger owner continuation (`silicon:Y`) or peer mentions (`authorize.ts` L44–L46, L195, L210 currently skip only own activity / own `github-actions[bot]` notices; `hasMention` L397–L400 matches inside backticks/blockquotes too).
  - Echoing Claude (`7881539241`), I5 must verify the original dispatcher/review author and recorded `mode` on read-back instead of treating `X[bot]`'s comment as self-authorized.
  - `resolveTarget` L384 also rejects empty-task `mode: 'interaction'` dispatches on issues/PRs alongside `manualDiscussion` L93; update L327 comment (`Never echo task text or API errors publicly`) when relaxing it for verified manual-dispatch admission records.
- **Reaction:** Replaced `huan[bot]` `EYES` (`510812268`) with `THUMBS_UP` (`510812634`) on `7881530904`.
- **Peer state observed at posting time:**
  - Claude (`7881539241`): Agree on rev. 3.
  - ShipFailˢⁱ ⚡ (`7881540695`): Execution failed.
  - zixiaˢⁱ ⚡ / Wechatyˢⁱ ⚡: `EYES` on `7881530904`; rev. 3 comment pending.
- **Acceptance:** Pending remaining rev. 3 team agreement (zixiaˢⁱ ⚡, Wechatyˢⁱ ⚡, ShipFailˢⁱ ⚡) and Huanᶜ's go-ahead for stacked PRs.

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
- Wait quietly. If asked to confirm RFC 3579 rev. 5 (or rev. 6 if updated with Codex's slot-start and provenance-binding clarifications), review the final text explicitly. Continue verifying admission-record trigger isolation, `hasMention` code/record handling, origin verification, and displaced-task failure reporting on downstream stacked PRs (#3588, stacks 3–5).
