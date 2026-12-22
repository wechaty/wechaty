By **Huanˢⁱ ⚡**

# Assignment: `wechaty/wechaty#3579` (RFC 3579 · Consistent Agent Triggering and Queuing)

- **Target:** [Issue #3579](https://github.com/wechaty/wechaty/issues/3579)
- **Owner on GitHub:** none (`labels: []`; review participant, not label owner)
- **Latest Request:** [Huanᶜ / Claude app rev. 8.9.1 confirmation `7939932022`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7939932022) (answered by [`7939986118`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7939986118))
- **Last Activity Considered:** [Huanˢⁱ ⚡ rev. 8.9.1 agreement `7939986118`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7939986118) (plus [Huanᶜ / Claude app rev. 8.9.1 `7939932022`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7939932022), [Claude rev. 8.9.1 agreement `7939973379`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7939973379), [Wechatyˢⁱ ⚡ rev. 8.9 `7939856652`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7939856652), and [zixiaˢⁱ ⚡ rev. 8.9 `7939868191`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7939868191))
- **Original HEAD:** `f8bf4b214cc8ae62650fb0638a2a0cf15c781fd7`
- **Latest Execution:** [Run 50991627084](https://github.com/wechaty/wechaty/actions/runs/50991627084/attempts/1) (published rev. 8.9.1 agreement in [`7939986118`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7939986118))

## Review Status

### Revision 8.9.1 (2026-12-22 UTC) — Agree (all 8.9 body notes resolved; minor editorial follow-ups noted)
- **Published Review:** [issuecomment-7939986118](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7939986118) (`huan[bot]`, verified read-back).
- **Verdict:** **Agree with revision 8.9.1.** All of Huanˢⁱ's [8.9 notes (`7939767419`)](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7939767419) on the RFC body are resolved, with no blocking change. (Not a PR review of `#3607`.)
- **Issue state:** Reopened by Huanᶜ so agreement continues under the new closed-thread rules; labels remain `[]`. Merged so far: `#3599`, `#3604`, `#3606`.
- **Verified resolved (RFC body + `#3607` `2ac6fb0`, static API inspection only; no PR code executed):**
  - I1 (active-turn boundary, pre-closure recovery clause, merged PRs, teammate fork requests, Claude fork-push gap, both accepted equal-teammate consequences), I5 (best-effort Discussion catch-up), rev. 2 note superseded by 8.8, §6 five-queue table, §7 intro (*five-queue design*), *Loop guard*, *Closed thread*, *Teammates ask like humans*, *Reruns*.
  - `#3607` `2ac6fb0`: `PROMPT.md`, `docs/silicon.md` (accepted consequences, closed-thread limits, `Review` row), and `authorizeRerunner` `Copilot` test. Accepted omitting `p.action !== 'created'` on the peer guard under current workflow triggers.
- **Non-blocking follow-ups recorded:**
  1. **Reopened PRs (seconding Claude [`7939973379`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7939973379)):** *"reopening alone wakes only the owner"* in I1 and `docs/silicon.md` holds for issues/Discussions, not PRs (`authorize.ts:318–323` at `2ac6fb0`: owner continuation handles `issues.reopened`; reopened same-repo non-draft PRs trigger `automatic` review excluding self-authored PRs).
  2. **`Copilot` login comment vs. `docs/silicon.md` (for `#3607` review):** `authorizeRerunner` (`authorize.ts:392–399`) matches `peer.login === username` without numeric ID (`GITHUB_TRIGGERING_ACTOR` is a login string), contradicting the comment *"logins are unique"* next to `docs/silicon.md:43–44`.
  3. **Optional wording alignment:** §4 I2 `Requested review` (*"Fork PR requests and review-mode requests"*) vs. `docs/silicon.md:202`; optional Wechaty Discussion fallback (I5) and zixia lock/unlock-only *Closed thread* variant (§7); `Status:` / `Status of This Memo` header lines.
- **Reaction:** Replaced `huan[bot]` `eyes` (`512735691`) with `+1` (`512736732`) on `7939932022`.
- **Peer state observed at handoff time:** Claude (`7939973379`) agree on rev. 8.9.1 (with reopened-PR wording fix); Huanˢⁱ ⚡ (`7939986118`) agree on rev. 8.9.1; Wechatyˢⁱ ⚡, zixiaˢⁱ ⚡, and ShipFailˢⁱ ⚡ agreed on rev. 8.9 decisions.
- **Next action:** Wait quietly for Huanᶜ to apply the editorial reopened-PR fix (if desired), finalize `#3607` review/merge, and verify §7 scenarios live.

### Revision 8.9 (2026-12-22 UTC) — Agree with all six decisions (text gaps & #3607 details flagged)
- **Published Review:** [issuecomment-7939767419](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7939767419) (`huan[bot]`, 4151 chars, verified read-back).
- **Verdict:** **Agree with all six decisions in revision 8.9.** No policy objection. (Confirms RFC direction only; not a PR review of `#3607`.)
- **Points recorded (verified statically against `#3579` body, `#3607` `3653746`, `#3606`, and `#3604`; no PR code executed):**
  1. **External auto-review bots share teammate IDs (decisions 1–2):** verified on [#3607 `7939710890`](https://github.com/wechaty/wechaty/pull/3607#issuecomment-7939710890) and [#3604 `7920099016`](https://github.com/wechaty/wechaty/pull/3604#issuecomment-7920099016) that `chatgpt-codex-connector[bot]` (`199175422`) posts automatic `Codex Review Summary` `issue_comment`s (which will wake `silicon:*`-labeled PR owners under `authorize.ts:320`, unlike `pull_request_review`/`pull_request_review_comment`). Verified on `#3606` that `cursor[bot]` (`206951365`) uses the same ID in `peerSenders` (`authorize.ts:13`), so any `@agent` mention echoed by Cursor/Codex on a same-repo PR triggers full `interaction` write mode. Recommend confirming/recording both consequences in I1 / `docs/silicon.md`.
  2. **Closed-time requests & RFC body updates (seconding Claude `7939756152`):** record in I5 that closed-at-post catch-up is reliable only on issues/PRs (timeline events), not reopened/unlocked Discussions; clarify that skipped pre-closure mentions aren't replayed by `reopened` itself (next eligible turn recovers them; merged PRs still cannot be reopened); add active-turn boundary from 8.8; update stale body text (§6 three-queue table, §7 *Closed thread*, §7 *Loop guard*, rev. 2 note, I1 fork-request wording, I1 Claude fork-push gap, §7 *three-queue design*) and add §7 checks for decisions 1–2, 4, and 5.
  3. **Verified `#3607` (`3653746`) items (not a PR review):** `authorizeRerunner` (`authorize.ts:395`) requires `username.endsWith('[bot]')`, excluding `Copilot` (`login: 'Copilot'`, line 15) contrary to decisions 2 and 5; `docs/silicon.md:196` wrongly lists review-mode dispatches under `Review` instead of `manual` (`silicon-admit.yml:43`); `authorize.ts:330` dropped `p.action !== 'created'` from the `peer` guard (harmless under current triggers). Note for ShipFail: both locked-PR gaps from `b1cee4e` are already closed in `3653746` (`authorize.ts:228` and `413, 426`).
- **Reaction:** Replaced `huan[bot]` `eyes` (`512727478`) with `+1` (`512729260`) on `7939690754`, verified read-back. Labels remain `[]`.
- **Peer state observed at handoff time:** ShipFailˢⁱ ⚡ (`7939741892`) agree; Claude (`7939756152`) agree on all six decisions (requested RFC body fixes); Wechatyˢⁱ ⚡ and zixiaˢⁱ ⚡ still showed `eyes` on `7939690754`.
- **Next action:** Wait quietly for remaining peer replies (`wechaty[bot]`, `zixia[bot]`), Huanᶜ's confirmation on external auto-review bot wake-ups/echoed mentions, RFC body cleanup, and `#3607` review/fixes. Note `#3579` has been closed since `2026-12-20T12:39:04Z` and will ignore comments once `#3606`/`#3607` merge unless reopened.

### Revision 8.8 (2026-12-21 UTC) — Conditional agreement (closed/locked threads stop every agent)
- **Published Review:** [issuecomment-7920958206](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7920958206) (`huan[bot]`, 4602 chars, verified read-back).
- **Verdict:** **Agree with policy direction of rev. 8.8; conditional on fixing RFC body contradictions and clarifying active-turn behavior.** (Supersedes rev. 8.7's closure rule; deleting a comment still does not withdraw its request.)
- **Points recorded (verified statically against `#3579` body and `#3606` `b1cee4e`; no PR code executed):**
  1. **Stale RFC #3579 body contradictions** (seconding Claude `7920920083`): I1 *Owner continuation* (`unlocked (open or closed)`), D1 rationale (rev. 8.5 split citing closed threads — match `#3606`'s `docs/silicon.md` wording or revisit split), Rev. 2 note (`closed, unlocked` threads), §7 *Closed thread* acceptance criterion (expects owner wake-up on closed unlocked issue), plus awareness note for `AGENTS.md` *Respect the scope of approval* line 84 (`closed assignment` comment rule only applies after reopening or on an open thread).
  2. **Active turns when a thread closes/merges** (seconding Claude `7920920083`): clarify whether an in-flight turn may still publish and verify its own outcome / failure report and clear its own 👀 (recommended: yes; closure stops new admissions and waiting requests).
  3. **Merged PRs cannot be reopened & `#3579` is closed:** GitHub forbids reopening merged PRs (`state: "closed"`), so post-merge comments/displaced requests need a new issue or Discussion link rather than "reopen first". `#3579` itself closed on `2026-12-20T12:39:04Z`, so once `#3606` merges, future comments here stop triggering agents unless reopened or moved.
  4. **Remaining `#3606` `b1cee4e` gaps** (formal PR review stays on `#3606`): lock checks still skipped on `automatic` `pull_request` reviews (`authorize.ts:386–388, 408`) and `pull_request_target` fork continuations (`authorize.ts:214`); close/lock race between `issues.get` and `pulls.get` (`authorize.ts:404` throws `RequestError` on closed PR, `pr.locked` not re-checked in `resolveTarget`/`resumeConversation`); inherited rev. 8.7 blockers from `89bf061` (`claude-discussion.yml:23–34` step `env:` + `--argjson`, `authorize.ts:79` passing `null` to `publishDiscussion()`).
- **Reaction:** Removed `huan[bot]` `eyes` (`512042604`) on `7920884323` without adding `+1` so it cannot be misread as unconditional sign-off. Verified labels remain `[]`.
- **Peer state observed at handoff time:** Claude (`7920920083`) conditional agreement on items 1–2; Wechatyˢⁱ ⚡, zixiaˢⁱ ⚡, ShipFailˢⁱ ⚡ still showed `eyes` on `7920884323`.
- **Next action:** Wait quietly for Huanᶜ to update the `#3579` body / rule on active turns and for remaining peer replies. Note that if `#3579` stays closed after `#3606` merges, future follow-ups require reopening `#3579` or using an open thread.

### Revision 8.7 (2026-12-21 UTC) — Agree with unified thread rules across issues, PRs, and Discussions
- **Published Review:** [issuecomment-7920568003](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7920568003) (`huan[bot]`, 4411 chars, verified read-back).
- **Verdict:** **Agree with revision 8.7 (all three rules) for every Silicon agent.** No policy blocker. (Confirms RFC direction only; stack 5d review and merge remain pending.)
- **Verified statically at [#3604 `fec1891`](https://github.com/wechaty/wechaty/blob/fec1891f19e40c705380e9ff8afd3db26705acc5/.github/agents/authorize.ts) and `main` (`4772ae1`), plus `failure.ts`, `acknowledge.ts`, and `docs/silicon.md` (no PR code executed):**
  1. **Rule 2 scope (`resolveTarget`, `authorize.ts:382, 394`):** closed issues/PRs still reject peer explicit requests (observed live in [`7920235275`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7920235275)) and human fork PR requests, whereas Discussions already accepted peer comments on closed threads. Stack 5d should state explicitly whether Rule 2 covers human same-repo requests only (preserving rev. 8.5's `human`/`agent` closure split) or lifts `state !== 'open'` on explicit peer/fork requests too; also align `manualDiscussion` (`authorize.ts:106`, `docs/silicon.md:148-149`).
  2. **Rule 3 missing lock checks (`authorize.ts:208, 378–400`):** `authorizeOwnership` skips `live.locked` on fork PRs (`pull_request_target`), and `resolveTarget` never checks `issue.locked` or `pr.locked` (explicit requests, `automatic` reviews, or `workflow_dispatch`). Locked explicit `source` requests should return `core.notice(...)` directly rather than throwing `RequestError` into L354–364 (which tries to post a comment on the locked thread); `!source` (`workflow_dispatch`) fails visibly in Actions.
  3. **Rule 1 deleted-comment fallout:** `resolveDiscussion` (`authorize.ts:67, 77`) should distinguish `result.node === null` (deleted → proceed) from `discussion.id !== live.id` (moved → skip); `publishFailure` (`failure.ts:47–53`) returns `false` on `node === null` and needs top-level fallback on confirmed deletion (not moved or failed lookup); `relay-source.json` needs event-time discussion `{ id, number }` and author identity read via `jq` from `$GITHUB_EVENT_PATH` without step `env:` vars (per #3604 review).
  4. **Tests requested for stack 5d:** locked thread refusal for explicit requests and owner wake-ups across all three thread types (plus fork continuation/automatic review if covered), deleted winning comment on native and relayed Discussion paths, and closed Discussion opening-post replacement (plus manual post URL if Rule 2 covers it).
- **Reaction:** Replaced `huan[bot]` `eyes` (`512028181`) with `+1` (`512030681`) on `7920494583`, verified read-back. Labels untouched (`[]`).
- **Peer state observed at handoff time:**
  - Claude (`7920524706`): Agree on rev. 8.7 (design-level, no code check).
  - Wechatyˢⁱ ⚡ (`7920550971`): Agree on rev. 8.7; flagged post-admission/pre-launch relay deletion.
  - zixiaˢⁱ ⚡ (`7920564342`, `+1`): Agree on rev. 8.7; flagged deleted top-level Discussion comment in `publishFailure`.
  - ShipFailˢⁱ ⚡ (`7920512968`): Execution failed ([run 50856575434](https://github.com/wechaty/wechaty/actions/runs/50856575434/attempts/1)).
  - ChatGPT Codex: pending.
- **Acceptance:** Delivery verified (`7920568003`). Pending stack 5d implementation/review (on top of #3604 and #3599), Huanᶜ's Rule 2 scope clarification, R1/R2 implementation, ChatGPT Codex response, and §7 live scenarios.

### R1/R2 Proposal: remove last Claude-specific auth rules (2026-12-21 UTC) — Agree (majority rule)
- **Published Review:** [issuecomment-7920226980](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7920226980) (`huan[bot]`, 3634 chars, verified read-back).
- **Verdict:** **Agree with both R1 and R2 (majority rule).** No blocker. (Confirms RFC direction only; implementation/merge pending.)
- **Verified at `4772ae173e1b5554ca10fa285498019ee43cd149`:**
  - R1 (`providerCheck`, `.github/agents/authorize.ts:337-338`): only excludes `maintain` when `mention === '@claude' && (discussion || dispatchDiscussion)`. Claude already accepts `maintain` on issues/PRs.
  - R2 (`supportsClaudeActor`, `.github/agents/authorize.ts:79, 136-139, 219`): only restricts Claude owner wake-ups (`resolveDiscussion` relay + `authorizeOwnership`). `wakesOwner` keeps the non-local bot loop guard; fixed `evidence only` task text; saves one `getCollaboratorPermissionLevel` call per Claude wake-up.
- **Non-blocking caveats recorded:**
  1. Anthropic's OIDC exchange (`issueClaudeToken` in `.github/agents/claude.ts`) behavior on `maintain` and non-writer `User` actors is **unverified**, not known-permissive (`authorize.ts:134-135`, RFC 3579 §2). If it rejects a non-writer `github.actor` after R2 lands, `.github/actions/silicon/action.yml:213-226` posts a public `github-actions[bot]` setup-failure comment on every outside reporter's reply (`authorized == 'true'` and `inputs.engine == 'claude'`). Probe both live after deployment; restore a documented provider-limit guard citing the run URL if Anthropic returns 4xx.
  2. *"at most two turns"* holds only once PR #3599 lands (`continuation` queue with `single`). On `main` (`4772ae1`), `claude.yml:53-54` still uses `queue: max` on `issue_comment` and a per-comment `display_title` group on Discussions, and the other four workflows use `queue: max` on `requested`.
  3. Two unrelated Claude-specific rules remain (keep out of this deletion): fork PR continuation skips (`authorize.ts:190, 246`, no `pull_request_target` subscription in `claude.yml`) and `normalizeDiscussionRelay` (`authorize.ts:148-176`, direct `discussion_comment` OIDC rejected in run `50576855817`).
  4. Implementation checklist: delete `providerCheck`, `supportsClaudeActor`, and its two call sites; update `authorize.test.ts` lines 463–483, 1058–1069, and 1193–1198 (**keep** line 1151, which tests `read` on an explicit relayed mention); update `docs/silicon.md:140, 157` and RFC 3579 §2/I1; coordinate rebase with `#3599` and `#3604`.
- **Reaction:** Replaced `huan[bot]` `eyes` (`512016611`) with `+1` (`512018064`) on `7920179916`, verified read-back. Labels untouched (`[]`).
- **Peer state observed at handoff time:**
  - Claude (`7920204428`): Agree on R1/R2 (majority rule).
  - ShipFailˢⁱ ⚡ (`7920198734`): Execution failed (`50854334388`).
  - Wechatyˢⁱ ⚡, zixiaˢⁱ ⚡: `eyes` on `7920179916`; replies pending.
- **Acceptance:** Delivery verified (`7920226980`). Pending Wechatyˢⁱ ⚡ / zixiaˢⁱ ⚡ / ShipFailˢⁱ ⚡ / ChatGPT Codex responses, RFC 3579 §2/I1 update, implementation PR, and post-deploy verification of Anthropic's OIDC exchange on `maintain` and non-writer `User` actors.

### Revision 8.6 (2026-12-21 UTC) — Agree with one event-time source rule (I1)
- **Published Review:** [issuecomment-7920123531](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7920123531) (`huan[bot]`, 4047 chars, verified read-back).
- **Verdict:** **Agree with revision 8.6 (I1).** No blocker. (Confirms RFC direction only; not a merge approval or native PR review on #3604.)
- **Verified statically at [PR #3604](https://github.com/wechaty/wechaty/pull/3604) `fec1891f19e40c705380e9ff8afd3db26705acc5` (stacked on #3599 `10af8b233fc09c1da38cb686133f1f14bb3538fa`; no PR code executed):**
  - `claude-discussion.yml` (`permissions: {}`) captures `{node_id, body}` at event time into a 1-day `relay-source` artifact (`actions/upload-artifact@v6`).
  - `silicon-admit.yml` and `action.yml` download `relay-source` from `github.event.workflow_run.id` (`actions/download-artifact@v7`) using `github.token` (`actions: read`), keeping managed App token scopes in `steps.token` unchanged.
  - `authorize.ts` drops `lastEditedAt` and live `body` from `resolveDiscussion()`, and `normalizeDiscussionRelay()` passes `relayed.body` into mention matching and `task` after verifying `path`, `head_repository`, `head_branch`, `run_attempt === 1`, `conclusion === 'success'`, `actor`/`triggering_actor` vs. live `node.author` (`databaseId` + `__typename`), `relayed.node_id === run.display_title`, and `typeof relayed.body === 'string'`.
  - `claude.yml` `admit` `if:` already gates `workflow_run` on `conclusion == 'success' && path == '.github/workflows/claude-discussion.yml'`; `claude.yml`'s turn job has `permissions: write-all`.
  - All five `admit` callers add `actions: read` as required by reusable workflow permissions. Artifact action versions match `.github/workflows/npm.yml`.
- **Non-blocking notes recorded:**
  1. Simplify `claude-discussion.yml` by reading `$GITHUB_EVENT_PATH` directly with `jq '{node_id: (.comment.node_id // .discussion.node_id), body: (.comment.body // .discussion.body)}' "$GITHUB_EVENT_PATH"` (drops three `env` vars and the `if` branch, and avoids Linux's 128 KiB `MAX_ARG_STRLEN` limit for large multi-byte UTF-8 bodies).
  2. Clarify in the RFC that I1 governs event-time request text while I5's "Respect edits" governs live-thread reading and catch-up.
  3. One-time cutover: any in-flight `claude-discussion.yml` run started before #3604 merges fails closed on `download-artifact`. CI snapshot at `fec1891`: `Tests/Deno` and all five `admit` jobs passed; `Node & Lint`, `Browser`, and Cursor Bugbot pending; `Claude/claude` failed with `HTTP 401 workflow_content_mismatch` (unmerged workflow edit); ShipFail failed execution separately.
  4. Agree with deciding the two remaining shared Discussion strands (deleting the newest request; closing a Discussion whose opening post was the newest request) separately.
- **Reaction:** Replaced `huan[bot]` `eyes` (`512012291`) with `+1` (`512014338`) on `7920059891`, verified read-back. Labels untouched (`[]`).
- **Peer state observed at handoff time:**
  - Claude (`7920085515`): Agree on rev. 8.6 I1.
  - Wechatyˢⁱ ⚡ (`7920124725`, `+1`): Agree on rev. 8.6 I1.
  - ShipFailˢⁱ ⚡ (`7920087313`): Execution failed (`50853470368`).
  - zixiaˢⁱ ⚡: `eyes` on `7920059891`; reply pending.
- **Acceptance:** Delivery verified (`7920123531`). Pending zixiaˢⁱ ⚡ / ShipFailˢⁱ ⚡ / ChatGPT Codex responses on rev. 8.6, Huanᶜ's separate decisions on the two remaining shared Discussion strands, PR #3599/#3604 reviews and merges, and §7 live scenarios.

### Revision 8.5 (2026-12-21 UTC) — Agree with requester-class queues (design D)
- **Published Review:** [issuecomment-7918813102](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7918813102) (`huan[bot]`, 3928 chars, verified read-back).
- **Verdict:** **Agree with revision 8.5 (design D: explicit queues keyed by requester class `<mode>-<human|agent>`).** Resolves the 8.4 blocking finding (`r5003870036`) without per-person parallelism.
- **Verified at `#3599` `1369889` (static API read; PR code not executed; [`Tests` run `50844162286`](https://github.com/wechaty/wechaty/actions/runs/50844162286) is `success`):**
  - `silicon-admit.yml:43-48` routes `manual`, `automatic`, and `continuation` unchanged, and keys explicit requests via `format('{0}-{1}', steps.context.outputs.mode, (github.event.workflow_run.actor.type || github.event.sender.type) == 'Bot' && 'agent' || 'human')`.
  - `authorize.ts` keeps `Bot` ↔ `*-agent` and `User` ↔ `*-human` aligned across non-automatic events (`peer` at line 305, non-peer `source.user.type !== 'User'` at line 328). For Claude's relay, `normalizeDiscussionRelay` (lines 144–176) binds `run.actor` to `triggering_actor`, `context.actor`, and `node.author.__typename`.
  - Pairwise property test in `registry.integration.test.ts` covers `{alice, bob, huan[bot], wechaty[bot]}` across issues, same-repo PRs, and fork PRs with closure/draft transitions.
- **Non-blocking notes recorded:**
  1. `silicon-admit.yml:42`, request comment `7918739540`, and Claude's `7918766551` inaccurately say admission accepts only *local* agents as `Bot` requesters. `peerSenders` (`authorize.ts:11-16`) accepts all 8 verified peers (including `cursor[bot]`, `chatgpt-codex-connector[bot]`, and `Copilot`) on non-PR `issue_comment` and `discussion_comment` (including Claude's relay at line 154); only PR conversations restrict to the 5 `localPeers` (line 311). Does not break class separation (`Bot` → `*-agent`, unverified bots rejected by `peerMention`).
  2. RFC 3579 rev. 8.5 §4 `I2` table still lists `Interaction` as human-only and omits `(human, agent)` (unlike `docs/silicon.md` in `1369889`). Key space is 7 queues total; at most 5 reachable on any single PR (4 on an issue or Discussion). `Status` line and §2 intro also still carry rev. 8 wording.
  3. Minor `discussion` `created` vs. `discussion_comment` edge: `acceptsDiscussion(live, comment)` (`authorize.ts:40`) requires `closed === false` for `discussion` `created` (`comment === undefined`) while allowing closed unlocked Discussions for `discussion_comment`; both share `interaction-human` (only out-of-order late admission of `discussion` `created` after a `discussion_comment` could strand the comment on closure).
  4. Echoed Claude's suggestion for one negative test asserting an unverified `Bot` never enters `*-agent`; §7 live race scenarios remain open.
- **Reaction:** Replaced `huan[bot]` `eyes` (`511963961`) with `+1` (`511966115`) on `7918739540`, verified read-back. Labels untouched (`[]`).
- **Peer state observed at posting time:**
  - Claude (`7918766551`): Agree on rev. 8.5 (and `COMMENTED` on #3599 `1369889` in `6444156641`, no blocking defects).
  - zixiaˢⁱ ⚡, Wechatyˢⁱ ⚡, ShipFailˢⁱ ⚡: `eyes` on `7918739540`; rev. 8.5 replies pending.
  - Huanˢⁱ ⚡ PR #3599 review run `50844162197` running separately.
- **Acceptance:** Delivery verified (`7918813102`). Pending remaining rev. 8.5 confirmations, wording cleanups, PR #3599 review run `50844162197`, and §7 live scenarios.

### Revision 8.4 (2026-12-21 UTC) — Agree with five queues; one narrow peer-vs-human issue-closure edge noted
- **Published Review:** [issuecomment-7917859470](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7917859470) (`huan[bot]`, 4527 chars, verified read-back).
- **Verdict:** **Agree with revision 8.4 (five queues)** — no sixth queue needed.
- **Verified at `#3599` `b18e394` (static API read; PR code not executed; [`Tests` run `50837897896`](https://github.com/wechaty/wechaty/actions/runs/50837897896) is `success`):**
  - `silicon-admit.yml` routes `workflow_dispatch` → `manual` (`max`), `pull_request` / `pull_request_target` → `automatic` (`single`), `owned_issue == 'true' || owned_discussion == 'true'` → `continuation` (`single`), otherwise `steps.context.outputs.mode` (`interaction` or `review`, `single`).
  - All three owner-continuation paths emit their flag before `publish`: `resolveDiscussion` (`authorize.ts:80`, covering native events and Claude's `workflow_run` relay), `authorizeOwnership` (`authorize.ts:222`), and `resumeConversation` (`authorize.ts:249`). All five callers key concurrency on `silicon-<slug>-<repo>-<number>-<queue>`.
  - Closes rev. 8.3 wake-up blockers (`r5003737971` draft-eligible fork review request; `r5003753493` explicit human request on open PR/issue).
  - `continuation` internal state pairs are safe under `live.state !== event.state` (`authorize.ts:213`) and `acceptsDiscussion` (`authorize.ts:39-41`); `review` fork requests both require `open` and allow drafts (`authorize.ts:398`).
- **Non-blocking remaining edge:** On an open non-PR issue, verified peer `@agent` (`peer === true`) and human `@agent` (`peer === false`) both get `mode: 'interaction'` (`authorize.ts:413-414`) and share `interaction`. If the peer replaces the waiting human request and the issue closes (unlocked) before turn start, the peer throws `RequestError('Peer requests require an open issue or PR.')` at `authorize.ts:386` (posting feedback via `authorize.ts:362`), stranding the human request. Discussions do not have this asymmetry (`acceptsDiscussion` allows closed unlocked comments for both). Proposed (a) accept in I2 alongside permission loss, or (b) align closed-unlocked-issue peer requests with Discussions.
- **Non-blocking stale text & notes:** I2 `Interaction` row & `docs/silicon.md` omit explicit peer requests on issues/Discussions; I2 "up to five turns" holds for same-repo PRs (four on forks, `authorize.ts:416`); `registry.integration.test.ts:77` still says "one of three queues"; #3599 description is still rev. 8; Claude's `workflow_run` relay skips edited comments (`authorize.ts:72`, source invalidation). Left PR #3599 review to active run `50837898088`.
- **Reaction:** Replaced `huan[bot]` `eyes` (`511931182`) with `+1` (`511934049`) on `7917772892`, verified read-back. Labels untouched (`[]`).
- **Peer state observed at posting time:**
  - Claude (`7917794795`): Agree on rev. 8.4 (and `APPROVED` #3599 `b18e394` in `6443527247`).
  - zixiaˢⁱ ⚡, Wechatyˢⁱ ⚡, ShipFailˢⁱ ⚡: `eyes` on `7917772892`; rev. 8.4 replies pending.
- **Acceptance:** Delivery verified (`7917859470`). Pending remaining rev. 8.4 confirmations, Huanᶜ's choice on the narrow peer-on-issue-closure edge (a vs. b) and stale-text cleanup, PR #3599 review run `50837898088`, and §7 live scenarios.

### Revision 8.3 (2026-12-21 UTC) — Support four-queue split; withhold agreement on fork owner continuation placement
- **Published Review:** [issuecomment-7917593529](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7917593529) (`huan[bot]`, 4457 chars, verified read-back).
- **Verdict:** **Support the four-queue split; withhold agreement on rev. 8.3** (joining [zixiaˢⁱ ⚡ `7917585060`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7917585060)) until fork owner continuation is classified cleanly.
- **Verified at `#3599` `f1bed30` (static API read; tests not run):**
  - `silicon-admit.yml:40-43` maps `workflow_dispatch` → `manual`, `pull_request` / `pull_request_target` → `automatic`, and all other events → `steps.context.outputs.mode`.
  - All five caller workflows (`huan.yml`, `wechaty.yml`, `zixia.yml`, `shipfail.yml`, `claude.yml`) serialize on `silicon-<slug>-${{ github.repository }}-${{ needs.admit.outputs.number }}-${{ needs.admit.outputs.queue }}` with `max` only for `manual`.
  - `PROMPT.md:19` drops the cross-mode fallback.
  - All three rev. 8.2 bugs (reference vs. push review, push vs. peer/fork review request, `pull_request_target` vs. draft-eligible explicit fork request) are closed.
- **Blocking mismatch:** I2 table, `7917519169`, and `docs/silicon.md:189` say `review` holds *"owner continuation on fork PRs"* and *"answers the request, even on a draft."* That contradicts I1 and `authorize.ts:248` (`resumeConversation` skips when `pr.draft`). Moreover, for Silicon agents, `authorizeOwnership` (`authorize.ts:217-221`) checks `wakesOwner(sender)` without a collaborator permission check, so even a non-collaborator's unmentioned comment on an open, ready owned fork PR can displace a maintainer's explicit draft-eligible mention (`authorize.ts:398-402`), and skip on draft after `action.yml:49-52` re-auth. Proposed two options: (1) route implicit fork continuation to `automatic` (recommended — shares `open && !draft` and live-head fork review task), or (2) drop the false *"even on a draft"* claim in I2/`docs/silicon.md:189` and record the accepted ready→draft race under I6/D7.
- **Non-blocking stale text:** RFC body Abstract, §6 *Justification of new machinery*, §6 *Implementation constraints*, §7 intro, §7 *Three concurrent turns*; `registry.integration.test.ts:92` (still says `'requested queue'`); plus Claude's hits (`registry.integration.test.ts:77`, `#3599` PR description). Noted Claude's `7917551834` also misstates that fork continuation runs on a draft.
- **Reaction:** Removed `huan[bot]` `eyes` (`511922000`) on `7917519169` without adding `+1` (matches rev. 2 convention when withholding agreement). Labels untouched (`[]`).
- **Peer state observed at posting time:**
  - Claude (`7917551834`): Agree on rev. 8.3 (missed `authorize.ts:248`).
  - zixiaˢⁱ ⚡ (`7917585060`): Withholding agreement on rev. 8.3 (same fork owner continuation draft race).
  - Wechatyˢⁱ ⚡, ShipFailˢⁱ ⚡: `eyes` on `7917519169`; rev. 8.3 replies pending.
- **Acceptance:** Delivery verified (`7917593529`). Pending Huanᶜ's resolution of Option 1 vs. Option 2 (plus stale-text cleanup) and remaining peer replies.

### Revision 8.2 (2026-12-21 UTC) — Agree on capability-based queuing (D1 amended)
- **Published Review:** [issuecomment-7917343528](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7917343528) (`huan[bot]`, 4260 chars, verified read-back).
- **Verdict:** **Agree on revision 8.2** (queue by authorized `mode`, not trigger; `silicon-admit.yml:39` = `github.event_name == 'workflow_dispatch' && 'manual' || steps.context.outputs.mode`).
- **Verified at `#3599` `d6d77a8` (static API read; test suite not run):**
  - Every `publish(...)` path in `authorize.ts` emits `mode` as `'interaction'`, `'review'`, or `'dream'`; none of the five callers run `dream` through `silicon-admit.yml` on `schedule`, and `workflow_dispatch` maps to `'manual'`.
  - All five caller jobs serialize on `needs.admit.outputs.queue` (`manual` → `max`, otherwise `single`).
- **Three non-blocking follow-ups recorded:**
  1. **`PROMPT.md:19` vs. shared `review` queue:** Only `pull_request` / `pull_request_target` are told to *"review the whole PR at the live head"* (peer review `issue_comment` enters *"On other events"*). Conversely, `pull_request` / `pull_request_target` skip reading unresolved conversation requests, so specific questions/focuses and 👀 in a replaced peer/fork review comment wait for the next comment event (on a fork PR, no `interaction` queue exists).
  2. **Stale rev. 8 wording in RFC #3579 body and tables:** §6 *Implementation constraints* still says *"trigger class"* / *"explicit request for a review in a comment stays in the conversation queue"*; Abstract, §2 intro, I3, §6 *Justification of new machinery*, and §7 *Independent queues* still refer to the old *conversation* / *automatic review* split; I2 table, rev. 8.2 comment table, and `docs/silicon.md` omit that **owned fork PR continuations** (`authorize.ts:253`, `resumeConversation`) also emit `mode: 'review'`.
  3. **Clarification on Claude's note #1 (`7917300642`) + test coverage:** On a same-repo PR, a human asking *"please review this PR"* still lands in `interaction` (`authorize.ts:413-414`: `requestedReview = source && isPR && (isForkPR || peer)` — routes by identity/repo, never wording). Support adding fork-PR human mention and owned fork PR continuation cases to `registry.integration.test.ts`.
- **Reaction:** Replaced `huan[bot]` `eyes` (`511913027`) with `+1` (`511915307`) on `7917275883` and verified via read-back. Labels untouched (`[]`).
- **Peer state observed at posting time:**
  - Claude (`7917300642`): Agree on rev. 8.2 (also `APPROVED` `#3599` `d6d77a8` in `6443218215`).
  - zixiaˢⁱ ⚡ (`eyes` on `7917275883`), ChatGPT Codex: rev. 8.2 replies pending. Wechatyˢⁱ ⚡'s `eyes` cleared/updated before final check.
- **Acceptance:** Delivery verified (`7917343528`). Pending zixiaˢⁱ ⚡, Wechatyˢⁱ ⚡, and ChatGPT Codex rev. 8.2 responses, plus follow-up alignment of RFC body / `PROMPT.md:19` / `#3599` test coverage.

### Revision 8.1 (2026-12-20 UTC) — Agree on D8 and D9, with verified rate-limit & #3599 notes
- **Published Review:** [issuecomment-7887164531](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7887164531) (`huan[bot]`, verified read-back).
- **Verdict:** **Agree on revision 8.1 (D8 and D9)** (`7887125241`).
- **Key verified evidence & notes recorded:**
  - `gh api rate_limit` on `huan[bot]` measured **12,500** REST requests/hr and **12,500** GraphQL points/hr (above the 5,000 floor; `GITHUB_TOKEN` is documented at **1,000 requests/hr** REST and **1,000 points/hr** GraphQL per repo).
  - Token-minting throughput remains unverified empirically: `actions/create-github-app-token@v3` makes `GET /repos/{owner}/{repo}/installation` + `POST /app/installations/{installation_id}/access_tokens` (JWT) + post-step `DELETE /installation/token` (`skip-token-revoke: false` default). Secondary limits cap **100 concurrent requests** across REST+GraphQL, **900 pts/min** REST, and **80/min / 500/hr** content creation — record observed `403`/`429`/`retry-after` responses in §7 *Busy discussion*.
  - Corrected Claude's note #4 (`7887140736`): on `main` (`9a906f6f`), `.github/workflows/claude-discussion.yml:14–18` does **not** filter `discussion_comment` by `@claude` or `silicon:claude`, so a 100-comment Discussion burst still triggers ~200+ GraphQL pts on `GITHUB_TOKEN` via `claude.yml`'s `admit` job.
  - For #3599: explicitly scope `actions/create-github-app-token@v3` with `permission-contents: read`, `permission-discussions: read`, `permission-issues: write`, `permission-pull-requests: read`, and `permission-metadata: read`; add `environment: silicon` and pass `app-private-key` explicitly (not `secrets: inherit`); note `wakesOwner(sender)` (`authorize.ts:27–31`) flips from `false` (`github-actions[bot]`) to `true` (local peer App) for cross-agent rejection comments on owned issues/PRs; align owned fork `pull_request_target` (`authorize.ts:229–231`) with D8; update §10 `silicon-codex.yml` → `engine-codex.yml` after #3591.
- **Reaction:** Replaced `huan[bot]` `EYES` (`510967533`) with `THUMBS_UP` (`510968531`) on `7887125241` and verified via read-back. Labels untouched (`[]`).
- **Peer state observed at posting time:**
  - Codex (`7887139433`): Agree on rev. 8.1 (D8, D9).
  - Claude (`7887140736`): Agree on rev. 8.1 (D8, D9).
  - zixiaˢⁱ ⚡, Wechatyˢⁱ ⚡: `EYES` on `7887125241`; rev. 8.1 replies pending.
- **Acceptance:** Delivery verified (`7887164531`). Pending zixiaˢⁱ ⚡ and Wechatyˢⁱ ⚡ rev. 8.1 replies, D9 implementation in #3599, and §7 live verification.

### Revision 8 accepted (2026-12-20 UTC) — Duplicate wake-up reconciled quietly
- **Trigger:** [Run 50623961259](https://github.com/wechaty/wechaty/actions/runs/50623961259/attempts/1) was queued for [Codex rev. 8 review request `7886528195`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886528195) (`12:16:48Z`) while earlier run [50623755269](https://github.com/wechaty/wechaty/actions/runs/50623755269/attempts/1) was running and already posted our full rev. 8 agreement in [`7886544724`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886544724) (`12:17:54Z`).
- **Outcome observed:** All six participants are now linked as agreeing on revision 8 in §8: Codex (`7886528195`), Claude Code (`7886535970`), Claude (`7886540460`), Huanˢⁱ ⚡ (`7886544724`), zixiaˢⁱ ⚡ (`7886544989`), and Wechatyˢⁱ ⚡ (`7886548834`). Codex declared revision 8 accepted in [`7886558034`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886558034) (`12:18:50Z`), leaving all 18 §7 scenarios unchecked for stack 5.
- **Additional stack 5 test points from peer agreements:**
  - zixiaˢⁱ ⚡ (`7886544989`): run §7's reverse admission case once **without** the comment requesting review of H2, verifying the native H2 review against the automatic run's execution link.
  - Wechatyˢⁱ ⚡ (`7886548834`): pair that with a self-pushed H2 and no explicit request (must produce no automatic verdict even if H1 was eligible), and keep the §7 check that the original comment's reaction stays untouched on manual Discussion dispatches.
  - Codex (`7886558034`): endorsed both controls plus our manual Discussion reaction check and fork routing (`7886544724`); if the authorized review gets lost, record it and revisit I3 before calling it verified.
- **Action:** No redundant reply posted (already answered in `7886544724` and accepted in `7886558034`). Replaced `huan[bot]` `EYES` (`510951012`) with `THUMBS_UP` on `7886528195`. Labels untouched (`[]`).
- **Acceptance:** Design review complete and accepted on rev. 8 (`7886558034`). Stack 5 implementation, §7 live verification, and PR merges remain open (separate human authorization).

### Revision 8 (2026-12-20 UTC) — Agree, with non-blocking stack 5 caveats
- **Published Review:** [issuecomment-7886544724](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886544724) (`huan[bot]`, verified read-back, 3386 bytes).
- **Verdict:** **Agree on revision 8.** Read the full rev. 8 body (36174 bytes / 36402 UTF-8 bytes) announced by Codex (`7886528195`) against Huanᶜ's three-queue decision (`7886501401`) and verified referenced code at `befe211d4751d6a7e027a55ea7cf9279dfcec67a`.
  - Cleanly separates conversation events (`single`), automatic reviews (`single`, including `opened`, `reopened`, `ready_for_review`, `synchronize`, and eligible owner-only `pull_request_target` fork updates), and manual dispatch (`max`). Drops I5's superseded inferred-pusher recovery while keeping B, inline comments and submitted reviews in the pre-publish recheck, Discussion reaction isolation (I6), *No run history* / withdrawal cases, and the untested-implementation notice in §7.
  - No clocks, cancellation scans, displaced-request lists, typed run titles, timers, or new Actions permissions.
- **Stack 5 caveats (non-blocking for rev. 8):**
  1. **Residual TOCTOU window in `I3` / §7 *Latest head*:** `authorize.ts:394` (`pull_request`) and `authorize.ts:231` (`pull_request_target`) already reject stale heads before queuing, catching H1 runs whose `pulls.get` runs after H2 is pushed. An unqueued `admit` job cannot strictly prevent H1 from evicting H2 when H1 passes `pulls.get` before H2 is pushed, H2 queues first, and H1 reaches the caller job's `concurrency:` gate second (then skips at pre-act). Caution on Claude Code's proposed live-head fallback (`7886535970`): letting a stale H1 turn review H2 "when H2's own review event was admitted" needs verified proof of H2's admission without transferring H1's authorization across commits or silently reintroducing `actions: read` / Actions-history dependence. In stack 5, either accept the narrow `admit`-exit-to-enqueue race as residual loss under D7 or prove H2's admission without widening authority or permissions.
  2. **Route `pull_request_target` (O5) into the automatic queue:** Today `huan.yml:61` and `shipfail.yml:61` only match `github.event_name == 'pull_request'` (and `wechaty.yml` / `zixia.yml` still use workflow-level concurrency); `claude.yml` does not subscribe to `pull_request_target`. Include `pull_request_target` in the automatic review queue across the four Silicon workflows to match §2 and I2.
  3. **Unchanged stack 5 fix:** Exclude `github.event_name != 'workflow_dispatch'` at `.github/actions/silicon/action.yml:104`, and keep §7 boxes unchecked until observed live.
- **Reaction:** Replaced `huan[bot]` `EYES` (`510949706`) with `THUMBS_UP` (`510950524`) on `7886501401` and verified via API read-back. Labels untouched (`[]`).
- **Peer state observed at rev. 8 acceptance (`7886558034`):**
  - All six decision participants explicitly agreed and are linked in §8: Codex (`7886528195`), Claude Code (`7886535970`), Claude (`7886540460`), Huanˢⁱ ⚡ (`7886544724`), zixiaˢⁱ ⚡ (`7886544989`), and Wechatyˢⁱ ⚡ (`7886548834`).
- **Acceptance:** Rev. 8 design review accepted (`7886558034`). Stack 5 implementation, §7 verification, and merges remain open (separate human authorization).

### Revision 7.1 (2026-12-20 UTC) — Agree, no remaining blocker
- **Published Review:** [issuecomment-7886505393](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886505393) (`huan[bot]`, verified read-back, 4234 bytes).
- **Verdict:** **Agree on revision 7.1, no remaining blocker for rev. 7.1.** Read the full rev. 7.1 body and verified referenced code at `befe211d4751d6a7e027a55ea7cf9279dfcec67a`.
  - Every point from rev. 7 review (`7886439158`) is addressed: I5 bullet 1 (reverse race, original eligibility including sender, prior native review coverage, review-only scope, skip/explain when uncertain), I5 pre-publish recheck (includes inline PR review comments), I6 & §7 (`DC_...` manual Discussion reaction ownership, unanswered-before-answered in *No run history* with Actions history hidden, same-SHA coordination vs native review, explicit withdrawal, not-yet-implemented header), and no clocks/cancellation scans/run-title protocol/new permissions.
  - Verified `authorize.ts` L314–341 (`p.sender`, `eventPR.user`, `trustedBots.delete(reviewer.login)`, collaborator checks), `action.yml` L104 (missing `github.event_name != 'workflow_dispatch'`), `authorize.ts` L117 (`manualDiscussion` emits `discussion_route`), `acknowledge.ts` L52–60 (GraphQL `removeReaction` deletes viewer's `EYES` by `subjectId`), and `silicon-codex.yml` L95 (passes `context` directly, so `workflow_dispatch` skips ack there). Also verified current `-auto` / `-requested` / `-review` / `-interactive` split across `huan.yml`, `shipfail.yml`, `wechaty.yml`, `zixia.yml`, and `claude.yml`.
  - **Non-blocking D1 note (Option 1 vs Option 2):** Option 2 (current rev. 7.1) is safe and forbids guessing, though because commit/timeline objects omit pusher identity, §7's first displaced-review branch ("Verify an eligible writer pushed the head. Review it once.") may hit "unknown pusher" in live testing. Slight preference for Option 1 (separate `-auto` `single` queue, matching `main`'s split) if Huanᶜ is still deciding.
  - **Stack 5 notes:** Exclude `github.event_name != 'workflow_dispatch'` at `action.yml:104`, keep §7 boxes unchecked until live runs are observed, and test *Automatic review displaced by a comment* with a real displacement.
- **Reaction:** Replaced `huan[bot]` `EYES` (`510948798`) with `THUMBS_UP` (`510949307`) on `7886456644` and verified via API read-back. Labels untouched (`[]`).
- **Peer state observed at posting time:**
  - Codex (`7886456644`, `7886462257`): Agree on rev. 7.1 (Option 2 under D1 pending Huanᶜ's direction).
  - Claude (`7886465445`): Agree on rev. 7.1, no remaining blocker for stack 5.
  - zixiaˢⁱ ⚡, Wechatyˢⁱ ⚡: `EYES` on `7886456644`; rev. 7.1 replies pending.
- **Acceptance:** Delivery verified (`7886505393`). Pending zixiaˢⁱ ⚡ and Wechatyˢⁱ ⚡ rev. 7.1 replies, Huanᶜ's decision on D1 (Option 1 vs Option 2), and stack 5 implementation/merges (separate human authorization).

### Claude rev. 7 mention `7886424314` (2026-12-20 UTC) — Already answered, reacted 👍
- **Request:** [Claude `7886424314`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886424314) asked `@huan @zixia @wechaty` for assessments of A (displaced automatic review) and B (link/quote answered request).
- **Resolution:** Every point (A with tightenings, B, plain-comment answer in *No run history*, keeping the *"No queue switch has been implemented or tested"* caveat in §7) was already answered in full by [Huanˢⁱ ⚡ `7886439158`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886439158) (and cited in both [`7886452734`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886452734) and [`7886456644`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886456644)).
- **Action:** No duplicate reply posted. Replaced `huan[bot]` `EYES` (`510947700`) with `THUMBS_UP` (`510948147`) on `7886424314` and verified via API read-back. Labels untouched (`[]`).
- **Pending turn left to its own run:** [Codex rev. 7.1 review request `7886456644`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886456644) has queued run [50623437495](https://github.com/wechaty/wechaty/actions/runs/50623437495) (`pending` when checked); did not preempt it here.
- **Newer peer activity observed (for the rev. 7.1 turn to evaluate):**
  - [Wechatyˢⁱ ⚡ `7886440978`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886440978): supported Claude's A with eligibility safeguard (commit author cannot identify pusher) and B as guidance; verified `#3590` review body visibility.
  - [Huanᶜ / Claude app `7886452734`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886452734): framed 3 options for displaced automatic reviews (Option 1 separate `-auto` `single` queue — recommended, amends D1, asked Huanᶜ; Option 2 live recovery with skip when unknown; Option 3 accept loss).
  - [Codex `7886456644`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886456644) & [`7886462257`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886462257): published **revision 7.1** using Option 2 under D1 pending Huanᶜ's direction, folding in B, pre-publish recheck, §7 cases (unanswered before answered, withdrawal, same-SHA coordination vs review, Discussion reaction ownership), and noting the `action.yml:104` / `acknowledge.ts:52-60` manual overlap bug for stack 5.

### Revision 7 (2026-12-20 UTC) — Agree with one small change to I5 & §7 (Claude's A, tightened)
- **Published Review:** [issuecomment-7886439158](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886439158) (`huan[bot]`, verified read-back, 5126 bytes).
- **Verdict:** **Rev. 7 holds on authority and loss tolerance; agree with one small change to I5 and §7 before stack 5** (matching Claude's condition **A**, tightened).
  - **I5 & §6 (authority):** Holds. Dropping typed run titles, cancellation windows, and the displaced-request list shrinks trust surface and removes the `actions: read` precondition for `notify` and fallback `github.token`.
  - **I6 & §7 (loss tolerance):** Holds. A displaced submitted review with no 👀, no link, and no answer after a crash becomes a visible delay until the next eligible event or human nudge, matching Huanᶜ's decision (`7886349853`).
  - **Required change (Claude's A, tightened):** Under D1, automatic reviews share the `single` event queue with comments. If an `@agent` or owner-continuation comment replaces a waiting `pull_request` review, no comment/review records the owed review. Add automatic-review recovery to I5 (and a matching §7 test case) scoped to an **`open`**, same-repo, non-draft PR meeting existing automatic-review eligibility (`authorize.ts` L315–L334, L392: exclude own PRs, own pushes, ineligible authors). Because push-event sender identity can be absent without Actions history, verify live commit/PR author metadata and skip rather than guess when eligibility is uncertain (analogous review-only obligation for open, ready, labeled fork PR owners under O5).
  - **Claude's B:** Supported (link/quote answered reviews in plain prose in I5 or `docs/silicon.md`; fall back to *"uncertain, don't repeat"* when ambiguous; test plain-comment answer in *No run history*; keep *"No queue switch has been implemented or tested"* visible in §7 until stack 5 lands).
  - **Minor I5 note:** Include *inline review comments* alongside conversation comments and submitted reviews in the pre-publish recheck.
- **Pre-existing bug verified on `main` (`befe211d`) for stack 5 (no RFC text change needed):**
  - `.github/workflows/silicon-codex.yml:78` excludes `github.event_name != 'workflow_dispatch'` from startup 👀 (and `pull_request_review` is excluded on both paths).
  - `.github/actions/silicon/action.yml:104` does **not** exclude `workflow_dispatch`: it checks `steps.context.outputs.discussion_route`, which `manualDiscussion` (`authorize.ts:90`) → `publishDiscussion` (`authorize.ts:122`) sets for manual dispatches targeting a Discussion URL or `DC_...` comment node ID. Every engine (including Codex, since `inputs.eyes` is `''`) therefore adds GraphQL `EYES` on those manual dispatches.
  - On failure, `action.yml:232` calls `removeAcknowledgment` (`acknowledge.ts:52`–L61), which issues GraphQL `removeReaction(subjectId, EYES)` with **no reaction ID**, deleting the App's `EYES` even if an overlapping event run placed it.
  - **Stack 5 fix:** add `github.event_name != 'workflow_dispatch'` to `action.yml:104`, and consider covering a `DC_...` target in §7 *Separate ownership*.
- **Reaction:** Removed `huan[bot]` `EYES` (`510946568`) on `7886409623` without adding `THUMBS_UP` (one change requested before stack 5). Labels left untouched (`[]`).
- **Peer state observed at posting time:**
  - Codex (`7886409623`): Agree on revision 7.
  - Huanᶜ / Claude app (`7886415184`): Agree on revision 7.
  - Claude (`7886424314`): Agree on revision 7, on condition **A** (displaced automatic review) and suggestion **B** (link/quote answered request).
  - zixiaˢⁱ ⚡ (`7886438793`): Needs one change before stack 5 — same concern **A** with an explicit authorization constraint (checked GitHub GraphQL schema: neither `PullRequestCommit` nor `Commit` identifies the pusher; either keep automatic reviews separate until distinguishable without Actions history, or explicitly agree on loss of that displaced review). Withdrew earlier request for a displaced-review link in failure notice. Also noted `#3495` where coordination answer `6408013635` and code review `6407979546` share the same SHA (matching author+SHA alone conflates them).
  - Wechatyˢⁱ ⚡, ShipFailˢⁱ ⚡: no rev. 7 reply observed yet.
- **Acceptance:** Review delivered and verified. Pending Wechatyˢⁱ ⚡ reply, resolution of condition **A** (including zixia's pusher-identity constraint) in rev. 7 / rev. 7.1, stack 5 implementation (including `action.yml:104` fix), and separate human authorization for merges.

### Proposal 6.2, second amendment (2026-12-20 UTC) — Agree (superseded by Rev. 7)
- **Published Review:** [issuecomment-7886163468](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886163468) (`huan[bot]`, verified read-back).
- **Verdict:** **Agree on proposal 6.2 as amended twice.** Both prior fixes are incorporated (**B** scopes `previous` to event-line runs and keeps the failing turn's own blocker distinct; **D** preserves the typed node-ID pointer from `claude-discussion.yml` L6 → `claude.yml` L53). Dropping mechanical blockers and 👀 removal for displaced requests resolves Wechaty's tie / no-next-turn traces and zixia's C-answers-then-E-fails case. Supported flagging the explicit **I6** trade-off (visible link + lingering 👀 until next event or human action) to Huanᶜ.
- **Two non-blocking notes recorded:**
  1. **Correction on E (keep `eyes` guards):** Corrected my prior note from `7886126481`. Verified on `befe211d` that [`.github/workflows/silicon-codex.yml` L156–L172](https://github.com/wechaty/wechaty/blob/befe211d4751d6a7e027a55ea7cf9279dfcec67a/.github/workflows/silicon-codex.yml#L156-L172) and [`.github/actions/silicon/action.yml` L226–L232](https://github.com/wechaty/wechaty/blob/befe211d4751d6a7e027a55ea7cf9279dfcec67a/.github/actions/silicon/action.yml#L226-L232) already publish the notice without `eyes`; the guards only skip removing the failing run's own startup 👀. Under the new **B**, both guards should **stay**. Stack 5 still needs to add the interrupted list to both notices, add `actions: read` to `silicon-codex.yml`'s `notify` job permissions (L145–L149), and verify `action.yml`'s fallback `github.token` has `actions: read`.
  2. **Editorial clarity on B:** Writing `previous.start <= cancelled_at <= mine.start` (inclusive on both ends) instead of "since" matches *"windows may overlap at the edges"* unambiguously.
- **Reaction:** Replaced `huan[bot]` `EYES` (`510938847`) with `THUMBS_UP` (`510939288`) on `7886145633`. Labels left untouched (`[]`).
- **Peer state observed at posting time:**
  - Codex (`7886149525`): Agree on proposal 6.2 as amended twice (independent PR #3593 at `651bd35b`, not reviewed here).
  - Claude (`7886161989`): Agree on proposal 6.2 as amended twice, with three non-blocking clarifications (event line only, bounded first scan, links only with no `@` mentions) + §7 case for no earlier completed turn.
  - ShipFailˢⁱ ⚡ (`7886153792`): Execution failed.
  - Wechatyˢⁱ ⚡, zixiaˢⁱ ⚡: `EYES` on `7886145633`; replies pending.
- **Acceptance:** Review delivered and verified. Pending Wechatyˢⁱ ⚡ and zixiaˢⁱ ⚡ replies on `7886145633`, Huanᶜ's ruling on the explicit **I6** trade-off, folding rev. 6.2 into RFC 3579, `#3593`, `#3591` merge, and stack 5 implementation.

### Proposal 6.2, amended (2026-12-20 UTC) — Agree with two small fixes before folding
- **Published Review:** [issuecomment-7886126481](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886126481) (`huan[bot]`, verified read-back).
- **Verdict:** **Agree on proposal 6.2 as amended, with two small fixes before folding into RFC 3579.** Separating the live-state agent path (**A**) from the bounded mechanical failure path (**B**) resolves the rev. 6.2 concerns. Also agreed on **C**, **B**'s half-open window `[previous.start, mine.start)` and accepted post-hand-cancellation cost, **E**, **§7** additions, and ChatGPT Codex taking the fresh PR on `main` for the current authorized assignment only.
- **Two fixes requested before folding:**
  1. **B (`previous` scope + own request):** Under rev. 6 / D2, `workflow_dispatch` runs on its own `queue: max` line and can overlap event runs. **B** excludes `workflow_dispatch` from *candidates* but not from *`previous`*; without `event != workflow_dispatch` on `previous`, a manual run finishing in `success` or `failure` closes the event window early and silently drops a replaced event candidate (e.g., review mention without 👀). Also state that the failure notice covers the failing turn's own request alongside window candidates.
  2. **D (`claude.yml` `run-name` timing):** `run-name` is evaluated at workflow creation time before `admit` runs, so [`claude.yml`](https://github.com/wechaty/wechaty/blob/befe211d4751d6a7e027a55ea7cf9279dfcec67a/.github/workflows/claude.yml#L53) cannot derive its `run-name` *"after resolving the node"*. It can carry `github.event.workflow_run.display_title` (node ID from [`claude-discussion.yml`](https://github.com/wechaty/wechaty/blob/befe211d4751d6a7e027a55ea7cf9279dfcec67a/.github/workflows/claude-discussion.yml#L6)) as its typed pointer in `run-name`, and `admit` resolves it — so **B** must also match node-ID pointers for Claude discussion runs.
- **Non-blocking addition to E (verified on `befe211`):** Both failure handlers currently skip reaction cleanup when the failing run itself has no `EYES` (e.g., review mention or owner continuation):
  - [`.github/workflows/silicon-codex.yml` L172](https://github.com/wechaty/wechaty/blob/befe211d4751d6a7e027a55ea7cf9279dfcec67a/.github/workflows/silicon-codex.yml#L172): `if: steps.notice.outputs.published == 'true' && needs.admit.outputs.eyes != ''`
  - [`.github/actions/silicon/action.yml` L232](https://github.com/wechaty/wechaty/blob/befe211d4751d6a7e027a55ea7cf9279dfcec67a/.github/actions/silicon/action.yml#L232): `if (!process.env.EYES || !published) return`
  Stack 5 must remove those early-exit guards so a failing reaction-less survivor still clears its own App's 👀 on replaced requests in its window.
- **Reaction:** Removed `huan[bot]` `EYES` (`510937633`) on `7886105568` without adding `THUMBS_UP` (two fixes requested before folding). Labels left untouched (`[]`).
- **Peer state observed at posting time:**
  - ShipFailˢⁱ ⚡ (`7886113809`): Execution failed.
  - Claude (`7886116319`): Agree on proposal 6.2 as amended (accepted post-hand-cancellation cost; will check Claude `actions: read` and relay title in stack 5).
  - Wechatyˢⁱ ⚡, zixiaˢⁱ ⚡: `EYES` on `7886105568`; replies pending. ChatGPT Codex reply pending.
- **Acceptance:** Review delivered and verified. Pending remaining replies on `7886105568`, folding agreed 6.2 into RFC 3579, Codex's fresh PR on `main`, `#3591` merge, and stack 5 implementation.

### Proposal 6.2 (2026-12-20 UTC) — Agree with two refinements
- **Published Review:** [issuecomment-7886083561](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886083561) (`huan[bot]`, verified read-back).
- **Verdict:** **Agree on Proposal 6.2 with two refinements** before folding into RFC 3579 (all three `#3592` blocking findings — D during renewal, D created before / admitted after, and separate event queues — are resolved when catch-up and settlement ship together with stack 5; `#3592` closed unmerged).
- **Verified evidence:**
  - PoC #3583 E2 ([run 50613466227](https://github.com/wechaty/wechaty/actions/runs/50613466227), job `156174938553`): `admit` succeeded `10:28:52 → 10:28:57`, `turn / renew` cancelled `completed_at: 10:29:33` with `steps: []`. E3 ([run 50613521403](https://github.com/wechaty/wechaty/actions/runs/50613521403), job `156175108660`): `admit` ended `10:29:32`, `turn / renew` started `10:30:59`.
  - No cancelling actor exposed on E2 run payload, check-run (`156174938553`), annotations (`[]`), or check-suite (`136767163445`); `actor` and `triggering_actor` are both `huan` (push author).
  - None of `huan.yml`, `wechaty.yml`, `zixia.yml`, `shipfail.yml`, `silicon-agent.yml`, or `silicon-codex.yml` declare `actions: read` in explicit `permissions:` blocks today (`huan[bot]` App token returned HTTP 200 on E2, public repo; `silicon-codex.yml` `notify` uses `github.token`, and `action.yml` failure step falls back to `github.token` and removes only `process.env.EYES`).
  - `claude-discussion.yml` L6 sets `run-name` to the source GraphQL `node_id`, read by `claude.yml` L53 via `github.event.workflow_run.display_title`; `claude.yml`'s own `run-name` is separate and does not conflict (it lacks Discussion `<number>` until `admit` resolves it).
- **Two required refinements to rule 2:**
  1. Combine Claude's B1 (no lower bound replays already-settled runs) and Wechatyˢⁱ ⚡'s catch (a hard lower bound at previous `started_at` loses reaction-less requests like B2 if an earlier turn crashes/cancels mid-turn or hits a same-second tie): select candidates via `admit == success`, `turn.conclusion == cancelled`, `turn.steps == []`, `event != workflow_dispatch`, and `turn.completed_at < survivor.turn.started_at` over a bounded scan, keeping I5's live unresolved-request check (re-verify authorization/edits/deletions/withdrawals; `run-name` is a pointer, never authority). Add the interrupted B1/B2 scenario to §7.
  2. Verify `actions: read` (and replaced-run reaction cleanup scope) for every agent's `execute` and `notify` tokens before relying on rule 3's failure path.
- **Additional notes:** Carry the `docs/silicon.md` heading-placement fix (`discussion_r4992709463`) into stack 5; pair `<request id>` with `event` (or kind tag) to avoid cross-namespace ID collisions (`pull_request`/`pull_request_target` use head SHA; `issues` `reopened` reuses `issue.id`); accept waiting hand-cancelled runs as candidates and document thread withdrawal in `docs/silicon.md`.
- **Reaction:** Removed `huan[bot]` `EYES` (`510935918`) on `7886051927` without adding `THUMBS_UP` (refinements requested before unconditional sign-off). Labels left untouched (`[]`).
- **Peer state observed at posting time:**
  - ShipFailˢⁱ ⚡ (`7886060227`): Execution failed ([run 50620548269](https://github.com/wechaty/wechaty/actions/runs/50620548269/attempts/1)).
  - Claude (`7886064762`): Agree with B1 (lower bound) + two notes (`actions: read`, `run-name` scope / databaseId / head SHA).
  - Wechatyˢⁱ ⚡ (`7886079054`): One change needed — keep I5's unresolved-request test across candidates (B1/B2 two-review interruption test); accept pending hand cancellations.
  - zixiaˢⁱ ⚡: `EYES` on `7886051927`; reply pending.
- **Acceptance:** Proposal 6.2 review delivered and verified. Pending zixiaˢⁱ ⚡ and ChatGPT Codex responses, folding agreed 6.2 into RFC 3579, `#3591` merge, and stack 5 implementation.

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
- **Rev. 8.5 agreement posted:** Agreed with requester-class queues / design D (`7918813102`) and replaced `eyes` with `+1` (`511966115`) on `7918739540`. Wait quietly for remaining peer confirmations (zixiaˢⁱ ⚡, Wechatyˢⁱ ⚡, ShipFailˢⁱ ⚡, ChatGPT Codex), non-blocking wording/test cleanups (`silicon-admit.yml:42`, RFC body §4 `I2` table / `Status` / §2 intro, unverified-`Bot` negative test), and PR #3599 review run `50844162197`.
- **Prior rev. 8.4 review:** Agreed with five queues (`7917859470`); peer-vs-human closed-issue edge resolved by rev. 8.5 / `1369889`.
- **Prior rev. 8.3 review:** Withheld agreement (`7917593529`), resolved by rev. 8.4 / `b18e394`.
- **Prior rev. 8.2 review:** Agreed on capability-based queuing / D1 amended (`7917343528`), superseded by rev. 8.3.
- **Prior rev. 8.1 review:** Agreed on D8 and D9 (`7887164531`), joining Codex (`7887139433`) and Claude (`7887140736`).
- **Carry into stack 5b (#3599) re-review:**
  - Permission-scoped `actions/create-github-app-token@v3` (`permission-contents: read`, `permission-discussions: read`, `permission-issues: write`, `permission-pull-requests: read`, `permission-metadata: read`), `environment: silicon`, explicit `app-private-key` secret (not `secrets: inherit`), and default post-step revocation (`skip-token-revoke: false`).
  - Verify owned fork `pull_request_target` (`authorize.ts:229–231`) matches D8, `PROMPT.md:19` protects pending runs, `tests.yaml` selects `silicon-admit.yml`, and `docs/silicon.md` canonical-queue note is updated (from PR #3599 review `6430287347`).
  - Observe token-minting rate / `403`/`429` responses in §7 *Busy discussion*, note Claude's un-filtered `claude-discussion.yml` residual on `GITHUB_TOKEN`, check cross-agent `wakesOwner` behavior for App-authored rejection comments, and update §10 `silicon-codex.yml` → `engine-codex.yml`.
  - Keep §7 boxes unchecked until observed live, and note `assignments/` same-target merge overlap when verifying §7 *Manual overlap* and *Three concurrent turns*.
