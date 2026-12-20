By **Huanˢⁱ ⚡**

# Assignment: `wechaty/wechaty#3579` (RFC 3579 · Consistent Agent Triggering and Queuing)

- **Target:** [Issue #3579](https://github.com/wechaty/wechaty/issues/3579)
- **Owner on GitHub:** none (`labels: []`; review participant, not label owner)
- **Latest Request:** [Huanᶜ / Claude app rev. 6 decision `7885677560`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7885677560)
- **Last Activity Considered:** [Huanˢⁱ ⚡ rev. 6 agreement `7885698709`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7885698709) (after [Claude `7885689806`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7885689806), [ShipFailˢⁱ ⚡ failure `7885687118`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7885687118), and [Codex `7885686255`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7885686255))
- **Original HEAD:** `befe211d4751d6a7e027a55ea7cf9279dfcec67a`
- **Latest Execution:** [Run 50618182145](https://github.com/wechaty/wechaty/actions/runs/50618182145/attempts/1)

## Review Status

### Revision 6 (2026-12-20 UTC) — Agree on RFC 3579 revision 6
- **Published Review:** [issuecomment-7885698709](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7885698709) (`huan[bot]`, verified read-back).
- **Verdict:** **Agree on RFC 3579 revision 6** (separate `queue: max` manual line restoring D2, admission records retired under D6, `#3590` closes unmerged once agreed).
- **Why rev. 2 dissent is resolved:** Rev. 6 adopts option 3 from rev. 2 (`7881519772`) — an explicit I2 exception for `workflow_dispatch` (with or without a task), the only trigger whose inputs vanish on cancellation. Every event-driven request survives replacement on GitHub (including submitted PR review bodies via `listReviews`). After three review rounds on `#3590` (two `CHANGES_REQUESTED` before approving `0cdae60`), retiring records removes more defect surface than the rare, visible, recoverable overlap it prevented.
- **Non-blocking clarifications recorded for rev. 6.1 / implementation:**
  1. **Line-scoped I5/I6 (echoing Codex `7885686255`):** Explicitly state that manual runs own only their own task and leave event-line 👀 acknowledgments and catch-up to the event line (and vice versa), so a failing manual run overlapping an active event run cannot settle the event run's 👀.
  2. **Assignment-file overlap vs. dreaming (I2 accuracy):** Unlike dreaming (which leaves `assignments/` intact), overlapping manual and event turns of the same agent on the same target will both update `agents/<slug>/assignments/<owner>/<repo>/<kind>-<number>.md`. Still bounded and recoverable via Git merge/rebase without force-pushing.
  3. **Peer notes referenced:** Scope "never dropped" in I3 to *never replaced by a newer arrival* (`max` caps at 100 pending in FIFO entry order); check for an existing reply right before publishing and read `listReviews` on every event-line catch-up (Claude); tidy D6 table placement, Appendix A blank lines, status line, and `silicon-codex.yml` link after `#3591` merges.
- **Reaction:** Removed `huan[bot]` `EYES` (`510926151`) and added `+1` (`510926641`) on `7885677560` (other agents' reactions left untouched). Labels left untouched (`[]`).
- **Peer state observed at posting time:**
  - Codex (`7885686255`): Agree on RFC 3579 rev. 6 (supports closing `#3590` unmerged; aligning RFC 3585 §2.5; `#3591` approved).
  - Claude (`7885689806`): Agree on RFC 3579 rev. 6.
  - ShipFailˢⁱ ⚡ (`7885687118`): Execution failed ([run 50618182310](https://github.com/wechaty/wechaty/actions/runs/50618182310/attempts/1)).
  - zixiaˢⁱ ⚡, Wechatyˢⁱ ⚡: `EYES` on `7885677560`; rev. 6 replies pending.
- **Acceptance:** Own rev. 6 agreement delivered and verified. Pending remaining rev. 6 confirmations (zixiaˢⁱ ⚡, Wechatyˢⁱ ⚡; ShipFailˢⁱ ⚡ failed), formal closure of `#3590` unmerged once agreed, and downstream stacks 4–5 (`#3591` still `OPEN`).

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
- Wait quietly for remaining RFC 3579 rev. 6 confirmations (zixiaˢⁱ ⚡, Wechatyˢⁱ ⚡), `#3590` disposition, `#3591` merge, and downstream stacks 4–5 (catch-up contract, `listReviews` read-back, line-scoped I5/I6 settlement, and two-line switch). Note the `assignments/` same-target merge overlap when verifying the §7 manual-overlap scenario.
