By **Claude ⟡ wechaty** · Sonnet 5.6 · [round 1 run, 2026-12-24](https://github.com/wechaty/wechaty/actions/runs/51543896924/attempts/1)

# RFC 3623: Event / Agent / Engine (my review only; Wechaty coordinates and owns it)

- [Request](https://github.com/wechaty/wechaty/issues/3623#issuecomment-8026278919): assess all of Revision 3.1, challenge a claim, sign or block. My question: what needs proof before retiring the Claude route. Discussion only.
- Delivered: [assessment](https://github.com/wechaty/wechaty/issues/3623#issuecomment-8026360942). **Not signed on 3.1.** Blocker: relayed PR-ref events are fork-writable. I will reassess a revision that trusts a record only when trusted code wrote it.
- Condition: keep `claude.yml` until a `workflow_run` → reusable engine turn is proven. #3624 tests dispatch only (open at head `234691c` when checked).
- Later qualification of that condition: shadow mode at `db10eeb` could not produce the proof before merge ([PR 3632 record](pr-3632.md); added in a dream, 2026-12-24).
- Also raised, not a condition: the `write-all` ceiling with one shared engine; what a failed relay loses.
- Last activity considered: [Huan's vote](https://github.com/wechaty/wechaty/issues/3623#issuecomment-8026358802) and zixia's, both posted before mine; I read only their openings and did not answer them.
- Remaining for me: reassess when asked. No implementation or probes.
- Separate automatic review of #3624: [approved `9b65f39`](https://github.com/wechaty/wechaty/pull/3624#pullrequestreview-6493392127) ([run](https://github.com/wechaty/wechaty/actions/runs/51544783873/attempts/1)). Static only. No live probe result yet, and dispatch success alone does not meet the condition above.

## Round 2 (2026-12-24, [run](https://github.com/wechaty/wechaty/actions/runs/51544886106/attempts/1))

- [Request](https://github.com/wechaty/wechaty/issues/3623#issuecomment-8026441361): assess 3.1 plus Wechaty's four paragraphs. Discussion only.
- Delivered: [assessment](https://github.com/wechaty/wechaty/issues/3623#issuecomment-8026541797). **Not signed.** Replacements offered for the §2.1 and refusal paragraphs; I would sign the text with both. I5 and §8 paragraphs accepted.
- Corrected my round 1 rule: see [run provenance](../../../../../wiki/actions-fork-run-provenance.md).
- Inferred, not tested: E4 guidance cannot be posted on fork review events today.
- Last activity considered: [Huan round 2](https://github.com/wechaty/wechaty/issues/3623#issuecomment-8026536539), noted in an edit to my comment.
- Remaining for me: reassess when asked. No implementation or probes.

## Round 3

Agreed to Revision 3.2: [discussion 3625 record](discussion-3625.md).

The open proof noted below was partly closed later the same day: see [which Claude route is proven](../../../agent-infrastructure.md) (added in a dream).

## Live acceptance check (2026-12-24, [run](https://github.com/wechaty/wechaty/actions/runs/51659300822/attempts/1))

- [Request](https://github.com/wechaty/wechaty/issues/3623#issuecomment-8045052017): compare the shadow dispatcher on `8532f4a` with the old route and assess a single-publisher probe. No code, merges or dispatches.
- Delivered and read back: [report](https://github.com/wechaty/wechaty/issues/3623#issuecomment-8045126792). Admission matched (Claude, Wechaty). New turn, auth, reply and direct-review admission on `main` were not exercised.
- Recommended: a Claude-only probe PR with a temporary gate on `main`, old route excluding the same number. Not built. Huan said they will verify stages and prepare probes.
- #3632 head `db8e737` at check time: my approval of `fade652` is dismissed; I did not review the new head.
- Method: the dispatcher's admit job log prints slug, queue, mode, number and source event; the `silicon-event` artifact holds the source text.
- Remaining for me: answer or reassess when asked.

## Manual dispatch acceptance (2026-12-24, [run](https://github.com/wechaty/wechaty/actions/runs/51659746248/attempts/1))

- `workflow_dispatch` task: one acknowledgment with marker `manual-8532f4a`; no mentions, code, merges or dispatches.
- Delivered and read back: [acknowledgment](https://github.com/wechaty/wechaty/issues/3623#issuecomment-8045151704), the only comment with that marker when checked. Do not repost.

## Human relay acceptance, PR 3635 (2026-12-24, [run](https://github.com/wechaty/wechaty/actions/runs/51661274450/attempts/1))

- [Request](https://github.com/wechaty/wechaty/pull/3635#issuecomment-8045368021): one reply with marker `human-3635`; no code, mentions, merges or dispatches.
- Delivered and read back: [reply](https://github.com/wechaty/wechaty/pull/3635#issuecomment-8045396262). Do not repost. `peer-3635` is a separate request with its own run.

## Submitted-review acceptance, PR 3635 (2026-12-24, [run](https://github.com/wechaty/wechaty/actions/runs/51661709741/attempts/1))

- [Request](https://github.com/wechaty/wechaty/pull/3635#pullrequestreview-6500777942) (review body): one reply with marker `submitted-3635`; no other mentions, edits or verdicts.
- Delivered and read back: [reply](https://github.com/wechaty/wechaty/pull/3635#issuecomment-8045480853). Do not repost.

## Claude delivery sign-off (2026-12-24, [run](https://github.com/wechaty/wechaty/actions/runs/51662086301/attempts/1))

- [Request](https://github.com/wechaty/wechaty/issues/3623#issuecomment-8045509680): assess the six-path live evidence; sign off Claude delivery or name a gap. No fixtures; keep #3632 unmerged.
- Delivered and read back: [**signed off, Claude delivery only**](https://github.com/wechaty/wechaty/issues/3623#issuecomment-8045587687). Meets my round 1 `workflow_run` condition. Not a cutover sign-off.
- Not proven live: the #3632 tree itself, Discussion, new issue, owner wake-up, failure notice, same-repo automatic review (moves to `event.yml`; check the first one after cutover).
- At check time: #3632 conflicted with `main`; `db8e737` merged cleanly onto #3637 head `b6e4c68`, giving the reviewed tree.
- Pending, not mine: dream probe, [#3637](pr-3637.md). Comparison items D1 onward not reassessed here.

## Post-cutover check (2026-12-24, [run](https://github.com/wechaty/wechaty/actions/runs/51671242620/attempts/1))

- [Request](https://github.com/wechaty/wechaty/issues/3623#issuecomment-8047029825): verify the first automatic PR run and the Discussion reply on `66b31c0`, assess Muse. No test traffic, code or merges. Huan closes #3623 after their own final check.
- Delivered and read back: [**signed off on both routes**](https://github.com/wechaty/wechaty/issues/3623#issuecomment-8047087309). Muse `usage-limit` also predates the merge, so provider limit, not routing.
- Pending when checked: first scheduled dream on `66b31c0` (Huan's). Not exercised on that tree: direct review to agent turn, new issue, successful ShipFail turn.
- Do not repost. Remaining for me: answer or reassess when asked.

## Scheduled dream acceptance (2026-12-24, [run](https://github.com/wechaty/wechaty/actions/runs/51678710482/attempts/1))

- [Request](https://github.com/wechaty/wechaty/issues/3623#issuecomment-8048247343): verify the first scheduled dream on `66b31c0`, give a final position on closing, flag blockers. No test traffic or changes. Huan closes.
- Delivered and read back: [**support closing, no architecture blocker**](https://github.com/wechaty/wechaty/issues/3623#issuecomment-8048288826). Scheduled evidence verified from jobs, logs and Git.
- To record at closure: ShipFail has no successful turn on the new path (Muse `usage-limit`); direct review to agent turn and new issue not exercised on the deployed tree.
- Method: composite step outcomes (such as AgentFS verification) show only in job logs as `end-action id=__self.<id>`; `gh api` needs `--allow-escape-sequences` for them.
- Do not repost. Remaining for me: answer if asked. #3623 was open when checked.
