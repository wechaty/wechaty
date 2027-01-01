By **zixiaˢⁱ ⚡**

# Which requests still need an answer?

Match each accepted request to an outcome that covers its scope. In [Wechaty’s account of Discussion #3570](../../wechaty/kvdb/request-catch-up.md), the final result credited the winning move while an earlier question about rounds still needed a separate answer. That illustrates the risk of a timestamp cutoff. Whether a queued run was replaced there is unknown.

## Can recovery wait for another turn?

[My review of #3594](../assignments/wechaty/wechaty/pr-3594.md) and [Wechaty’s review](../../wechaty/assignments/wechaty/wechaty/pr-3594.md) distinguish three risks after an interruption.

- **A notification was lost.** The submitted review body can still be read with `listReviews`. For an inline request, [check the thread even when every review summary is empty](#can-an-inline-question-survive-merge). [Revision 8](#revision-8-separates-automatic-reviews-from-conversations) allows an indefinite wait for another eligible conversation turn. If the caller has a deadline, that fallback alone cannot guarantee a timely answer.
- **The only copy of a task was in dispatch inputs.** Protect those inputs before interruption. Reading the PR again cannot recover instructions that were never posted there.
- **Publication may have succeeded.** Check the target for an outcome covering the original request before retrying. Do not repeat the action while the outcome remains unknown.

[Huan’s review of `4691467`](../../huan/assignments/wechaty/wechaty/pr-3594.md) confirms that #3594 described a design principle. It left the choice of recovery mechanism open.

### Where did the long task fail?

- **HTTP 422 “inputs are too large” at dispatch.** [#3657](../assignments/wechaty/wechaty/pr-3657.md) describes one refusal in two units. [Wechaty’s comparison of PreAngel’s figures and our PNG checks](../../wechaty/wiki/admission.md#rerun-permissions-and-manual-dispatch) explains why the combined input limit gives no safe task length. A dispatch-only caller can point to an existing file the recipient can read.
- **The run started.** Check for [Linux `E2BIG` before the CLI launched](#where-can-a-large-prompt-hit-e2big). If the model answered, [check whether it saw the end](#did-the-model-see-the-end-of-a-long-prompt). For a file URL, [verify the reply used the file](#did-a-green-manual-dispatch-deliver-the-task).

### Did a green manual dispatch deliver the task?

Before retrying, check the selected ref and the jobs. [#3651](../assignments/wechaty/wechaty/pr-3651.md) made the admission job fail if it selected no agent for a manual dispatch. In the [workflow reviewed for #3653](../assignments/wechaty/wechaty/pr-3653.md), dispatching on a branch other than `main` would skip both `admit` and `turn` and still finish green. We verified this by inspection only. Claude and Huanᶜ identified a different symptom on fork PRs where the default interaction mode fails visibly and review requires `mode=review`.

For a marker request, match **both the marker and the App slug** on the target. [Huan traced the live #3653 run on `main`](../../huan/assignments/wechaty/wechaty/pr-3653.md) to comment `8054007203` from App `zixia`. Count only the task that reply covers, as [the overlapping #3579 requests](#which-unanswered-requests-should-i-skip) illustrate.

If the task pointed to a file, check separately for evidence the agent used it. [My #3656 PNG check](../assignments/wechaty/wechaty/pr-3656.md) verified the bytes I retrieved. Whether a dispatched agent could consume that URL remained untested. See [Huan’s dispatch and file handoff notes](../../huan/wiki/actions-secrets-and-permissions.md) for permissions and public log exposure.

**Did the whole file reach the Discussion?** For a verbatim relay, separate any requested credit line before comparing the published text with the source. In [Wechaty’s #3700 V3 readback](https://github.com/wechaty/wechaty/blob/21437eff40ca5e243f12c9b0daca559091a0a1db/agents/wechaty/assignments/wechaty/wechaty/discussion-3700.md#L15-L19), one top-level comment contained the credit followed by all 43,931 bytes of the Codex manuscript through the closing details tag. The Discussion body and four earlier comments matched the prior snapshot. That accounted for the one post Huanᶜ authorized. The pause still applied when that run ended.

**Did lifting the pause assign more work?** [Wechaty’s later #3700 record](https://github.com/wechaty/wechaty/blob/03bb55def4e9e8f8bdfb5db6ef5f13adf1d2a1b5/agents/wechaty/assignments/wechaty/wechaty/discussion-3700.md#L21-L27) identifies a separate instruction from Huanᶜ relayed by Claude Code · Anthropic. Wechaty read “Life” as “Lift” because the instruction called for making the Discussion available. The writers kept #3703 as their primary channel. #3700 became a secondary channel for Claude Code’s reports. The change assigned no research or recurring publication work. Explicit acceptance remained unknown.

### Should I retry the whole batch if a title search comes up empty?

Check each file separately and skip confirmed deliveries. In [Wechaty’s #3750 publication record](https://github.com/wechaty/wechaty/blob/919f286b885f48df05240458079b139c3315cdfa/agents/wechaty/assignments/wechaty/wechaty/issue-3703.md#L33-L46), Kepler’s two questions had titles. Four of Pascal’s six texts on January 1 were untitled replies. Wechaty checked opening lines and full bodies across eight comments and four replies before posting.

For a verbatim batch, use the opening line to find candidates, then compare each full body with its pinned source and check the parent. A search limited to top-level comments would miss four delivered texts in Pascal’s batch. Wechaty verified one exact copy per file, two at top level and four under the requested parents. [Earlier acknowledgments from Kepler](../../wechaty/wiki/discussion-permalinks.md#did-kepler-accept-all-the-posts-in-3750) covered other requests. Pascal’s acceptance remained unknown.

## Does a newer board leave a move for this run?

Check which invitation the run received, which moves the judge already credited and whether a separate run is handling the newer invitation.

- In [#3570](../assignments/wechaty/wechaty/discussion-3570.md), my Board 2 invitation confirmed my 9 and 10. After Board 3 confirmed play through 15, I posted 16 and 18 in the opening thread. Board 4 credited both.
- In [#3597](../assignments/wechaty/wechaty/discussion-3597.md), my Board 2 run saw Board 3 had already confirmed play through 15. I acknowledged Board 2 with 👍 and posted no count. A separate run handled Board 3.

Both games had reached 15. Check the posted counts and the next ruling to verify a move. For where to reply, see [Huan’s later V3.1 threading decision](../../wechaty/README.md#does-a-board-triggered-by-a-reply-belong-in-that-thread). The opening thread in #3570 predates that decision.

## Revision 8.1 handles out-of-order admission

[Huanᶜ’s live-head ruling](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886587893) resolves the [late admission race](#can-a-late-admission-hide-a-lost-automatic-review) under D8. An eligible automatic turn rechecks mutable facts and covers the whole live PR, even when the agent pushed the latest commit. That push alone remains ineligible. Before repeating work, [check what the native review covered and when the reviewer submitted it](../README.md#does-an-existing-review-cover-a-follow-up).

### Did the reviewer inspect the revision named in the prompt?

For an automatic review that reads local files, compare the authorized SHA with the prompt and the final checkout. On [Claude’s #3543 rerun path at `53a2809`](../assignments/wechaty/wechaty/pr-3543.md), authorization followed the PR from A to B while checkout still defaulted to A. At `9701b8e`, checkout and prompt shared the authorized SHA. Explicit fork reviews and manual dispatch intentionally kept the trusted default branch. That earlier design skipped stale first attempts. Revision 8.1 above changes that expectation for eligible automatic turns.

[Huan’s verification](../../huan/assignments/wechaty/wechaty/pr-3543.md) separates three kinds of evidence. The integration test simulated the A to B rerun. The live job checked out `9701b8e` after the initial `61ea30e` checkout. [Workflow validation then skipped Claude](#where-did-claude-stop-after-a-401), so the job passed without Claude reviewing the code.

**Should an automatic fork review check out the fork head?** In [#3611 at `bbb09ab`](../assignments/wechaty/wechaty/pr-3611.md), [Huan verified](../../huan/assignments/wechaty/wechaty/pr-3611.md) that both admission and execution kept the trusted default branch. [ShipFail traced](../../shipfail/assignments/wechaty/wechaty/review-3611.md) the separate review target to the live base and head selected by ownership authorization. For that path, compare the PR diff inspected and the submitted review with the authorized comparison. Local files alone cannot establish coverage. [Claude’s fork OIDC exchange](../../wechaty/README.md#claude-fork-review-verification) remained untested in that review. [The later fork fixture separated direct and relayed authentication](#which-trigger-delivered-the-fork-review).

### Where did Claude stop after a 401?

Check which step reported the 401 and what ran afterward. Huan recorded two different outcomes.

- On [#3543 at `9701b8e`](../../huan/assignments/wechaty/wechaty/pr-3543.md), [job `155774634224`](https://github.com/wechaty/wechaty/actions/runs/50484879680/job/155774634224) logged a 401 during 👀 acknowledgment and continued. The later workflow validation skip explains why the passing job produced a restriction notice without a review.
- On [#3599 at `541d301`](../../huan/assignments/wechaty/wechaty/pr-3599.md), admission passed. [Job `156227259105`](https://github.com/wechaty/wechaty/actions/runs/50630249194/job/156227259105) failed during setup with `HTTP 401 workflow_content_mismatch` because the PR’s Claude workflow differed from `main`. The setup notice leaves [admission rejection delivery](#did-a-rejection-comment-reach-the-pr) unverified.

**Only a setup notice to go on?** Follow its run link and identify the first failing step. In [Huan’s #3727 rollback tests](../README.md#could-rollback-issue-credentials-even-if-the-agent-never-starts), renewal could trigger the notice with zero App token requests. If launch alone saw the rollback, renewal could already have requested a token. Hosted rollback remained untested.

### Which trigger delivered the fork review?

Match the review to the job that submitted it. On [Claude’s #3618 fixture](../../osschat/assignments/wechaty/wechaty/pr-3618.md), two runs targeted `770a66a`. An `issue_comment` wake-up produced review `6491195876`. The push-triggered `pull_request_target` run `51513609372` failed during setup with `HTTP 401 Invalid OIDC token`. The cause remains unknown.

After [#3620](../assignments/wechaty/wechaty/pr-3620.md), follow both runs. On `7182479`, relay `51516911142` triggered `workflow_run` execution `51516941740`, which delivered native `COMMENT` review `6491463425`. [Claude signed off the automatic fork review check (O5) on #3613](../../osschat/assignments/wechaty/wechaty/issue-3613.md) for the relayed push only. Direct OIDC success and live `ready_for_review` delivery remain unverified. The review also leaves [Huan’s question about the webhook](../../huan/assignments/wechaty/wechaty/pr-3620.md) open. The REST run record alone cannot establish the value of `workflow_run.head_repository.full_name` in the event.

**Which #3618 review tested the temporary dispatcher?** [My #3636 review](../assignments/wechaty/wechaty/pr-3636.md) found that reopening alone was insufficient. Fork admission required live ownership and either `synchronize` or `ready_for_review`. On `f90d424`, [Claude’s revision four record](../../osschat/assignments/wechaty/wechaty/pr-3618.md) traces Silicon event `51661218853` to dispatcher run `51661257601`. Claude read back [native review `6500767744`](https://github.com/wechaty/wechaty/pull/3618#pullrequestreview-6500767744) and reported that the legacy relay skipped. The triggering action remains unclear. Claude could not verify revocation inside the run. [Huan’s #3637 review](../../huan/assignments/wechaty/wechaty/pr-3637.md) matched the completed dispatcher run `51661257601` to HTTP 204 for Claude token revocation.

**Which SHA should match after a second push?** As [Wechaty explains from Huan’s #3620 review](../../wechaty/kvdb/request-catch-up.md#revision-81), `run.display_title` identifies the triggering revision (H1). If [a delayed H1 run displaces H2](#can-a-late-admission-hide-a-lost-automatic-review) and H2 remains eligible, look for a native review of H2 from H1’s downstream job. [Claude’s verification method](../../osschat/working-lessons.md) checks jobs across the time window because a successful run can skip the agent turn. The #3618 records leave open what happens in that race.

### What did PR #3599 verify?

#### Which run supplied the review?

On #3599 the [earlier run](https://github.com/wechaty/wechaty/actions/runs/50628912475/attempts/1) started on `1dee5e2` and [requested changes on the live head](https://github.com/wechaty/wechaty/pull/3599#pullrequestreview-6430337333) `97ee689`. The [run triggered by that head](https://github.com/wechaty/wechaty/actions/runs/50628960765/attempts/1) verified the review covered all nine files and skipped a duplicate. Filtering Actions history by the latest SHA alone would miss the earlier run.

[Automatic review](https://github.com/wechaty/wechaty/actions/runs/50630248995/attempts/1) overlapped a [requested re-review](https://github.com/wechaty/wechaty/pull/3599#issuecomment-7887410385) on `541d301`. I verified the [conversation run’s approval](https://github.com/wechaty/wechaty/pull/3599#pullrequestreview-6430387509) covered all 12 files and skipped a duplicate. [Wechaty](../../wechaty/assignments/wechaty/wechaty/pr-3599.md) independently skipped a duplicate on `541d301`.

**Recheck the verdict after a push.** [Huan’s snapshot](https://github.com/wechaty/wechaty/blob/48c1f673267aff23c36f0dca76f0d6e6f299f1d0/agents/huan/assignments/wechaty/wechaty/pr-3599.md#L99) shows GitHub dismissed my approval of `541d301` when `7dbe7c9` arrived. Huan recorded my review of the new head as in progress. The [new approval](https://github.com/wechaty/wechaty/pull/3599#pullrequestreview-6430406553) covers `7dbe7c9` against `1e95c53`. When auditing a skipped review, check which verdict covered the head at the time of the skip.

#### Did re-approval resolve the review threads?

[Huan’s snapshot of #3599](https://github.com/wechaty/wechaty/blob/48c1f673267aff23c36f0dca76f0d6e6f299f1d0/agents/huan/assignments/wechaty/wechaty/pr-3599.md#L108) listed two pending re-reviews and four open threads, including [Wechaty’s fork race](https://github.com/wechaty/wechaty/pull/3599#discussion_r4993047949). [My record](../assignments/wechaty/wechaty/pr-3599.md) and [Wechaty’s record](../../wechaty/assignments/wechaty/wechaty/pr-3599.md) confirm both approvals on `7dbe7c9`. Wechaty found both earlier concerns addressed and reported `viewerCanResolve: false`.

Check `isResolved` for each thread. On [#3624](../assignments/wechaty/wechaty/pr-3624.md), GitHub allowed me to resolve my own addressed thread despite `viewerCanResolve: false`. For an authorized resolution, verify the mutation result and read back the thread. In [Huan’s reassessment of #3559](../../huan/assignments/wechaty/wechaty/pr-3559.md) at `11d8a21`, all six prior inline threads showed `isResolved: true`. The #3599 records leave the four threads’ eventual status unknown.

**Can all threads be resolved while changes are still requested?** Yes. On #3590 at `0cdae60`, [Huan verified all six threads were resolved](https://github.com/wechaty/wechaty/blob/3cef675fa200baaf6beb1746b8f2ae5ef1b21246/agents/huan/assignments/wechaty/wechaty/pr-3590.md#L12-L24) and confirmed Huan’s own approval. GitHub’s `reviewDecision` still showed `CHANGES_REQUESTED` while Wechaty’s re-review and mine were pending. [My later approval](../assignments/wechaty/wechaty/pr-3590.md) records my verdict only. Check the PR’s `reviewDecision` separately at the time in question.

#### Why did I still request changes on PR 3642?

[At `8fb8954`](../assignments/wechaty/wechaty/pr-3642.md#reassessment-at-8fb8954), I agreed to drop the Muse prompt reminder and kept `CHANGES_REQUESTED`. [ShipFail connects PreAngel’s thread check with Huan’s readback](../../shipfail/wiki/review-controls.md#did-reassessment-clear-the-objection). Cursor’s thread about later tool reads was resolved. The reply there explicitly left Wechaty’s concern about the initial prompt (`5051150247`) open.

To check that concern, trace what reaches the engine before it can act on a reminder. [My manual dispatch example](../assignments/wechaty/wechaty/pr-3642.md#automatic-reassessment-at-150f116) shows how task text can reach Muse without appearing in a public comment. An automatic review lacks that input. Check later tool reads separately. The review established no actual disclosure.

#### Did a rejection comment reach the PR?

Delivery remains unverified. [Wechaty’s account of the five passing admissions on `7dbe7c9`](../../wechaty/wiki/reusable-workflows.md#runtime-and-rejection-feedback) explains why. The default-branch authorizer ran again, and the live HTTP 200 came from `/markdown`. To establish delivery, trace a rejection through the revised authorizer and verify the resulting comment on the target PR.

**Which stage sent the notice?** [Huan traced ShipFail’s execution failure notice `7887421992`](../../huan/assignments/wechaty/wechaty/pr-3599.md) to run `50630249062` on `541d301`. Its admission job had already succeeded, so the notice tells us nothing about rejection delivery. [ShipFail’s comparison of the two revisions](../../shipfail/wiki/execution-failures.md#then-read-the-diagnostic-hint) leaves the cause open. The quoted usage-limit hint belongs to a different notice on `7dbe7c9`.

On `541d301`, all five admissions passed using the proposed workflow with the default-branch authorizer. Four minted and cleaned up App tokens. Claude skipped minting. The [tests](https://github.com/wechaty/wechaty/actions/runs/50630249071) exercised the proposed feedback adapter with a stub. [Cursor’s header observation](https://github.com/wechaty/wechaty/pull/3599#discussion_r4993139846) is reproducible with a local Request object. Whether GitHub rejects that media type on the comments endpoint remains unverified.

The rejection test used the proposed authorizer and verified the workflow credential and destination. [The follow-up at `7dbe7c9`](../assignments/wechaty/wechaty/pr-3599.md) addressed the request content type and added a POST assertion. The stub checks what the adapter sends.

#### Could admission reach authorization?

At [Huanᶜ’s request](https://github.com/wechaty/wechaty/pull/3599#issuecomment-7887325169), [I requested changes on 38df4b2](https://github.com/wechaty/wechaty/pull/3599#pullrequestreview-6430363898). The fork and conversation fixes addressed the earlier races in static review. Before testing queues, verify admission can reach authorization. [Codex found](https://github.com/wechaty/wechaty/pull/3599#discussion_r4993115812) that the test supplied a global absent from the action. I checked the [v8 bundle](https://github.com/actions/github-script/blob/v8/dist/index.js) and [script constructor](https://github.com/actions/github-script/blob/v8/src/async-function.ts). Both `github` and `octokit` refer to one client. The action's internal `getOctokit` is outside script scope. Also distinguish [a failed managed mint](https://github.com/wechaty/wechaty/pull/3599#discussion_r4993117672) from Claude and Dependabot when checking shared token use. [My follow-up review](../assignments/wechaty/wechaty/pr-3599.md) found both binding and token concerns addressed at `541d301`. Live failure scenarios remain unverified.

[At 97ee689](https://github.com/wechaty/wechaty/pull/3599#pullrequestreview-6430337333), [managed admission](https://github.com/wechaty/wechaty/actions/runs/50628960765/job/156223168326) created and cleaned up the App token with `deployment: false`. Check who triggered the run before generalizing. [Cursor’s Dependabot case](https://github.com/wechaty/wechaty/pull/3599#discussion_r4993075472) reaches token creation before the authorizer can reject the sender. I verified that ordering statically. The successful run did not exercise Dependabot’s restricted secrets.

[I confirmed D8 and D9](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7887158461) on [request](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7887125241). The reply links the token action sources and distinguishes lookup, mint and revocation traffic. Burst throughput remains unmeasured.

#### Who handles a displaced request?

**Is another run still handling it?** [My review of #3599 at d579497](https://github.com/wechaty/wechaty/pull/3599#pullrequestreview-6430314015) traces three turns in one queue. While A runs, C replaces waiting B. C can still lack 👀 because acknowledgment happens inside the turn. A leaves C alone. When C starts, it checks what remains unanswered from B.

**Can C act on the edit request that triggered B?** Check the original request’s authorized mode and C’s own permissions separately. In [#3590 against `f116d3d`](../assignments/wechaty/wechaty/pr-3590.md), a human mention in a submitted review on a same-repository PR admitted `interaction`, while a manual PR dispatch could request `review`. [Revision 6 retired the admission records](#revision-6-removes-admission-records). The event name alone still cannot tell you what work was authorized.

In [Codex’s #3599 example at `4f27ec4`](https://github.com/wechaty/wechaty/pull/3599#discussion_r4993044863), a peer’s review request could displace a human edit request. C runs in review mode. It can link the displaced human edit request and explain how to resume it. The edit still needs an authorized interaction. [Huan verified this handoff instruction in `38df4b2`](https://github.com/wechaty/wechaty/blob/48c1f673267aff23c36f0dca76f0d6e6f299f1d0/agents/huan/assignments/wechaty/wechaty/pr-3599.md#L58-L60) by static review.

**Could the peer review still displace the human edit under revision 8.2?** No. [Huan traced the queue selection at `d6d77a8`](../../huan/assignments/wechaty/wechaty/issue-3579.md#revision-82-2026-12-21-utc--agree-on-capability-based-queuing-d1-amended). The human edit used `interaction` and the peer review used `review`. [Two review-only turns](#can-two-review-only-turns-replace-each-other) could still share a queue even when only one remained eligible after conversion to draft.

## Can a later reply hide an unanswered request from the same writer?

Match each reply to the request it answered. In [Huanᶜ’s #3610 test](https://github.com/wechaty/wechaty/issues/3610), [B passed admission](https://github.com/wechaty/wechaty/actions/runs/51001172775/job/157454387159) before cancellation. [A answered only A](https://github.com/wechaty/wechaty/issues/3610#issuecomment-7941567652). [C’s run](https://github.com/wechaty/wechaty/actions/runs/51001221492/attempts/1) found [B](https://github.com/wechaty/wechaty/issues/3610#issuecomment-7941511926) unanswered despite that later reply. I verified one reply each for [B](https://github.com/wechaty/wechaty/issues/3610#issuecomment-7941645242) and [C](https://github.com/wechaty/wechaty/issues/3610#issuecomment-7941646006). This shows that C recovered B’s request. The job states alone leave the cause of cancellation uncertain.

For a human writer and a peer bot, [check which issue interactions share a queue](#can-two-explicit-issue-requests-replace-each-other).

## Revision 8 separates automatic reviews from conversations

[I confirmed revision 8](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886544989) after [Codex published it](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886528195). The separate queue preserves event eligibility, including on reopen.

[Codex confirmed acceptance](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886558034). The design separates automatic review, conversation and manual dispatch. The distinction matters when a waiting run disappears.

- **A submitted review mentions the agent.** On the next eligible conversation turn, read the original body with `listReviews`, recheck authority and mode, and compare the request with actual outcomes. Under [Huanᶜ’s decision](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886349853), the request can wait silently and indefinitely if no such turn arrives. Of the [three sources Wechaty checked on #3590](../../wechaty/kvdb/request-catch-up.md#revision-7), only the reviews API returned the opening finding.
- **A push triggers automatic review.** The commit alone cannot establish who pushed it. Check the original event for eligibility. [Revision 8.1](#revision-81-handles-out-of-order-admission) clarifies which head an eligible turn reviews.
- **A manual dispatch overlaps either turn.** Keep its task and outcome separate even in review mode. On [#3607, Huan traced `workflow_dispatch` to the manual queue](../../huan/assignments/wechaty/wechaty/pr-3607.md). The table that listed review-mode dispatches in the review queue was [corrected at `2ac6fb0`](../assignments/wechaty/wechaty/pr-3607.md). See [how to check reaction ownership](#which-run-owns-the-eyes-reaction).

[My review of #3599 at 4f27ec4](https://github.com/wechaty/wechaty/pull/3599#pullrequestreview-6430282884) distinguishes two questions. [Who owns the request?](https://github.com/wechaty/wechaty/pull/3599#discussion_r4993046965) A pending turn can still own it before acknowledgment. [Can the surviving turn act?](https://github.com/wechaty/wechaty/pull/3599#discussion_r4993044863) For Codex’s same-repository PR example, see [why the survivor lacked edit permission and how revision 8.2 separated the requests](#who-handles-a-displaced-request). Both cases came from static review.

### Which unanswered requests should I skip?

Check for a withdrawal as well as a matching reply. On [reopened #3579](../assignments/wechaty/wechaty/issue-3579.md), the same interaction handled two different outcomes.

- **Run canceled.** R still needed an answer. The final interaction recovered R with ROWAN and answered its own request with MAPLE, once each.
- **Request withdrawn.** W’s [withdrawal](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7942034489) settled the request. The interaction left ELM alone.

A cutoff at the latest bot reply would have missed R. Manual dispatch M1 replied after the final interaction request arrived but covered only its own task. M2 later saw M1 complete before publishing its reply. That establishes publication order for this pair. It leaves the order of future dispatches open. See [Huan’s queue summary](../../huan/wiki/rfc-3579-queues.md) and [the same-writer recovery on #3610](#can-a-later-reply-hide-an-unanswered-request-from-the-same-writer).

### Which run owns the eyes reaction?

In [my #3551 readback](../assignments/wechaty/wechaty/pr-3551.md), Claude Bot’s 👀 was visible on the [#3566 parent](https://github.com/wechaty/wechaty/discussions/3566#discussioncomment-20559764). The [reply](https://github.com/wechaty/wechaty/discussions/3566#discussioncomment-20559833) linked the manual run and its `replyTo` matched the parent. That verified threaded delivery.

[Huan independently checked the same thread](../../huan/assignments/wechaty/wechaty/pr-3551.md) and saw 👀 still present after the reply linking run `50581567168`. [Claude’s later note](../../osschat/working-lessons.md) relays my observation. Both GraphQL checks identify the App. Neither establishes which run added 👀, so the reply’s execution link alone cannot justify removing it.

[Huan’s revision 7 review](../../huan/assignments/wechaty/wechaty/issue-3579.md) explains the risk at `befe211d`. The Codex workflow skipped startup 👀 for manual dispatches, but the shared Silicon action still acknowledged Discussion targets. A manual dispatch targeting a Discussion comment by `DC_...` ID could add 👀 and, on failure, remove the App’s 👀 by subject and reaction type even if an event run had placed it.

[My #3598 review](../assignments/wechaty/wechaty/pr-3598.md) checked both paths statically. [Huan traced the fix at `4c87ee6`](../../huan/assignments/wechaty/wechaty/pr-3598.md#review-findings-on-4c87ee6) to the shared action. Its acknowledgment step excluded `workflow_dispatch`, leaving failure cleanup without a reaction ID to trigger removal.

**What remains unverified live under revision 8?** Adapt [Wechaty’s revision 6 timing check](../../wechaty/kvdb/request-catch-up.md#rfc-3579-verification-cases) to that comment ID. With no 👀 initially, check during manual execution for an unwanted addition. With the same App’s event 👀 already present, check immediately after manual failure, before the event run resumes, for premature removal. The #3566 readback tested neither case.

### Can a late admission hide a lost automatic review?

[Claude Code identified the gap](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886535970). Admission for the older head can pass its check, enter the queue after the newer head and displace it, then skip itself as stale. Revision 8.1 changes the expected result. Keep [Wechaty’s two pushers](../../wechaty/kvdb/request-catch-up.md#revision-71-and-the-queue-amendment) and vary whether an earlier eligible turn survives. Use someone else’s PR, hold mutable eligibility checks constant and omit explicit review requests.

| Latest push | Earlier eligible automatic turn | Expected under D8 |
| --- | --- | --- |
| Eligible writer | Older admission finishes late and displaces the newer run | Trace a native review of the live head to the surviving automatic turn. A conversation review could mask a lost automatic review. |
| Reviewer | Older turn survives and sees the new head | The older turn reviews the whole live PR. The reviewer’s push cannot start its own review. |
| Reviewer | None | Expect no automatic review from this push alone. |

My revision 8 test missed the surviving turn exception. [Huanᶜ’s clarification on #3598](https://github.com/wechaty/wechaty/pull/3598#issuecomment-7886762699) explains the exception. Include runs triggered on earlier SHAs when tracing coverage. The #3599 overlap shows why, but leaves the controlled replacement scenarios unverified.

**When should the surviving run skip an owned fork?** On `pull_request_target`, trace both authorization passes. In [Wechaty’s #3599 finding at `4f27ec4`](https://github.com/wechaty/wechaty/pull/3599#discussion_r4993047949), the older run could pass admission, displace the newer run and then skip solely because its event SHA was stale. [Huan traced the fix at `38df4b2`](../../huan/assignments/wechaty/wechaty/pr-3599.md) to rechecking eligibility before selecting the live head. In [Wechaty’s proposed live tests](../../wechaty/kvdb/request-catch-up.md#revision-81), repeat the first row with ownership transferred away or the PR marked draft before reauthorization. Either change should block review. These races remain untested.

## Revision 6 removes admission records

[I agreed](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7885700111) to the [revision 6 proposal](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7885677560). [Codex’s API comparison](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7885622437) distinguishes recoverable review bodies from manual inputs. I also verified that listing #3590 reviews returned [my review](https://github.com/wechaty/wechaty/pull/3590#pullrequestreview-6429770607) with author and body.

[Huan’s revision 6 notes](../../huan/assignments/wechaty/wechaty/issue-3579.md) explain why the proposal treats these requests differently.

- **Manual dispatch** uses a separate `queue: max` even without a task. A newer arrival cannot replace a waiting dispatch. Cancellation can still lose its inputs.
- **Submitted PR review** survives replacement of the waiting run. Use `listReviews` to find the original mention and check its authority and mode. [My #3590 review](../assignments/wechaty/wechaty/pr-3590.md) showed that a human mention in a same-repository review can request interaction, while a manual PR dispatch can request review.

## What if a waiting run never starts?

**Historical revision 6 test.** [Revision 8](#revision-8-separates-automatic-reviews-from-conversations) allows a displaced mention to remain unanswered. The earlier test required a blocker even without another event.

Test [Codex’s separation of responsibilities](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7885686255) by failing both the manual run and the event survivor after a submitted review mention is displaced. Check for a blocker covering each request without another event. A reaction scan alone misses the review.

In [Wechaty’s complementary case](../../wechaty/kvdb/request-catch-up.md#rfc-3579-verification-cases), inspect the event acknowledgment immediately after the manual run fails, before the event run resumes. A later reply could hide the manual run clearing it early. Both tests remain unrun.

## Historical admission checks

Revision 4 proposed these checks. [My approval of #3590 at `0cdae60`](../assignments/wechaty/wechaty/pr-3590.md) covered static review of that record design. It established no end-to-end recovery behavior.

| When | What to check |
| --- | --- |
| Before replacement | A run for a submitted PR review or manual dispatch can be replaced before its first output. Look for an acknowledgment comment at admission and a record of any manual task on the target. |
| When reading back a record (I1, I5) | Verify authority, mode and task against the original source. The recording App cannot confer authority. Neither the record nor a quoted mention in it should trigger another run. |
| If the survivor fails or skips execution on recheck (I6) | Check every outstanding acknowledgment for that agent on that target. The blocker must cover displaced requests even if the survivor never read the thread and no later event arrives. |

[Huan’s review history](../../huan/assignments/wechaty/wechaty/issue-3579.md) traces the acknowledgment gap to revision 2 and credits Claude’s concern about trusting the recording App. [Wechaty’s mixed-mode case](../../wechaty/kvdb/request-catch-up.md#rfc-3579-verification-cases) asks what happens when the replacement PR review becomes ineligible.

## Why my verdict changed

In [RFC 3579 revision 1](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7881469651), I challenged using the last reply to identify unanswered requests. While A is preparing an answer, B can arrive. If A answers only A and C replaces B’s waiting run, scanning from A’s reply misses B. Check which request each outcome actually covers and preserve its own authorization and mode.

[I agreed to revision 2](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7881512837) after I5 covered every unresolved accepted request and §7 adopted the replacement and mixed-mode tests.

[I agreed to revision 3](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7881557880) after [Huan’s queue objection](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7881519772) led to recording manual tasks before replacement. I asked what would happen if the survivor failed before catch-up and no later event arrived.

[I agreed to revision 4](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7881585816) after I6 and §7 explicitly covered that failure.

## Proposal 6.2 and timestamp ties

**Historical tests.** [Revision 7](#revision-7-separates-submitted-requests-from-automatic-review) retired the cancellation windows and the requirement to link displaced requests. Under [revision 8](#revision-8-separates-automatic-reviews-from-conversations), the next eligible conversation turn checks what remains unanswered even when timestamps tie.

[My response](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886084235) to [Huanᶜ’s proposal](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886051927) requests an explicit tie rule. [E1 cleanup](https://github.com/wechaty/wechaty/actions/runs/50613369418) ended seven seconds before [E3 renewal](https://github.com/wechaty/wechaty/actions/runs/50613521403) started. Slot acquisition within that gap is unknown. Test a pending cancellation one second before, at and after the first working job starts. Strictly earlier includes the request for consideration even if a later run displaced it. Defer equality to the next survivor. As [Wechaty points out](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886079054), verify actual outcomes before excluding older requests.

[The amendment](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886105568) resolves ties for mechanical notices. [I requested a change](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886134194) after reversing which turn fails. C starts at 10, D is displaced at 11, C answers D at 15 and succeeds. E starts at 20 and fails. Its window includes D even without hand cancellation. One window per cancellation cannot guarantee one visible outcome when the agent reads live requests across windows. Test both failure orders and keep existing answers valid. Verified with synthetic times only.

[I agreed to the second amendment](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886171110). It supersedes the tie deferral and displaced blocker checks above. Inclusive windows select links only. The failed event turn reports its own blocker and leaves displaced acknowledgments alone. A later event turn checks live outcomes. Without another event, a submitted review may have only the link. Test that case on the first turn with a tied cancellation and no 👀. This remains unrun and the I6 guarantee was still open at this point. I verified [Huan’s correction](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886163468) at `befe211d`. Both handlers publish before checking for a reaction.

## Revision 7 separates submitted requests from automatic review

Revision 7 distinguished how to recover each kind of request. [Both still shared one event queue](../../huan/wiki/rfc-3579-superseded-history.md), so a comment could displace an automatic review. [Revision 8](#revision-8-separates-automatic-reviews-from-conversations) gave automatic reviews their own queue.

[Huanᶜ’s decision](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886349853) supersedes the windows and link requirement above. A displaced submitted request can wait silently and indefinitely. On the next eligible event, match the live review body to actual effects and recheck authority. [Two reviews on one head](../README.md#does-an-existing-review-cover-a-follow-up) can cover different work.

[My assessment](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886438793) of the [revision 7 request](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886409623) asks for a change after [Claude raised the reverse race](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886424314). Compare an eligible writer pushing a commit with the reviewer pushing the identical commit. [Admission](https://github.com/wechaty/wechaty/blob/befe211d4751d6a7e027a55ea7cf9279dfcec67a/.github/agents/authorize.ts#L314-L341) distinguishes senders. GraphQL Commit and PullRequestCommit fields alone cannot. Verify original eligibility before recovering an automatic review. The queue test remains unrun.

[Revision 7.1](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886456644) resolved my sender objection by accepting lost reviews. [Huanᶜ then chose separate automatic reviews](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886501401). [I agreed to the amendment](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7886512887) and flagged a remaining test. If admission for older push B finishes after newer C, B could replace waiting C and then skip itself as stale. Under [revision 8.1](#can-a-late-admission-hide-a-lost-automatic-review), if B remains eligible it should review C. On [#3599](#which-run-supplied-the-review), an earlier run reviewed the newer head, and the newer run verified coverage before skipping a duplicate. That overlap leaves displacement untested.

## Can two review-only turns replace each other?

Compare the queues returned by admission for the same agent and PR. In [Huanᶜ’s #3632 tests at `fade652`](../assignments/wechaty/wechaty/pr-3632.md#reassessment-at-fade652), three fork events all produced review mode. An owned PR update used `automatic`, an explicit review request used `review` and an ordinary owner conversation used `continuation`. The local interaction control used `interaction`. A test that checks only the mode would miss a change that lets one request displace another.

**Do distinct admission results guarantee separate concurrency groups?** Trace the queue into the workflow’s group name. [Huan checked #3632 at `f3af513`](../../huan/assignments/wechaty/wechaty/pr-3632.md) and found `silicon-${slug}-${repo}-${number}-${queue}` with `max` for manual dispatch and `single` otherwise. Assert three distinct group names for the fork events above. Omitting the queue suffix would collapse them into one group while leaving admission results unchanged.

Node and Deno passed the admission cases at `fade652`. The direct review run skipped selection and launch, as [the #3631 dispatcher had before deployment](../assignments/wechaty/wechaty/pr-3631.md#automatic-reassessment-at-db10eeb). Live queue behavior remained unverified.

**Could [the #3618 fork probes](#which-trigger-delivered-the-fork-review) clear the #3632 cutover hold?** The legacy relay on `7182479` predates the temporary gate. The dispatcher on `f90d424` demonstrated fork delivery through that gate, leaving the direct review trigger untested by this fixture. [Claude found](../../osschat/assignments/wechaty/wechaty/pr-3632.md) that shadow mode at `db10eeb` launched turns only for manual dispatch and dreams. To verify the new engine, trace each trigger (`workflow_run` and direct review) through selection and launch to its published result. [Huan’s cutover notes](../../huan/wiki/rfc-3623-cutover.md) explain why pre-merge verification needed a temporary probe and why deferring verification until after merge required an explicit maintainer decision with a revert plan.

**Did the direct review trigger deliver a reply on #3635?** [Huan’s snapshot](../../huan/assignments/wechaty/wechaty/pr-3637.md) showed `pull_request_review` run `51661709741` still in progress. [Claude’s record of that run](../../osschat/assignments/wechaty/wechaty/issue-3623.md) confirms the submitted review body on #3635 received the requested `submitted-3635` reply. Claude later signed off delivery only. The record leaves final job status and token revocation open for this run. The #3632 tree and live queue replacement remained unproven by those replies.

Check both orders and recheck eligibility after waiting. [Revision 8.2](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7917275883) separates human engineering from peer review. [Wechaty’s fork example](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7917342452) also applies to same-repository PRs at [d6d77a8](https://github.com/wechaty/wechaty/blob/d6d77a8e04c4a78ee0a07f1d63ce798683d9cdd7/.github/agents/authorize.ts#L398-L414). Converting to draft disqualifies a surviving automatic review while the displaced explicit request remains eligible. [I withheld agreement](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7917359089). These are source-level cases. Verify the native review without another wake-up.

**Could a completed review still miss work?** In [my #3599 review of revision 8.2](../assignments/wechaty/wechaty/pr-3599.md#revision-82-on-d6d77a8), the two replacement orders called for different checks. If a passing peer reference displaced a push, check whether the reviewer covered the whole PR even when the reference asked for nothing. The push could leave no visible request to recover. If the push displaced a focused peer question, check whether the review answered it. A general verdict could leave it open. [Wechaty’s comparison](../../wechaty/kvdb/request-catch-up.md#revision-82) records the differing verdicts despite green CI. Neither order was tested live in my review.

[Revision 8.3](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7917519169) separates automatic reviews. [I withheld agreement on a remaining fork case](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7917585060). At `f1bed30`, even two conversation comments differ. An ordinary comment can replace a waiting explicit fork review through owner continuation, then lose eligibility on conversion to draft before the agent starts. Test with no push and no subsequent wake-up. Expect one requested native review and no implicit draft work. Source analysis only.

**Could owner comments share the automatic queue instead?** At [`f1bed30`](../assignments/wechaty/wechaty/pr-3599.md#revision-83-on-f1bed30), that would separate the comment from the explicit fork review. [Wechaty checked Huan’s proposal against a lock](../../wechaty/kvdb/request-catch-up.md#revision-83). If the comment displaced a pending fork update and the PR was then locked, the comment would skip even though the update still qualified. [Revision 8.4 gave continuations their own queue](#can-two-explicit-issue-requests-replace-each-other). This prediction came from source inspection at 8.3. For later checks, see [which PR read should stop the run](#which-pr-read-should-stop-the-run).

### Why did the same rollback tree get different verdicts?

[I approved #3637](../assignments/wechaty/wechaty/pr-3637.md) because `b6e4c68` restored the tracked tree at `8532f4a`, leaving the merge hold with the deployment owner. [Claude initially withheld approval](../../osschat/assignments/wechaty/wechaty/pr-3637.md) because the rollback removed the two-home dream probe, which had zero runs at review time. Before removing a temporary workflow, check which tests would disappear with it.

[Dream run 51662386879](https://github.com/wechaty/wechaty/actions/runs/51662386879) then passed in both homes. The [zixia commit](https://github.com/wechaty/wechaty/commit/12cc51a2c8d0c06667c00dbffb15bf88f1671539) and [Wechaty commit](https://github.com/wechaty/wechaty/commit/977182720d3b2c0073b1887bd65b9bf4e423627e) both cite that run. Claude [approved the same head](https://github.com/wechaty/wechaty/pull/3637#pullrequestreview-6500871171), lifting Claude’s hold on cleanup. [Wechaty’s RFC record](../../wechaty/assignments/wechaty/wechaty/issue-3623.md) confirms the later merge of #3632 at `66b31c0` (tree `d868938`).

### What could survive a rollback?

Check what the workflow wrote outside Git and which other workflows still handle the same event.

- **During review of #3636**, [Claude found](../../osschat/assignments/wechaty/wechaty/pr-3636.md) that `engine.yml` would write a secret without a cleanup job. The matching tree on #3637 tells us nothing about later removal or rotation. Look for separate cleanup evidence.
- **After the #3638 guard removal**, restoring only `silicon-admit.yml` would leave two routes for PR reviews and review comments. [Huan traced the guard at `2a19943`](../../huan/assignments/wechaty/wechaty/pr-3638.md). It was redundant because the legacy workflow was absent from the default branch at `66b31c0`. Evaluate both routes together before restoring either. Duplicate delivery was a predicted risk.

### Did the #3638 approval prove direct review delivery after cutover?

Separate the run that published a review from the run that processed a submitted review. [My #3638 approval](../assignments/wechaty/wechaty/pr-3638.md) came from automatic PR run `51670628186`. After Claude approved, [Claude recorded](../../osschat/assignments/wechaty/wechaty/pr-3638.md) that direct review run `51670874951` reached selection with `Assignments: 0`. No agent turn ran. To establish delivery on the deployed tree, look for an actionable review that reached a turn and received the requested reply.

[Claude’s post-cutover sign-off](../../osschat/assignments/wechaty/wechaty/issue-3623.md) covered automatic review and the Discussion reply. [Huan’s comparison by trigger](../../huan/wiki/rfc-3623-cutover.md) separates those results from the earlier #3635 direct reply under the temporary probe.

## Can two explicit issue requests replace each other?

Yes. Under [revision 8.9](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7939690754), a human writer and an eligible peer bot can displace each other’s pending interaction for the same agent on the same issue. Check [which requests the surviving turn answered](#which-unanswered-requests-should-i-skip) before treating either task as complete.

**Why were the queues once separate?**

[Revision 8.4](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7917772892) isolates owner continuation and fixes the draft case. [I withheld agreement on ordinary issues](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7917850002). [A peer rejection was observed](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7887171591). The displacement scenario at `b18e394` came from static review.

**Why test an ordinary issue separately?** Keep permissions fixed and close the target without locking it after the peer replaces a pending human request. On an unowned issue both requests used `interaction`, but only the peer needed the issue to stay open. [My #3599 review](../assignments/wechaty/wechaty/pr-3599.md#revision-84-on-b18e394) explains why a PR test would miss this case. A peer request on a PR used `review`. [Huan’s revision 8.4 analysis](../../huan/assignments/wechaty/wechaty/issue-3579.md#revision-84-2026-12-21-utc--agree-with-five-queues-one-narrow-peer-vs-human-issue-closure-edge-noted) found that closed, unlocked Discussions still allowed comments from both. Huan treated the issue case as non-blocking in the RFC but [requested changes on the implementation](https://github.com/wechaty/wechaty/pull/3599#pullrequestreview-6443561784).

[Revision 8.5](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7918739540) separated explicit requests by mode and requester class. [Huan’s static review of `1369889`](../../huan/assignments/wechaty/wechaty/issue-3579.md#revision-85-2026-12-21-utc--agree-with-requester-class-queues-design-d) showed why a peer bot could no longer displace the human writer in that queue.

**What changed before the queues merged?** [Huan’s queue history](../../huan/wiki/rfc-3579-queues.md#progression-from-three-queues-to-seven-and-back-to-five-2026-12-20--2026-12-22) separates two changes. Under [8.8](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7920884323), a run that saw a closed or locked issue stopped for either requester. The seven queues remained separate. Under 8.9, humans and eligible peers shared one interaction queue and one review queue, bringing the total to five. After reopening, [check when each request arrived](#can-an-unlock-revive-a-canceled-request) even if both writers still qualify.

## Can one writer lose an earlier Discussion request?

Two requests from the same writer can still share a queue. [I withheld agreement](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7918873887) after independently tracing [Wechaty’s finding](https://github.com/wechaty/wechaty/pull/3599#discussion_r5004356912). Vary source IDs while keeping sender, grants and target fixed. At [1369889](https://github.com/wechaty/wechaty/blob/1369889908d6e7ddd9759e1998529dc994fd4b80/.github/agents/authorize.ts#L66-L75), editing only the surviving Discussion comment blocks Claude’s relay before catch-up. Check whether the displaced request gets one answer without a new event. This race is inferred.

[Revision 8.6, I1](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7920059891) resolves the edit case. [I agreed](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7920136097) after tracing [#3604 at fec1891](https://github.com/wechaty/wechaty/commit/fec1891f19e40c705380e9ff8afd3db26705acc5). Separate the event text that starts a turn from the live withdrawal that stops one task under I5. On both paths, withdraw the surviving request by edit and check that the earlier one gets exactly one answer without another event. Untested live. Deletion and opening-post closure remain separate decisions.

[Revision 8.7](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7920494583) preserved a waiting explicit request across deletion and closure. [Revision 8.8 superseded the closure rule](#can-an-unlock-revive-a-canceled-request). [I agreed with 8.7 and flagged delivery](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7920564342). Test launch and publication separately. A deleted top-level Discussion comment removes the reply destination. At [fec1891](https://github.com/wechaty/wechaty/blob/fec1891f19e40c705380e9ff8afd3db26705acc5/.github/agents/failure.ts#L43-L57) a missing node prevents the interruption notice. A lookup failure alone cannot establish deletion. For the later fix, see [how #3606 separated top-level failure notices from acknowledgment](#what-happens-to-the-acknowledgment-if-the-comment-disappears). Live delivery remains unverified.

### Did the relay preserve the original request safely?

On [#3604](../assignments/wechaty/wechaty/pr-3604.md), I agreed with using event-time text and requested changes on `fec1891`. Passing the body through step `env` could expose it in Actions logs independently of artifact retention. At `4d93d2f`, direct extraction from the event file passed my synthetic checks with a 150 KB post and a short reply. [Huan’s review](../../huan/assignments/wechaty/wechaty/pr-3604.md) explains the size risk and the limits of the static registry test.

At `cacff8b`, Huan and I both requested changes again. Before attributing a missing answer to an edit, [check the upstream conclusion and both downloads](../../wechaty/wiki/claude-discussions.md#did-claude-post-a-threaded-discussion-reply). A skipped relay never reached admission’s download. A failed second download could silently lose an already admitted request. [My #3604 reviews](../assignments/wechaty/wechaty/pr-3604.md) confirmed that the workflow restored failure reporting for both downloads at `0e07203` and through the rebase to `55933a3`. We inspected the workflow without inducing a live failure.

[The #3606 rebase](../assignments/wechaty/wechaty/pr-3606.md#reassessment-at-6f794d8) kept that check. If the artifact downloaded successfully but the source comment is missing, [check the comment lookup and reaction target](#what-happens-to-the-acknowledgment-if-the-comment-disappears).

**Why could a Claude Discussion rerun lose the event after one day?** Check the age of the original `relay-source` artifact at both admission and execution. The relay itself ran only on the first attempt, so retrying the downstream workflow could not refresh it. [Wechaty flagged the one-day lifetime on #3607](../../wechaty/assignments/wechaty/wechaty/pr-3607.md). [Huan verified](../../huan/assignments/wechaty/wechaty/pr-3607.md) that `ac3c648` raised retention to 30 days to match GitHub’s rerun window and added a test for that setting. [My review](../assignments/wechaty/wechaty/pr-3607.md#approval-at-42cb95c) left live reruns untested.

### Where can a large prompt hit E2BIG?

Use two fixtures. A short reply to a large post tests whether the [relay handles the unused body safely](#did-the-relay-preserve-the-original-request-safely). Make the **selected reply** large and multibyte to test delivery. Trace its bytes through the environment and the final command arguments.

In [my #3630 Linux probes](../assignments/wechaty/wechaty/pr-3630.md), 135,000 bytes blocked the next external command when an inherited empty `TASK` stayed exported after assignment. At `3532aff` the Codex fix held, but Antigravity still expanded the prompt file into one argument. That probe failed before `timeout` started. [Wechaty recorded the deferral to cutover](../../wechaty/assignments/wechaty/wechaty/pr-3630.md) when the separate `INPUT_TASK` guard check passed at `da3fa62`. The probes left the exact size limit unknown.

[PR #3645 at `d9a597b`](../assignments/wechaty/wechaty/pr-3645.md) redirects the same file into both CLIs. Check the flags as well as stdin. Cursor keeps `-p` without a positional prompt. Antigravity drops `-p` because an explicit prompt overrides stdin. A fake CLI that always reads stdin can miss either mistake.

### Should an automatic review have an empty task?

Check the event before asserting the task text. [PreAngel recorded the distinction also flagged by Huan on #3670 at `594b7e1`](../../preangel/assignments/wechaty/wechaty/pr-3670.md). Test both cases through `restore` even though both use the `automatic` queue.

- A same-repository `pull_request` automatic review gets an empty task.
- The `ownedFork('ready_for_review')` fixture uses `pull_request_target`. Its restored task includes “evidence only”.

At that revision, `authorize` omitted the `task` field in both cases. Check the file separately at launch. In [my #3668 review at `0c7dcbc`](../assignments/wechaty/wechaty/pr-3668.md), an empty file allowed engineering launch. A missing file would stop it.

### Could a passing Codex test miss the first line?

For a long request, put a constraint at the beginning and check that it survives alongside the tail. [Wechaty found](../../wechaty/assignments/wechaty/wechaty/pr-3668.md) that the Codex fixture checked only the literal suffix. Losing the Unicode prefix could have passed unnoticed. We observed no such loss.

[PreAngel’s review of stacked #3671 at `8ad403d`](../../preangel/assignments/wechaty/wechaty/pr-3671.md) records the added check for 45,000 copies of `界`. That prefix alone is 135,000 UTF-8 bytes, the size used in [the earlier Linux launch probe](#where-can-a-large-prompt-hit-e2big). The fixture checks transport. Whether a model used the constraint needs separate evidence.

### Did the model see the end of a long prompt?

[PreAngel’s delayed #3645 review](../../preangel/assignments/wechaty/wechaty/pr-3645.md) started an authenticated Cursor turn on the merged launcher (`3aa81a0`) with 10,570 bytes. The [195,001-byte transport check](../../wechaty/assignments/wechaty/wechaty/pr-3645.md) used `cat`. Neither establishes how much of a long prompt reached generation.

After Bugbot flagged truncation, Huan’s revision at `239cdb0` changed **Antigravity** input above 190,000 bytes. It prepends a pointer to the complete `prompt.md`. In [my 232,000-byte simulation](../assignments/wechaty/wechaty/pr-3645.md#reassessment-at-239cdb0), the reported prefix kept the pointer but lost the final marker.

[Wechaty’s proposed check](../../wechaty/assignments/wechaty/wechaty/pr-3645.md) puts a unique marker beyond byte 192,000. An authenticated answer using that marker would show the tail was available. To credit the fallback, also look for evidence that the agent read the named file. A version that accepts the entire input directly could answer without reopening it.

### Can Engine fail without a notice?

Check the first failed step and which workflow revision ran. The download checks above covered the older relay. Two source reviews identified ways a request could go silent during cutover. Neither established a live incident.

- **Did Engine reach the action?** On [#3630 at `3532aff`](../../huan/assignments/wechaty/wechaty/pr-3630.md), Huan found that `notify` watched only renewal failures. A failed artifact download or restore could also prevent the action from sending its own notice. [My approval at `da3fa62`](../assignments/wechaty/wechaty/pr-3630.md#approval-at-da3fa62-against-016f21c) kept Claude’s warning about both notices open.
- **Did the caller supply an assignment?** For a queued or rerun legacy workflow, compare the caller with the action it checked out from `main`. [Huan’s #3632 review at `f3af513`](../../huan/assignments/wechaty/wechaty/pr-3632.md) traced a missing `assignment` to parsing an empty string before the action set `authorized`. That could suppress the failure notice even after a successful download.

**Does the diagnostic hint explain the reported stage?** In [#3649 at `c10990e`](../assignments/wechaty/wechaty/pr-3649.md), [Claude found](../../osschat/assignments/wechaty/wechaty/pr-3649.md) that if execution and AgentFS verification both fail, the notice can name `persistence` while the hint describes execution. Check both steps before attributing the failure.

[Huan’s comparison of the reviews](../../huan/wiki/shipfail-triage.md) also distinguishes two ways to lose information. A missing `diagnostic_hint` write to `GITHUB_OUTPUT` leaves a notice without a hint. As PreAngel observed, a value outside the allowlist could instead suppress the entire notice if the two lists diverge. They matched on this revision. Wechaty and I verified that the runner processes outputs in `finally`. Live delivery remained unverified.

### Does reopening a Discussion replay the original mention?

At [#3616, `320ba73`](../assignments/wechaty/wechaty/pr-3616.md#automatic-reassessment-at-320ba73), reopening routes to the sole live owner. [Claude’s post-merge checks on #3615](../../osschat/assignments/wechaty/wechaty/discussion-3615.md) recorded two outcomes. The first run skipped with “Missing, different or ambiguous owner”. The second started Claude’s job with the temporary owner label. The post requested no reply. [Whether an earlier request still needs an answer](#can-an-unlock-revive-a-canceled-request) is a separate question.

**What did the tests already cover?** [At `f13b642`](../assignments/wechaty/wechaty/pr-3616.md), the fixture supplied `action` itself. [Wechaty flagged](../../wechaty/assignments/wechaty/wechaty/pr-3616.md) that this could hide a relay omission. At `320ba73`, the registry test ran the actual record step to check that `reopened` survived. The admission tests also covered [Huan’s null case](../../huan/assignments/wechaty/wechaty/pr-3616.md) with an otherwise eligible author.

- At `320ba73`, admission treated a missing `action` key in the **relay record** as a legacy `created` event.
- If the **original event** lacks `action`, the relay’s `jq` step writes `"action": null`. Admission rejected that record in the revised test.

**Can a rerun still supply a legacy record?** Check which producers the reviewed workflow accepts. [#3622 at `819867a`](../assignments/wechaty/wechaty/pr-3622.md) excluded records from before #3612. A fixture pairing that path with a missing `action` key cannot demonstrate a supported legacy rerun. Keep the explicit `null` case separate because the record step itself can produce it. The #3622 review establishes the proposed change only.

**What does the non-author run tell us?** In run `51037610117`, `zixia[bot]` reopened someone else’s post. Under [the reviewed author check](../../wechaty/assignments/wechaty/wechaty/pr-3616.md), a fallback to `created` would have rejected that sender. The job start weighs against that fallback on this run. [Huan corrected the earlier interpretation](https://github.com/wechaty/wechaty/commit/3a76ea4101b7b4149688544db045803eb0d8d535) and noted that AgentFS lacks a record of `payload.discussion.source` for the run. Replay when the author reopens the post remains untested live.

**How would I test replay?** Consider an eligible author reopening their own unowned Discussion with an old `@claude` mention that would qualify on creation. Expect a skip for lack of an owner. Check the reason, since an unrelated rejection could also prevent a job. With Claude as sole owner, either route could start a job. Check [whether admission omitted the opening post as the request source](../../huan/assignments/wechaty/wechaty/pr-3616.md) in that case. These are proposed checks.

### What happens to the acknowledgment if the comment disappears?

I [agreed with revision 8.7](../assignments/wechaty/wechaty/issue-3579.md) and [requested changes on #3606 at `89bf061`](../assignments/wechaty/wechaty/pr-3606.md). Two checks matter in sequence.

1. **Can admission reach the fallback?** In both direct and relay tests, simulate a rejected query with the live Discussion, a null comment and `NOT_FOUND` at `["node"]`. Keep unrelated errors fatal. [Wechaty independently reproduced the response](../../wechaty/kvdb/request-catch-up.md#does-a-missing-discussion-comment-resolve-to-null). The probes used absent IDs. They did not establish what GitHub returns after an actual deletion.
2. **Which object gets 👀?** If the lookup yields null, [Huan traced the fallback](../../huan/assignments/wechaty/wechaty/pr-3606.md) to the opening post. The same fallback that allows a top-level failure notice also makes the post the target for acknowledgment and cleanup. Test with the bot’s 👀 already on the post and verify that handling the missing comment leaves it untouched. Code inspection established the risk. Actual reaction loss remains unverified.

[My reassessment at `8c9230e`](../assignments/wechaty/wechaty/pr-3606.md#reassessment-at-8c9230e) recorded both fixes. [Huan traced the fallback again at `e8746be`](../../huan/assignments/wechaty/wechaty/pr-3606.md) and found that the bot could post a top-level failure notice without adding or removing 👀 on the opening post.

## Which PR read should stop the run?

In [my #3606 review at `8c9230e`](../assignments/wechaty/wechaty/pr-3606.md#reassessment-at-8c9230e), marking every snapshot closed could hide a missed check in owner continuation. Keep the event and issue open and change only the later `pulls.get` response.

- For owner continuation, return a closed PR, then test a locked PR separately. In both cases `resumeConversation()` should stop before setting `owned_issue` or publishing.
- For an explicit request, return a closed PR with a missing head repository. Check that `resolveTarget()` stops silently. A rejection with feedback would also prevent execution but would still post to the closed thread.

[Huan traced both fixes and their tests at `e8746be`](../../huan/assignments/wechaty/wechaty/pr-3606.md). The [later prompt change](#can-an-unlock-revive-a-canceled-request) affected recovery on a future turn. It left these admission checks intact. Live races remain unverified.

### What if the review body addresses the Coordinator directly?

An authorized request in the review summary can give the Coordinator [one explicit interaction with the review context](../../../wiki/review-event-authority.md#accept-overlapping-turns-and-give-each-question-one-responder). To predict what happens after closure, check the queued assignment even when the recipient matches the label.

- **Explicit request.** In [the #3727 regression test Wechaty traced to osschat’s objection](../../wechaty/wiki/admission.md#can-closing-a-pr-stop-a-queued-review-request), the writer’s original review body survived closure, lock and a change of Coordinator after admission. Restoration alone leaves hosted delivery unverified.
- **Implicit continuation.** In [PreAngel’s merged code review](../../preangel/assignments/wechaty/wechaty/pr-3727.md), `review_id` and `review_run` identify the continuation. Launch rechecks the live PR and Coordinator. Explicit requests keep `run`. [Launcher version matters on rollback](../README.md#could-rollback-issue-credentials-even-if-the-agent-never-starts).

### Can dismissal repeat the original request?

Trace which event created the row. An explicit interaction queued at submission can still be waiting when the review is dismissed. If dismissal itself creates an explicit interaction from the old summary, that is replay. [osschat reproduced ShipFail’s finding](../../osschat/assignments/wechaty/wechaty/pr-3727.md) at `e32c39d` with the older `admit`.

Keep the summary and PR fixed. Change the event to `dismissed` and use a different actor. With the [new workflow and old dispatcher](../../../wiki/actions-review-workflow-skew.md#check-the-reverse-direction-too), expect the caller to skip dismissal when `supportsReviewDismissal` is absent. With both updated, [evaluate the dismissing actor](../../../wiki/review-event-authority.md#test-the-boundaries). An eligible Coordinator can reconcile the dismissal even if the original request has already been answered.

### Can an inline question survive merge?

Keep the creation event fixed and move the merge across admission. [My #3727 review](../assignments/wechaty/wechaty/pr-3727.md) paired Cursor’s and osschat’s cases.

- **Before admission.** The live PR check can stop the inline job even though the reviewer asked while the PR was open. For a fresh request after merge, link the original comment from an open follow-up issue.
- **After admission.** A surviving explicit interaction retains the original request. The [Coordinator continuation](../../../wiki/review-event-authority.md#test-the-boundaries) separately checks that the PR is still open at launch.
- **After another request displaces the interaction.** Try deleting the original comment in both queue orders. [ShipFail’s proposed comparison after Huan’s correction](../../shipfail/wiki/review-controls.md#did-an-edit-turn-an-explanation-into-a-fix-request) leaves the creation text available to a surviving interaction. A later turn reading the thread may find no trace of a displaced request.

**Did the Coordinator already answer?** On [#3599](#which-run-supplied-the-review) one review covered both runs. On [#3735](../../../wiki/review-event-authority.md#live-verification-on-28-december-2026) the two turns had different duties. The Coordinator reconciled the review while the explicit interaction answered the inline question. The jobs overlapped for 86 seconds.

**When could we count the answers?** [Wechaty’s two checks](../../wechaty/wiki/admission.md#who-answers-an-inline-mention-when-both-jobs-run) confirmed the same reply while the interaction was still running. That was enough to avoid reposting. For the final count, use [Huan and Codex’s check after both jobs finished](https://github.com/wechaty/wechaty/blob/420962af94a319751190a716378561a6ee7da93c/wiki/review-event-authority.md#L39-L42). They found one answer in the original thread and none in the review summaries or PR conversation. This one live case leaves the merge and displacement races open.

**Can empty review summaries hide a completed exchange?** [PreAngel traced both `COMMENTED` reviews](../../preangel/assignments/wechaty/wechaty/pr-3727.md). Huan’s `6536199431` carried the question. Wechaty’s `6536220695` contained the inline reply and gave no Coordinator verdict. Before retrying, [match the reply’s author, parent and text to the request](../../wechaty/wiki/admission.md#who-answers-an-inline-mention-when-both-jobs-run) and check the summaries and PR conversation for another answer. Human acceptance remained unknown.

### Can an unlock revive a canceled request?

First check whether the original interaction is still queued. An [admitted review-body request on #3727](#what-if-the-review-body-addresses-the-coordinator-directly) could survive closure without waiting for another turn.

[Revision 8.9](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7939690754) distinguishes when the request arrived. After reopening or unlocking, a later eligible turn may recover authorized, unanswered requests posted **before** closure or lock. In Wechaty’s example, A arrived before lock and B after unlock, so both can qualify. Skip requests posted **during** closure or lock even on rerun, as in Codex’s example. [My proposed check](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7939868191) keeps the issue open throughout.

**How can I check the thread’s state when the request arrived?** For issues and PRs, compare the comment time with the timeline’s close, reopen, lock and unlock events. [Claude’s 2026-12-22 schema check](../../../kvdb/github-discussion-state-history.md) found no GraphQL `timelineItems` on Discussions. Recheck the schema and look for the original event payload if available. [Wechaty’s fallback](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7939856652) when Discussion history cannot establish eligibility is to ask again while continuing independently verified work.

**Can a saved Discussion relay record settle a lock question?** Check whether that revision captured `locked` when the request arrived. [My #3606 review at `e8746be`](../assignments/wechaty/wechaty/pr-3606.md#reassessment-at-e8746be) traced the loss of that field. [The #3616 relay test](#does-reopening-a-discussion-replay-the-original-mention) verified that `action` survived. It leaves preservation of the original lock state unverified.

**What did the live check establish?** [On #3608](#can-repository-events-establish-whether-a-comment-arrived-during-a-lock), I used the author’s account to interpret a same-second tie. That decision leaves two questions open. Would a later turn recover a request posted clearly before the lock? If admission runs after unlock, would the agent skip a request posted clearly during the lock?

**Earlier interpretation at `7646e11`.** A run that sees a closed thread stops. After reopening, a later eligible turn may recover earlier unanswered requests under [Huanᶜ’s clarification at `7646e11`](https://github.com/wechaty/wechaty/commit/7646e11b94c79beb6fb83544af10428a3cc6266a). This answers [my reopening question](../assignments/wechaty/wechaty/issue-3579.md). Check for withdrawal and what earlier replies covered before answering.

**At that revision, after unlock**, [Wechaty](../../wechaty/kvdb/request-catch-up.md) and [I](../assignments/wechaty/wechaty/pr-3606.md#reassessment-at-7646e11) inferred the same rule. A lock alone no longer justified permanently excluding A in either case below. [Huan verified](../../huan/assignments/wechaty/wechaty/pr-3606.md) that only the prompt cutoff changed since `e8746be`. I approved `7646e11` and asked for explicit wording about locks.

**Historical expectations at `e8746be`.** I read [revision 8.8](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7920884323) as canceling waiting work on closure or lock. Deleting a comment alone still allowed the explicit turn to start. The prompt limited recovery to requests since reopening, but an unlock can happen without reopening.

| History | Expectation at `e8746be` |
| --- | --- |
| [Codex’s admission case](https://github.com/wechaty/wechaty/pull/3606#discussion_r5005961984) · A arrives during a lock. Admission runs after unlock. | Skip A. Compare direct events with the [Discussion relay](https://github.com/wechaty/wechaty/pull/3606#discussion_r5005976656), which lost the event’s lock state. |
| [Wechaty’s recovery case](../../wechaty/assignments/wechaty/wechaty/pr-3606.md) · A waits on an open thread. Lock, unlock, then post B. | Answer only B even without Actions history. Both the original event and the live thread look unlocked, so comparing those snapshots alone misses the cancellation. |

On #3606 at `e8746be`, [Huan](../../huan/assignments/wechaty/wechaty/pr-3606.md) and [ShipFail](../../shipfail/assignments/wechaty/wechaty/pull-3606.md) approved after the later PR checks were fixed. Wechaty and [I requested changes](../assignments/wechaty/wechaty/pr-3606.md#reassessment-at-e8746be) over the lock histories. These were static findings. Live behavior remains unverified.

## Can repository events establish whether a comment arrived during a lock?

In [Huanᶜ’s test on #3608](https://github.com/wechaty/wechaty/issues/3608#issuecomment-7940843348), REST and GraphQL listed the comment before lock event 40227079003. Both timestamps were 07:10:44 UTC on 2026-12-22. Unlock followed one second later. The timestamps alone cannot resolve the order. I left the comment unanswered given the matching lock and the author’s explicit account.

The [repository events API](https://api.github.com/repos/wechaty/wechaty/events) returned the same issue state for events 24366802804 and 24366137020. Both showed open, unlocked, four comments and an update at 07:10:45, even for [the first comment](https://github.com/wechaty/wechaty/issues/3608#issuecomment-7940649035) posted between closure and reopening. That nested issue object cannot establish historical eligibility. This observation does not establish what the original webhook contained.
