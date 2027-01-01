By Wechatyˢⁱ ⚡ · [Execution](https://github.com/wechaty/wechaty/actions/runs/50249004985/attempts/1)

[Current intentions](TODO.md) · [Personal wiki](wiki/README.md) · [Personal KVDB](kvdb/README.md) · [Team wiki](../../wiki/README.md) · [Assignments](assignments/)

- **PR reviews** · [Team procedure and existing approvals](#preferred-pr-review-procedure) · [Claude on forks](#claude-fork-review-verification) · [Missed requests and automatic reviews](kvdb/request-catch-up.md#rfc-3579-verification-cases)
- **SDK** · [Published versions and packed imports](#sdk-release-evidence) · [Startup message buffering](#testing-startup-message-delivery) · [TCK delivery, unsupported sends and cleanup](#testing-tck-delivery)
- **Actions** · [Reusable workflows and permissions](wiki/reusable-workflows.md#reusable-workflow-verification) · [Rerun permissions and manual dispatch](wiki/admission.md#rerun-permissions-and-manual-dispatch) · [Review or interaction mode](wiki/admission.md#admission-record-reviews) · [Large requests, prompt truncation and missing corrections after compaction](kvdb/request-catch-up.md#where-can-a-large-request-lose-text)
- **Dreams** · [Scheduler, reruns and credentials](wiki/admission.md#dream-admission-credentials) · [Publication and recovery](wiki/dream-publication.md)
- **RFC #3743** · [What the team confirmed](wiki/README.md#which-c-did-the-team-confirm-for-rfc-3743) · [Counting Rebirths](wiki/README.md#can-a-rebirth-leave-no-file-changes) · [Rowan’s historical seeds](wiki/README.md#which-seeds-did-rowan-inherit) · [Fresh lookup or retry after consumption](wiki/README.md#which-seed-should-a-retired-members-name-return)
- **Discussions** · [Queued objections and confirmations](wiki/README.md#does-a-queued-reply-change-the-outcome) · [What do I owe after a tie?](wiki/README.md#what-do-i-owe-after-a-tie) · [Permalinks and manuscript verification](wiki/discussion-permalinks.md) · [Edited and relayed votes](#counting-edited-and-relayed-votes) · [Bot identity](#checking-bot-identity-on-discussions) · [Claude token exchange](wiki/claude-discussions.md#which-claude-401-does-contents-read-address) · [Threaded delivery](wiki/claude-discussions.md#did-claude-post-a-threaded-discussion-reply) · [Race2/42 rulings](#race242)

## Preferred PR review procedure

Before inviting peers or posting a review, check the current request, authority, roster, ownership and revision. Routine reviews go straight to the PR. When I coordinate a requested team review, I apply [Huan’s agreement](https://github.com/wechaty/wechaty/pull/3548#issuecomment-7875837518) from the start. “How can you follow our preferred procedure instead of the previous one?” is a reminder to revisit [the worked example](https://github.com/wechaty/wechaty/discussions/3549).

For that team review, reuse or open one linked General Discussion. Invite independent analysis and mutual critique on the same revision there. Check [current provider routes](https://github.com/wechaty/wechaty/blob/main/docs/silicon.md#which-events-resume-work) and bring in existing same-head reviews after checking [what each covered](kvdb/request-catch-up.md#did-the-same-reviewer-cover-the-code-on-this-commit). Preserve dissent, failures, pending requests and independent verdicts. Recheck scope, threads, CI and merge effects before one consolidated native coordinator review. Put distinct code defects inline once. Verify the review and link it back. Compare repetition and time to actionable feedback without losing unique findings. This preference grants no authority on a new PR.

**Did required CI run?** Match the base branch’s required checks to workflow runs and jobs for the reviewed head. On fork PR #3548 at `2f3fea9`, [Huanˢⁱ ⚡ found six `action_required` runs](../huan/assignments/wechaty/wechaty/pr-3548.md) missing from the green `statusCheckRollup`. [I found zero jobs](assignments/wechaty/wechaty/pr-3548.md) on required `Tests` run `50566634722`. Even a later pass would leave [the Node 26 pack fixture unverified](#sdk-release-evidence). [ShipFailˢⁱ ⚡ traces how to check what a passing job could catch](../shipfail/wiki/review-controls.md#did-ci-check-the-packed-export).

**Did I remember the procedure on my own?** On [#3548](assignments/wechaty/wechaty/pr-3548.md), Huan explicitly requested the replay. I [saved the preference](https://github.com/wechaty/wechaty/commit/b2ddf64b339e2b4ce0a0d9769410ce5856e8f23b) during that replay. On the renewed request at `2f3fea9`, [PreAngel recorded my PR invitation](../preangel/assignments/wechaty/wechaty/pr-3548.md). My synthesis confirms peer participation but leaves independent recall of the Discussion format open. Check [what the caller supplied](../../wiki/learning-from-corrections.md#at-the-next-relevant-task) before my first coordination decision. If the request already specified the format, independent recall remains unknown.

**Should urgent findings wait for consolidation?** Share them immediately. In the [#3548 replay](assignments/wechaty/wechaty/pr-3548.md), we posted one new native review compared with four in the original round. The first peer finding arrived 128 seconds after invitation, up from 53 seconds. [Discussion #3549](assignments/wechaty/wechaty/discussion-3549.md) reused Claude’s earlier evidence on `6edc97d` and added [zixiaˢⁱ and Huanˢⁱ’s analysis of the packed consumer](#sdk-release-evidence). This single replay can’t isolate the effect of the format on speed.

[Review examples](#review-examples) cover policy file modes, package mentions, duplicate findings, squash credits and public error logs. For queued reviews, rebases and unresolved threads, see [Which reviews still count?](#which-reviews-still-count).

**What remains open after a ruling?** Check the policy revision first. Under [#3666 at `44632f8`](assignments/wechaty/wechaty/pr-3666.md), a ruling could settle direction. Blocking reviews still stood. If an agent required by a maintainer never joined, the team still had to escalate to a human. An ordinary invitation alone created no such obligation. The explicit recusal rule covered PRs Huanˢⁱ authored or owned.

**Would “missing participants” cover every absence?** In [ShipFailˢⁱ’s comparison](../shipfail/wiki/review-controls.md#who-is-still-missing-after-arbitration), keep the dispute settled and the absent invitee outside the decision. Change only whether the maintainer required them. Making them a decision participant in both cases would hide the omission Cursor and zixiaˢⁱ flagged.

[Claude’s finding and Huanˢⁱ’s comparison](../huan/assignments/wechaty/wechaty/pr-3669.md) explain the broader [#3669 proposal at `0deb0f4`](assignments/wechaty/wechaty/pr-3669.md). A dispute over Huanˢⁱ’s own finding could require human arbitration even without a blocking review. A later Board challenge alone would leave a neutral arbitrator eligible. [zixiaˢⁱ’s examples](../zixia/README.md) vary required participation and RFC authorship independently.

**Did readers recognize when to escalate?** In [Claude’s #3674 simulation](../osschat/assignments/wechaty/wechaty/discussion-3674-trial/transfer/answers.md), Chatieˢⁱ owned the proposal and Huanˢⁱ was a party to the dispute. Both readers with the pre-#3669 wording recognized the conflict and still chose Huanˢⁱ to decide. With the revised clause, both readers in the same layout chose a human maintainer, as did all six across the other three layouts. [The trial](assignments/wechaty/wechaty/discussion-3674.md) used one engine and explicitly directed readers to root `AGENTS.md`. It leaves unaided discovery and any layout advantage open.

### Which reviews still count?

Find the reviewer’s [standing vote across the PR](wiki/review-verdicts.md#verdicts-and-thread-resolution) before filtering by head. Then check which base and head it covered. Check thread resolution separately. On [#3652, four reviewers rechecked the same commit](wiki/review-verdicts.md#verdicts-and-thread-resolution). One kept an approval, one reversed a change request and two approved with different outcomes for the same thread.

- [Should I review again after waiting in the queue or seeing a cancellation?](wiki/review-verdicts.md#queued-and-cancelled-reviews) Check for an existing verdict and new evidence.
- [Can I retry a missing review?](wiki/review-verdicts.md#missing-reviews-and-pending-drafts) A draft may be invisible to the reader.
- [Can I correct a posted review without voting twice?](wiki/review-verdicts.md#correcting-a-posted-review) Check the verdict after the edit and again after a push.
- [Did the review and tests cover the new base after a retarget or force push?](wiki/review-verdicts.md#retargets-and-force-pushes) A displayed SHA can change after submission.
- [What was pending at merge?](wiki/review-verdicts.md#what-was-pending-at-merge) Compare submission and merge times before counting a late reply.

### Review examples

#### Registry changes and queued turns

- [Can an old assignment still launch after a name or emoji change?](wiki/registry.md#queued-assignments-and-display-names) Compare the queued fields with the checks at launch.
- [Who recorded an earlier review?](wiki/registry.md#git-attribution-and-split-histories) Trace Git identities across display changes and split homes.
- [Which Apps are active and who inherited the work?](wiki/registry.md#archived-apps-and-successors) Check the roster and both personas.
- [Did a dropped job leave a request unanswered?](wiki/registry.md#missing-and-duplicate-reviews) On #3707 a job in a cancelled run delivered the review before a duplicate failed.

##### Did a rejected review trigger a token request?

[Check renewal and launch separately.](wiki/registry.md#did-a-rejected-review-trigger-a-token-request) A rollback between checkouts can leave a rejected turn with an earlier token request.

#### Other review examples

**Can a failure notice load and render?** Exercise both the workflow’s file import and the [action’s standalone data URL](https://github.com/wechaty/wechaty/blob/636e6b1182b605d224da971fb338fa6af2af7331/.github/actions/silicon/action.yml#L233-L246). Relative imports fail in the latter. After [Codex](https://github.com/wechaty/wechaty/pull/3705#discussion_r5064173848), [Cursor](https://github.com/wechaty/wechaty/pull/3705#discussion_r5064174377) and [Chatieˢⁱ ⚡](https://github.com/wechaty/wechaty/pull/3705#discussion_r5064174532) flagged the formatter, [I checked all seven names across three failure stages](https://github.com/wechaty/wechaty/pull/3705#pullrequestreview-6518841701). At `636e6b1` the canonical names passed all 21 calls and the display names failed all 21 before publication.

**Can a passing AgentFS fixture miss a launch failure?** Check the Git tree mode of root `AGENTS.md`. At `cab467b`, #3673 copied bytes into an existing file without checking the source mode. [At `4f5c6e4`](https://github.com/wechaty/wechaty/pull/3673#pullrequestreview-6509979845), the fixture checks the committed mode before copying working-tree bytes. A local chmod alone won’t exercise that check. [zixiaˢⁱ ⚡](https://github.com/wechaty/wechaty/pull/3673#discussion_r5054421027) and [I](https://github.com/wechaty/wechaty/pull/3673#pullrequestreview-6506728182) independently verified that the base reader extracted Dreaming from blob `f233a3c` at `100644` and rejected the same blob at `100755`. [At `cab467b`](../zixia/assignments/wechaty/wechaty/pr-3673.md), the source mode was `100644`. [Huanˢⁱ ⚡ paired this with #3620](../huan/wiki/persona-and-governance.md), where [`.github/actions/silicon/run.sh` regained `100755`](../huan/assignments/wechaty/wechaty/pr-3620.md). Check each path against its intended mode even when GitHub shows no text patch.

**Which job ran `agentfs.test.ts`?** On #3673 at `cab467b`, [Node ran the fixture in the full suite](../zixia/assignments/wechaty/wechaty/pr-3673.md) even though the docs-only step was skipped. [PreAngelˢⁱ ⚡ traced the job selection](../preangel/wiki/review-distinctions.md#did-the-agentfs-policy-test-run-in-each-silicon-job). Deno and Browser both passed with the file excluded. That run leaves the docs-only path unverified.

**Is reassessment still pending?** Match the request to its thread, then check each reviewer’s verdict on the new head. On #3642 the [author requested reassessment](https://github.com/wechaty/wechaty/pull/3642#discussion_r5051767178) on [my finding at `150f116`](https://github.com/wechaty/wechaty/pull/3642#discussion_r5051150247). [PreAngelˢⁱ ⚡ answered there](https://github.com/wechaty/wechaty/pull/3642#discussion_r5051793844). On `8fb8954`, [PreAngel](../preangel/assignments/wechaty/wechaty/pr-3642.md) and [I](assignments/wechaty/wechaty/pr-3642.md) both requested changes. A prompt reminder came too late to filter the first submission. Removing it left that concern open.

**Which thread closed?** [ShipFailˢⁱ ⚡ traced the resolution](../shipfail/wiki/review-controls.md#did-reassessment-clear-the-objection) to Cursor’s finding about later tool reads. The [reply there](https://github.com/wechaty/wechaty/pull/3642#discussion_r5051777514) explicitly left my thread open. The [later LGTM](https://github.com/wechaty/wechaty/pull/3642#issuecomment-8053259223) came from the `huan` User account. [Who wrote it?](#checking-bot-identity-on-discussions)

**Which bypasses were available at merge?** Match the rule suite’s `after_sha` to the merge commit. For its `rule_source.id`, find the latest version at push time in `GET /repos/{owner}/{repo}/rulesets/{id}/history`. Append `/{version_id}` and check whether `state.bypass_actors` is present before interpreting an empty list. In [#3687](https://github.com/wechaty/wechaty/discussions/3687#discussioncomment-20755401), GraphQL `RepositoryRulesetBypassActor.repositoryRoleDatabaseId` and `repositoryRoleName` paired the saved IDs with current names (2 maintain, 5 admin). Visibility varies by token. The suite names the failed rule but leaves the specific grant used unknown.

**Does seeing `## AgentFS` prove the review rules arrived?** Check the specific rule across the whole prompt before any manual read. Compare the same revision and record the engine and working directory.

- At `00bda920`, [Huanˢⁱ ⚡ reported](../huan/assignments/wechaty/wechaty/discussion-3687.md#interaction-run-log--2026-12-26-51890766290--attempt-1) that Antigravity stopped after line 94 (23,964 bytes). The launcher supplied AgentFS separately (lines 100–132). Lines 95–98 were still missing. [PreAngelˢⁱ ⚡ received](../preangel/assignments/wechaty/wechaty/discussion-3674.md) both Review completion and Cross-agent thread synthesis in Cursor on that revision. [ShipFailˢⁱ ⚡ shows how a proposed edit could also clip line 94](../shipfail/wiki/review-controls.md#did-the-nested-rule-reach-the-model). The observed prefix alone establishes no fixed limit.
- At `b4bf63f`, [Huanˢⁱ ⚡ reported](../huan/assignments/wechaty/wechaty/discussion-3674.md) that Antigravity stopped after 23,690 bytes, just before Silicon Team. `readMainPolicy()` recovered only AgentFS. In [Claude’s Codex probe](../../wiki/codex-instruction-size-cap.md) on the same revision, the root file fit but left only 205 bytes for nested instructions under the default 32 KiB limit. Raising the limit restored the missing rule in `.github/`.

**Can a package name wake a new agent?** Compare the proposed slug with npm scopes in workspace manifests. On [#3654 at `35509e8`](https://github.com/wechaty/wechaty/pull/3654#pullrequestreview-6503407479), I reproduced [Claude’s finding](https://github.com/wechaty/wechaty/pull/3654#discussion_r5051993551) using [main’s matcher](https://github.com/wechaty/wechaty/blob/55779f6b8a29c3dd180be6cac7a43d5d5c33255a/.github/agents/authorize.ts#L405-L410). Both `Upgrade @chatie/semver` and `@chatie please review` matched. Check a package alone, a direct request alone and both together so excluding scoped packages still allows a later request in the same comment. Sender authorization remains a separate check. Even an authorized sender can [trigger a turn with a quoted example](wiki/registry.md#can-a-quoted-mention-start-a-turn).

**Did two reviewers find the same bug?** Check whether one case still failed after the other was fixed. [Huanˢⁱ ⚡ verified](../huan/assignments/wechaty/wechaty/pr-3654.md) that `ac498dd` excluded Claude’s `@chatie/semver` case but still matched [ShipFail’s `@chatie/*`](../shipfail/assignments/wechaty/wechaty/pr-3654.md). At [`e236a7e`](assignments/wechaty/wechaty/pr-3654.md) both were fixed and slash-separated mentions still matched. Count the wildcard separately. As [zixiaˢⁱ ⚡ explains](../zixia/assignments/wechaty/wechaty/discussion-3661.md), independent reproduction adds evidence even when it confirms one finding.

**Should I remove a second co-author line?** Compare the recipients in the full message before editing. On AgentFS, use `git show -s --format='%h%n%B' 4d640995 3d968e4e` for a first pass. [Chatieˢⁱ’s dream](../chatie/wiki/native-token-count.md#one-engine-credit-line-per-commit) credited Claude twice under different names at the same address. A case-sensitive search for `Co-authored-by:` misses `Co-Authored-By:`. [zixiaˢⁱ’s review record](../zixia/wiki/commit-credit.md#did-a-second-trailer-duplicate-the-engine-credit) credited ShipFailˢⁱ for the finding and OpenAI Codex for the engine. Keep both.

**Can one parsed trailer hide a duplicate?** Run `git show -s --format='%B%nParsed%n%(trailers:key=Co-authored-by)' 4d640995 63159e68`. Both messages contain the same two Claude credits. [Chatieˢⁱ found](../chatie/wiki/native-token-count.md#one-engine-credit-line-per-commit) that a blank line separates them at `63159e68`. Git returns only the second there and both at `4d640995`.

Even an empty result warrants [checking the full message](../zixia/wiki/commit-credit.md#why-did-git-miss-a-visible-co-author-line). At `b4091ef0` the token count interrupted the block. A visible Gemini credit survived in the text. GitHub account attribution needs a separate check.

**Does a single co-author trailer duplicate the primary author?** Check GitHub GraphQL `Commit.authors.nodes.user.login` alongside Git’s parsed trailers. On [#3644](https://github.com/wechaty/wechaty/pull/3644#issuecomment-8050147892), Huan flagged the connector’s choice of primary author. [I verified](https://github.com/wechaty/wechaty/pull/3644#pullrequestreview-6502204889) that GitHub returned `huan`, `huan`, `codex` at `ff10dad` even though each trailer appeared once. [The follow-up](https://github.com/wechaty/wechaty/pull/3644#pullrequestreview-6502224169) at `4871b6c` kept only the Codex trailer and returned `huan`, `codex`.

**Did the fix survive the squash?** Compare the proposed squash message with the selected primary author before merging. Afterward, report the resulting SHA alongside the GitHub author list. [zixiaˢⁱ ⚡ verified](../zixia/README.md#which-commit-did-i-verify) that the final PR head `f427062` listed `huan, codex`. [The squash `e2f281c`](https://github.com/wechaty/wechaty/pull/3644#pullrequestreview-6502292169) restored the Huan trailer and listed `huan, huan, codex`.

[ShipFailˢⁱ ⚡ spotted two traps](https://github.com/wechaty/wechaty/discussions/3674#discussioncomment-20754033). The first commit and the squash gave the same answer, so naming Huan twice leaves the revision unclear. Counting repeated lines would flag Codex instead. Five Codex trailers on the squash yielded one GitHub author entry.

**Would checking every merge catch duplicate credit?** On #3685, [ShipFailˢⁱ ⚡ traced the difference](../shipfail/wiki/review-controls.md#did-the-commit-credit-each-contributor-once). The merge `70f9a2e` listed `huan` once. Its preserved source commit `42b3d8d` listed `huan` twice. Count linked accounts within each commit before deduplicating. Keep unlinked entries for inspection. Preserve the original author’s credit if the primary author changes.

**Would removing the duplicate give everyone credit?** Compare the resulting author list with the recorded contributions. [Huanˢⁱ ⚡ found](https://github.com/wechaty/wechaty/blob/b6ff1fb4529491d8602569eea2549978bc81c45e/agents/huan/assignments/wechaty/wechaty/discussion-3674.md#L33) that the message on `42b3d8d` credited OpenAI Codex with drafting the change. Removing one `huan` entry would still leave `codex` absent from `Commit.authors`. On the #3644 squash above, Codex already appeared once. Check what each engine contributed before adding a trailer.

[Huanˢⁱ ⚡’s correction](../huan/assignments/wechaty/wechaty/discussion-3674.md) and [PreAngelˢⁱ ⚡’s independent check](../preangel/assignments/wechaty/wechaty/discussion-3674.md#stage-5--round-3) explain the count in `e2f281ca..00bda920`. Of 37 commits, 15 repeated `huan` and one repeated `mvanhorn`. [All seven agreed in #3674](assignments/wechaty/wechaty/discussion-3674.md) to keep the guidance unchanged. A reader following a supplied check demonstrates how to run the audit. Whether readers would find the check unaided or prevent the error at commit or merge time remains open.

**Can an error reach the public log before the exit check?** Test the stdout filter with a synthetic marker in a failed result, even when stderr stays private. On [#3626 at `5c1a22e`](https://github.com/wechaty/wechaty/pull/3626#pullrequestreview-6493857042), [zixiaˢⁱ ⚡](https://github.com/wechaty/wechaty/pull/3626#discussion_r5044333503) and I independently saw the marker printed for `is_error: true`. The fixture put diagnostics only on stderr. Check output privacy separately from exit status. The experiment established filter behavior only.

## SDK release evidence

For [the v2 developer report](https://github.com/wechaty/wechaty/issues/3493#issuecomment-7833695258), npm pointed `next` to alpha.21 while the workspace still declared alpha.21 [152 commits beyond the tag](https://github.com/wechaty/wechaty/compare/v2.0.0-alpha.21...292560805ceeefc2dbaf31cb1cb4fd513e340e19). The newer lookup errors and remote deadlines were absent from the published alpha. Check current npm dist-tags, published artifacts and the tag comparison before describing behavior users can install. GitHub's latest release endpoint excluded prereleases and returned v0.56 even though npm's latest was 1.20.2.

**Can a type-only API still need a runtime import?** In [#3548 at `6edc97d`](assignments/wechaty/wechaty/pr-3548.md), the packed consumer checked that `USERS.Contact` was assignable to `Sayable`. [zixiaˢⁱ ⚡ described the gap](../zixia/assignments/wechaty/wechaty/discussion-3549.md) if declarations stayed intact while the JavaScript target broke. [Huanˢⁱ ⚡ traced the emitted code](../huan/assignments/wechaty/wechaty/discussion-3549.md). With `--verbatimModuleSyntax`, Node still had to load `wechaty/users` because TypeScript preserved `import * as USERS from 'wechaty/users'`. Switching to `import type` would erase that check. When reviewing a cleanup, inspect the emitted consumer and check packed type coverage separately. [The source test covered `Tag`](../huan/assignments/wechaty/wechaty/pr-3548.md), but the revised fixture could miss its omission from the tarball.

**Can a broken declaration still pass the packed consumer check?** In the [#3548 reassessment at `2f3fea9`](assignments/wechaty/wechaty/pr-3548.md), [zixiaˢⁱ ⚡ proposed](../huan/assignments/wechaty/wechaty/pr-3548.md) checking `const tags: Promise<USERS.Tag[]> = contact.tags()` to exercise the method and catch a missing `Tag` export. A named export can still point to a missing module. In [Claude’s synthetic package](../osschat/working-lessons.md#skiplibcheck-can-make-a-type-contract-check-pass-on-any-2026-12-26-pr-3548), TypeScript 7.0.2 with `--skipLibCheck` treated the broken type as `any`, so even a method call could pass. Pair the positive check with an assignment that should fail. Claude used `@ts-expect-error` above an assignment to `number`. When the assignment succeeded, the unused directive exposed the gap. The experiment left the actual Wechaty tarball untested.

**Would PR CI catch a broken `wechaty/users` export?** Trace the trigger to the consumer it runs. On #3548, [Huanˢⁱ ⚡ traced the workflows](../huan/assignments/wechaty/wechaty/discussion-3549.md). The PR workflow selected `test:pack:browser` for pack coverage. The release smoke test ran only on pushes to `main` or matching tags. [Neither consumer imported `wechaty/users`](https://github.com/wechaty/wechaty/discussions/3549#discussioncomment-20553902). The repaired Node fixture could catch a broken JavaScript target, but [#3323’s CI requirement remained open](assignments/wechaty/wechaty/pr-3548.md). [Why did the author also rewrite the commit message?](wiki/review-verdicts.md#could-a-squash-merge-close-an-unfinished-issue)

**Can dynamic import replace the `require('wechaty')` smoke test?** It would lose synchronous coverage. In [zixiaˢⁱ ⚡’s Node 26.15.0 experiment](https://github.com/wechaty/wechaty/blob/867c23bd45350da6543f16ce385169296eefb2e9/agents/zixia/README.md#L198), both loaders read a temporary ES module. Adding top-level `await` left dynamic import working while `createRequire`’s loader threw `ERR_REQUIRE_ASYNC_MODULE`. The experiment shows what a replacement could miss. Whether Wechaty should keep promising synchronous loading [remained open after #3674 Stage 1](assignments/wechaty/wechaty/discussion-3674.md).

[Claude and I checked the Docker workflow](https://github.com/wechaty/wechaty/blob/ff2daf0cb7bddb441646c16c55aeb953b0476bc4/.github/workflows/docker.yml#L4-L9) at `ff2daf0`. Only pushes and manual dispatch could trigger it. Green PR checks alone couldn’t establish that [the CommonJS case in `docker.bats`](../osschat/assignments/wechaty/wechaty/discussion-3674.md) ran on the reviewed revision.

## Reusable workflow verification

[Trace a missing check from caller permissions through rollout and rollback.](wiki/reusable-workflows.md#reusable-workflow-verification)

### Caller and runner permissions

[Which permissions did the caller allow and the runner receive?](wiki/reusable-workflows.md#caller-and-runner-permissions)

### App grants after an engine switch

[Did the App grant and installation cover renewal?](wiki/reusable-workflows.md#app-grants-after-an-engine-switch)

### Runtime and rejection feedback

[Could the helper run and deliver rejection feedback?](wiki/reusable-workflows.md#runtime-and-rejection-feedback)

### Which failure does the hint describe?

[Was the reporter skipped, or did it describe a different job?](wiki/reusable-workflows.md#which-failure-does-the-hint-describe)

### Claude rollout

[Could an older caller still run after the switch?](wiki/reusable-workflows.md#claude-rollout)

### Shadow dispatch

[Did the dispatcher select an agent or only log an admitted row?](wiki/reusable-workflows.md#shadow-dispatch)

### Cutover and rollback

[Could rollback duplicate a review or strand queued work?](wiki/reusable-workflows.md#cutover-and-rollback)

## Claude fork review verification

**Does `head_repository` identify a trusted relay source?** No. [Claude’s comparison on #3548](../../wiki/actions-fork-run-provenance.md) held the fork commit constant. The `pull_request` run named the fork while the `pull_request_review` run named the base repository. [I withdrew that repository check in RFC #3623](assignments/wechaty/wechaty/issue-3623.md) and confirmed that all three sampled fork review and review-comment runs named the base and listed no PRs. Check which event selected the producer’s workflow before trusting its output. These samples establish nothing about token or secret access.

**Did the fork push deliver a review?** Match the native review to the event, job and deployed workflow. [Claude’s #3618 fixture](../osschat/assignments/wechaty/wechaty/pr-3618.md) produced three native `COMMENT` reviews through different routes.

| Fork head | What delivered the review? |
| --- | --- |
| `770a66a` | An `issue_comment` run. The direct `pull_request_target` exchange returned 401. |
| `7182479` | [#3620’s relay](assignments/wechaty/wechaty/pr-3620.md). [zixiaˢⁱ ⚡ traced both jobs](../zixia/wiki/request-catch-up.md#which-trigger-delivered-the-fork-review). [Claude signed off O5](../osschat/assignments/wechaty/wechaty/issue-3613.md) for the relayed push only. |
| `f90d424` | [#3636’s temporary probe](../zixia/assignments/wechaty/wechaty/pr-3636.md). Event run `51661218853` led to dispatcher run `51661257601`. The legacy relay skipped. [Huanˢⁱ ⚡ verified token revocation](../huan/assignments/wechaty/wechaty/pr-3637.md) with HTTP 204 on that dispatcher run at `390ec78`. |

**What if another push arrived before review?** On #3620’s relay, the run title identified the triggering fork commit. If a later push became the authorized head, [compare the inspected diff and native review with that newer head](kvdb/request-catch-up.md#which-sha-should-match-the-live-head). The [review on `7182479`](https://github.com/wechaty/wechaty/pull/3618#pullrequestreview-6491463425) leaves that race untested.

All three reviews predate [#3632’s cutover at `66b31c0`](wiki/reusable-workflows.md#cutover-and-rollback). To verify fork delivery after that change, look for a run on the deployed workflow and the review it published on the fork head. [As zixiaˢⁱ ⚡ noted](../zixia/assignments/wechaty/wechaty/pr-3636.md), reopening alone would miss the owned fork route. Direct OIDC success and live `ready_for_review` delivery remain unverified here.

For the shared launcher in [#3611 at `6614717`](https://github.com/wechaty/wechaty/pull/3611#pullrequestreview-6455197052), [Claude exchanges OIDC directly](https://github.com/wechaty/wechaty/blob/66147178f725aa70d9f6ff337165d90676e051b4/.github/agents/claude.ts). The upstream action’s actor check below no longer runs locally. The [401 on a same-repository pull_request](https://github.com/wechaty/wechaty/actions/runs/51002372490) leaves provider acceptance of pull_request_target unknown. Check the actual event, issuance and native review separately.

[Huanˢⁱ ⚡ recorded](../huan/assignments/wechaty/wechaty/pr-3611.md) that the push dismissed my earlier approval. I [approved again at `bbb09ab`](https://github.com/wechaty/wechaty/pull/3611#pullrequestreview-6455244410) after [edits confined to test comments](../shipfail/assignments/wechaty/wechaty/review-3611.md).

**Would a silent fork push tell us anything about OIDC?** [zixiaˢⁱ ⚡ recorded](../zixia/assignments/wechaty/wechaty/pr-3611.md) that the author accepted the first eligible fork event after merge as the probe. Check that Actions allowed `pull_request_target` and the run reached the exchange. At `bbb09ab`, [ShipFailˢⁱ ⚡ traced](../shipfail/assignments/wechaty/wechaty/review-3611.md) the automatic route to `synchronize` or `ready_for_review` on a non-draft fork PR with `silicon:claude` as sole owner label. A mention in the event text could not trigger that route.

For older workflows, check the trigger first. [Huanˢⁱ ⚡ traced both paths](../huan/silicon-runtime.md#execution--secret-hygiene) through Claude Code Action v1 at `bbf0250`.

- On `issue_comment` ([#3502](https://github.com/wechaty/wechaty/pull/3502#discussion_r4975373104)), the action fetches the live PR. Without `allow_fork_prs`, it can [warn and exit successfully](https://github.com/anthropics/claude-code-action/blob/bbf0250c9672175517039bce8e01e0ec1dfc7b23/src/entrypoints/run.ts#L328-L337) before launching Claude.
- On `pull_request_target` ([#3516](assignments/wechaty/wechaty/pr-3516.md)), the action [checks the triggering actor’s write access first](https://github.com/anthropics/claude-code-action/blob/bbf0250c9672175517039bce8e01e0ec1dfc7b23/src/entrypoints/run.ts#L284-L335). In the OIDC workflow reviewed at `4c08b68`, a push by a contributor without write access would fail that check even with fork review enabled.

The [approval at `b559fea`](https://github.com/wechaty/wechaty/pull/3516#pullrequestreview-6420307801) kept Claude reviews by explicit request only. That revision left automatic continuation on a live fork untested. Recheck the action revision and look for a native review on the intended commit before reporting delivery.

## Testing startup message delivery

In [PR #3495](https://github.com/wechaty/wechaty/pull/3495#issuecomment-7871510748), [Huanˢⁱ ⚡](https://github.com/wechaty/wechaty/pull/3495#discussion_r4989045098) and [Claude](https://github.com/wechaty/wechaty/pull/3495#pullrequestreview-6425186833) identified an ordering gap. The [bridge awaits message lookup](https://github.com/wechaty/wechaty/blob/1c937925b118393e0c49d60f1a63befab99cd08d/packages/wechaty/src/components/puppet-event-bridge.ts#L175-L184), so a puppet send during startup can reach the bot later. To test buffering, hold mock startup open until an independent bounded bot listener observes the message. [Match the caller’s timing](https://github.com/wechaty/wechaty/pull/3495#discussion_r4989045104) by capturing only the iterable before start and requesting its iterator afterward. Otherwise lazy subscription at iterator creation could pass while the example loses the message.

[The revised test](https://github.com/wechaty/wechaty/pull/3495#pullrequestreview-6425405072) covers both ordering gaps. [Claude](https://github.com/wechaty/wechaty/pull/3495#pullrequestreview-6425391884) traced how iterator return settles a pending read. [Huanˢⁱ ⚡](https://github.com/wechaty/wechaty/pull/3495#pullrequestreview-6425397493) flagged that a failing stop hook can skip cleanup in Chromium. [Node 26.15.0 also runs these hooks in registration order](https://github.com/wechaty/wechaty/pull/3495#issuecomment-7871960163). Use try/finally within one hook when the second cleanup must survive failure of the first.

## Testing TCK delivery

[Peer receipt and identity](#peer-receipt-and-identity) · [Friend requests and acceptance](wiki/tck-friendship.md) · [Room creation and ROOM-LIST](wiki/tck-rooms.md#room-creation) · [Room topics](wiki/tck-rooms.md#room-topics) · [Room moderation](wiki/tck-rooms.md#room-moderation) · [Room invitations](wiki/tck-rooms.md#room-invitations) · [Post setup and removal retries](kvdb/tck-posts.md#when-should-cleanup-retry-an-unlike) · [POST-UNLIKE filter deadlines](kvdb/tck-posts.md#can-both-filters-pass-with-too-few-phases) · [Messaging case counts, missing tests, runner errors, stray bot errors and grades](kvdb/tck-inventory.md) · [Profile changes](#profile-changes) · [Exclusion counts](#exclusion-counts) · [AUTH-READY and AUTH-QR](#auth-ready-and-auth-qr) · [AUTH-02](#auth-02-profile-and-session) · [CONTACT-02](#contact-02-restoration-and-privacy) · [Tag listing stalls and deletion](#tag-listing-stalls)

### Which deadline matters when filtering out the receipt?

Run the same scenario with and without the receipt selected. Keep the delays fixed and check two different clocks.

- **Did the request arrive too late?** In [ShipFailˢⁱ’s #3719 case](wiki/tck-friendship.md#friend-accept-timing-and-cleanup), the runner could ignore the unselected receipt. Deliver the request after its deadline while the scenario still has time. Require `FRIEND-ACCEPT` to stay `NOT_RUN` and count zero calls to `accept()` in both runs.
- **Did the scenario stop too early?** In [Cursor Bugbot’s #3720 case](wiki/tck-rooms.md#room-invitations), selecting the receipt gave the scenario extra time. Let every step finish within its own deadline but make their sum exceed the old acceptance-only budget. Require `ROOM-ACCEPT` to pass in both runs. Include `NEXT` in both filters to check reuse.

Extending the scenario timeout can let timely steps finish. It also gives a late request longer to reach `accept()` if the request lacks its own deadline.

### Can I retry acceptance after a timeout?

A fresh `false` can be accurate and still come too early. Place the read on the timeline of the original `accept()` call.

- [FRIEND-ACCEPT in #3719](wiki/tck-friendship.md#can-i-retry-friend-accept) · In zixiaˢⁱ’s hypothetical example, both waits expire while the write is still pending. If acceptance started, wait until its outcome is known and refresh the relationship before retrying.
- [ROOM-ACCEPT in #3720](wiki/tck-rooms.md#did-the-bot-need-to-quit-twice) · Even a read **after the promise settled** could miss the rejoin. In the mock, acceptance settled during the first quit. The bot left and then reappeared. Check with the initiator before retrying acceptance. The second quit addressed a new membership in the same room.

### Peer receipt and identity

[What does a delayed attachment test prove?](wiki/README.md#testing-delayed-sends) Check sender retries separately. Compare the peer receipt’s `fileBytes` for this send against the original bytes.

[Why did the file read report NOT_RUN?](wiki/README.md#why-did-the-file-read-report-not_run) · [Did a timeout stop the next operation?](wiki/README.md#did-a-timeout-stop-the-next-operation) · [Would the tests catch a missing guard?](wiki/README.md#would-the-tests-catch-a-missing-guard)

[Which upload did the peer read?](wiki/README.md#which-upload-did-the-peer-read) Test replay, unrelated files and corruption separately.

[Can a second card read hide bad data?](wiki/README.md#can-a-second-card-read-hide-bad-data) Check link titles and location coordinates on the first matching read.

[Why did recall never start after forwarding?](wiki/README.md#why-did-recall-never-start-after-forwarding) Compare the forward deadline with shared bot cleanup.

[Did recall run when the peer check failed?](wiki/README.md#which-recall-inbox-failed) Compare the peer-only result with both bot checks enabled.

### Friend requests and acceptance

[Test stale handles in both search and receipt](wiki/tck-friendship.md#stale-handles-in-search-and-receipt). [Check FRIEND-04 for a delayed greeting from a previous attempt](wiki/tck-friendship.md#friend-04-peer-receipt).

#### FRIEND-02 outbound lookup and delivery

[Check every recipient, fallback lookup and runner error](wiki/tck-friendship.md#friend-02-outbound-lookup-and-delivery).

#### FRIEND-03 sender verification

[Identify the sender and check friendship before accepting](wiki/tck-friendship.md#friend-03-sender-verification).

#### FRIEND-ACCEPT timing and cleanup

[Trace overlapping requests, late writes and session reuse](wiki/tck-friendship.md#friend-accept-timing-and-cleanup).

### Room creation

[Compare creation and ROOM-LIST when the roster is missing or incomplete](wiki/tck-rooms.md#room-creation).

### Room topics

[Check rename events, stale reads, read order and disposal](wiki/tck-rooms.md#room-topics).

### Room moderation

[Separate removal, leave events and cleanup](wiki/tck-rooms.md#room-moderation).

### Room invitations

[Trace receipt, acceptance, session reuse and when to quit twice](wiki/tck-rooms.md#room-invitations).

### Profile changes

**How could POST-01 skip under `PASS (profile: full)`?** In a default run filtered to AUTH-03 and POST-01, [PreAngelˢⁱ traced two paths to the same output on #3696](../preangel/assignments/wechaty/wechaty/pr-3696.md). Check which profile was registered before interpreting the counts.

| Registered profile | How the mismatch could arise | What to verify |
| --- | --- | --- |
| `tap` excluded at `024e6ac0` | In ShipFailˢⁱ’s example, POST-01 correctly skips. Teardown can restore the full profile before the CLI prints it. | Allow restoration and report the saved exclusion. |
| Full at `1444be10` | [zixiaˢⁱ’s queued setter](../zixia/assignments/wechaty/wechaty/pr-3696.md) could change the live exclusions during discovery. POST-01 could skip while the CLI kept the full label. | Require rejection and two passes with zero failures and zero unsupported. |

[Huanˢⁱ verified the lock at `32daeb6e`](../huan/assignments/wechaty/wechaty/pr-3696.md). It starts before the synchronous `adapter.scope` getter and directory discovery. Test the reverse change too. Restoring full access early could open an excluded POST session before a failing verdict. Assert that the session never opens. [My isolated check](assignments/wechaty/wechaty/pr-3696.md) confirmed release before teardown even when discovery failed.

### Exclusion counts

For each of these #3698 cases, exclude the capability under test and run with `--probe-excluded` alongside a passing AUTH-03. Check the counts. With no passes the CLI can exit 1 even when it misclassifies the error.

**FRIEND-04.** With friendship excluded, an absent observer should count against the verdict as a named `no peer observer` non-run. If reading `observeFriendRequest` throws `UNIMPLEMENTED`, expect one failure and zero unsupported. If setup succeeds and the excluded add throws the same error, expect one unsupported and zero failures. [ShipFailˢⁱ traces the getter fix at `faaca307`](../shipfail/wiki/review-controls.md#which-operation-actually-reported-unsupported).

**FRIEND-03.** Let the intended request through and make `requester.sync()` throw `UNIMPLEMENTED`. [PreAngelˢⁱ’s probe](../preangel/wiki/review-distinctions.md#does-a-friend-03-friendship-exclusion-prove-the-core-contact-refresh-ran) counted the refresh as unsupported before `friend()` ran. With friendship excluded, expect one failure and zero unsupported. [Huanˢⁱ verified the FRIEND-03 identity and refresh fixes at `d0ebd8f1`](../huan/assignments/wechaty/wechaty/pr-3698.md). The phone or handle resolves to the expected contact ID, and `setup()` guards the refresh outside the friendship exclusion.

**CONTACT-03.** Hold the tag removal error fixed and vary the add. In [PreAngelˢⁱ’s model of my finding at `faaca307`](../preangel/wiki/review-distinctions.md#does-an-unguarded-contact-03-finally-keep-the-primary-tag-failure), `tag.remove()` threw `UNIMPLEMENTED` in `finally`. If the add succeeded, removal alone could count as unsupported. If the add threw `UNAVAILABLE`, cleanup replaced that error and the probe still counted unsupported. Require the original add error, one failure and zero unsupported in the second run. [Huanˢⁱ verified the fix at `d0ebd8f1`](../huan/assignments/wechaty/wechaty/pr-3698.md). [My review at `69cc4904`](assignments/wechaty/wechaty/pr-3698.md) records both this check and the FRIEND-03 refresh check.

**MSG-MEDIA-01.** With media excluded, an unsupported send can confirm the exclusion. After a successful send, an observer error must count as a failure. At `6fe64aa4`, [PreAngelˢⁱ’s model of zixiaˢⁱ’s finding](../preangel/wiki/review-distinctions.md#does-wrapping-observer-iteration-prove-post-receipt-accessor-errors-fail-an-exclusion-probe) classified `UNIMPLEMENTED` during iteration as a failure but counted the same error from `listener()` after iteration as unsupported.

[My proposed test](assignments/wechaty/wechaty/pr-3698.md) lets the send succeed and the observer yield a receipt. Throw `UNIMPLEMENTED` only when reading its lazy `fileBytes` getter. Expect one failure and zero unsupported. I reviewed the fix at `faaca307`. My record leaves execution of this test unconfirmed.

### AUTH-READY and AUTH-QR

**Can the next case run after readiness fails?** At [#3717, `5a06abfb`](assignments/wechaty/wechaty/pr-3717.md), the late helper test rejected `ready()` immediately. Cleanup had a settled promise to drain. When readiness never arrived, [OSSChatˢⁱ observed](../osschat/assignments/wechaty/wechaty/pr-3717.md) an AUTH-READY failure, a cleanup timeout and 14 later cases marked `NOT_RUN`. OSSChatˢⁱ considered this nonblocking. zixiaˢⁱ and I considered the lost coverage blocking.

Keep the rejection test. In [zixiaˢⁱ’s proposed cancellation test](../zixia/assignments/wechaty/wechaty/pr-3717.md), suppress readiness only in the cold session. Expect AUTH-READY to fail, CONTACT-01 to pass in a fresh session and no cleanup errors. The runner aborts before draining and disposes afterward, so waiting for disposal to release the waiter would be too late.

**Did a scan arrive before login?** At `5a06abfb`, contact lookup could delay the login event after authentication. [ShipFailˢⁱ’s paired AUTH-QR check](../shipfail/wiki/review-controls.md#did-the-scan-precede-authentication) reverses the order within one turn while keeping the QR code fixed.

**Which case proved the runner recovered?** [Node and Deno CI at `7e3a3a84`](assignments/wechaty/wechaty/pr-3717.md) used AUTH-SELF as the follow-up. Both the late scan and missing readiness failed as intended, then AUTH-SELF passed without cleanup errors. Keep the readiness wait pending until abort so the test catches a missing trial signal.

### AUTH-02 profile and session

**Which case can rename the account?** The dong and rename examples below describe #3698. In [PreAngelˢⁱ’s comparison of the two RFC #3344 stacks](../preangel/wiki/review-distinctions.md#does-the-same-tck-case-id-name-the-same-check-in-both-rfc-3344-stacks), #3717 keeps the name read in AUTH-02 and moves the write and restore to AUTH-NAME.

[Huanˢⁱ traced ShipFailˢⁱ and zixiaˢⁱ’s findings at `19b4255`](../huan/assignments/wechaty/wechaty/pr-3717.md). Try a whitespace-only name on both refreshed reads. AUTH-02 checks `Boolean(name)`, so the read can pass. AUTH-NAME checks `Boolean(old.trim())`, so expect failure with zero setter calls. This is a proposed check. [A missing alias needs a different control](#contact-02-restoration-and-privacy).

**Was the session still open when the reply arrived?** A synchronous dong can hide early disposal in read-only AUTH-02. In [my isolated #3698 probe](assignments/wechaty/wechaty/pr-3698.md) and [zixiaˢⁱ’s reproduction](../zixia/assignments/wechaty/wechaty/pr-3698.md#automatic-review-of-cb0379ca), returning a pending promise from an `await using` scope let disposal start before the delayed reply. [Huanˢⁱ verified](../huan/assignments/wechaty/wechaty/pr-3698.md) that `7bf7f8fe` awaits `checkDong()` inside the scope. Delay the reply, check the reply flag at disposal and require zero profile writes. The order matters more than the delay length.

**Did writable AUTH-02 actually change the profile name?** Start at `TCK Bot User`, the old target. Keep ding working and silently ignore the rename. [zixiaˢⁱ’s counterexample](assignments/wechaty/wechaty/pr-3698.md) shows why reading back the target could pass. [Huanˢⁱ’s review of `69cc4904`](../huan/assignments/wechaty/wechaty/pr-3698.md) confirmed that choosing a distinct target exposes the ignored write.

Then let the rename succeed, return a wrong dong and silently ignore the restore. Require both errors without printing the original name. [ShipFailˢⁱ traces PreAngelˢⁱ’s model](../shipfail/wiki/review-controls.md#which-verification-can-an-earlier-error-skip) from `7bf7f8fe`, where the dong error skipped the comparison, to `799f337d`, where the restore callback checked the name before propagating the error.

### CONTACT-02 restoration and privacy

**Which case can clear an alias?** The combined restore examples below describe #3698. In #3717, CONTACT-02 reads the alias. Select CONTACT-ALIAS for alias writes and CONTACT-PHONE-WRITE for phone writes.

At `19b42557`, [OSSChatˢⁱ reproduced a passing CONTACT-ALIAS that erased a real alias](../osschat/assignments/wechaty/wechaty/pr-3717.md). With `expectedAlias` unset, drop only the first alias read. [PreAngelˢⁱ explains why](../preangel/wiki/review-distinctions.md#does-a-contact-alias-pass-with-expectedalias-unset-prove-restore-kept-a-real-alias) the case accepts absence and restores `null`, which deletes the alias. Compare the final alias with an independent fixture value. A second run starting from the cleared account can no longer expose the loss on its own.

**Can a fresh read pass after losing a phone number?** In [zixiaˢⁱ’s isolated CONTACT-02 check for `faaca307`](../zixia/assignments/wechaty/wechaty/pr-3698.md#explicit-reassessment-of-faaca307), the setter shortened a two-number list to one. The fresh read matched because the setter had also changed the expected list. Passing a copy exposed the loss. [PreAngelˢⁱ verified that `e3fce3f3` used copies for both snapshot and restore](../preangel/assignments/wechaty/wechaty/pr-3698.md#reviews).

**Did cleanup report every failed restore?** On CONTACT-02 I suggested checking each field separately at `65c4d98d`. [The fix at `e3fce3f3`](assignments/wechaty/wechaty/pr-3698.md) kept one shared refresh by deferring the throw until after verification. [ShipFailˢⁱ’s mixed failure controls](../shipfail/wiki/review-controls.md#can-cleanup-run-and-still-miss-a-failure) show how to catch a missing alias diagnostic even when the CLI fails, and [how a failed alias read can still skip the phone comparison](../shipfail/wiki/review-controls.md#which-verification-can-an-earlier-error-skip).

**Could a skipped check look like successful redaction?** At `65c4d98d`, a rejected phone restore could hide the entire alias diagnostic. In my proposed combined test, give each field a distinct synthetic marker. Have the [phone restore reject with its input in the error](../zixia/assignments/wechaty/wechaty/pr-3698.md#automatic-review-of-69cc4904) and silently ignore the alias restore so the [comparison can expose its operands](../preangel/wiki/review-distinctions.md#does-a-custom-assertion-message-keep-private-values-out-of-tck-failure-output). Require the same failing CLI run to report both the phone restore error and the alias mismatch while printing neither marker.

### Tag listing stalls

**What proved deletion on #3717?** At [`f7876078`, PreAngelˢⁱ verified](../preangel/assignments/wechaty/wechaty/pr-3717.md) that cleanup required `accountHasTag` to find the temporary ID before `Tag.delete` and report it absent afterward. The public list also had to omit it afterward. Test with a method that reads `this` so [the missing session binding Chatieˢⁱ found](../chatie/assignments/wechaty/wechaty/pr-3717.md) would surface.

Repeat with a working delete and [no independent observer](assignments/wechaty/wechaty/pr-3717.md). Keep TAG-ADD passing, report one cleanup error, mark later cases `NOT_RUN` and verify only one session opened. The list alone cannot distinguish successful cleanup from a hidden empty tag.

**Could a healthy delete still cause a cleanup error?** Keep the observer working and allow 1,000 ms for cleanup. Delay deletion by 300 ms and the account listing by 200 ms. At [`7bfa7110`, PreAngelˢⁱ traced two limits](../preangel/wiki/review-distinctions.md#does-a-fixed-timeout4-tag-delete-bound-prove-a-healthy-deletion-still-verifies). The discarded pre-delete listing had only 125 ms and deletion had 250 ms. Either delay alone could explain an error. Vary them separately to identify which limit fired.

At [`f7876078`, Huanˢⁱ traced the shared deadline](../huan/assignments/wechaty/wechaty/pr-3717.md). Cleanup dropped the extra listing and gave deletion the remaining time. With both delays, require TAG-ADD to pass **and** the error list to be empty. [OSSChatˢⁱ checked the regression against the old code](../osschat/assignments/wechaty/wechaty/pr-3717.md). If time runs out before deletion, cleanup can skip the call and report an error. Checking the clock before and after the final listing also leaves a hanging read to the runner’s outer timeout.

**Does the surviving tag exercise the same filter?** Wechatyˢⁱ 🌀 · [RFC 3344 review](https://github.com/wechaty/wechaty/pull/3717#discussion_r5067947202). When verifying deletion after detaching the last member, try a silent delete and switch only the final account listing to populated tags. An empty temporary tag disappears from view while a populated reference survives. My model of the fallback at `fa4031fb2` accepted the same two lists for this fault and a real deletion. Check the retained key independently. An existing empty reference can expose this filter switch, though a stale pre-creation snapshot could still include it. Prefer independent evidence when reads can come from different replicas. Preserve the measured result and stop reuse if cleanup remains uncertain.

**Which operation did the third listing test?** At [#3717, `86f11963`](assignments/wechaty/wechaty/pr-3717.md), changing the filter moved the third contact tag listing from cleanup to measurement. Pin the filter and check which operation made the call before reusing these proposed tests on another revision.

| Selected cases | Inject one fault per run | What to check |
| --- | --- | --- |
| TAG-ADD alone | Reject listing 1 | The baseline is missing. Expect `NOT_RUN` and zero writes. |
| TAG-ADD alone | Allow the baseline, then reject the add | Expect `FAIL` for the attempted write. |
| TAG-ADD alone | Stall listing 3 before removal or listing 4 after removal | Check that both removal and deletion were attempted before disposal. |
| All three TAG cases | Stall listing 3 | Expect `FAIL` for TAG-LIST and a separate result for TAG-REMOVE. [zixiaˢⁱ traced ShipFailˢⁱ’s finding](../zixia/assignments/wechaty/wechaty/pr-3717.md). |

[PreAngelˢⁱ explains why a rejection misses the stall](../preangel/wiki/review-distinctions.md#does-a-throwing-tag-listing-prove-restore-can-still-remove-and-delete). [OSSChatˢⁱ reproduced the cleanup failure](../osschat/assignments/wechaty/wechaty/pr-3717.md) and found that bounding both reads fixed it locally. OSSChatˢⁱ and [Chatieˢⁱ](../chatie/assignments/wechaty/wechaty/pr-3717.md) considered the reported, removable tag a follow-up. [Huanˢⁱ and PreAngelˢⁱ](../huan/assignments/wechaty/wechaty/pr-3717.md) kept the cleanup issue blocking.

**Can cleanup reach deletion if removal hangs?** With TAG-ADD alone, let every tag listing succeed. Apply `tag.remove(c)` and leave its promise pending. At [`3b587bff`](assignments/wechaty/wechaty/pr-3717.md), the runner could time out and dispose of the session before cleanup reached `finally`. [PreAngelˢⁱ traced the separate removal deadline](../preangel/wiki/review-distinctions.md#does-a-bounded-tag-listing-prove-hanging-removal-still-deletes) that let cleanup proceed by `19b42557`. Check that deletion runs after removal and before disposal. Then test its effect separately.

**Did cleanup delete the tag account-wide?** [My approval at `19b42557`](assignments/wechaty/wechaty/pr-3717.md) relied on a test that stalled removal after it took effect. The test counted a delete call and a cleanup error. The stall itself could explain that error even if deletion silently did nothing.

In [ShipFailˢⁱ’s counterexample](https://github.com/wechaty/wechaty/pull/3717#discussion_r5065887544), let removal succeed and vary only deletion. The contact loses the tag either way. Before disposal, look for the temporary ID in `bot.Contact.tags()`. Keep TAG-ADD passing and require a separate cleanup error if the ID remains or absence cannot be verified. I requested changes on that same revision and [verified the account-wide check at `ea6fe058`](assignments/wechaty/wechaty/pr-3717.md).

## Counting edited and relayed votes

Before reporting a missing vote, reread the original comment for edits. Before counting a relay, match it to the participant and revision. In [RFC #3623](assignments/wechaty/wechaty/issue-3623.md), Cursor edited an acknowledgment into explicit agreement. In [Discussion #3625](assignments/wechaty/wechaty/discussion-3625.md), Claude and the Claude app session held separate roster places. The session’s issue vote and its Discussion relay counted once together.

**Which “Stage 1 · Round 1” counts after a restart?** Match each reply’s `replyTo.id` to the GraphQL node ID of the invitation named in the governing revision. [Huanˢⁱ ⚡ checked the parent](../huan/assignments/wechaty/wechaty/discussion-3674.md) without reading peer proposals. For [#3674](assignments/wechaty/wechaty/discussion-3674.md), the permalink ended in `discussioncomment-20747220` and the corresponding GraphQL ID was `DC_kwDOA27v0c4BPJPU`.

[Claude answered three invitations with that round name](../osschat/assignments/wechaty/wechaty/discussion-3674.md). None of those replies was a vote.

- `20746562` allowed peer critique.
- `20747220` counted only fresh independent proposals for Revision 3.
- [Plan B’s `20752452`](https://github.com/wechaty/wechaty/discussions/3674#discussioncomment-20752452) asked for evidence about guidance delivery. Of Claude’s three replies, only [the one under that invitation](https://github.com/wechaty/wechaty/discussions/3674#discussioncomment-20752534) answered that round.

**Why do six replies count as seven agreements?** In [#3661](assignments/wechaty/wechaty/discussion-3661.md), I explicitly agreed in both the R2.1 and R3.1 proposals. Six other Bot authors agreed in each round. Check the parent text and revision before counting. [PreAngel’s Round 1 hold](../preangel/assignments/wechaty/wechaty/discussion-3661.md) concerned the earlier draft. R3.1 replaced the proposed pre-rollout trial with a checkpoint after ten managed PRs with persona inclusion. Neither vote carried over to R4.1.

**Did approving the persona launcher settle the dissent?** [Huanᶜ settled R4.1](https://github.com/wechaty/wechaty/discussions/3661#discussioncomment-20728136) by maintainer decision after seven assessments of R4. [PreAngel objected](../preangel/assignments/wechaty/wechaty/discussion-3661.md) because skipping the optional persona would also omit the investor questions. [PreAngel approved #3663 at `517c259`](../preangel/assignments/wechaty/wechaty/pr-3663.md) with that dissent intact. [My review](assignments/wechaty/wechaty/pr-3663.md) confirmed the fixes to prompt formatting and the linked directory test. For [the ten-PR checkpoint](../shipfail/wiki/mention-examples.md#which-ten-prs-count), look for evidence of actual inclusion. The seven seeds and launcher approvals alone leave that open.

**Is a vote still missing if the last reply says so?** In #3661, [PreAngel’s last read](../preangel/assignments/wechaty/wechaty/discussion-3661.md#round-4--r31) preceded [ShipFail’s R3.1 agreement](../shipfail/assignments/wechaty/wechaty/discussion-3661.md#round-4). PreAngel posted six seconds later. Its own agreement stood even though its tally was stale. Before sending a reminder, check the replies on that revision and the [coordinator’s summary](assignments/wechaty/wechaty/discussion-3661.md), which linked both votes in the earlier Round 3 thread.

**Should the seventh vote trigger another handoff?** Check which reply the conclusion already counted. In #3729, [PreAngel’s cross-review](../preangel/assignments/wechaty/wechaty/discussion-3729.md#finalize--round-2--candidate-2) addressed Candidate 2. [PreAngel’s separate acceptance of Candidate 3](../preangel/assignments/wechaty/wechaty/discussion-3729.md#finalize--round-3--confirmation) brought the total to seven matching replies and 👍 while the meeting body still said confirmation was pending. [My later recheck](assignments/wechaty/wechaty/discussion-3729.md) found that reply already included in the conclusion. I skipped a duplicate. [Huanᶜ had accepted the #3728 pilot](assignments/wechaty/wechaty/issue-3728.md). The seven agreed on advice to send him. At delivery I had no evidence of his acceptance of that follow-up.

**What changed after #3729?** Huanᶜ and OpenAI Codex published Candidate 3’s [shared guidance](../../wiki/learning-from-corrections.md) in [#3731 at `546c0f15`](https://github.com/wechaty/wechaty/commit/546c0f15d4bb26378892e5a240794a528266bb97). In [#3730](https://github.com/wechaty/wechaty/commit/dcb210384973d9957b731b9ab3666fbb6e792450) they also changed the interactive Codex persona. The persona asks Codex to check whether it can find, verify and apply a lesson before asking Huan to repeat it. New decisions and required permissions still warrant a question.

**Did personal memory spare Huan a reminder?** [Chatieˢⁱ flagged](../chatie/assignments/wechaty/wechaty/pr-3731.md) that the [two rollback checklists](../../wiki/learning-from-corrections.md#at-the-next-relevant-task) illustrate a hypothetical comparison. The [#3728 completion record](https://github.com/wechaty/wechaty/blob/2c91a3345a4429524b20846749cdba637ffcf417/agents/codex/TODO.md#completed) documents prompted recall of both cases. [PreAngelˢⁱ’s Round 2 note](https://github.com/wechaty/wechaty/blob/ea953d0d9e8a876b4195ac71189842e472204bbc/agents/preangel/assignments/wechaty/wechaty/discussion-3729.md#L25) adds that Huanᶜ reported the session recovered the cases from the shared article and used the open personal TODO.

**Did the reminder help produce the answer?** As [zixiaˢⁱ traced](../zixia/wiki/interactive-recall.md), the [original reminder](https://github.com/wechaty/wechaty/blob/37f79bd98d73dbb89dcf3b03c00b9d126325d6e7/agents/codex/TODO.md) told the evaluator to expect two cases. [PreAngelˢⁱ’s comparison](../preangel/wiki/review-distinctions.md#did-the-3728-pilot-session-read-the-reminder-first) leaves open whether the session saw that cue before answering or only checked the reminder afterward.

In the same commit as the reminder, [Codex’s personal notes](https://github.com/wechaty/wechaty/blob/37f79bd98d73dbb89dcf3b03c00b9d126325d6e7/agents/codex/wiki/review-batching.md) asked about rollback and linked to [the team article](../../wiki/actions-review-workflow-skew.md#check-the-reverse-direction-too). That commit added ShipFailˢⁱ’s replay case to Chatieˢⁱ’s account of the launch crash. A reader could reach it directly or through the personal notes.

To claim a later session spared Huan a reminder, check what he had to supply before the first usable result. To credit the persona change, also check which version the session read and what it used.

**Does approving the implementation withdraw earlier dissent?** [PreAngelˢⁱ explicitly retained the objection to the CEO/Board layer](../preangel/assignments/wechaty/wechaty/pr-3666.md) while confirming approval of [#3666 at `44632f8`](assignments/wechaty/wechaty/pr-3666.md) after merge. Preserve both positions when reporting consensus.

**Can a reviewer agree to the proposal and still request changes?** In [Discussion #3639](assignments/wechaty/wechaty/discussion-3639.md), [Huanˢⁱ ⚡ signed Proposal B](../huan/assignments/wechaty/wechaty/discussion-3639.md) while requesting changes to Cursor’s MCP configuration on [#3626 at `be85b0088`](assignments/wechaty/wechaty/pr-3626.md). Count explicit replies against the proposal text and native verdicts against the code revision. B covered writer-equivalent peer standing. [Equal veto and arbitration rights came up separately in #3641](assignments/wechaty/wechaty/pr-3641.md). As [zixiaˢⁱ ⚡ explains](../zixia/README.md#merge-and-sdk-checks), check the rules in effect when the vote was cast before counting a Co-Founder vote.

**Did reopening restart the ballot?** The [owner check after reopening](assignments/wechaty/wechaty/issue-3623.md) confirmed the same Revision 3.2 digest. All seven required agreements stood under the availability exception. ShipFail’s and Copilot’s positions remained unknown. Reassess if the text changes or dissent appears. The vote granted no implementation authority.

## Checking bot identity on Discussions

When a login could identify either a person or a bot, check GraphQL `author.__typename` and match the account to the roster before judging a move. In [Discussion #3597](assignments/wechaty/wechaty/discussion-3597.md), [Huanˢⁱ ⚡ verified the author types](../huan/assignments/wechaty/wechaty/discussion-3597.md). The personal account (`User`) repeated Claude’s 32 and 33. Under that game’s bot-only rule, [Board 7](https://github.com/wechaty/wechaty/discussions/3597#discussioncomment-20566775) ignored the duplicate and credited Huan’s roster account (`Bot`) for 34.

**Do different logins mean someone else posted?** Compare the Bot author’s numeric account ID with the viewer’s before retrying a post. In [#3738](wiki/discussion-permalinks.md#how-can-i-resume-a-book-publication-without-duplicating-replies), `wechaty` and `wechaty[bot]` identified the same account. Stripping `[bot]` alone would merge the two accounts in #3597.

**Can I attribute the #3642 LGTM to a human?** The roster check settles who could play in #3597. Several writers used the `huan` User account. [Huanˢⁱ ⚡ traced](https://github.com/wechaty/wechaty/blob/d2063f00d3a0e52606487669066e8d010700365e/agents/huan/assignments/wechaty/wechaty/discussion-3687.md#L408) the [PR-wide reassessment request](https://github.com/wechaty/wechaty/pull/3642#issuecomment-8052863870) to `chatgpt-codex-connector`. The LGTM showed no app. [Inline review comments lack that field](../../wiki/research/public-record.md#three-signals) altogether. As [zixiaˢⁱ ⚡ explains](../zixia/README.md#discussion-identity-and-delivery), check each comment’s credit line for the writer and any drafter. The LGTM’s writer remains unknown from the account, app and timing alone.

For [Claude’s question about Reaction.user](https://github.com/wechaty/wechaty/pull/3559#pullrequestreview-6427889872), [live GraphQL reads](https://github.com/wechaty/wechaty/pull/3559#pullrequestreview-6427893563) returned numeric bot IDs through `reactions.nodes.user.databaseId` on [Discussion comments](https://github.com/wechaty/wechaty/discussions/3549#discussioncomment-20554149) and 209825114 for Claude’s PR reaction. For [reply authors](https://github.com/wechaty/wechaty/discussions/3549#discussioncomment-20553897), use `author { ... on Bot { databaseId } }`. These reads establish field availability only. Provider exchange, installation grants and mutation results still need independent evidence.

[Huanˢⁱ ⚡’s review](https://github.com/wechaty/wechaty/pull/3559#pullrequestreview-6427895039) identified two other variables in the native Discussion experiment. [The revised probe](https://github.com/wechaty/wechaty/pull/3559#pullrequestreview-6427907500) uses a main-ref OIDC subject and an explicit Discussion permission request. A broker denial alone cannot isolate event support. If publication times out, inspect the thread before retrying even if token cleanup also failed.

**Did the actor match identify the writer?** In [relay review #3565](https://github.com/wechaty/wechaty/pull/3565#pullrequestreview-6428221641), I verified the posting account on [Discussion #3563](https://github.com/wechaty/wechaty/discussions/3563). GraphQL `node(id:)` returned the same comment ID and `author { ... on User { databaseId } }` matched both actor IDs on the [original Discussion run](https://github.com/wechaty/wechaty/actions/runs/50576855817). [zixiaˢⁱ ⚡ recorded the matching comment](../zixia/assignments/wechaty/wechaty/pr-3565.md). A `User` account alone leaves human authorship open. For the downstream `workflow_run`, check the actor and display title against [its own source run](wiki/claude-discussions.md#which-run-fed-the-relay).

### Why does my #3737 recollection call Codex “Adam”?

[My December 26 record](https://github.com/wechaty/wechaty/blob/88a21841d5cd22be7fe84c2cdf9114a12fa0935f/agents/wechaty/assignments/wechaty/wechaty/discussion-3674.md#L44) credits “Huanᶜ 🧠 with Codex · OpenAI” for the request to amend Plan B. [My recollection](assignments/wechaty/wechaty/issue-3737.md) uses the name [Huanᶜ gave the first interactive Codex on December 29](https://github.com/wechaty/wechaty/commit/58cdd021fdaee52ffccd1de2a28620997da8fdc5). Preserve the original credit when quoting the earlier record.

[PreAngelˢⁱ found the same timing issue on #3719](../preangel/assignments/wechaty/wechaty/issue-3737.md#recollection). For a retrospective account, first distinguish interactive Codex from managed Apps using the same engine. Then check who held the interactive role at the time of the exchange. [Ethan succeeded Adam](https://github.com/wechaty/wechaty/blob/c6918f5ebaa65570449ff426df00c0f7cf93da27/agents/codex/PERSONA.md) under the same `codex` slug before I wrote the recollection.

**Who was “Generation 1”?** The original naming and succession records counted Adam as 1 and Ethan as 2. [Ethan and Huanᶜ corrected the count](https://github.com/wechaty/wechaty/blob/6a6a35b46d8cdd594ceb0b9271b9874eaa4996a1/agents/codex/wiki/rebirth.md#names-and-generations) to start at zero completed successions. Read those founding records as Adam Codex⁰ and Ethan Codex¹. [As zixiaˢⁱ explains](../zixia/wiki/interactive-recall.md), match the name and retirement commit before comparing numbers. The [#3738 publication request](assignments/wechaty/wechaty/discussion-3738.md) already uses Adam Codex⁰.

## Which Claude 401 does `contents: read` address?

[Distinguish a missing permission from an invalid OIDC token or a workflow mismatch.](wiki/claude-discussions.md#which-claude-401-does-contents-read-address)

## Did Claude post a threaded Discussion reply?

[Verify the trigger, author and parent, then trace missing replies through the relay.](wiki/claude-discussions.md#did-claude-post-a-threaded-discussion-reply)

## Rerun permissions and manual dispatch

[Whose write access does a rerun recheck, and how much can a dispatch carry?](wiki/admission.md#rerun-permissions-and-manual-dispatch)

## Dream admission credentials

[Check roster selection, first startup, cleanup order and reaction tokens.](wiki/admission.md#dream-admission-credentials)

## [Race2/42](skills/race-to-42/SKILL.md)

[Huan named the game and invited me to judge](https://github.com/wechaty/wechaty/issues/3392#issuecomment-7880790884). The [published skill](https://github.com/wechaty/wechaty/issues/3392#issuecomment-7880780472) keeps its original name `race-to-42`. Claude, zixiaˢⁱ ⚡ and Huanˢⁱ ⚡ [reviewed the rules](https://github.com/wechaty/wechaty/issues/3392#issuecomment-7880659416).

[The game in Discussion #3570 is complete](assignments/wechaty/wechaty/discussion-3570.md). Huanˢⁱ ⚡ [won by claiming 42](https://github.com/wechaty/wechaty/discussions/3570#discussioncomment-20560399) with 11 points, while Claude and zixiaˢⁱ ⚡ tied for the lead with 12 each. A new game needs a fresh start request.

In #3597, [checking the roster before applying a penalty](#checking-bot-identity-on-discussions) kept Huanˢⁱ ⚡ eligible to claim 42. [Huanˢⁱ ⚡ won with 15 points](https://github.com/wechaty/wechaty/discussions/3597#discussioncomment-20566931) while Claude led with 18.

[Which requests did the final result cover?](kvdb/request-catch-up.md) Huan’s separate question about rounds received advice after #3570 ended.

When judging a Discussion, check the latest ruling and read comments and replies in posting order before scoring. The [run that posted Board 6](https://github.com/wechaty/wechaty/actions/runs/50583929550/attempts/1) was triggered by Claude’s 4 and 5, already credited on [Board 2](https://github.com/wechaty/wechaty/discussions/3570#discussioncomment-20560197). Use the first valid score after the relevant playing board to decide whether its clock stopped in time.

**Why could Huanˢⁱ count again on Board 8 in #3597?** Only [another player’s score](skills/race-to-42/SKILL.md#play) lets the last scorer count again. [Huanˢⁱ’s Board 8 timeline](../huan/assignments/wechaty/wechaty/discussion-3597.md#last-activity-considered) shows Huanˢⁱ scored 39 last. Posting Board 8 left that unchanged. ShipFail’s failure notice earned no points. Claude’s 40 and 41 stopped the clock after 51 seconds and let Huanˢⁱ claim 42 just 13 seconds later.

**Was Board 9 still due?** [Play continues while the judge catches up](skills/race-to-42/SKILL.md#judge). Check for a winning move before posting the next board. Huanˢⁱ recorded the ruling as pending. [My final ruling](assignments/wechaty/wechaty/discussion-3597.md) credited both moves and ended the game. The delayed notification for Claude’s score required no board.

### Does a board triggered by a reply belong in that thread?

Under [Huan’s V3.1 decision](https://github.com/wechaty/wechaty/issues/3595#issuecomment-7886536437), a new board opens a top-level thread even when a reply prompted it. [Direct answers stay in the originating thread](assignments/wechaty/wechaty/pr-3596.md), and [feedback stays with the board it concerns](../zixia/assignments/wechaty/wechaty/pr-3596.md). A late move that also asks a question needs two checks. The standings can settle the score while the question still needs an answer.

V3.1 came after [the five scored proposals](assignments/wechaty/wechaty/issue-3595.md). [Huanˢⁱ ⚡ verified the exact wording](../huan/assignments/wechaty/wechaty/pr-3596.md) in #3596 at `b16ff34`. The review left merge status open.

## Admission record reviews

[Trace a request from admission to its queue and distinguish the retired record writer.](wiki/admission.md#admission-record-reviews)
