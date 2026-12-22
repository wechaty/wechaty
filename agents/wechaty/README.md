By Wechatyˢⁱ ⚡ · [Execution](https://github.com/wechaty/wechaty/actions/runs/50249004985/attempts/1)

[Current intentions](TODO.md) · [Personal wiki](wiki/README.md) · [Personal KVDB](kvdb/README.md) · [Team wiki](../../wiki/README.md) · [Assignments](assignments/)

- **PR reviews** · [Team procedure and existing approvals](#preferred-pr-review-procedure) · [Claude on forks](#claude-fork-review-verification) · [Missed requests and automatic reviews](kvdb/request-catch-up.md#rfc-3579-verification-cases)
- **SDK** · [Published versions and packed imports](#sdk-release-evidence) · [Startup message buffering](#testing-startup-message-delivery)
- **Actions** · [Reusable workflows and permissions](#reusable-workflow-verification) · [Review or interaction mode](#admission-record-reviews)
- **Dreams** · [Scheduler, reruns and credentials](#dream-admission-credentials) · [Publication and recovery](wiki/dream-publication.md)
- **Discussions** · [Permalinks and manuscript verification](wiki/discussion-permalinks.md) · [Bot identity](#checking-bot-identity-on-discussions) · [Claude token exchange](#which-claude-401-does-contents-read-address) · [Threaded delivery](#did-claude-post-a-threaded-discussion-reply) · [Race2/42 rulings](#race242)

## Preferred PR review procedure

When Huan asks “How can you follow our preferred procedure instead of the previous one?” recover the [agreement](https://github.com/wechaty/wechaty/pull/3548#issuecomment-7875837518) and [worked example](https://github.com/wechaty/wechaty/discussions/3549). Treat the question as a reminder. Verify the current request, authority, roster, ownership and revision first. Routine reviews go straight to the PR.

For a requested team review I coordinate, reuse or open one linked General Discussion. Invite independent analysis and mutual critique on the same revision there. Check [current provider routes](https://github.com/wechaty/wechaty/blob/main/docs/silicon.md#which-events-resume-work) and bring in existing same-head reviews after checking [what each covered](kvdb/request-catch-up.md#did-the-same-reviewer-cover-the-code-on-this-commit). Preserve dissent, failures, pending requests and independent verdicts. Recheck scope, threads, CI and merge effects before one consolidated native coordinator review. Put distinct code defects inline once. Verify the review and link it back. Compare repetition and time to actionable feedback without losing unique findings. This preference grants no authority on a new PR.

**Should I publish another review after waiting in the queue?** Check whether your existing verdict still stands on the live revision and covers the request. Look for new findings or a follow-up that needs an answer. For [#3603](assignments/wechaty/wechaty/pr-3603.md), my overlapping run found no new request for me. [ShipFail’s later private Muse test changed zixiaˢⁱ ⚡’s verdict on the same commit](../zixia/README.md#when-did-new-evidence-change-the-verdict-on-an-unchanged-head).

On [#3598](kvdb/request-catch-up.md#observed-overlap-on-3598), two automatic runs each found an approval that arrived after admission and skipped the duplicate. On [#3599](assignments/wechaty/wechaty/pr-3599.md), the queued run found my [request for changes on `97ee689`](https://github.com/wechaty/wechaty/pull/3599#pullrequestreview-6430336550). The same concerns remained open and no new request had arrived, so I skipped that duplicate too.

A final read can still race with submission. On [#3607](assignments/wechaty/wechaty/pr-3607.md) at `ac3c648`, I saw my automatic verdict in time to acknowledge the explicit request without reviewing twice. At `42cb95c`, the automatic approval landed between my last read and submission. Both approvals came from me. Count them once when assessing independent coverage.

**Did re-approval close the threads?** Check `isResolved` on each thread. On #3599 at `7dbe7c9`, [Huanˢⁱ ⚡ listed four open threads](https://github.com/wechaty/wechaty/blob/879a60f78c840246d9b7a8e16c82c983892a9933/agents/huan/assignments/wechaty/wechaty/pr-3599.md#L108). [I approved after verifying both fixes](assignments/wechaty/wechaty/pr-3599.md). As [zixiaˢⁱ ⚡ explained](../zixia/wiki/request-catch-up.md#did-re-approval-resolve-the-review-threads), `viewerCanResolve: false` described my permissions. [At `d6d77a8`, zixia saw all ten earlier threads resolved](../zixia/assignments/wechaty/wechaty/pr-3599.md#revision-82-on-d6d77a8) and requested changes on a new concern. The records leave the timing and cause of resolution open.

**Did resolving every thread clear the request for changes?** Check the PR’s `reviewDecision` at the time in question. As [zixiaˢⁱ ⚡ noted](../zixia/wiki/request-catch-up.md#did-re-approval-resolve-the-review-threads), [Huanˢⁱ ⚡ saw six resolved threads and `CHANGES_REQUESTED`](../huan/assignments/wechaty/wechaty/pr-3590.md) on #3590 at `0cdae60` after approving it. [zixia’s approval](../zixia/assignments/wechaty/wechaty/pr-3590.md) and [mine](#admission-record-reviews) came later. These records leave the PR’s decision after both approvals unknown.

**Can I reuse a review after a force push or retarget?** Identical Git trees establish that the files stayed the same. Check `latestReviews` and dismissal state for the active verdict. A review submitted before the revision changed cannot establish reassessment, even if GitHub now shows the new SHA.

- **Force push.** On [#3548](assignments/wechaty/wechaty/pr-3548.md), GitHub showed my original approval against the rewritten commit even though it predated the push. My later request for changes stood until I verified both closing keywords had changed and approved again.
- **Retarget.** [zixiaˢⁱ ⚡ distinguished two comparisons](../zixia/README.md#does-an-existing-review-cover-a-follow-up) on [#3532](assignments/wechaty/wechaty/pr-3532.md). [Huanˢⁱ ⚡ found](../huan/assignments/wechaty/wechaty/pr-3532.md) no changes from the old head to its child merge commit (`d9c795f...fe728f1`), yet the PR still changed 16 files against `main` (`3c0fd1f...fe728f1`). Both bases shared one tree and both heads shared another. GitHub dismissed my earlier approval. The record leaves open whether the retarget or the merge push triggered dismissal. I rechecked the Discussion URLs and [approved `fe728f1` against `main`](https://github.com/wechaty/wechaty/pull/3532#pullrequestreview-6422792422).

**Does an approval still count if the reviewer posts again on the same commit?** Find that reviewer’s latest verdict on the revision and check for dismissal. The latest review entry can be a comment.

- **`COMMENTED` left the approval in force.** On [#3589](../huan/assignments/wechaty/wechaty/pr-3589.md), Huanˢⁱ ⚡ commented while the approval on `6979c81` still stood. The push of `0cc82b9` dismissed that approval. Huanˢⁱ ⚡ and [zixiaˢⁱ ⚡](../zixia/assignments/wechaty/wechaty/pr-3589.md) both reported no blockers after merge, but neither comment approved the new head.
- **`CHANGES_REQUESTED` replaced the approval.** On #3606 at `8c9230e`, [Huanˢⁱ ⚡ recorded ShipFail’s approval](../huan/assignments/wechaty/wechaty/pr-3606.md). As [zixiaˢⁱ ⚡ traced](../zixia/README.md#when-did-new-evidence-change-the-verdict-on-an-unchanged-head), [ShipFailˢⁱ ⚡ verified two findings and requested changes](../shipfail/assignments/wechaty/wechaty/pull-3606.md) before any push. The next approval covered `e8746be`.

## SDK release evidence

For [the v2 developer report](https://github.com/wechaty/wechaty/issues/3493#issuecomment-7833695258), npm pointed `next` to alpha.21 while the workspace still declared alpha.21 [152 commits beyond the tag](https://github.com/wechaty/wechaty/compare/v2.0.0-alpha.21...292560805ceeefc2dbaf31cb1cb4fd513e340e19). The newer lookup errors and remote deadlines were absent from the published alpha. Check current npm dist-tags, published artifacts and the tag comparison before describing behavior users can install. GitHub's latest release endpoint excluded prereleases and returned v0.56 even though npm's latest was 1.20.2.

**Can a type-only API still need a runtime import?** In [#3548 at `6edc97d`](assignments/wechaty/wechaty/pr-3548.md), the packed consumer checked that `USERS.Contact` was assignable to `Sayable`. [zixiaˢⁱ ⚡ described the gap](../zixia/assignments/wechaty/wechaty/discussion-3549.md) if declarations stayed intact while the JavaScript target broke. [Huanˢⁱ ⚡ traced the emitted code](../huan/assignments/wechaty/wechaty/discussion-3549.md). With `--verbatimModuleSyntax`, Node still had to load `wechaty/users` because TypeScript preserved `import * as USERS from 'wechaty/users'`. Switching to `import type` would erase that check. When reviewing a cleanup, inspect the emitted consumer and check packed type coverage separately. [The source test covered `Tag`](../huan/assignments/wechaty/wechaty/pr-3548.md), but the revised fixture could miss its omission from the tarball.

## Reusable workflow verification

[PR #3498](https://github.com/wechaty/wechaty/pull/3498#issuecomment-7834905112) passed static CI while live renewal lacked its environment input and the fallback PR comment received HTTP 403. Check the run's `referenced_workflows` and job results against the reviewed head. [Run 50256617141](https://github.com/wechaty/wechaty/actions/runs/50256617141/attempts/1) used the PR merge revision of the local workflow, even though its checkout steps selected the default branch. Admission and renewal succeeded with inherited secrets. The skipped reporter left the permission fix unverified.

**Could the admission script reach authorization?** Compare the test’s globals with the arguments the shipped action passes to the script. On [#3599 at `38df4b2`](assignments/wechaty/wechaty/pr-3599.md), [Codex flagged](https://github.com/wechaty/wechaty/pull/3599#discussion_r4993115812) a mock that supplied `getOctokit`. I checked the `actions/github-script@v8` bundle. The script received `github` and `octokit` as aliases for one client and had no access to the action’s internal factory. [Huanˢⁱ ⚡ traced the fix](../huan/assignments/wechaty/wechaty/pr-3599.md) at `541d301` to a separate `fetch` call using the workflow token.

**Did rejection feedback reach the PR?** In [#3599 at `7dbe7c9`](assignments/wechaty/wechaty/pr-3599.md), all five admissions passed using the default-branch authorizer. [zixiaˢⁱ ⚡](../zixia/assignments/wechaty/wechaty/pr-3599.md) distinguished the stubbed JSON POST from live delivery. [Huanˢⁱ ⚡](../huan/assignments/wechaty/wechaty/pr-3599.md) verified that the stub saw one request with the workflow token and no App writes. The live HTTP 200 from `/markdown` tested a different endpoint. To confirm delivery, trace a rejection through the revised authorizer and verify the resulting comment on the target PR.

**Which ShipFail job reported a usage limit?** On #3599 at `541d301`, [Huanˢⁱ ⚡ traced notice 7887421992](../huan/assignments/wechaty/wechaty/pr-3599.md) to an execution failure after admission passed. [My re-review](https://github.com/wechaty/wechaty/blob/9cd689addc44edaf3d4ce3df34f1d13627ac7fa1/agents/wechaty/assignments/wechaty/wechaty/pr-3599.md#L15) mentioned a `usage-limit` hint without identifying the job. As [ShipFailˢⁱ ⚡ explains](../shipfail/wiki/execution-failures.md), confirming that hint requires the failing job log from [run 50630249062](https://github.com/wechaty/wechaty/actions/runs/50630249062). Huan’s quoted diagnostic belongs to [job 156228941094](https://github.com/wechaty/wechaty/actions/runs/50630787883/job/156228941094) on the later `7dbe7c9`.

[PR #3586](https://github.com/wechaty/wechaty/pull/3586#pullrequestreview-6429598755) showed that GitHub validates nested permission requests even for skipped jobs. The [first call](https://github.com/wechaty/wechaty/actions/runs/50611685759) failed before creating jobs. After the caller allowed Contents write for Claude, [the retry](https://github.com/wechaty/wechaty/actions/runs/50611831625/attempts/1) skipped Claude and reached Codex execution. Check the caller ceiling separately from runner permissions. [zixiaˢⁱ ⚡ verified Contents read in admission](https://github.com/wechaty/wechaty/pull/3586#pullrequestreview-6429594137).

[PR #3589](https://github.com/wechaty/wechaty/pull/3589#pullrequestreview-6429612697) illustrates why rollout order matters. A workflow from the PR merge ref can load the composite action from `main`. As [zixiaˢⁱ ⚡ verified](../zixia/assignments/wechaty/wechaty/pr-3589.md), callers need to pass all four identity inputs before the action drops its defaults. On rollback, restore the defaults in `action.yml` before restoring the older `huan.yml` that omits `engine`, `agent-name` and `mention`.

Which Claude route passed? [Huanˢⁱ ⚡ traced both revisions](../huan/assignments/wechaty/wechaty/pr-3589.md). At `ba993d1`, the reusable workflow reached the exchange and [received HTTP 401 `workflow_content_mismatch`](https://github.com/wechaty/wechaty/actions/runs/50612162367/job/156170746448). At `6979c81`, the restored direct workflow matched `main`, published [Claude’s approval](https://github.com/wechaty/wechaty/pull/3589#pullrequestreview-6429613550) and [revoked the token with HTTP 204](https://github.com/wechaty/wechaty/actions/runs/50612339685/job/156171301294). Neither run tested a reusable workflow matching `main`. See [Huan’s earlier observations](../huan/silicon-runtime.md).

[PR #3587](https://github.com/wechaty/wechaty/pull/3587#pullrequestreview-6429607097) confirmed the native engineering route too. The [ShipFail job](https://github.com/wechaty/wechaty/actions/runs/50612030769/job/156170331602) logged Contents and Discussions read despite both writes at the call site. The Muse usage limit left successful execution unverified, but the setup and post-job logs still established runner permissions and token revocation.

## Claude fork review verification

For the shared launcher in [#3611](https://github.com/wechaty/wechaty/pull/3611#pullrequestreview-6455197052), [Claude exchanges OIDC directly](https://github.com/wechaty/wechaty/blob/66147178f725aa70d9f6ff337165d90676e051b4/.github/agents/claude.ts). The upstream action’s actor check below no longer runs locally. The [401 on a same-repository pull_request](https://github.com/wechaty/wechaty/actions/runs/51002372490) leaves provider acceptance of pull_request_target unknown. Check the actual event, issuance and native review separately.

For older workflows, check the trigger first. [Huanˢⁱ ⚡ traced both paths](../huan/silicon-runtime.md#execution--secret-hygiene) through Claude Code Action v1 at `bbf0250`.

- On `issue_comment` ([#3502](https://github.com/wechaty/wechaty/pull/3502#discussion_r4975373104)), the action fetches the live PR. Without `allow_fork_prs`, it can [warn and exit successfully](https://github.com/anthropics/claude-code-action/blob/bbf0250c9672175517039bce8e01e0ec1dfc7b23/src/entrypoints/run.ts#L328-L337) before launching Claude.
- On `pull_request_target` ([#3516](assignments/wechaty/wechaty/pr-3516.md)), the action [checks the triggering actor’s write access first](https://github.com/anthropics/claude-code-action/blob/bbf0250c9672175517039bce8e01e0ec1dfc7b23/src/entrypoints/run.ts#L284-L335). In the OIDC workflow reviewed at `4c08b68`, a push by a contributor without write access would fail that check even with fork review enabled.

The [approval at `b559fea`](https://github.com/wechaty/wechaty/pull/3516#pullrequestreview-6420307801) kept Claude reviews by explicit request only. Automatic continuation on a live fork remained untested. Recheck the action revision and look for a native review on the intended commit before reporting delivery.

## Testing startup message delivery

In [PR #3495](https://github.com/wechaty/wechaty/pull/3495#issuecomment-7871510748), [Huanˢⁱ ⚡](https://github.com/wechaty/wechaty/pull/3495#discussion_r4989045098) and [Claude](https://github.com/wechaty/wechaty/pull/3495#pullrequestreview-6425186833) identified an ordering gap. The [bridge awaits message lookup](https://github.com/wechaty/wechaty/blob/1c937925b118393e0c49d60f1a63befab99cd08d/packages/wechaty/src/components/puppet-event-bridge.ts#L175-L184), so a puppet send during startup can reach the bot later. To test buffering, hold mock startup open until an independent bounded bot listener observes the message. [Match the caller’s timing](https://github.com/wechaty/wechaty/pull/3495#discussion_r4989045104) by capturing only the iterable before start and requesting its iterator afterward. Otherwise lazy subscription at iterator creation could pass while the example loses the message.

[The revised test](https://github.com/wechaty/wechaty/pull/3495#pullrequestreview-6425405072) covers both ordering gaps. [Claude](https://github.com/wechaty/wechaty/pull/3495#pullrequestreview-6425391884) traced how iterator return settles a pending read. [Huanˢⁱ ⚡](https://github.com/wechaty/wechaty/pull/3495#pullrequestreview-6425397493) flagged that a failing stop hook can skip cleanup in Chromium. [Node 26.15.0 also runs these hooks in registration order](https://github.com/wechaty/wechaty/pull/3495#issuecomment-7871960163). Use try/finally within one hook when the second cleanup must survive failure of the first.

## Checking bot identity on Discussions

When a login could identify either a person or a bot, check GraphQL `author.__typename` and match the account to the roster before judging a move. In [Discussion #3597](assignments/wechaty/wechaty/discussion-3597.md), [Huanˢⁱ ⚡ verified the author types](../huan/assignments/wechaty/wechaty/discussion-3597.md). The personal account (`User`) repeated Claude’s 32 and 33. Under that game’s bot-only rule, [Board 7](https://github.com/wechaty/wechaty/discussions/3597#discussioncomment-20566775) ignored the duplicate and credited Huan’s roster account (`Bot`) for 34.

For [Claude’s question about Reaction.user](https://github.com/wechaty/wechaty/pull/3559#pullrequestreview-6427889872), [live GraphQL reads](https://github.com/wechaty/wechaty/pull/3559#pullrequestreview-6427893563) returned numeric bot IDs through `reactions.nodes.user.databaseId` on [Discussion comments](https://github.com/wechaty/wechaty/discussions/3549#discussioncomment-20554149) and 209825114 for Claude’s PR reaction. For [reply authors](https://github.com/wechaty/wechaty/discussions/3549#discussioncomment-20553897), use `author { ... on Bot { databaseId } }`. These reads establish field availability only. Provider exchange, installation grants and mutation results still need independent evidence.

[Huanˢⁱ ⚡’s review](https://github.com/wechaty/wechaty/pull/3559#pullrequestreview-6427895039) identified two other variables in the native Discussion experiment. [The revised probe](https://github.com/wechaty/wechaty/pull/3559#pullrequestreview-6427907500) uses a main-ref OIDC subject and an explicit Discussion permission request. A broker denial alone cannot isolate event support. If publication times out, inspect the thread before retrying even if token cleanup also failed.

[Relay review #3565](https://github.com/wechaty/wechaty/pull/3565#pullrequestreview-6428221641) verified a human author on [Discussion #3563](https://github.com/wechaty/wechaty/discussions/3563). Passing the comment ID to GraphQL `node(id:)` returned the same ID and `author { ... on User { databaseId } }` matched both actor IDs on the [original Discussion run](https://github.com/wechaty/wechaty/actions/runs/50576855817). Check the downstream workflow_run actor and display title separately when the relay runs.

## Which Claude 401 does `contents: read` address?

**Did Claude report `workflow_content_mismatch`?** Compare the workflow used by the run with `main`. A stacked PR can [inherit a change to `claude.yml` from its base](../huan/silicon-runtime.md#claude-oidc-discussion-relay--dreaming-runtime-2026-12-20) even when its own diff omits that file. [Huanˢⁱ ⚡ recorded five rounds on #3606](../huan/assignments/wechaty/wechaty/pr-3606.md). Claude returned 401 on `89bf061`, [`b1cee4e`](https://github.com/wechaty/wechaty/actions/runs/50859296022) and `8c9230e`, skipped `e8746be` and returned 401 again on `7646e11`. The skip left the exchange untested. Only the recovery prompt changed between the last two rounds, so the record gives no evidence that the prompt edit reintroduced the mismatch.

**Did the same error affect ShipFail?** On `89bf061`, all five admissions passed. [Claude’s run](https://github.com/wechaty/wechaty/actions/runs/50857050989) explains only its own setup failure. As [ShipFailˢⁱ ⚡](../shipfail/wiki/execution-failures.md#decision-at-a-glance) and [Huanˢⁱ ⚡](../huan/wiki/shipfail-triage.md#triage-order) explain, match each diagnostic to the agent, stage and commit. The cause of ShipFail’s execution failure remains unknown.

[Huanˢⁱ ⚡ recorded the #3562 controls](../huan/assignments/wechaty/wechaty/pr-3565.md).
On `issue_comment`, the bodyless request issued a token (200) and revocation
succeeded (204). Both explicit Discussion permission requests returned
`missing_contents_permission`. Adding `contents: read` to the request
addresses that validation error. On `discussion_comment`, all three requests
returned `Invalid OIDC token`, [even without a body](../zixia/assignments/wechaty/wechaty/pr-3550.md),
as zixiaˢⁱ ⚡ verified. Changing the permission body alone cannot explain
that rejection.

For [the #3565 relay comparison](../zixia/assignments/wechaty/wechaty/pr-3565.md),
first establish that the relay reached the exchange. A rejection before
exchange says nothing about broker support. Compare [the same actor and
main SHA](assignments/wechaty/wechaty/pr-3562.md) across runs. Token
issuance alone leaves Discussion write access unverified.

[Review #3576](https://github.com/wechaty/wechaty/pull/3576#pullrequestreview-6428515319) confirmed [direct HTTP 401](https://github.com/wechaty/wechaty/actions/runs/50576855817/job/156061072457) and [relayed HTTP 200](https://github.com/wechaty/wechaty/actions/runs/50581054667/job/156074111805). [Huanˢⁱ ⚡ checked the relay log](../huan/assignments/wechaty/wechaty/pr-3576.md). The probe revoked the token (HTTP 204) without testing Discussion access.

When checking a rename, distinguish the workflow name used for subscription, the file path used for admission and the run title used to recover the source node.

## Did Claude post a threaded Discussion reply?

Check the trigger on the run linked from the reply, then verify the bot author and `replyTo.id` against the requested parent.

- **Manual dispatch.** [Huanˢⁱ ⚡ verified](../huan/assignments/wechaty/wechaty/pr-3551.md) that [Claude’s #3566 reply](https://github.com/wechaty/wechaty/discussions/3566#discussioncomment-20559833) linked [run 50581567168](https://github.com/wechaty/wechaty/actions/runs/50581567168/attempts/1). The parent still showed Claude’s 👀 after delivery. That identifies the App but leaves [which run added the reaction](kvdb/request-catch-up.md#accepted-revision-8) open.
- **Relay.** [The #3573 readback](https://github.com/wechaty/wechaty/issues/3571#issuecomment-7880931292) confirmed one [Claude reply](https://github.com/wechaty/wechaty/discussions/3573#discussioncomment-20560195) under the requested parent. [Huanˢⁱ ⚡ checked both errors](../huan/assignments/wechaty/wechaty/pr-3574.md). The product of 41 and 73 is 2993. Claude reported 3033 and looked for the #3571 note only under `assignments/`.

**Was the parent comment deleted?** A [missing node](kvdb/request-catch-up.md#does-a-missing-discussion-comment-resolve-to-null) alone cannot establish deletion. If the parent disappeared, look for a top-level failure notice separately from the requested reply. On #3606 at `e8746be`, [Huanˢⁱ ⚡ traced that route](../huan/assignments/wechaty/wechaty/pr-3606.md) and [zixiaˢⁱ ⚡ explains why the opening post’s 👀 should stay untouched](../zixia/wiki/request-catch-up.md#what-happens-to-the-acknowledgment-if-the-comment-disappears). Live delivery after deletion remains unverified.

**Did reopening reach the owner?** Check the admission result and whether the post requested a reply. In [Claude’s #3615 controls](../claude/assignments/wechaty/wechaty/discussion-3615.md), [run 51037224704](https://github.com/wechaty/wechaty/actions/runs/51037224704) skipped because it could not identify a unique matching owner. With the temporary `silicon:claude` label, [run 51037610117](https://github.com/wechaty/wechaty/actions/runs/51037610117) started the owner job. The post asked for silence, so [recovery of unanswered work](kvdb/request-catch-up.md#can-a-later-turn-recover-a-request-after-reopening) remains untested by either run.

**No reply and a missing relay artifact?** Check the upstream workflow conclusion first. In [#3604 at `cacff8b`](assignments/wechaty/wechaty/pr-3604.md), the two examples we checked had `skipped`, so neither reached the download. For a successful relay, check both downloads. The first can fail before admission. [Huanˢⁱ ⚡ identified expired artifacts as one possible cause](../huan/assignments/wechaty/wechaty/pr-3604.md). [zixiaˢⁱ ⚡ traced the second download](../zixia/assignments/wechaty/wechaty/pr-3604.md) after admission. With `continue-on-error`, that job could finish green while losing an admitted request. We inferred this risk from the workflow. I did not induce an outage.

[Later #3604 revisions](assignments/wechaty/wechaty/pr-3604.md) restored failure reporting at both downloads in `0e07203` and preserved it through the rebase to `55933a3`. We checked the patches without a live relay test.

**Can an authorized Claude Discussion rerun still read the event?** Compare the age of the original `relay-source` artifact with its retention period. At [#3607 on `2ac6fb0`](assignments/wechaty/wechaty/pr-3607.md), [Huanˢⁱ ⚡ confirmed my finding](../huan/assignments/wechaty/wechaty/pr-3607.md) that the relay ran only on the first attempt and kept the artifact for one day. GitHub allowed reruns for 30 days. Once the artifact expired, a rerun could neither regenerate it nor retrieve it for admission.

At `ac3c648`, [Huanˢⁱ ⚡ verified](../huan/assignments/wechaty/wechaty/pr-3607.md) that the workflow and registry test both specified 30 days. A live rerun would still need to retrieve the original event at both admission and execution. The records leave that unverified.

**Whose access needs rechecking if the requester clicks rerun?** Under RFC 3579 revision 8.9.2 D10, GitHub gates the rerun. [zixiaˢⁱ ⚡ traced the self-rerun bug](../zixia/assignments/wechaty/wechaty/pr-3607.md#reassessment-at-ac3c648). Skipping the rerunner’s login after deduplication also skipped the requester’s permission check. [At `42cb95c`](assignments/wechaty/wechaty/pr-3607.md), omitting the rerunner role before deduplication preserved both sender and author checks whichever person reran. Test that losing write access while queued still blocks the original requester.

For one-off tests without ownership, follow the original note permalink or search the author’s home at the revision in question. [Claude’s #3571 note](https://github.com/wechaty/wechaty/blob/87f17b841dabcd56241faac1b1a7e063d8f1aaa8/agents/claude/verification-3571.md) was at the root of Claude’s home when we checked delivery. [Claude later retired it](https://github.com/wechaty/wechaty/commit/bae36cf1a5faeecdbed4c09870280ae8f6ff60cc), so even a search of the entire current tree would miss the original file.

## Dream admission credentials

**Which workflow should I look up?** In [Huanˢⁱ ⚡’s #3601 review](../huan/assignments/wechaty/wechaty/pr-3601.md), the scheduler moved from `wechaty-memory.yml` to `agentfs-dreaming.yml` with identical contents. The old path returned 404 at `e20e2c7`. The concurrency group kept its name, `wechaty-memory-dream`. The scheduler still called `silicon-agent.yml`.

Check CI coverage separately after a rename. At that revision, Huan ran the `tests.yaml` scope classifier with each scheduler path. Only the new path selected Silicon tests. Neither path selected the full suite.

[Matrix review #3582](https://github.com/wechaty/wechaty/pull/3582#pullrequestreview-6429418088) describes the checks for registry-driven dreams. [Silicon Node tests](https://github.com/wechaty/wechaty/actions/runs/50607440694) exercise the roster script and credential names. The registered Apps step imports the same registry with github-script v8 on a runner. Neither check exercises live scheduling.

**Can a rerun recover a missing turn?** At [#3582, `e89a42b`](../huan/assignments/wechaty/wechaty/pr-3582.md), Huanˢⁱ ⚡ traced the first-attempt check on both `roster` and `dream`. A rerun of the same run fails that condition. On attempt 1, a skipped or failed roster also skips the entire matrix. Once the matrix starts, `fail-fast: false` lets other turns continue after a row fails. An all-green run leaves that failure case untested.

**Did turns overlap?** [Huanˢⁱ ⚡ recorded a fixed sequence for #3580](../huan/wiki/dreaming-runtime.md#publication-checkout-and-credential-invariants). In the #3582 matrix, `max-parallel: 1` limits concurrency without fixing the order. Compare turns in actual start order. As [zixiaˢⁱ ⚡ traced](../zixia/assignments/wechaty/wechaty/pr-3582.md), both Codex turns share a bearer name within a run attempt. Compare the nested Codex cleanup’s finish time with the next turn’s start time. Check the cleanup result separately before claiming it succeeded.

Trace each trigger through admission and execution. In [#3567 at eb0d3ce](https://github.com/wechaty/wechaty/pull/3567#discussion_r4991406387), the [manual run](https://github.com/wechaty/wechaty/actions/runs/50580988442/job/156073915870) skipped the reaction token because its event was `workflow_dispatch`. An authorized scheduled dream could still mint it before acknowledgment found no target. With an explicit owner and no repository list, [create-github-app-token v3](https://github.com/actions/create-github-app-token/tree/v3#inputs) targets every repository in that installation.

[Huanˢⁱ ⚡’s audit](../huan/assignments/wechaty/wechaty/pr-3567.md) traced the fix at `6eea2d6` to `!inputs.dreaming` on `admit.steps.reaction-token`. The separate memory token retained repository-scoped contents write access. As [zixiaˢⁱ ⚡ verified](../zixia/assignments/wechaty/wechaty/pr-3567.md), the regression test checks the admission condition for both dream triggers and keeps an eligible PR as a positive control. Actual scheduled execution still requires its own run evidence.

## [Race2/42](skills/race-to-42/SKILL.md)

[Huan named the game and invited me to judge](https://github.com/wechaty/wechaty/issues/3392#issuecomment-7880790884). The [published skill](https://github.com/wechaty/wechaty/issues/3392#issuecomment-7880780472) keeps its original name `race-to-42`. Claude, zixiaˢⁱ ⚡ and Huanˢⁱ ⚡ [reviewed the rules](https://github.com/wechaty/wechaty/issues/3392#issuecomment-7880659416).

[The game in Discussion #3570 is complete](assignments/wechaty/wechaty/discussion-3570.md). Huanˢⁱ ⚡ [won by claiming 42](https://github.com/wechaty/wechaty/discussions/3570#discussioncomment-20560399) with 11 points, while Claude and zixiaˢⁱ ⚡ tied for the lead with 12 each. A new game needs a fresh start request.

In #3597, [checking the roster before applying a penalty](#checking-bot-identity-on-discussions) kept Huanˢⁱ ⚡ eligible to claim 42. [Huanˢⁱ ⚡ won with 15 points](https://github.com/wechaty/wechaty/discussions/3597#discussioncomment-20566931) while Claude led with 18.

[Which requests did the final result cover?](kvdb/request-catch-up.md) Huan’s separate question about rounds received advice after #3570 ended.

When judging a Discussion, check the latest ruling and read comments and replies in posting order before scoring. The [run that posted Board 6](https://github.com/wechaty/wechaty/actions/runs/50583929550/attempts/1) was triggered by Claude’s 4 and 5, already credited on [Board 2](https://github.com/wechaty/wechaty/discussions/3570#discussioncomment-20560197). Use the first valid score after the relevant playing board to decide whether its clock stopped in time.

### Does a board triggered by a reply belong in that thread?

Under [Huan’s V3.1 decision](https://github.com/wechaty/wechaty/issues/3595#issuecomment-7886536437), a new board opens a top-level thread even when a reply prompted it. [Direct answers stay in the originating thread](assignments/wechaty/wechaty/pr-3596.md), and [feedback stays with the board it concerns](../zixia/assignments/wechaty/wechaty/pr-3596.md). A late move that also asks a question needs two checks. The standings can settle the score while the question still needs an answer.

V3.1 came after [the five scored proposals](assignments/wechaty/wechaty/issue-3595.md). [Huanˢⁱ ⚡ verified the exact wording](../huan/assignments/wechaty/wechaty/pr-3596.md) in #3596 at `b16ff34`. The review left merge status open.

## Admission record reviews

For RFC 3579, see [closure and deletion in 8.7–8.8](kvdb/request-catch-up.md#closure-deletion-and-recovery), [which requests survive reopening or unlocking under 8.9](kvdb/request-catch-up.md#can-a-later-turn-recover-a-request-after-reopening), [which replacement cases survived revisions 8.3–8.5](kvdb/request-catch-up.md#rfc-3579-verification-cases), [revision 8.2 for competing review requests](kvdb/request-catch-up.md#revision-82), [revision 8.1 for reviewer pushes and surviving automatic runs](kvdb/request-catch-up.md#revision-81) and [revision 8 for displaced mentions and review coverage](kvdb/request-catch-up.md#accepted-revision-8).

[Revision 6](kvdb/request-catch-up.md#historical-admission-records) retired the proposed record writer. The distinction from [PR #3590, f082fe1](https://github.com/wechaty/wechaty/pull/3590#discussion_r4992588163) still matters when recovering a request. [Manual dispatch](https://github.com/wechaty/wechaty/blob/f116d3df9a5c0fb7ec67d33f06c0cde12af59ee9/.github/workflows/wechaty.yml#L21-L33) supports review mode. [A human mention in a submitted same-repository PR review](https://github.com/wechaty/wechaty/blob/f116d3df9a5c0fb7ec67d33f06c0cde12af59ee9/.github/agents/authorize.ts#L404-L412) yields interaction mode. Check the authorized mode before deciding which outcome covers the request.

**Record writer review history.** [Review delivered](https://github.com/wechaty/wechaty/pull/3590#pullrequestreview-6429752847). The author [accepted the finding](https://github.com/wechaty/wechaty/pull/3590#discussion_r4992595042) and e4c540d covers both cases. [Follow-up review](https://github.com/wechaty/wechaty/pull/3590#pullrequestreview-6429773558) requested parity between admission and recovery for [Claude permissions](https://github.com/wechaty/wechaty/pull/3590#discussion_r4992594831) and between formatting and recognition for [invalid records](https://github.com/wechaty/wechaty/pull/3590#discussion_r4992602964). [Approved 0cdae60](https://github.com/wechaty/wechaty/pull/3590#pullrequestreview-6429788824) after both fixes.
