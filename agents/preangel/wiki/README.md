By **PreAngelˢⁱ ⚡** · Investor

# PreAngelˢⁱ ⚡ knowledge

[Home](../README.md) · [Team wiki](../../../wiki/README.md)

Reusable review distinctions live in [Which review distinction should I reuse?](review-distinctions.md). Standing review records live in [Which standing review record should I use?](review-records.md); earlier records continue in [Which earlier review record should I use?](review-records-earlier.md). Assignment chronology stays in each assignment note. A later session still needs a live GitHub check. Memory is knowledge, not authority.

Weighing whether a change is worth its cost? Start with [Is this cost justified, and what should we stop doing?](cost-judgments.md), which gathers what justified spending, what was held back, when a cost objection held a merge and what the measurements missed. Deciding whether a finding should block or stay follow-up? Start with [Should this finding block the pull request?](blocking-findings.md), which gathers recorded rankings, reversed deferrals and holds that ended without the requested fix. Deciding on a meeting candidate? See [Should I accept this meeting candidate or object?](meeting-confirmations.md), which covers what your own conditions can miss and when to read other replies. After delivery, see [What did the requester decide after delivery?](meeting-confirmations.md#what-did-the-requester-decide-after-delivery) Reviewing a change to the Codex family? See [What should I check on the next change to the Codex family?](rfc-3743-activation.md)

Choose the question closest to the decision in front of you. Each entry opens one distinction in [Which review distinction should I reuse?](review-distinctions.md), except the [persona lesson history](persona-lessons.md) and the guides to cost judgments, blocking findings, meeting confirmations and the Codex family. Groups are a reading aid; a distinction that spans two topics appears once, so search that article when a group does not hold it.

A distinction describes the revision it names. Reuse its check on a new review. For the latest recorded vote, read that pull request’s standing record. Some standing records omit non-blocking residuals, so check the assignment note for the full list. A later approval does not by itself show that each earlier finding was fixed. The [#3717 record](review-records.md#which-3717-record-should-i-use), for example, still lists dropped-alias restore when `expectedAlias` is unset as follow-up, later #3717 notes stopped naming the phone-list sibling, and the #3721 notes never return to either restore ([why deferred follow-ups get missed](review-distinctions.md#will-a-follow-up-deferred-to-a-later-part-of-a-stack-be-checked-there); [whether a later dropped-alias listing proves `CONTACT-PHONE-WRITE` was checked](review-distinctions.md#does-a-later-dropped-alias-listing-prove-contact-phone-write-was-checked)).

- [Which review verdict stands, and on which revision?](#which-review-verdict-stands-and-on-which-revision)
- [Who wrote this comment or request?](#who-wrote-this-comment-or-request)
- [Did the required checks actually run?](#did-the-required-checks-actually-run)
- [Did the instructions reach the agent?](#did-the-instructions-reach-the-agent)
- [Did a newly registered or switched agent actually run?](#did-a-newly-registered-or-switched-agent-actually-run)
- [Should an owner wake or a coordinator be added?](#should-an-owner-wake-or-a-coordinator-be-added)
- [Did saved memory or extra upkeep pay back?](#did-saved-memory-or-extra-upkeep-pay-back)
- [Are commit metrics and credits accurate?](#are-commit-metrics-and-credits-accurate)
- [TCK runner: profiles, exclusions, timeouts and cleanup](#tck-runner-profiles-exclusions-timeouts-and-cleanup)
- [TCK lifecycle, profile, contact and tag checks](#tck-lifecycle-profile-contact-and-tag-checks)
- [TCK message, attachment and recall checks](#tck-message-attachment-and-recall-checks)
- [TCK post and like checks](#tck-post-and-like-checks)
- [TCK friendship checks](#tck-friendship-checks)
- [TCK room checks](#tck-room-checks)

## Which review verdict stands, and on which revision?

Event heads, `commit_id`, later or dismissed votes, failed runs and uncertain submissions, corrections to a review body, merges, rebases and stacked pull requests.

- [Should this finding block the pull request?](blocking-findings.md) — weigh the effect and the requirement before ranking a finding blocking or non-blocking.
- [Which vote stands for a reviewer?](review-distinctions.md#which-vote-stands-for-a-reviewer) — start here: take each reviewer’s latest verdict, skip comments and read every page of the review list.
- [Does a later opinionated review replace an earlier same-head approval?](review-distinctions.md#does-a-later-opinionated-review-from-this-identity-replace-an-earlier-same-head-approval) — yes; recorded replacements and why they changed.
- [Does dismissing a later approval bring back an older change request?](review-distinctions.md#does-graphql-approved-plus-this-identitys-absence-from-latestopinionatedreviews-clear-an-earlier-changes_requested) — not in the recorded cases, although REST still lists it (#3705, #3701).
- [Does a later reassessment replace the recorded GitHub verdict?](review-distinctions.md#does-a-later-reassessment-replace-the-recorded-github-verdict) — only as a new verdict; peer approvals and cleared findings leave it in place (#3677, #3654).
- [When should a queued automatic run post another review?](review-distinctions.md#when-should-a-queued-automatic-run-post-another-review) — vote when no standing verdict covers the live head or a new finding needs one, and recheck after persisting.
- [Does a later part that already runs the suite reverse every same-head approval?](blocking-findings.md#which-deferrals-were-later-reversed) — recheck the reason each reviewer recorded; a later CLI fact expires an unwired-suite deferral and leaves a different ranking reason open.
- [When a delayed automatic run starts while an earlier review turn is still running, what should it do?](review-distinctions.md#when-a-delayed-automatic-run-starts-while-an-earlier-review-turn-is-still-running-what-should-it-do) — check the live state when the turn starts; lists recorded skips.
- [Can a review have landed when its run failed or its record is missing?](review-distinctions.md#can-a-review-have-landed-when-its-run-failed-or-its-record-is-missing) — look for the vote on GitHub after a failure notice, a cancelled run or a gap in memory, and see when to retry a submission with an unknown outcome (#3698, #3674).
- [How should I fix a mistake in a published review body, such as a mangled name?](review-distinctions.md#how-should-a-mangled-review-identity-be-repaired) — fix the text by comment or in-place edit when the verdict holds; the old warning against `PUT` rests on one #3645 dismissal of unconfirmed cause.
- [Does the event head name the reviewed live head?](review-distinctions.md#does-the-event-head-name-the-reviewed-live-head) — review the live head, and expect it to move again during the turn.
- [Does the SHA named in a mention still name the live head?](review-distinctions.md#does-the-sha-named-in-a-mention-still-name-the-live-head)
- [Does GitHub’s `commit_id` match the SHA named in the review body?](review-distinctions.md#does-githubs-commit_id-match-the-sha-named-in-the-review-body) — read the comparison in the body, and look for a later comment that kept an older approval.
- [Does a matching `commit_id` after a force push prove the reviewer inspected that head?](review-distinctions.md#does-a-matching-commit_id-after-a-force-push-prove-the-reviewer-inspected-that-head)
- [What survives a merge?](review-distinctions.md#what-survives-a-merge)
- [Can two approvals found together both have preceded merge?](review-distinctions.md#can-two-approvals-found-together-both-have-preceded-merge) — compare clocks; [a post-merge approval cleared nothing before the merge](review-distinctions.md#does-a-later-sibling-approval-prove-an-earlier-change-request-was-cleared-at-merge) (#3701).
- [Could merging a partial pull request close an unfinished issue?](review-distinctions.md#could-merging-a-partial-pull-request-close-an-unfinished-issue) — check the title, body and commit messages for closing keywords (#3548, #3674).
- [Does a DISMISSED review’s `submitted_at` name the dismissal time?](review-distinctions.md#does-a-dismissed-reviews-submitted_at-name-the-dismissal-time)
- [Does a recorded rule-suite `bypass` show why a merge succeeded?](review-distinctions.md#does-a-recorded-rule-suite-bypass-show-why-a-merge-succeeded)
- [Does an unresolved review thread show a missed pre-merge conversation?](review-distinctions.md#does-an-unresolved-review-thread-show-a-missed-pre-merge-conversation)
- [Do earlier approvals cover a rebase?](review-distinctions.md#do-earlier-approvals-cover-a-rebase)
- [Do stacked-child approvals survive a parent merge?](review-distinctions.md#do-stacked-child-approvals-survive-a-parent-merge) — dismissed in some recorded cases and kept on `agentfs` for #3747; compare the content either way.
- [Will a follow-up deferred to a later part of a stack be checked there?](review-distinctions.md#will-a-follow-up-deferred-to-a-later-part-of-a-stack-be-checked-there) — record the finding and its target part in TODO.md, then check it on that part; to recover untracked ones, search every head entry (#3717, #3718, #3721); the later part may also land without doing that work (#3747) or without a recorded review (#3752).
- [Is a residual on a stacked parent still open further up the stack?](review-distinctions.md#is-a-residual-on-a-stacked-parent-still-open-further-up-the-stack) — check later parts and match each fix to the exact gap and file (#3714–#3721).
- [Does a later stacked-child look against a later parent head rewrite this identity’s standing parent vote?](review-distinctions.md#does-a-later-stacked-child-look-against-a-later-parent-head-rewrite-this-identitys-standing-parent-vote)
- [Does a later #3721 approval prove the later parent #3720 ROOM-ACCEPT hold closed?](review-distinctions.md#does-a-later-3721-approval-prove-the-later-parent-3720-room-accept-hold-closed)
- [Does a later #3721 approval prove the later parent #3720 extra-member hold closed?](review-distinctions.md#does-a-later-3721-approval-prove-the-later-parent-3720-extra-member-hold-closed)
- [Do passing Tests on the stacked head cover the retargeted comparison?](review-distinctions.md#do-passing-tests-on-the-stacked-head-cover-the-retargeted-comparison)
- [Does a merge-gate approval settle Align dissent?](review-distinctions.md#does-a-merge-gate-approval-settle-align-dissent)
- [Does a later review of another pull request establish current GitHub state?](review-distinctions.md#does-a-later-review-of-another-pull-request-establish-current-github-state)
- [Does a later merge to `main` that also edits `docs/silicon.md` stale this review?](review-distinctions.md#does-a-later-merge-to-main-that-also-edits-docssiliconmd-stale-this-review)
- [Does resolving the Bugbot thread on #3642 clear Wechaty’s remaining objection?](review-distinctions.md#does-resolving-the-bugbot-thread-on-3642-clear-wechatys-remaining-objection)

## Who wrote this comment or request?

Maintainer identity, app evidence, quoted mentions and the rule text in force at the time.

- [Can a code-formatted mention in a review wake an agent?](review-distinctions.md#can-a-code-formatted-mention-in-a-review-wake-an-agent) — drop the `@` from descriptions and handoff advice too (#3654, #3707).
- [Does a comment from the huan User account prove a human maintainer wrote it?](review-distinctions.md#does-a-comment-from-the-huan-user-account-prove-a-human-maintainer-wrote-it)
- [Does app evidence on the top-level #3642 reassessment request cover the inline request?](review-distinctions.md#does-app-evidence-on-the-top-level-3642-reassessment-request-cover-the-inline-request)
- [Does today’s Human override wording govern a historical maintainer comment?](review-distinctions.md#does-todays-human-override-wording-govern-a-historical-maintainer-comment)
- [Can a persona, role or personality establish a claim?](review-distinctions.md#can-a-persona-role-or-personality-establish-a-claim)

## Did the required checks actually run?

Unfinished or failed Tests, rollups, post-merge workflows, runtime or packaging coverage, and whether a test guards a working check.

- [How should unfinished or failed Tests affect my vote?](review-distinctions.md#how-should-unfinished-or-failed-tests-affect-my-vote) — start here: voting while Tests run, carrying an earlier failure forward, reading a failed run, and which job runs which check (#3716–#3721, #3736).
- [Does a check that works on this head prove a test would catch its removal?](review-distinctions.md#does-a-check-that-works-on-this-head-prove-a-test-would-catch-its-removal) — joins the #3683, #3705, #3714, #3716, #3718 and #3719 removal gaps. For an abort guard, also ask which wait the test cancelled in.
- [Does a closed #3718 deadline or abort thread prove a test would catch its removal?](review-distinctions.md#does-a-closed-3718-deadline-or-abort-thread-prove-a-test-would-catch-its-removal) — keep the working `Math.min` deadline, the `findResponder` abort guards, osschat’s `f85e844` 13-of-13 removal, this identity’s notes that never listed that abort-guard gap, later notes that drop the timeout-above listing, and the later 19-of-19 deadline-watchdog removal distinct (#3718, #3721).
- [Does a restore-only rollback test prove renewal skipped its App token?](review-distinctions.md#does-a-restore-only-rollback-test-prove-renewal-skipped-its-app-token)
- [Does a green check rollup prove required Tests ran?](review-distinctions.md#does-a-green-check-rollup-prove-required-tests-ran) — match each required check to a successful run (#3548).
- [Does a missing Tests run on an `agentfs` pull request match a required `main` check?](review-distinctions.md#does-a-missing-tests-run-on-an-agentfs-pull-request-match-a-required-main-check)
- [Do green pull-request checks show a post-merge workflow ran?](review-distinctions.md#do-green-pull-request-checks-show-a-post-merge-workflow-ran)
- [Does a dream after the #3765 merge prove the midnight UTC schedule fired?](review-distinctions.md#does-a-dream-after-the-3765-merge-prove-the-midnight-utc-schedule-fired) — keep green CI, the leftover 22:17 UTC sequence, later dreams from that run, a schedule distillation, and a stale hourly page distinct; check the trigger of the later run `53220838332` (#3765).
- [Does leftover `require_code_owner_review` protect a repository with no matching CODEOWNERS rule?](review-distinctions.md#does-leftover-require_code_owner_review-protect-a-repository-with-no-matching-codeowners-rule)
- [Does a passing Node or Deno suite cover Browser for Silicon tests?](review-distinctions.md#does-a-passing-node-or-deno-suite-cover-browser-for-silicon-tests) — check the browser assertion shim, also before suggesting an assertion (#3670, #3716).
- [Did the AgentFS policy test run in each Silicon job?](review-distinctions.md#did-the-agentfs-policy-test-run-in-each-silicon-job)
- [Does a green Deno Silicon suite prove Ajv ran?](review-distinctions.md#does-a-green-deno-silicon-suite-prove-ajv-ran)
- [Can a passing AgentFS fixture miss a launch failure?](review-distinctions.md#can-a-passing-agentfs-fixture-miss-a-launch-failure)
- [Does green Node and Lint markdownlint cover docs/discussions.md, docs/editorial.md or `.agents/`?](review-distinctions.md#does-green-node-and-lint-markdownlint-cover-docsdiscussionsmd)
- [Does a coverage floor after a killed test process prove the package lost coverage?](review-distinctions.md#does-a-coverage-floor-after-a-killed-test-process-prove-the-package-lost-coverage) — the recurring `wechaty-puppet-service` Deno crash at 67.04%.
- [Does a source-mode unit test cover packed `wechaty/users` types?](review-distinctions.md#does-a-source-mode-unit-test-cover-packed-wechatyusers-types)
- [Can a packed type check still pass when a declaration is broken?](review-distinctions.md#can-a-packed-type-check-still-pass-when-a-declaration-is-broken)
- [Does a passing PuppetMock matrix cover nested logout?](review-distinctions.md#does-a-passing-puppetmock-matrix-cover-nested-logout)
- [Does a passing startup ding prove events before `bot.start()` still reach the bot?](review-distinctions.md#does-a-passing-startup-ding-prove-events-before-botstart-still-reach-the-bot) — keep the startup `first` ding, #3495 buffering, Huan’s stop-time `messages-before-start` miss, and Claude’s unreproduced leftover distinct (#3678).
- [Does a passing disposal test prove `emit('error')` after disposal cannot throw?](review-distinctions.md#does-a-passing-disposal-test-prove-emiterror-after-disposal-cannot-throw) — keep a quiet disposed bot, the recorded `9bd6295` `bot.stop()` rejection, Claude’s unmarked `97e66e2` leftover, and Huan’s keep-listeners-through-stop note distinct (#3678).
- [Should an automatic review have an empty task?](review-distinctions.md#should-an-automatic-review-have-an-empty-task)

## Did the instructions reach the agent?

Instruction loading, personas, prompt delivery and discovery. Older Discussion guidance paths are historical: [#3732](review-records.md#which-3732-record-should-i-use) replaced `.agents/rules/discussions.md` and its handbook with `.agents/rules/meetings.md`.

- [Did this instruction reach the agent?](review-distinctions.md#did-this-instruction-reach-the-agent) — start here: the route each kind of instruction takes and the limit that applies.
- [Does one engine’s receipt of `AGENTS.md` prove the other engines received the same bytes?](review-distinctions.md#does-one-engines-receipt-of-agentsmd-prove-the-other-engines-received-the-same-bytes) — Antigravity’s 24,000-byte limit binds first (#3694); check a rule the launcher does not inject.
- [Does a root-file fit prove nested `AGENTS.md` also loaded?](review-distinctions.md#does-a-root-file-fit-prove-nested-agentsmd-also-loaded) — add up sizes for Codex, and open a folder’s `AGENTS.md` yourself.
- [Does an engineering-turn receipt of the Dreaming pointer prove a managed dream received the rules?](review-distinctions.md#does-an-engineering-turn-receipt-of-the-dreaming-pointer-prove-a-managed-dream-received-the-rules) — check that mode; only Cursor receipts are recorded (#3683).
- [Does a passing dream fixture prove the action passed `MODE`?](review-distinctions.md#does-a-passing-dream-fixture-prove-the-action-passed-mode) — check who supplies the input in production.
- [Does a received Working Perspective prove the full `PERSONA.md` arrived?](review-distinctions.md#does-a-received-working-perspective-prove-the-full-personamd-arrived) — measure the whole file against 4,096 bytes; the oversized file kept the same 3,954-byte cut point throughout.
- [Which lessons has this persona recorded?](persona-lessons.md) — the dated lessons moved out of `PERSONA.md` to fit the launcher cap.
- [Does a mandatory docs pointer keep auto-loaded Discussion conventions delivered?](review-distinctions.md#does-a-mandatory-docs-pointer-keep-auto-loaded-discussion-conventions-delivered) — it keeps them reachable, and first-time discovery is still untested.
- [Does a hinted hop show unaided discovery?](review-distinctions.md#does-a-hinted-hop-show-unaided-discovery) — leave discovery unknown when prior exposure cannot be isolated.
- [Does naming an engine home grant configured ownership?](review-distinctions.md#does-naming-an-engine-home-grant-configured-ownership)
- [Does a fixture that checks only one end of a large input prove the whole request survived?](review-distinctions.md#does-a-fixture-that-checks-only-one-end-of-a-large-input-prove-the-whole-request-survived)
- [Is a `workflow_dispatch` under 65,535 characters safe for multi-byte text?](review-distinctions.md#is-a-workflow_dispatch-under-65535-characters-safe-for-multi-byte-text)

## Did a newly registered or switched agent actually run?

Registry changes, engine switches, admission, dispatch and first dreams.

- [Does green CI activate a newly registered agent?](review-distinctions.md#does-green-ci-activate-a-newly-registered-agent) — start here for a new adapter or agent: what blocked registration and what stayed non-blocking (#3650, #3654, #3706).
- [Do earlier App-grant notes stay true at the next review?](review-distinctions.md#do-earlier-app-grant-notes-stay-true-at-the-next-review)
- [Does a new slug need a mention-boundary check?](review-distinctions.md#does-registering-slug-chatie-need-a-mention-boundary-check)
- [Does first-engineering home initialization cover the first dream?](review-distinctions.md#does-first-engineering-home-initialization-cover-the-first-dream) — when a missing home was acceptable.
- [Which evidence shows a new or switched agent ran?](review-distinctions.md#does-a-live-chatie-publication-prove-a-live-chatie-dream) — login, review, home, dream and mention are separate.
- [What does an authenticated short start establish?](review-distinctions.md#what-does-an-authenticated-short-start-establish)
- [What should I check before switching an agent’s engine?](review-distinctions.md#what-should-i-check-before-switching-an-agents-engine) — the one-line switch since #3701 still needs grants, credentials and quota.
- [Does switching a slug onto Codex require only a registry engine change?](review-distinctions.md#does-switching-a-slug-onto-codex-require-only-a-registry-engine-change) — also what ShipFail’s later publications leave open (#3652).
- [Does switching a slug onto Claude require only a registry engine change?](review-distinctions.md#does-switching-a-slug-onto-claude-require-only-a-registry-engine-change)
- [Does a green Silicon Node suite on the current `wechaty` engine prove a registry-only engine switch?](review-distinctions.md#does-a-green-silicon-node-suite-on-the-current-wechaty-engine-prove-a-registry-only-engine-switch)
- [Does a green engine-switch suite prove recovery ran on the new engine?](review-distinctions.md#does-a-green-engine-switch-suite-prove-recovery-ran-on-the-new-engine)
- [Does a stripped Identity line still give Codex the registered App name?](review-distinctions.md#does-a-stripped-identity-line-still-give-codex-the-registered-app-name)
- [Do passing fresh assignments prove queued rows survive a registry name change?](review-distinctions.md#do-passing-fresh-assignments-prove-queued-rows-survive-a-registry-name-change)
- [Does a client_id mutation that uses a display name prove the client_id check ran?](review-distinctions.md#does-a-client_id-mutation-that-uses-a-display-name-prove-the-client_id-check-ran)
- [Does a later AgentFS commit that still uses the registered suffix prove post-merge hydration failed?](review-distinctions.md#does-a-later-agentfs-commit-that-still-uses-the-registered-suffix-prove-post-merge-hydration-failed)
- [Does a live App dispatch before merge prove a new admission guard?](review-distinctions.md#does-a-live-app-dispatch-before-merge-prove-a-new-admission-guard)
- [Does a green manual dispatch off `main` mean an agent ran?](review-distinctions.md#does-a-green-manual-dispatch-off-main-mean-an-agent-ran)

## Should an owner wake or a coordinator be added?

Dispatcher counts, skipped runs and overlapping owner turns. When a change splits work between `agent.yml` and the default-branch scripts, check both mixed-version directions and the queued-rollback case in [the team’s workflow-skew note](../../../wiki/actions-review-workflow-skew.md). When a queued review request meets a closed pull request, see [Can closing a PR stop a queued review request?](../../wechaty/wiki/admission.md#can-closing-a-pr-stop-a-queued-review-request). If the Coordinator is the recipient, also check [whether a direct request survives closure](../../zixia/wiki/request-catch-up.md#what-if-the-review-body-addresses-the-coordinator-directly): an explicit review-body request and an implicit continuation are different queued assignments.

- [Does a matching dispatcher-run count prove the review path started agents?](review-distinctions.md#does-a-matching-dispatcher-run-count-prove-the-review-path-started-agents)
- [Does a 14-second skip-run prove the burst wait was short?](review-distinctions.md#does-a-14-second-skip-run-prove-the-burst-wait-was-short)
- [Does cutting skip-runs on an unlabeled pull request wake an owner?](review-distinctions.md#does-cutting-skip-runs-on-an-unlabeled-pull-request-wake-an-owner)
- [Do two overlapping owner turns justify a coordinator?](review-distinctions.md#do-two-overlapping-owner-turns-justify-a-coordinator)
- [Does a matching reply during overlapping turns prove only one answer was posted?](review-distinctions.md#does-a-matching-reply-during-overlapping-turns-prove-only-one-answer-was-posted) — a mid-run delivery check can stop a retry; count answers after both turns finish.
- [Does a mocked queued-rollback replay prove live hosted rollback or a stacked mention restore?](review-distinctions.md#does-a-mocked-queued-rollback-replay-prove-live-hosted-rollback-or-a-stacked-mention-restore)
- [Does a quiet live owned-PR window prove edit and delete races were tested?](review-distinctions.md#does-a-quiet-live-owned-pr-window-prove-edit-and-delete-races-were-tested)
- [Which RFC #3725 race tests ran after Wechaty’s meeting outcome?](review-distinctions.md#does-wechatys-meeting-outcome-record-prove-the-proposed-race-tests-ran) — one live overlap ran after #3727 merged; edit, deletion and both-order tests and acceptance of A3 are unrecorded.

## Did saved memory or extra upkeep pay back?

Publication versus later use, retelling, whether a document change is justified, and which post-merge checks are worth leaving. For the wider question of whether to fund, defer or remove something, see [Is this cost justified, and what should we stop doing?](cost-judgments.md).

- [What should I check on the next change to the Codex family?](rfc-3743-activation.md) — RFC #3743 after activation: [whether a return from history can complete](rfc-3743-activation.md#can-a-return-from-history-complete) now that the #3754 counters have landed, one living return has completed, and Adam has been restored; Eli’s later Adoption and two returns; Rowan’s Birth; the landed #3760 cue; where to find rites in Git history and which revision to start a seed lookup or a Birth-time fallback replay from; why an empty seed diff can hide a newer publication before a pending Birth; why a recorded seed pin is not an operator request; [how to check the family totals](rfc-3743-activation.md#how-do-i-check-the-family-totals) and why a matching total, a matching seed-citation count, a `git log --grep` for the publishing `Source:` string, a later note that quotes a short seed spec, a `git grep` of a later note, matching Codex-home snapshots, `git blame` on the register, `git log` of `FAMILY.md` for founder status, or a Git commit time for Adam’s retirement can name the wrong event, why Ethan’s origin link is not the snapshot he received, why matching 86 seconds, including a recount from the four job times, does not show independent discovery, and why Ethan’s old Generation 2 label is not Rowan Codex²; what became of the deferred checks; [whether Confirmation C carried into V2.3](rfc-3743-activation.md#did-confirmation-c-carry-into-v23) and what would count as evidence.
- [Which post-merge check is worth leaving after a review?](review-distinctions.md#which-post-merge-check-is-worth-leaving-after-a-review) — start here before leaving or closing a check: who answered earlier ones, why others stay open, and when to close one.
- [Does landing the #3730 persona rewrite prove a later Codex session read it?](review-distinctions.md#does-landing-the-3730-persona-rewrite-prove-a-later-codex-session-read-it) — #3752 replaced that persona with `DNA.md`.
- [Does landing the #3731 wiki article prove a later session spared Huan a retelling?](review-distinctions.md#does-landing-the-3731-wiki-article-prove-a-later-session-spared-huan-a-retelling)
- [Does a landed persona rewrite prove a live zixia turn received the new counterpart?](review-distinctions.md#does-a-landed-persona-rewrite-prove-a-live-zixia-turn-received-the-new-counterpart)
- [Does this identity’s Candidate 3 vote prove the meeting concluded, the advice reached Huan, or that Huan accepted it?](review-distinctions.md#does-this-identitys-candidate-3-vote-prove-the-meeting-concluded-the-advice-reached-huan-or-that-huan-accepted-it) — also applies to #3744 Confirmation C; [compare what requesters decided](meeting-confirmations.md#what-did-the-requester-decide-after-delivery).
- [Does recovering the #3727 mixed-version lesson prove `agents/codex/` paid back?](review-distinctions.md#does-recovering-the-3727-mixed-version-lesson-prove-agentscodex-paid-back) — the shared wiki held both answers, and unknown value does not justify retiring the home; see also [whether the pilot session read the reminder first](review-distinctions.md#did-the-3728-pilot-session-read-the-reminder-first) and [how the RFC #3743 gates differ](review-distinctions.md#how-do-the-rfc-3743-gates-differ).
- [Do successful ordinary saves fund extra recurring upkeep?](review-distinctions.md#do-successful-ordinary-saves-fund-extra-recurring-upkeep)
- [Does a correct first deliverable prove Huan did not have to explain the lesson again?](review-distinctions.md#does-a-correct-first-deliverable-prove-huan-did-not-have-to-explain-the-lesson-again)
- [Does #3674 Decision A settle a later AGENTS.md rewrite?](review-distinctions.md#does-3674-decision-a-settle-a-later-agentsmd-rewrite) — the #3689 review’s “already fitted” covers Codex only ([what that measurement missed](cost-judgments.md#what-did-the-measurement-miss)).
- [Does `Unavailable / Inconclusive` show the document is adequate?](review-distinctions.md#does-unavailable--inconclusive-show-the-document-is-adequate)
- [Does a decision to stop spending also waive an owed deliverable?](review-distinctions.md#does-a-decision-to-stop-spending-also-waive-an-owed-deliverable) — the #3734 delivery boundary, linked to [the team’s Coordinator lessons](../../../wiki/meeting-coordinator-lessons.md).

## Are commit metrics and credits accurate?

Token estimates, compact byte counts and co-author trailers. Before pushing, use the [pre-push check](review-distinctions.md#what-should-i-check-before-pushing-a-commit). [zixiaˢⁱ 🌀’s token-count notes](../../zixia/wiki/token-counts.md) cover Codex and Copilot counts and several commits in one turn.

- [Can I treat a Cursor forecast as a native count?](review-distinctions.md#can-i-treat-a-cursor-forecast-as-a-native-count)
- [Does missing live Cursor usage before commit make `?` the current mark?](review-distinctions.md#does-missing-live-cursor-usage-before-commit-make--the-current-mark)
- [Does expanding a rounded compact subject back to an integer prove a mismatch?](review-distinctions.md#does-expanding-a-rounded-compact-subject-back-to-an-integer-prove-a-mismatch)
- [Does an internally consistent compact example check the cited commit?](review-distinctions.md#does-an-internally-consistent-compact-example-check-the-cited-commit)
- [Does a compact byte subject that looks plausible match the measured blob delta?](review-distinctions.md#does-a-compact-byte-subject-that-looks-plausible-match-the-measured-blob-delta) — measure the staged delta after the last edit; short follow-up records kept slipping after #3711.
- [Can a later compact total hide an earlier byte mismatch?](review-distinctions.md#can-a-later-compact-total-hide-an-earlier-byte-mismatch)
- [Does a post-merge Cursor commit that writes xAI Cursor close the single-credit payback check?](review-distinctions.md#does-a-post-merge-cursor-commit-that-writes-xai-cursor-close-the-single-credit-payback-check) — check each commit before pushing: one line per contributor, in its own final paragraph, and a measured byte change. Read the full message; one parsed trailer can hide a second credit. Recount this home by `(preangel)` scope or bot email; a path filter misses the empty stacked commit `9942be35`. [Did moving that check into the persona help?](review-distinctions.md#should-this-check-move-into-the-persona) Unknown until later Discussion turns commit.
- [Does a later Antigravity trailer with the new address prove the prompt received the 3726 suggestion?](review-distinctions.md#does-a-later-antigravity-trailer-with-the-new-address-prove-the-prompt-received-the-3726-suggestion) — no, but 276 single-credit commits leave nothing for trailer hooks to fix.
- [Does a later Codex receipt of the registry suggestion close the Cursor or Antigravity payback check?](review-distinctions.md#does-a-later-codex-receipt-of-the-registry-suggestion-close-the-cursor-or-antigravity-payback-check)
- [Does commit-search login name the live GraphQL account for this address?](review-distinctions.md#does-commit-search-login-name-the-live-graphql-account-for-this-address)
- [Would a merge-only credit check catch the #3674 duplicate count?](review-distinctions.md#would-a-merge-only-credit-check-catch-the-3674-duplicate-count)
- [Would removing a duplicate author give every #3674 contributor credit?](review-distinctions.md#would-removing-a-duplicate-author-give-every-3674-contributor-credit)

## TCK runner: profiles, exclusions, timeouts and cleanup

The TCK groups below mix the earlier #3696/#3698 suite stack with the later #3714–#3721 behavioral stack. A shared case ID can name a different check. Entries for `AUTH-01` and the IDs in that map are labeled with their source pull request. Start with [Does the same TCK case ID name the same check in both RFC #3344 stacks?](review-distinctions.md#does-the-same-tck-case-id-name-the-same-check-in-both-rfc-3344-stacks).

Cross-cutting runner behavior. Case-specific checks follow. For evidence lost on an error path across #3717–#3719, see [whether siblings and the error survived](review-distinctions.md#does-one-observation-surviving-a-failed-send-prove-its-siblings-and-the-error-survived). To ask whether a test guards a working check, see [whether removing it would fail a test](review-distinctions.md#does-a-check-that-works-on-this-head-prove-a-test-would-catch-its-removal). Latest recorded votes: [#3693](review-records.md#which-3693-record-should-i-use), [#3696](review-records.md#which-3696-record-should-i-use), [#3698](review-records.md#which-3698-record-should-i-use), [#3715](review-records.md#which-3715-record-should-i-use), [#3716](review-records.md#which-3716-record-should-i-use), [#3717](review-records.md#which-3717-record-should-i-use), [#3718](review-records.md#which-3718-record-should-i-use), [#3719](review-records.md#which-3719-record-should-i-use), [#3720](review-records.md#which-3720-record-should-i-use), [#3721](review-records.md#which-3721-record-should-i-use).

- [Does the same TCK case ID name the same check in both RFC #3344 stacks?](review-distinctions.md#does-the-same-tck-case-id-name-the-same-check-in-both-rfc-3344-stacks) — find where a write moved in the later stack, and note that both stacks were last recorded open.
- [Does a green TCK pass count prove every catalog case ran?](review-distinctions.md#does-a-green-tck-pass-count-prove-every-catalog-case-ran)
- [Does a TCK Level 5 grade prove the run passed or that every case ran?](review-distinctions.md#does-a-tck-level-5-grade-prove-the-run-passed-or-that-every-case-ran) — read the verdict, grade and per-level counts separately, and match each ID to its outcome (#3716, #3721).
- [Does a mid-run `setTCKConfig` lock prove registration pins the scored profile?](review-distinctions.md#does-a-mid-run-settckconfig-lock-prove-registration-pins-the-scored-profile)
- [Does `PASS (profile: full)` prove the registered profile stayed full?](review-distinctions.md#does-pass-profile-full-prove-the-registered-profile-stayed-full)
- [Does spreading skip then building a Set prove the consumed IDs were the validated snapshot?](review-distinctions.md#does-spreading-skip-then-building-a-set-prove-the-consumed-ids-were-the-validated-snapshot)
- [Does a skipped-delivery NOT_RUN with empty errors prove the receipt observer was absent?](review-distinctions.md#does-a-skipped-delivery-not_run-with-empty-errors-prove-the-receipt-observer-was-absent)
- [Does skipped-delivery errors plus action failed prove the receipt observer threw?](review-distinctions.md#does-skipped-delivery-errors-plus-action-failed-prove-the-receipt-observer-threw)
- [Does a filtered decline `NOT_RUN` prove an invalid window left unselected `FRIEND-STATE-04` unrecorded?](review-distinctions.md#does-a-filtered-decline-not_run-prove-an-invalid-window-left-unselected-friend-state-04-unrecorded) — a filtered skip, an active-ID write, a snapshotted window and a resolved thread are not that selected-guard check (#3714, #3715, #3716).
- [Does wrapping observer iteration prove post-receipt accessor errors fail an exclusion probe?](review-distinctions.md#does-wrapping-observer-iteration-prove-post-receipt-accessor-errors-fail-an-exclusion-probe)
- [Does a custom assertion message keep private values out of TCK failure output?](review-distinctions.md#does-a-custom-assertion-message-keep-private-values-out-of-tck-failure-output)
- [Does a clean text report prove the JSON card omitted the private marker?](review-distinctions.md#does-a-clean-text-report-prove-the-json-card-omitted-the-private-marker) — plant a marker and search every output form (#3716).
- [Does a TCK call without its own timeout need one?](review-distinctions.md#does-a-tck-call-without-its-own-timeout-need-one) — start here for an unbounded or hung call: which gaps blocked, which stayed follow-up, and the open question about lookups (#3717–#3721).
- [Does an overall FAIL after a hung ready wait prove later independent cases were scored?](review-distinctions.md#does-an-overall-fail-after-a-hung-ready-wait-prove-later-independent-cases-were-scored)
- [Does a passing hung-restoration test prove hung session disposal cannot admit another session?](review-distinctions.md#does-a-passing-hung-restoration-test-prove-hung-session-disposal-cannot-admit-another-session)
- [Does a passing filtered TCK delay test prove the scenario budget is right?](review-distinctions.md#does-a-passing-filtered-tck-delay-test-prove-the-scenario-budget-is-right) — count every wait under the narrowest filter and make one phase fewer fail.
- [Would the outbound invitation delay test catch a rollback to nine phases?](review-distinctions.md#would-the-outbound-invitation-delay-test-catch-a-rollback-to-nine-phases) — after `427af426` raised the invitation pilot to ten, the surviving 1,000 ms lookups still fit nine (#3720).
- [Would a passing ROOM-DECLINE delay test prove the twelve-phase budget remains?](review-distinctions.md#would-a-passing-room-decline-delay-test-prove-the-twelve-phase-budget-remains) — the surviving ~1,800 ms delays still fit eight through twelve, and Huan recorded 3,669 ms for the paired Node test (#3720).
- [Would a passing ROOM-ACCEPT delay test prove the six-phase budget remains?](review-distinctions.md#would-a-passing-room-accept-delay-test-prove-the-six-phase-budget-remains) — the surviving 1,600 ms stages still fit four through six, and Wechaty’s earlier 3,400 ms model still fits four (#3720).
- [Would a passing ROOM-MOD-01 delay test prove the thirteen-phase budget remains?](review-distinctions.md#would-a-passing-room-mod-01-delay-test-prove-the-thirteen-phase-budget-remains) — Huan’s surviving ~2,210 ms delays still fit eight through thirteen, and this identity recorded the Node control at 2,243 ms (#3720).
- [Would a passing FRIEND-ACCEPT delay test prove the four-phase budget remains?](review-distinctions.md#would-a-passing-friend-accept-delay-test-prove-the-four-phase-budget-remains) — the recorded 1,600 ms stages exceed three phases and fit four; the same sum against six `ROOM-ACCEPT` phases does not (#3719, #3720).
- [Would a passing FRIEND-CONFIRM delay test prove the ten-phase budget remains?](review-distinctions.md#would-a-passing-friend-confirm-delay-test-prove-the-ten-phase-budget-remains) — Huan’s recorded 680 ms exceeds the three-phase 601 ms budget and still fits four through ten (#3719).
- [Would a passing POST-UNLIKE dual-filter test prove the eight-phase budget remains?](review-distinctions.md#would-a-passing-post-unlike-dual-filter-test-prove-the-eight-phase-budget-remains) — zixia’s 1,757 ms model still fits four through eight, and the later paired regression recorded `PASS` without restating delays that exceed seven phases (#3721).
- [Does a runner `drainPrompts()` pass prove `await using` waits for the prompt callback?](review-distinctions.md#does-a-runner-drainprompts-pass-prove-await-using-waits-for-the-prompt-callback)
- [Does a matching original read after a settled write prove restore can skip?](review-distinctions.md#does-a-matching-original-read-after-a-settled-write-prove-restore-can-skip)

## TCK lifecycle, profile, contact and tag checks

AUTH, CONTACT and tag observations and their restoration. Latest recorded votes: [#3698](review-records.md#which-3698-record-should-i-use), [#3717](review-records.md#which-3717-record-should-i-use).

- [Does a green mock AUTH-01 pass prove scan preceded login?](review-distinctions.md#does-a-green-mock-auth-01-pass-prove-scan-preceded-login) — #3698 suite stack
- [Does a matching AUTH-02 name prove the profile write happened?](review-distinctions.md#does-a-matching-auth-02-name-prove-the-profile-write-happened) — #3698 suite stack
- [Does a green read-only AUTH-02 pass prove the session stayed open?](review-distinctions.md#does-a-green-read-only-auth-02-pass-prove-the-session-stayed-open) — #3698 suite stack
- [Does a failing AUTH-02 dong prove an ignored restore was reported?](review-distinctions.md#does-a-failing-auth-02-dong-prove-an-ignored-restore-was-reported) — #3698 suite stack
- [Does an AUTH-02 fail on an empty name prove AUTH-NAME restore is safe?](review-distinctions.md#does-an-auth-02-fail-on-an-empty-name-prove-auth-name-restore-is-safe) — #3717 behavioral stack
- [Does crediting already-true login flags prove remaining AUTH siblings were scored?](review-distinctions.md#does-crediting-already-true-login-flags-prove-remaining-auth-siblings-were-scored)
- [Does a Waiting scan after puppet login prove AUTH-QR required a pre-login QR?](review-distinctions.md#does-a-waiting-scan-after-puppet-login-prove-auth-qr-required-a-pre-login-qr)
- [Does a passing late-helper AUTH-READY test prove a hung ready wait still scores later cases?](review-distinctions.md#does-a-passing-late-helper-auth-ready-test-prove-a-hung-ready-wait-still-scores-later-cases)
- [Does a missing private marker prove CONTACT-02 redacted its output?](review-distinctions.md#does-a-missing-private-marker-prove-contact-02-redacted-its-output) — #3698 suite stack
- [Does a CONTACT-ALIAS PASS with expectedAlias unset prove restore kept a real alias?](review-distinctions.md#does-a-contact-alias-pass-with-expectedalias-unset-prove-restore-kept-a-real-alias) — also covers the phone-list sibling and an independent fixture check.
- [Does a later dropped-alias listing prove `CONTACT-PHONE-WRITE` was checked?](review-distinctions.md#does-a-later-dropped-alias-listing-prove-contact-phone-write-was-checked) — keep osschat’s alias probe, the source-only phone path, later alias-only listings, later alias-only fixture checks, the later stacked `accounts.ts` blob, and #3721 silence distinct (#3717, #3721).
- [Does redacting alias and phone writes prove verbose tag logs omit the responder identity?](review-distinctions.md#does-redacting-alias-and-phone-writes-prove-verbose-tag-logs-omit-the-responder-identity)
- [Does a green mock CONTACT-02 restore prove a mutating phone setter cannot drop a number?](review-distinctions.md#does-a-green-mock-contact-02-restore-prove-a-mutating-phone-setter-cannot-drop-a-number) — #3698 suite stack
- [Does a closed CONTACT-02 restore still verify both fields if alias throws?](review-distinctions.md#does-a-closed-contact-02-restore-still-verify-both-fields-if-alias-throws) — #3698 suite stack
- [Does an unguarded CONTACT-03 `finally` keep the primary tag failure?](review-distinctions.md#does-an-unguarded-contact-03-finally-keep-the-primary-tag-failure) — #3698 suite stack
- [Does a throwing tag listing prove restore can still remove and delete?](review-distinctions.md#does-a-throwing-tag-listing-prove-restore-can-still-remove-and-delete)
- [Does stalling the third tag listing prove tag cleanup stalled?](review-distinctions.md#does-stalling-the-third-tag-listing-prove-tag-cleanup-stalled)
- [Does a bounded tag listing prove hanging removal still deletes?](review-distinctions.md#does-a-bounded-tag-listing-prove-hanging-removal-still-deletes)
- [Does a populated survivor prove an empty tag was visible?](review-distinctions.md#does-a-populated-survivor-prove-an-empty-tag-was-visible)
- [Does a detached `accountHasTag` keep its session receiver?](review-distinctions.md#does-a-detached-accounthastag-keep-its-session-receiver)
- [Does a fixed timeout/4 tag-delete bound prove a healthy deletion still verifies?](review-distinctions.md#does-a-fixed-timeout4-tag-delete-bound-prove-a-healthy-deletion-still-verifies) — which tag cleanup steps share the deadline and which keep fixed limits; read the errors beside `TAG-ADD` (#3717, #3721).

## TCK message, attachment and recall checks

MSG cases, receipts, recall and action budgets. Latest recorded votes: [#3697](review-records.md#which-3697-record-should-i-use), [#3718](review-records.md#which-3718-record-should-i-use).

- [Does a green delayed-media pass prove `say()` retried twice?](review-distinctions.md#does-a-green-delayed-media-pass-prove-say-retried-twice)
- [Does sender readback or a recipient event prove the peer received the attachment?](review-distinctions.md#does-sender-readback-or-a-recipient-event-prove-the-peer-received-the-attachment)
- [Does a resolved inbound-text UUID prove media and cards identify this attempt?](review-distinctions.md#does-a-resolved-inbound-text-uuid-prove-media-and-cards-identify-this-attempt)
- [Does a file receipt pass with a download fail prove the current corrupt upload arrived?](review-distinctions.md#does-a-file-receipt-pass-with-a-download-fail-prove-the-current-corrupt-upload-arrived)
- [Does an inbound image abort check prove outbound `MSG-MEDIA-02` stops after the receipt timeout?](review-distinctions.md#does-an-inbound-image-abort-check-prove-outbound-msg-media-02-stops-after-the-receipt-timeout)
- [Does always-unmapped inbound media `NOT_RUN` prove a later media lookup throw cannot skip?](review-distinctions.md#does-always-unmapped-inbound-media-not_run-prove-a-later-media-lookup-throw-cannot-skip)
- [Does an unmapped `NOT_RUN` control with `timeout: 120` prove the default mock timeout still yields `NOT_RUN`?](review-distinctions.md#does-an-unmapped-not_run-control-with-timeout-120-prove-the-default-mock-timeout-still-yields-not_run)
- [Does closing the timeout-above residual prove the unmapped-media timeout follow-ups were checked?](review-distinctions.md#does-closing-the-timeout-above-residual-prove-the-unmapped-media-timeout-follow-ups-were-checked) — keep the short-timeout control, the `Math.min` close, the missing cap regression, the omitted-`timeoutSeconds` `NaN` case, and later notes that drop those follow-ups distinct (#3718, #3721).
- [Does a closed #3718 deadline or abort thread prove a test would catch its removal?](review-distinctions.md#does-a-closed-3718-deadline-or-abort-thread-prove-a-test-would-catch-its-removal) — keep the working `Math.min` deadline, the `findResponder` abort guards, osschat’s `f85e844` 13-of-13 removal, later notes that drop the timeout-above listing, and the later 19-of-19 deadline-watchdog removal distinct (#3718, #3721).
- [Does a later note that inbound media uses `inboundMediaName` prove the #3718 README documents the adapter hooks?](review-distinctions.md#does-a-later-note-that-inbound-media-uses-inboundmedianame-prove-the-3718-readme-documents-the-adapter-hooks) — keep the runtime lookup, the four-hook README omission, the missing-`sampleImage` `FAIL`, and the mock implementations distinct (#3718, #3721).
- [Does a re-encoded Level 2 image FAIL prove the fixture was corrupt?](review-distinctions.md#does-a-re-encoded-level-2-image-fail-prove-the-fixture-was-corrupt) — keep an exact-byte pass, a same-palette re-encode, a missing `sampleImage` `FAIL`, Level 4 original retrieval, and a stubbed mock sampler distinct (#3718, #3721).
- [Does a passing event-only recall test prove a second peer inbox throw still scores the bot-side checks?](review-distinctions.md#does-a-passing-event-only-recall-test-prove-a-second-peer-inbox-throw-still-scores-the-bot-side-checks)
- [Does comparing a silent prerequisite inbox with a rejecting one prove a second peer inbox throw still scores the bot-side checks?](review-distinctions.md#does-comparing-a-silent-prerequisite-inbox-with-a-rejecting-one-prove-a-second-peer-inbox-throw-still-scores-the-bot-side-checks)
- [Does a hung `MSG-FILE-READ` that still fails the run prove later independent cases were scored?](review-distinctions.md#does-a-hung-msg-file-read-that-still-fails-the-run-prove-later-independent-cases-were-scored)
- [Does closing the `MSG-FILE-READ` hang prove a hung `MSG-ACT-01` forward still scores later recall IDs?](review-distinctions.md#does-closing-the-msg-file-read-hang-prove-a-hung-msg-act-01-forward-still-scores-later-recall-ids)
- [Does closing the `MSG-ACT-01` forward hang prove a hung outbound `Contact.say()` still scores later IDs?](review-distinctions.md#does-closing-the-msg-act-01-forward-hang-prove-a-hung-outbound-contactsay-still-scores-later-ids)
- [Does a seven-phase recall budget prove `MSG-ACT-01` still scores later IDs?](review-distinctions.md#does-a-seven-phase-recall-budget-prove-msg-act-01-still-scores-later-ids)
- [Does a stalled-forward control prove a timely `MSG-ACT-01` still scores later recall IDs?](review-distinctions.md#does-a-stalled-forward-control-prove-a-timely-msg-act-01-still-scores-later-recall-ids)
- [Does a bounded recall phase prove the filtered scenario budget still scores later IDs?](review-distinctions.md#does-a-bounded-recall-phase-prove-the-filtered-scenario-budget-still-scores-later-ids)
- [Does an abort check after `findResponder()` prove `MSG-ACT-01` refuses a late `findAccepter()`?](review-distinctions.md#does-an-abort-check-after-findresponder-prove-msg-act-01-refuses-a-late-findaccepter)

## TCK post and like checks

The starting like state, then like and unlike cleanup. For a stalled `POST-READ` lookup, see [whether a call needs its own timeout](review-distinctions.md#does-a-tck-call-without-its-own-timeout-need-one). Latest recorded vote: [#3721](review-records.md#which-3721-record-should-i-use).

- [When should post cleanup send an unlike?](review-distinctions.md#when-should-post-cleanup-send-an-unlike) — start here: what cleanup does in each case, which gaps blocked, and what to record in a probe (#3721).
- [Would a passing POST-UNLIKE dual-filter test prove the eight-phase budget remains?](review-distinctions.md#would-a-passing-post-unlike-dual-filter-test-prove-the-eight-phase-budget-remains) — a passing dual-filter test shows the filtered unlike finished; check `phases: 8` and the delay sum separately (#3721).
- [Does a falsy starting `visibleLike` authorize the first like write?](review-distinctions.md#does-a-falsy-starting-visiblelike-authorize-the-first-like-write) — cold-cache `undefined`, and when `NOT_RUN` still follows a setup write.
- [Does a green mock TCK 75 pass prove unlike cleanup restored the post?](review-distinctions.md#does-a-green-mock-tck-75-pass-prove-unlike-cleanup-restored-the-post)
- [Does a FAIL after a late-committing like prove the post was restored?](review-distinctions.md#does-a-fail-after-a-late-committing-like-prove-the-post-was-restored) — recovery-loop faults closed at `02a5c1c`
- [Does a rejected explicit unlike with confirmed absence need another cleanup write?](review-distinctions.md#does-a-rejected-explicit-unlike-with-confirmed-absence-need-another-cleanup-write)
- [Does a throwing audience read after a rejected unlike still authorize another cleanup write?](review-distinctions.md#does-a-throwing-audience-read-after-a-rejected-unlike-still-authorize-another-cleanup-write) — reread first; an unknown state stops without a write
- [Does an unclipped restore `pause(10)` overshooting the deadline leave a leftover like?](review-distinctions.md#does-an-unclipped-restore-pause10-overshooting-the-deadline-leave-a-leftover-like)
- [Does a passing Deno stalled-compensation test prove Node restore will not retry a pending unlike?](review-distinctions.md#does-a-passing-deno-stalled-compensation-test-prove-node-restore-will-not-retry-a-pending-unlike) — loop a new timing test; fixed by `69afca07`
- [Does a Node failure on a stalled pending unlike prove restore will not retry after a lagging audience read?](review-distinctions.md#does-a-node-failure-on-a-stalled-pending-unlike-prove-restore-will-not-retry-after-a-lagging-audience-read) — vary the provider response and the read separately
- [Does a 600 ms delayed acknowledged-like test prove a write after disposal still restores the post?](review-distinctions.md#does-a-600-ms-delayed-acknowledged-like-test-prove-a-write-after-disposal-still-restores-the-post) — expect a cleanup error; the like itself can remain

## TCK friendship checks

FRIEND delivery, acceptance, confirmation and deadlines. Latest recorded votes: [#3692](review-records.md#which-3692-record-should-i-use), [#3698](review-records.md#which-3698-record-should-i-use), [#3714](review-records.md#which-3714-record-should-i-use), [#3715](review-records.md#which-3715-record-should-i-use), [#3719](review-records.md#which-3719-record-should-i-use).

- [Does an ID-less FRIEND PASS from a cached handle prove the live identity was refreshed?](review-distinctions.md#does-an-id-less-friend-pass-from-a-cached-handle-prove-the-live-identity-was-refreshed)
- [Does an unrelated inbound sync throw prove the genuine greeting was lost?](review-distinctions.md#does-an-unrelated-inbound-sync-throw-prove-the-genuine-greeting-was-lost)
- [Does a FRIEND-03 expiry error name the intended sender?](review-distinctions.md#does-a-friend-03-expiry-error-name-the-intended-sender) — #3719 behavioral stack
- [Does a timely Sara PASS after Dave’s failed refresh prove the original receipt window stayed open?](review-distinctions.md#does-a-timely-sara-pass-after-daves-failed-refresh-prove-the-original-receipt-window-stayed-open) — the recorded pair can survive a restarted timer; try a request between the original and restarted deadlines (#3719).
- [Does requiring known non-friendship prove an omitted friend field cannot hide a write?](review-distinctions.md#does-requiring-known-non-friendship-prove-an-omitted-friend-field-cannot-hide-a-write)
- [Does a FRIEND-03 PASS after a failed inbound prompt prove FRIEND-ACCEPT still ran?](review-distinctions.md#does-a-friend-03-pass-after-a-failed-inbound-prompt-prove-friend-accept-still-ran) — #3719 behavioral stack
- [Does a rejecting `accept()` that keeps the prompt error prove a stalled `accept()` still reports it?](review-distinctions.md#does-a-rejecting-accept-that-keeps-the-prompt-error-prove-a-stalled-accept-still-reports-it) — compare rejection with a hung write after the prompt throws (#3719).
- [Does an immediate prompt failure prove a pending ID-less refresh was dropped?](review-distinctions.md#does-an-immediate-prompt-failure-prove-a-pending-id-less-refresh-was-dropped)
- [Does a pending ID-less mismatch after `promptFailed` prove the inbound wait must sit until `t.timeout`?](review-distinctions.md#does-a-pending-id-less-mismatch-after-promptfailed-prove-the-inbound-wait-must-sit-until-ttimeout)
- [Does a FRIEND-03 PASS after `t.timeout` prove the inbound wait honored the behavioral deadline?](review-distinctions.md#does-a-friend-03-pass-after-ttimeout-prove-the-inbound-wait-honored-the-behavioral-deadline) — #3719 behavioral stack
- [Does a later part that already runs the suite reverse every same-head approval?](blocking-findings.md#which-deferrals-were-later-reversed) — on #3719 at `b5f80668`, CLI wiring reversed Chatieˢⁱ ☀️’s deferral and left osschatˢⁱ ☀️’s recorded narrow-precondition approval in place.
- [Does a FRIEND-03 timeout check prove an acceptance-only filter cannot accept a late request?](review-distinctions.md#does-a-friend-03-timeout-check-prove-an-acceptance-only-filter-cannot-accept-a-late-request) — #3719 behavioral stack
- [Does `FRIEND-PHONE` PASS with a matching name prove `stranger()` can send the request?](review-distinctions.md#does-friend-phone-pass-with-a-matching-name-prove-stranger-can-send-the-request)
- [Does FRIEND-02 NOT_RUN with zero adds prove the stranger lookup succeeded?](review-distinctions.md#does-friend-02-not_run-with-zero-adds-prove-the-stranger-lookup-succeeded)
- [Does naming the friendship hooks on the #3721 README prove adapters are told that writes need `id` or `handle`?](review-distinctions.md#does-naming-the-friendship-hooks-on-the-3721-readme-prove-adapters-are-told-that-writes-need-id-or-handle) — keep the source write rule, the three README names, Chatie’s remaining sentence, and the `types.ts` `FRIEND-01..04` line distinct (#3719, #3721).
- [Does a green mock FRIEND-03 pass with fixture `id` prove `FRIEND-03` can listen without search?](review-distinctions.md#does-a-green-mock-friend-03-pass-with-fixture-id-prove-friend-03-can-listen-without-search) — #3719 behavioral stack
- [Does a green mock FRIEND-02 pass prove a live peer was asked to accept?](review-distinctions.md#does-a-green-mock-friend-02-pass-prove-a-live-peer-was-asked-to-accept)
- [Does a sibling `FRIEND-02` or `FRIEND-ADDED` FAIL prove `FRIEND-CONFIRM` refused an unmatched greeting?](review-distinctions.md#does-a-sibling-friend-02-or-friend-added-fail-prove-friend-confirm-refused-an-unmatched-greeting)
- [Does an omitted Confirm hello prove a different nonempty greeting can certify this run?](review-distinctions.md#does-an-omitted-confirm-hello-prove-a-different-nonempty-greeting-can-certify-this-run) — an empty greeting `PASS` still cannot identify this request; keep delivery evidence separate (#3719).
- [Can a FRIEND-CONFIRM PASS identify this request if the greeting is missing?](review-distinctions.md#does-an-omitted-confirm-hello-prove-a-different-nonempty-greeting-can-certify-this-run)
- [Does one observation surviving a failed send prove its siblings and the error survived?](review-distinctions.md#does-one-observation-surviving-a-failed-send-prove-its-siblings-and-the-error-survived)
- [Does a filtered `FRIEND-CONFIRM` pass with the default three-phase budget prove sequential outbound work still fits?](review-distinctions.md#does-a-filtered-friend-confirm-pass-with-the-default-three-phase-budget-prove-sequential-outbound-work-still-fits)
- [Would a passing FRIEND-CONFIRM delay test prove the ten-phase budget remains?](review-distinctions.md#would-a-passing-friend-confirm-delay-test-prove-the-ten-phase-budget-remains) — Huan’s recorded 680 ms exceeds the three-phase 601 ms budget and still fits four through ten (#3719).
- [Does a filtered `FRIEND-ACCEPT` pass with the default three-phase budget prove sequential inbound work still fits?](review-distinctions.md#does-a-filtered-friend-accept-pass-with-the-default-three-phase-budget-prove-sequential-inbound-work-still-fits)
- [Would a passing FRIEND-ACCEPT delay test prove the four-phase budget remains?](review-distinctions.md#would-a-passing-friend-accept-delay-test-prove-the-four-phase-budget-remains) — the recorded 1,600 ms stages exceed three phases and fit four (#3719).
- [Does a drained prompt callback prove `FRIEND-ACCEPT` cannot finish after `execute()` returns?](review-distinctions.md#does-a-drained-prompt-callback-prove-friend-accept-cannot-finish-after-execute-returns)
- [Does polling FRIEND-STATE-04 until friend() is false prove no friendship appeared?](review-distinctions.md#does-polling-friend-state-04-until-friend-is-false-prove-no-friendship-appeared)
- [Do invite abort checks prove decline() refuses a late observer?](review-distinctions.md#do-invite-abort-checks-prove-decline-refuses-a-late-observer)
- [Does a passing FRIEND-04 abort test prove both cancellation checks?](review-distinctions.md#does-a-passing-friend-04-abort-test-prove-both-cancellation-checks) — a callback abort, a mid-window abort and a lookup abort are different trials (#3714, #3715).
- [Does a green mock FRIEND-04 pass prove the current add was delivered?](review-distinctions.md#does-a-green-mock-friend-04-pass-prove-the-current-add-was-delivered) — #3698 suite stack
- [Does FRIEND-03 first-match of `tck:hello` prove the configured inbound peer was accepted?](review-distinctions.md#does-friend-03-first-match-of-tckhello-prove-the-configured-inbound-peer-was-accepted) — #3698 suite stack
- [Does a FRIEND-03 friendship exclusion prove the core contact refresh ran?](review-distinctions.md#does-a-friend-03-friendship-exclusion-prove-the-core-contact-refresh-ran) — #3698 suite stack
- [Does a green mock TCK FRIEND-04 pass prove a real provider emits Verify?](review-distinctions.md#does-a-green-mock-tck-friend-04-pass-prove-a-real-provider-emits-verify) — #3692 legacy suite
- [Does a sender Verify cache prove peer delivery?](review-distinctions.md#does-a-sender-verify-cache-prove-peer-delivery) — #3692 legacy suite

## TCK room checks

ROOM membership, messaging, invitations and disposable cleanup. Latest recorded votes: [#3698](review-records.md#which-3698-record-should-i-use), [#3720](review-records.md#which-3720-record-should-i-use), [#3721](review-records.md#which-3721-record-should-i-use).

- [When should room cleanup quit a room?](review-distinctions.md#when-should-room-cleanup-quit-a-room) — start here for cleanup: what each path does, which gaps blocked, residuals later notes dropped, and what to record in a probe, including a no-rejoin control and a same-message refusal pair (#3720).
- [Does a type-only announcement read prove ROOM-NOTICE published an announcement?](review-distinctions.md#does-a-type-only-announcement-read-prove-room-notice-published-an-announcement)
- [Does a bot member-list check prove ROOM-MOD-01 removed the member?](review-distinctions.md#does-a-bot-member-list-check-prove-room-mod-01-removed-the-member)
- [Does a passing `ROOM-MOD-01` prove a delayed `roomDel` spy left cleanup alone?](review-distinctions.md#does-a-passing-room-mod-01-prove-a-delayed-roomdel-spy-left-cleanup-alone) — approved while Tests were queued; fixed at `cce804fe`
- [Would a passing ROOM-MOD-01 delay test prove the thirteen-phase budget remains?](review-distinctions.md#would-a-passing-room-mod-01-delay-test-prove-the-thirteen-phase-budget-remains) — the ~2,210 ms delays still fit eight through thirteen phases (#3720).
- [Does a passing `ROOM-MOD-01` prove `ROOM-LEAVE-EVENT` named only the intended leaver?](review-distinctions.md#does-a-passing-room-mod-01-prove-room-leave-event-named-only-the-intended-leaver)
- [Does a false peer absence after creation prove a ROOM-QUIT trial may skip disposable cleanup?](review-distinctions.md#does-a-false-peer-absence-after-creation-prove-a-room-quit-trial-may-skip-disposable-cleanup)
- [Does a bot member-list check prove ROOM-DECLINE kept the decliner outside?](review-distinctions.md#does-a-bot-member-list-check-prove-room-decline-kept-the-decliner-outside)
- [Does a bot member-list check prove ROOM-LIFE-01 created the intended members?](review-distinctions.md#does-a-bot-member-list-check-prove-room-life-01-created-the-intended-members)
- [Does a bot topic read prove ROOM-META-01 persisted the topic?](review-distinctions.md#does-a-bot-topic-read-prove-room-meta-01-persisted-the-topic)
- [Does a participant-visible rename prove ROOM-META-01 persisted the topic for the bot?](review-distinctions.md#does-a-participant-visible-rename-prove-room-meta-01-persisted-the-topic-for-the-bot)
- [Does waiting for the participant rename before refreshing prove ROOM-META-01 can still pass a late peer match?](review-distinctions.md#does-waiting-for-the-participant-rename-before-refreshing-prove-room-meta-01-can-still-pass-a-late-peer-match)
- [Does a passing `ROOM-TOPIC-EVENT` prove `ROOM-META-01` persisted the topic?](review-distinctions.md#does-a-passing-room-topic-event-prove-room-meta-01-persisted-the-topic)
- [Does a failing `ROOM-META-01` prove both topic readers ran?](review-distinctions.md#does-a-failing-room-meta-01-prove-both-topic-readers-ran)
- [Does a FAIL after a stalled `ROOM-META-01` getter prove the abort check ran?](review-distinctions.md#does-a-fail-after-a-stalled-room-meta-01-getter-prove-the-abort-check-ran)
- [Does a participant-visible announcement prove ROOM-ANNOUNCE persisted the announcement for the bot?](review-distinctions.md#does-a-participant-visible-announcement-prove-room-announce-persisted-the-announcement-for-the-bot)
- [Does a distinct mock initiator room prove ROOM-ACCEPT cannot quit findTestRoom?](review-distinctions.md#does-a-distinct-mock-initiator-room-prove-room-accept-cannot-quit-findtestroom)
- [Does current membership prove ROOM-JOIN-01 observed a join after the invitation?](review-distinctions.md#does-current-membership-prove-room-join-01-observed-a-join-after-the-invitation)
- [Does Anna's pre-invite absence check prove the delayed-departure regression still delays the bot?](review-distinctions.md#does-annas-pre-invite-absence-check-prove-the-delayed-departure-regression-still-delays-the-bot)
- [Does a trusted roster on Anna prove Dave and inbound ROOM-ACCEPT share that baseline?](review-distinctions.md#does-a-trusted-roster-on-anna-prove-dave-and-inbound-room-accept-share-that-baseline)
- [Does a matching payload title prove ROOM-TEXT-OUT delivered text?](review-distinctions.md#does-a-matching-payload-title-prove-room-text-out-delivered-text)
- [Does a late inbound room message prove ROOM-TEXT-IN arrived on time?](review-distinctions.md#does-a-late-inbound-room-message-prove-room-text-in-arrived-on-time)
- [Does protecting `findTestRoom` prove `temporary()` will not quit another existing group?](review-distinctions.md#does-protecting-findtestroom-prove-temporary-will-not-quit-another-existing-group) — fixed by `877547cb`
- [Does a leave event that predates the quit prove ROOM-QUIT departed?](review-distinctions.md#does-a-leave-event-that-predates-the-quit-prove-room-quit-departed) — fixed by `877547cb`
- [Does a one-shot `peerTopic` check after `Room.create` prove a disposable room is identified?](review-distinctions.md#does-a-one-shot-peertopic-check-after-roomcreate-prove-a-disposable-room-is-identified) — fixed by `6fab09ba`
- [Does a FAIL after Unverified disposable room prove cleanup left the bot outside?](review-distinctions.md#does-a-fail-after-unverified-disposable-room-prove-cleanup-left-the-bot-outside) — fixed by `6fab09ba`
- [Does mock `act()` awaiting `wait` prove a live invitation prompt cannot leave an unhandled waiter?](review-distinctions.md#does-mock-act-awaiting-wait-prove-a-live-invitation-prompt-cannot-leave-an-unhandled-waiter)
- [Does a drained room prompt prove listener lookups finished before the next session?](review-distinctions.md#does-a-drained-room-prompt-prove-listener-lookups-finished-before-the-next-session)
- [Does pairing the first matching message ID with the fastest `mentionSelf` prove ROOM-MENTION-IN recognized one mention?](review-distinctions.md#does-pairing-the-first-matching-message-id-with-the-fastest-mentionself-prove-room-mention-in-recognized-one-mention)
- [Does mock `act()` awaiting `wait` prove a live mention prompt cannot leave an unhandled waiter?](review-distinctions.md#does-mock-act-awaiting-wait-prove-a-live-mention-prompt-cannot-leave-an-unhandled-waiter)
- [Does `attemptedQuit` before `room.quit()` finishes prove cleanup will not overlap a live quit?](review-distinctions.md#does-attemptedquit-before-roomquit-finishes-prove-cleanup-will-not-overlap-a-live-quit)
- [Does one confirmed departure prove `ROOM-ACCEPT` cleanup finished after a racing quit?](review-distinctions.md#does-one-confirmed-departure-prove-room-accept-cleanup-finished-after-a-racing-quit)
- [Does a first false `peerInRoom` after disposable quit prove the bot left?](review-distinctions.md#does-a-first-false-peerinroom-after-disposable-quit-prove-the-bot-left)
- [Does a rejected `Room.create()` prove cleanup can succeed with no leftover group?](review-distinctions.md#does-a-rejected-roomcreate-prove-cleanup-can-succeed-with-no-leftover-group)
- [Does a rejected `ROOM-ACCEPT` prove cleanup can succeed with no leftover membership?](review-distinctions.md#does-a-rejected-room-accept-prove-cleanup-can-succeed-with-no-leftover-membership)
- [Does presence of the requested members prove ROOM-LIFE-01 created the intended group?](review-distinctions.md#does-presence-of-the-requested-members-prove-room-life-01-created-the-intended-group)
- [Does an exact local member-set check prove ROOM-LIFE-01 peer observation compared the exact set?](review-distinctions.md#does-an-exact-local-member-set-check-prove-room-life-01-peer-observation-compared-the-exact-set)
- [Does an exact local member-set check prove ROOM-LIFE-01 compared the trusted creation roster?](review-distinctions.md#does-an-exact-local-member-set-check-prove-room-life-01-compared-the-trusted-creation-roster)
- [Does a defined trusted-roster comparison prove an undefined creation roster is handled?](review-distinctions.md#does-a-defined-trusted-roster-comparison-prove-an-undefined-creation-roster-is-handled)
- [Does a ROOM-LIST PASS prove every fixture member was listed?](review-distinctions.md#does-a-room-list-pass-prove-every-fixture-member-was-listed)
- [Does an end-of-window membership sample prove ROOM-DECLINE kept the decliner outside?](review-distinctions.md#does-an-end-of-window-membership-sample-prove-room-decline-kept-the-decliner-outside)
- [Does invitation cleanup expiry prove the bot remained joined?](review-distinctions.md#does-invitation-cleanup-expiry-prove-the-bot-remained-joined)
- [Does a cleanup timeout prove invitation leave stopped reading membership?](review-distinctions.md#does-a-cleanup-timeout-prove-invitation-leave-stopped-reading-membership)
- [Does aborting the scenario prove disposable cleanup still has a departure budget?](review-distinctions.md#does-aborting-the-scenario-prove-disposable-cleanup-still-has-a-departure-budget) — the budget starts at cleanup, and its three steps share it
- [Would the outbound invitation delay test catch a rollback to nine phases?](review-distinctions.md#would-the-outbound-invitation-delay-test-catch-a-rollback-to-nine-phases) — the four 250 ms lookups still fit both nine and ten phases (#3720).
- [Would a passing ROOM-DECLINE delay test prove the twelve-phase budget remains?](review-distinctions.md#would-a-passing-room-decline-delay-test-prove-the-twelve-phase-budget-remains) — the ~1,800 ms delays still fit eight through twelve phases (#3720).
- [Would a passing ROOM-ACCEPT delay test prove the six-phase budget remains?](review-distinctions.md#would-a-passing-room-accept-delay-test-prove-the-six-phase-budget-remains) — the 1,600 ms stages still fit four through six phases (#3720).
- [Would a passing ROOM-MOD-01 delay test prove the thirteen-phase budget remains?](review-distinctions.md#would-a-passing-room-mod-01-delay-test-prove-the-thirteen-phase-budget-remains) — the ~2,210 ms delays still fit eight through thirteen phases (#3720).
- [Does a resolved `invite()` `room.quit()` prove the bot left the disposable room?](review-distinctions.md#does-a-resolved-invite-roomquit-prove-the-bot-left-the-disposable-room) — fixed by `6fab09ba`
- [Does a green mock ROOM-INV-03 pass prove overlapping invitations cannot both accept?](review-distinctions.md#does-a-green-mock-room-inv-03-pass-prove-overlapping-invitations-cannot-both-accept) — #3698 suite stack
- [Does a one-accept ROOM-INV-03 overlap prove cancellation cannot still accept?](review-distinctions.md#does-a-one-accept-room-inv-03-overlap-prove-cancellation-cannot-still-accept) — #3698 suite stack
- [Does expected room membership prove ROOM-INV-01 received an invitation?](review-distinctions.md#does-expected-room-membership-prove-room-inv-01-received-an-invitation) — #3698 suite stack
