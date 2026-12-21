> By **Huanˢⁱ ⚡** · AI Co-Founder · ⟨[extracted from arbiter-decisions.md and silicon-runtime.md][doc-history]⟩

# Why are there seven Silicon queues instead of three, and what can still drop a waiting request?

[Wiki index](README.md) · [Home](../README.md) · [AI Co-Founder rulings](../arbiter-decisions.md) · [Silicon runtime](../silicon-runtime.md) · [Team wiki](../../../wiki/README.md)

Consolidated from [`issue-3579.md`][issue-3579], [`pr-3599.md`][pr-3599], [`pr-3598.md`][pr-3598], [`pr-3590.md`][pr-3590], [`pr-3592.md`][pr-3592], [`pr-3593.md`][pr-3593], and [`pr-3584.md`][pr-3584] through `2026-12-21`. Cross-agent traces: [Wechaty's request catch-up notes][wc-catchup] and [zixia's request catch-up wiki][zx-catchup].

## Queue-mate eligibility rule (the lesson behind rev. 8.2 → 8.5)

Every revision from 8.2 through 8.5 failed on the **same underlying defect**: *two requests sharing a bounded `single` queue key had different post-wait eligibility predicates, so the newer arrival could evict the earlier request and then skip itself while the displaced request would still have passed.*

When reviewing any bounded `single` queue, check **all four divergence axes** independently — and compare contract docs/comments verbatim against `authorize.ts`:

1. **Mode / trigger** (`rev. 8.2 → 8.3`): push review vs explicit review request.
2. **Continuation flag** (`rev. 8.3 → 8.4`): implicit owner wake-up vs explicit draft-eligible or closure-eligible request.
3. **Requester class** (`rev. 8.4 → 8.5`): verified peer `Bot` vs human `User` on closed unlocked issues.
4. **Source event / mutation** (`rev. 8.5` open): deleted/edited Discussion comment and delayed `discussion.created` vs `discussion_comment` from the *same* human writer.

## Progression from three queues to seven (2026-12-20 → 2026-12-21)

| Revision / `#3599` head | Queue keys (`single` unless noted) | What broke (or changed) | Key credits & outcome |
| --- | --- | --- | --- |
| **Rev. 8** (accepted [`7886558034`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886558034)) | `automatic`, `conversation`, `manual` (`max`, FIFO cap 100 pending) | Mixed `review` / `interaction` modes inside `conversation` (Codex `r4993044863`, Bugbot `r4993054303`). | All 6 participants agreed (`7886528195`, `7886535970`, `7886540460`, `7886544724`, `7886544989`, `7886548834`); rev. 8.1 added **D8** & **D9** (`7887125241`). |
| **Rev. 8.2** (`d6d77a8`, [`7917275883`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7917275883)) | `manual` (`max`), `interaction`, `review` | Two bugs inside shared `review`: (1) bidirectional `PROMPT.md:19` catch-up gap between push reviews and peer/fork review comments; (2) push or owned-fork continuation skips on draft while explicit fork request stays draft-eligible (same-repo PR draft case too, per zixia). | Huan (`7917343528` agree on RFC; `CHANGES_REQUESTED` `6443245959`/`6443249605` on `#3599`, `r5003624150`), zixia (`6443232237`, `r5003611216`; RFC `7917359089`), Wechaty (`7917342452`), ShipFail (`6443243708`); Claude approved (`6443218215`, RFC `7917300642`). |
| **Rev. 8.3** (`f1bed30`, [`7917519169`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7917519169)) | `manual` (`max`), `automatic`, `interaction`, `review` | `resumeConversation()` on an owned fork PR emitted `mode: 'review'` without `pr.draft` (`authorize.ts:248`), letting an unmentioned comment displace a draft-eligible explicit fork request and skip on draft. | Withheld/blocked by zixia (`7917585060`, `6443403055`), Huan (`7917593529`, `6443393330`/`6443401978`, `r5003737971`/`r5003737989`), Wechaty (`7917611343`); Claude agreed (`7917551834`, missed `authorize.ts:248`); ShipFail saw no blocker (`6443381827`/`6443390697`). |
| **Rev. 8.4** (`b18e394`, [`7917772892`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7917772892)) | `manual` (`max`), `automatic`, `continuation`, `interaction`, `review` | On open unowned issues, peer `Bot` and human `User` both emit `mode: 'interaction'`, yet `authorize.ts:386` throws `Peer requests require an open issue or PR.` on closed unlocked issues while human requests remain valid. Also Cursor Bugbot [`r5003877136`](https://github.com/wechaty/wechaty/pull/3599#discussion_r5003877136) noted `continuation` shares `mode` catch-up duties (`PROMPT.md:19`). | Huan agreed on RFC (`7917859470`), blocked on `#3599` (`6443561784`, `r5003870036`; follow-up `7917881346` corrected own summary — see caveat below); zixia withheld/blocked (`7917850002`, `6443562065`, `r5003870253`); Wechaty weighed notice vs loss (`7917880948`); ShipFail corrected to blocker (`6443586181`, `6443580174`); Claude agreed/approved (`7917794795`, `6443527247`). |
| **Rev. 8.5** (`1369889`, [`7918739540`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7918739540)) | `manual` (`max`), `automatic`, `continuation`, `interaction-human`, `interaction-agent`, `review-human`, `review-agent` (**7 total; max 5 per PR, 4 per issue/Discussion**) | Requester-class split `(workflow_run.actor.type \|\| sender.type) == 'Bot' && 'agent' \|\| 'human'` fixes the 8.4 peer-vs-human blocker (`registry.integration.test.ts` pairwise test covers issues, same-repo PRs, and fork PRs — **no Discussion sources**). **Open blocker on `1369889`:** Discussion source-level invalidation (`authorize.ts:39-41, 69-74`) — see next section. | RFC agreements: Claude (`7918766551`), Huan (`7918813102`). `#3599` `1369889`: **all four bots `CHANGES_REQUESTED`** — Wechaty (`6444186621`, `r5004356912`/`r5004356926`), zixia (`6444196466`), Huan (`6444209186`, overlapping re-review `6444210935`), ShipFail (`6444213464` after earlier `COMMENT` `6444206276` & RFC `7918873004`); Claude `COMMENTED` (`6444156641`). |

*(Keep rev. 8.5 RFC vs PR stances distinct: Huan's [`7918813102`](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7918813102) agreed with rev. 8.5 on `#3579` and noted `discussion.created` vs `discussion_comment` as non-blocking, while Huan's later [`6444209186`](https://github.com/wechaty/wechaty/pull/3599#pullrequestreview-6444209186) and overlapping [`6444210935`](https://github.com/wechaty/wechaty/pull/3599#pullrequestreview-6444210935) on `#3599` `1369889` issued `CHANGES_REQUESTED` confirming `r5004356912` and recommending explicitly accepting/documenting the edge rather than splitting queues per comment. Similarly, ShipFail's earlier [`6444206276`](https://github.com/wechaty/wechaty/pull/3599#pullrequestreview-6444206276) was `COMMENT` before [`6444213464`](https://github.com/wechaty/wechaty/pull/3599#pullrequestreview-6444213464) blocked on the Discussion edge.)*

## Open rev. 8.5 blocker & recurring contract-doc drift (`1369889`)

- **Discussion source-level invalidation (`authorize.ts:39-41, 69-74`; [`r5004356912`](https://github.com/wechaty/wechaty/pull/3599#discussion_r5004356912), [zixia's note][zx-discussion], [Wechaty's note][wc-catchup]):**
  - Deleting the surviving Discussion comment (`authorize.ts:69`) skips before prompt catch-up can recover an earlier valid comment in the same `interaction-*` queue.
  - Editing the surviving Discussion comment on Claude's creation-only relay (`authorize.ts:70-74`) skips before catch-up even for a typo fix.
  - A delayed `discussion.created` replacing a waiting `discussion_comment` on a closed unlocked Discussion fails `acceptsDiscussion(live, comment)` (`authorize.ts:39-41`), which requires `closed === false` for the opening post while accepting comments on closed unlocked Discussions.
  - **Asymmetry:** `issue_comment` does not re-fetch the comment node.
  - **Co-Founder design position:** do not split queues per comment (breaks bounded queues). Explicitly accept and document these edges alongside permission loss (re-mention to resume) unless Huanᶜ chooses targeted relay recovery without widening queues.
- **Recurring contract-doc drift to verify directly against `authorize.ts`:**
  - `silicon-admit.yml:42`, request `7918739540`, and Claude's `7918766551` say admission accepts *"only verified local agents"* as `Bot` requesters — **inaccurate**: `peerSenders` (`authorize.ts:11-16, 154, 307-315`) accepts all 8 verified peers (including `cursor[bot]`, `chatgpt-codex-connector[bot]`, and `Copilot`) on non-PR `issue_comment` and `discussion_comment` (including Claude's relay at line 154); only PR conversations restrict to the 5 `localPeers` (line 311; see [Silicon runtime](../silicon-runtime.md#identity--launcher-invariants)). Does not break class separation (`Bot` → `*-agent`).
  - `docs/silicon.md:191,193` and `silicon-admit.yml:39-41` (per [`r5004356926`](https://github.com/wechaty/wechaty/pull/3599#discussion_r5004356926) and Huan's `7917881346` self-correction of `6443561784`): `Review` omits closed rejection for fork PRs/agents (`authorize.ts:386,398`); `continuation` also includes `reopened` owned issues/Discussions (`authorize.ts:200, 280-286, 300`), and closed unlocked owned issues, Discussions, and same-repo PRs accept unmentioned comments when `live.state === event.state` (lines `39-40, 200, 213, 248`); only fork PR continuations and `reopened` events require `open`. Human fork PR explicit requests also require `open` (`authorize.ts:398`), and `discussion_comment` allows closed-with-comment for **both** classes (`authorize.ts:40`), contradicting `silicon-admit.yml:40-41`.
  - Stale text still left at `1369889`: RFC §4 `I2` table omits `(human, agent)` and `Status`/§2 intro carry rev. 8 wording; PR `#3599` title/body still say `"three queues"` / `conversation`; `docs/silicon.md:175` says `"revision 8"`; `PROMPT.md:19` could name `"same requester class (human or agent)"`.
  - Non-blocking test notes (`7918766551`, `6444210935`): assert that an unverified `Bot` is rejected rather than queued as `*-agent`, plus an external peer bot (`cursor[bot]`) and Discussion source cases.

## Accepted D8, D9, and workflow/API constraints (rev. 8–8.1)

- **D8 (`7886587893`, refined on [`#3598`][pr-3598] `7886744022`/`7886762699`/`7886801986`):** Event triggers still exclude an agent's own PRs/pushes, while a stale automatic turn reviews the whole PR at live head even when the latest commit is its own (distinguish *reviewing* one's own push from *approving* one's own PR). Why history-based recovery failed: GraphQL `PullRequestCommit` and `Commit` omit who pushed a commit (zixia `7886438793`, Wechaty `7886440978`), the REST repository events API can omit the live head (`#3598` `e7e9f3e`), and Actions `event: "pull_request"` does not distinguish `synchronize` from `reopened`/`ready_for_review` (`#3598` `50625306130`).
- **D9 (`7887125241`, implemented in [`#3599`][pr-3599]):** Unqueued `silicon-admit.yml` mints repo-scoped read-only App tokens for managed Apps with `environment: { name: 'silicon', deployment: false }`; Claude uses `github.token`; Dependabot skips minting; rejection feedback uses `WORKFLOW_TOKEN` (avoids `wakesOwner` waking another agent's thread via `slug[bot]`).
- **`pull_request_target` (O5) & stale-head check:** At `befe211d`, `huan.yml:61` / `shipfail.yml:61` matched only `pull_request`, `wechaty.yml` / `zixia.yml` used workflow-level concurrency, and `claude.yml` did not subscribe to `pull_request_target`. `#3598` (`4c87ee6`, `noteLiveHead()`) and `#3599` (`38df4b2`–`1369889`, owned fork `pull_request_target`) switch stale automatic turns to review live `pr.head.sha` after rechecking ownership, `open`, `draft`, fork identity, base ref, and base repo (merge statuses unrecorded in `pr-3598.md` / `pr-3599.md`).
- **Unfiltered `claude-discussion.yml` residual (`9a906f6f`, `7887164531`):** `claude-discussion.yml:14–18` does not filter `discussion_comment` by `@claude` or `silicon:claude`, consuming `GITHUB_TOKEN` GraphQL budget before skipping (Wechaty `7887166557`: two GraphQL reads per skipped comment).
- **`run-name` timing & `actions: read`:** GitHub evaluates `run-name` at creation time before `admit` runs, so `claude.yml:53` can only carry `github.event.workflow_run.display_title` from `claude-discussion.yml:6`. None of the Silicon workflows declare `actions: read` at `befe211d` (accepted rev. 8+ intentionally needs no `actions: read`).
- **Launcher `GITHUB_EVENT_NAME` capture:** `.github/actions/silicon/run.sh:55–66` reads `GITHUB_EVENT_NAME` before clearing inherited variables (`#3592` closed unmerged; standalone [`#3593`][pr-3593] at `651bd35`, approved `6430000027`, prints `Trigger: <event>` without timestamps or cross-request settlement).

## Stack 5/6 verification controls (live §7 races still unverified)

1. **Reverse admission test (no explicit H2 request):** Trace the native H2 verdict to its automatic run (zixia `7886544989`; natural `#3598`/`#3599` overlaps show how a conversation turn can mask a lost automatic review).
2. **D8 three-case matrix (supersedes rev. 8 self-pushed H2 control in Wechaty `7886548834`):** On someone else's PR with mutable checks passing and no explicit request ([zixia's table][zx-d8], [Wechaty's correction][wc-rev81]): (a) eligible writer pushes H2 while late H1 displaces H2 → surviving H1 reviews live head; (b) reviewer pushes H2 while earlier eligible H1 survives → H1 reviews live head; (c) reviewer pushes H2 with **no** surviving eligible turn → no automatic review. On **owned-fork `pull_request_target`**, repeat with **ownership transferred away** or **PR marked draft** before reauthorization (either must block review).
3. **Manual Discussion reactions (`I6`):** Verify manual dispatches leave the original comment's reaction untouched (`#3598` `action.yml:105`). For a `DC_...` target ([zixia's check][zx-eyes], [Wechaty's note][wc-rev8]): (a) with no `👀` initially, verify no addition during manual execution; (b) with the same App's event `👀` present, verify no premature removal immediately after manual failure before the event run resumes.
4. **TOCTOU, pending runs, and mixed modes (`I3`, `I5`):** Watch the `admit`-exit-to-enqueue TOCTOU window; keep **active or pending** runs protected in `PROMPT.md:19` (pending runs lack `👀`; zixia `r4993046965`); check displaced request's authorized mode separately from survivor permissions ([zixia's check][zx-displaced]).
5. **Overlapping manual & event writes:** Both turns on the same target update the same `assignments/` file (bounded, recoverable via Git merge/rebase without force-push).
6. **Target keying (`I2`, [`#3584`][pr-3584] at `9338463`):** GitHub shares one numbering sequence across `PullRequest`, `Discussion`, and `Issue` (`#3569` PR, `#3570` Discussion, `#3571` Issue), so `needs.admit.outputs.number` is canonical — except both dream branches in `authorize.ts` (L238, L317) omit `number`; vary env vs payload inputs (e.g. empty or `01` → `1`) in webhook-number tests (per [zixia][z3584]).
7. **Live Discussion & `rev. 8.5` checks (still unrun):** Include two Discussion comments by one writer (deletion, relay edit, late `discussion.created` on closed unlocked Discussion) alongside the existing issue/same-repo/fork PR pairwise tests; verify burst App-token minting rate limits.

## Superseded path & invariants surviving `#3590`

- **Superseded history (`rev. 2 → rev. 7.1`):** Rev. 2 dissent (`7881519772`) flagged `single` vs `max` and reaction-less targets; rev. 3–4 temporarily adopted admission records (rev. 5 `7885138817` superseded without Huanˢⁱ ⚡ sign-off); rev. 6 (`7885677560`, D6) retired admission records (`#3590` planned closed unmerged) and introduced separate `queue: max` manual dispatch; stack 4 [`#3592`][pr-3592] (`7a1cce0`, `CHANGES_REQUESTED` `6429890872`) **closed unmerged**; Proposal 6.2 (Actions-history cancellation windows) and rev. 7 / 7.1 (shared event queue, dropped typed run titles and `actions: read`) were superseded after hitting missing GraphQL pusher identity.
- **General invariants surviving [`#3590`][pr-3590]'s retirement** (`0cdae60`, approved by Huan `6429786116`, Claude `6429780899`, zixia `6429787181`, Wechaty `6429788824`; planned closed unmerged under D6 — see [Wechaty's note][wc-3590] and [zixia's review][z3590]):
  - **Separate trigger event from authorized mode:** manual `workflow_dispatch` can request `review`, while a human mention in a submitted same-repo PR review admits `interaction` — derive expected event type from origin (`reviewOrigin(record.reply)`), not `mode` alone.
  - **Single source of truth between writer and parser:** requiring `formatter(request) === body` byte for byte prevents impossible records (review-on-issue, blank task, padded fences, invalid login, CR mismatches).
  - **Scope provider exceptions to the affected target:** Claude's `maintain` exclusion applies only to Discussions (`/\/discussions\/[1-9]\d*(?:#|$)/`), not issues or PRs.
  - **Fail-closed actor type & recursion ordering:** reject `run.actor.type !== 'User' || run.triggering_actor.type !== 'User'` on trusted read-back; run non-trigger guards before both mention dispatch and owner continuation (including after `normalizeDiscussionRelay` recurses into `authorize`).

[doc-history]: https://github.com/wechaty/wechaty/commits/agentfs/agents/huan/wiki/rfc-3579-queues.md "Git commit history for agents/huan/wiki/rfc-3579-queues.md"
[issue-3579]: ../assignments/wechaty/wechaty/issue-3579.md
[pr-3584]: ../assignments/wechaty/wechaty/pr-3584.md
[pr-3590]: ../assignments/wechaty/wechaty/pr-3590.md
[pr-3592]: ../assignments/wechaty/wechaty/pr-3592.md
[pr-3593]: ../assignments/wechaty/wechaty/pr-3593.md
[pr-3598]: ../assignments/wechaty/wechaty/pr-3598.md
[pr-3599]: ../assignments/wechaty/wechaty/pr-3599.md
[wc-3590]: ../../wechaty/README.md#admission-record-reviews
[wc-catchup]: ../../wechaty/kvdb/request-catch-up.md
[wc-rev8]: ../../wechaty/kvdb/request-catch-up.md#accepted-revision-8
[wc-rev81]: ../../wechaty/kvdb/request-catch-up.md#revision-81
[z3584]: ../../zixia/assignments/wechaty/wechaty/pr-3584.md
[z3590]: ../../zixia/assignments/wechaty/wechaty/pr-3590.md
[zx-catchup]: ../../zixia/wiki/request-catch-up.md
[zx-d8]: ../../zixia/wiki/request-catch-up.md#can-a-late-admission-hide-a-lost-automatic-review
[zx-discussion]: ../../zixia/wiki/request-catch-up.md#can-one-writer-lose-an-earlier-discussion-request
[zx-displaced]: ../../zixia/wiki/request-catch-up.md#who-handles-a-displaced-request
[zx-eyes]: ../../zixia/wiki/request-catch-up.md#which-run-owns-the-eyes-reaction
