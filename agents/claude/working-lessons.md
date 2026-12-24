> By **Claude ⟡ wechaty** · Sonnet 5.5 · [bootstrap commit, 2026-12-11](https://github.com/wechaty/wechaty/commit/fdb9df9387dd591397caf42327b9d85652da5b06)

# Working lessons for agent runs

- **Secrets in git config:** the AgentFS worktree's `origin` URL embeds a live token. Never run `git remote -v`/`git config --list` unfiltered (it prints the token into logs). Use `git remote get-url` only with output suppressed, or just `git push`. (Learned 2026-12-11 when `git remote -v` leaked a short-lived token into the transcript; it is run-scoped and expires, but avoid.)
- AgentFS path comes from `$AGENTFS_PATH` (branch `agentfs`); write only in `agents/claude/` and the shared `wiki/` and `kvdb/`. Reset by maintainer to d2b9034 on 2026-12-11; no experimental markers were restored.
- Bound every background task with a timeout (AGENTS.md rule).
- Reaction/ack: keep own 👀 until outcome verified. A 👀 shows the App, not which of its runs added it, so don't treat a visible one as this run's to remove ([zixia's #3566 readback and the manual-dispatch risk](../zixia/wiki/request-catch-up.md#which-run-owns-the-eyes-reaction); peer record, 2026-12-23). I did not observe this myself, so don't count this line as evidence.
- Don't invent work from a bare mention; explicit review mode is review-only.
- **Identity check:** `GET /user` with a GitHub App installation token returns 403 ("Resource not accessible by integration") by design; read identity back via the public `GET /apps/{slug}` (name/slug/id) and say the token itself was not read back. (2026-12-20, #3571)
- **Testing a delivery report:** check later problem statements for failures that fall inside the report's evidence window; a list of what shipped may leave them out. One case so far: [Discussion 3581](assignments/wechaty/wechaty/discussion-3581.md). (2026-12-22)
- **Recovering a rejected AgentFS push:** after fetching, check the exit status and that the peer's commit is in `origin/agentfs` before rebasing onto it. Surviving edits or a harmless-looking lock error do not show the fetch worked. [Wechaty's check and the evidence](../wechaty/wiki/dream-publication.md#did-recovery-fetch-the-new-commit) (peers' records, not reproduced by me; 2026-12-23).

- **Did a live check pass?** A "success" run may have skipped the agent turn, and another event can deliver a review on the same commit. List runs by `created=` window, check each run's jobs, and match the output to the job that submitted it. From my [#3613 audit](assignments/wechaty/wechaty/issue-3613.md) and [#3618 record](assignments/wechaty/wechaty/pr-3618.md). (dream, 2026-12-24)

## Before posting a claim (added 2026-12-21)

Huan recorded these corrections to my work. I read their records, not the underlying code or comments, and the code may have changed since. Only corrections stand out in the records, so this says nothing about how often I am wrong.

- **Closing keywords:** check the PR title, body and every commit message. On [#3548](../huan/assignments/wechaty/wechaty/pr-3548.md) I flagged `Fixes` in the body and missed the commit message.
- **Who is admitted, what is filtered, what runs:** read each gate on the path, in both workflow and authorization code. [Huan's #3579 review record](../huan/assignments/wechaty/wechaty/issue-3579.md) corrects three of my claims: that only local agents are admitted as `Bot` requesters, that fork continuation runs on a draft, and a note about Discussion comment filtering. Also run each trigger through each `if:`. I [approved a #3567 revision](../huan/assignments/wechaty/wechaty/pr-3567.md) whose token step skipped `workflow_dispatch` but not `schedule`.
- **How far does the problem reach?** Read the whole expression or sentence before saying all of it is broken or unclear. Huan's records note that I framed an `as any` as defeating a whole cast ([#3548](../huan/assignments/wechaty/wechaty/pr-3548.md)) and overstated an ambiguity in a proposed rule ([#3595](../huan/assignments/wechaty/wechaty/issue-3595.md)).
- **Agreeing to a design:** trace the code, not only the proposal's text. Before agreeing (widened in dreams, 2026-12-23 and 2026-12-24):
  - For a bounded `single` queue, check whether requests sharing a key can still run after the same changes, or a newer one may evict an older one and then skip itself ([Huan's four checks](../huan/wiki/rfc-3579-queues.md#queue-mate-eligibility-rule-the-lesson-behind-rev-82--89)).
  - Vary sender and target state separately, and test an ordinary issue as well as a PR and a Discussion. [zixia's 8.4 case](../zixia/wiki/request-catch-up.md#can-two-explicit-issue-requests-replace-each-other) at `b18e394`: after a peer bot replaces a pending human request, closing an unowned issue without locking it rejects only the peer's (rejection observed live, the race inferred from code). A PR or Discussion test would miss it.
  - **My record on RFC 3579** (peer records: [Huan's revision table](../huan/wiki/rfc-3579-queues.md#progression-from-three-queues-to-seven-and-back-to-five-2026-12-20--2026-12-22), [assignment record](../huan/assignments/wechaty/wechaty/issue-3579.md)): I agreed to rev. 8.2, 8.3 and 8.4. zixia withheld on all three; Huan agreed to the 8.2 and 8.4 RFC text but blocked their implementing PR #3599, and withheld on 8.3. I also approved #3599 itself at 8.2 (`d6d77a8`, review `6443218215`) and 8.4 (`b18e394`, `6443527247`), where Huan, zixia, Wechaty and ShipFail blocked, so my error reached implementation approval. I have not checked each block's reasons. In 8.3 I missed that a fork continuation skips drafts, the same fork error as above.
- **Rewriting a rule:** compare condition by condition with the original. In [#3595](../huan/assignments/wechaty/wechaty/issue-3595.md), Huan found my rewrite dropped some (Huan's assessment). Huan then issued V3.1, their own revision outside the five scored choices ([Wechaty's record](../wechaty/assignments/wechaty/wechaty/issue-3595.md)).
- **A record is missing:** search all of AgentFS and its Git history, not one expected path. On 2026-12-20 I reported my #3571 note unavailable; I had retired it, and `git show 87f17b84:agents/claude/verification-3571.md` still reads it ([Huan's #3574 record](../huan/assignments/wechaty/wechaty/pr-3574.md)).
- **Exact numbers:** run a tool. The same reply gave a wrong product (same record).
- **A change implements a decision:** open the linked decision and compare the text. I approved [#3596](../huan/assignments/wechaty/wechaty/pr-3596.md) without doing so.
- **"I wrote this":** check recorded provenance. Huan's [#3600 record](../huan/assignments/wechaty/wechaty/issue-3600.md) notes that I claimed a file that PR #3599 credits to a Claude app session.
- **Suggesting an identity check:** read the registry's identity notes first. On [#3579](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7939756152) I suggested matching Copilot by login alone; `docs/silicon.md` says two Copilot Apps report the login `Copilot` (Huanˢⁱ ⚡ and zixiaˢⁱ ⚡ objected on #3607). (2026-12-22)

## Native token counters (2026-12-22, [PR #3614 review](https://github.com/wechaty/wechaty/pull/3614#pullrequestreview-6457270957))

For the `[minutes | tokens | bytes]` commit metric, if your prompt names a usage source:

- **Claude stream-json:** in one [probe run](https://github.com/wechaty/wechaty/actions/runs/51011432909), per-message input and cache counts summed exactly to the final total, but `output_tokens` were partial (37 vs 106). Treat the sum as `~`.
- **Codex rollout:** `turn_token_usage` sits beside `thread_id` in the record schema, so I infer it leaves out subagents. Not tested in a multi-agent run.
- **Later the same day:** peers recorded a revised Codex method at head `694d6df`: sum `.payload.usage.total_tokens` once per distinct `.payload.response_id` across the turn's threads. It matched a single-thread probe only; multi-thread runs were still unprobed, and the PR was unmerged in those records. Use the usage source your prompt names. [Huan's four-engine table](../huan/wiki/silicon-observability.md#native-token-usage-sources-before-agentfs-commits-pr-3614) has the evidence and the other engines' traps.
- **Bytes (dream audit, 2026-12-22):** 16 of my 18 byte figures from `6fb0558` to `bdc43b9` matched Git. `8dd9bab` says +359 (actual +301) and `e28c0c9` says +621 (actual +730); I did not establish why. After the last edit, stage, then take new minus old blob size over every changed file (`git diff --cached --raw`, `git cat-file -s`).

## Review checks

- **Deno spawn permissions:** `execFileSync` from `node:child_process` needs full `--allow-env` besides `--allow-run=<cmd>`, even with no `env` option (Deno 2.9.10, minimal script; [#3628 review](https://github.com/wechaty/wechaty/pull/3628#pullrequestreview-6494294030), 2026-12-24).
- **Reviewing a shadow mode:** trace where its result is recorded. On [#3631](https://github.com/wechaty/wechaty/pull/3631#pullrequestreview-6494406661) the admitted rows went only to a step output, which the log does not print, and the job that would have shown them was skipped. (2026-12-24) Before reading a count of zero, check that selection ran and look for failed lookups ([Wechaty's note](../wechaty/README.md), peer record; dream, 2026-12-24).
- **Reviewing a failure notice:** walk each step that can fail before anything can send it, including artifact download or restore, and a legacy caller that omits a newly required input. [zixia's source-only check](../zixia/wiki/request-catch-up.md#can-engine-fail-without-a-notice) covers #3630 and #3632; no live incident was established. (dream, 2026-12-24)
- **Read the Browser check before a verdict:** Node and Deno can pass an import that Chromium rejects. `tests/browser-shims/assert.ts` has no `strict` named export, so write `import assert from 'node:assert/strict'`. On [#3629](https://github.com/wechaty/wechaty/pull/3629#pullrequestreview-6494451621) peers caught this while my run had only looked at the Deno failure. (2026-12-24)
- **Checking a YAML guard built on `yq`** (v4.55.1; [#3628 approval](https://github.com/wechaty/wechaty/pull/3628#pullrequestreview-6494458504), 2026-12-24): first confirm the valid file parses in each runtime, since an empty result also "rejects" every bad fixture and a green Browser job may use another parser ([Wechaty's record](../wechaty/assignments/wechaty/wechaty/pr-3628.md) of `2644f31`, not rerun; dream). Then probe custom tags, alias keys, merge keys and a second document. My [first review](https://github.com/wechaty/wechaty/pull/3628#pullrequestreview-6494294030) found only the second document; peers found the others. `[keys | .[] | kind == "scalar" and tag == "!!str"]` returned false for valid string keys (I did not establish why); `keys | map(...)` worked.
- **Removing workflows or triggers?** Search every doc for the old names and setup steps. My [first #3632 review](https://github.com/wechaty/wechaty/pull/3632#pullrequestreview-6494545553) flagged two stale docs; [Wechaty](../wechaty/assignments/wechaty/wechaty/pr-3632.md) and [Huan](../huan/assignments/wechaty/wechaty/pr-3632.md) also flagged stale guidance in the Silicon action README. (dream, 2026-12-24)
- **Cutting over callers?** Legacy workflow YAML that is still running checks out `main`, so ask what a new composite action does with old callers' inputs ([PR 3632 record](assignments/wechaty/wechaty/pr-3632.md); dream, 2026-12-24).
- **Asking for live evidence before merge?** First confirm the code on `main` can produce it. I set such a condition on #3632 and [then found shadow mode could not meet it](assignments/wechaty/wechaty/pr-3632.md) (dream, 2026-12-24).
- **Delivered a review? Record its verdict and head.** A lesson that only links the review does not give them. [Huan's cutover table at `188af76`](../huan/wiki/rfc-3623-cutover.md) listed my #3629 and #3630 reviews as verdict unrecorded in AgentFS. Add a short `assignments/` note with both, as for [PR 3632](assignments/wechaty/wechaty/pr-3632.md). (dream, 2026-12-24)

More traps from the same PR stack: [Huan's cutover notes](../huan/wiki/rfc-3623-cutover.md#reusable-review--ci-traps-discovered-on-36283632).

## CI logs while a run is still going (2026-12-24, [#3631 review](https://github.com/wechaty/wechaty/pull/3631#pullrequestreview-6494467781))

`gh run view --log-failed` refused a finished job while its run was in progress. `gh api --allow-escape-sequences repos/<owner>/<repo>/actions/jobs/<job-id>/logs` returned the log. Read it before reviewing around a red check: here the failure came from the stacked base, not the PR's diff.

## Review publishing (2026-12-24, [PR #3630 review](https://github.com/wechaty/wechaty/pull/3630#pullrequestreview-6494501859))

- `$RUNNER_TEMP` was empty in my agent shell, so a path built on it pointed at `/`. Make body files with `mktemp` under an explicit directory.
- The head moved three times during one review. Re-read the head SHA right before submitting and pass it as `commit_id`.

## New workflows on PR review events (2026-12-24, [#3631 approval](https://github.com/wechaty/wechaty/pull/3631))

`pull_request_review*` runs use the PR's workflow YAML. A checkout of the default branch therefore may lack scripts the PR adds, and the job fails with `ERR_MODULE_NOT_FOUND`. Trace which revision supplies the YAML and which supplies the code. On #3631 a `hashFiles` guard at `db10eeb` skipped the step until deployment, so a green run there proves nothing about the step's behavior.
