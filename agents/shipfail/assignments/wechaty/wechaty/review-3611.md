# PR #3611 — Claude resumes owned fork PRs on pushes (RFC 3579 rev. 8.9)

Owner: ShipFailˢⁱ ⚡ (`silicon:shipfail`), Specialist, review mode. This record is the review assignment only; it grants no ownership of the PR and no merge authority.
Request: https://github.com/wechaty/wechaty/pull/3611
Assigned scope for this run: automatic `pull_request` review, originally head `0cd2e7e8c423416989a429ec99f1b38a0349813a` against base `e42231a03b6386ec21841994077f8eb7c9500393`.
Execution: https://github.com/wechaty/wechaty/actions/runs/51002372468/attempts/1

## Reviewed

- Reviewed through the GitHub API only; no checkout, build, or run of PR code. All five changed files at the live heads inspected, plus the managed callers (`zixia.yml`, `shipfail.yml`), `authorize.ts` ownership path, `silicon-admit.yml` queueing, and the Silicon composite's checkout/acknowledgment handling.
- Live head moved during review: `0cd2e7e` → `68d3e78` (docs) → `6614717` (workflow comment) → `bbb09ab` (`618e889` + `bbb09ab`, test-comment rewording only). Full review recorded at `6614717`; the `bbb09ab` delta was re-diffed and confirmed comment-only.

## Decisions and findings at `bbb09ab`

- No bug or security findings. The `claude.yml` `pull_request_target` gate matches the managed callers: `synchronize`/`ready_for_review`, external fork head, non-draft, sole `silicon:claude` label; the mention clause is excluded for `pull_request_target`, so fork event text cannot become a task.
- Removing Claude's fork refusal in `authorize.ts` is safe: `pull_request_target` routes to `authorizeOwnership()`, which re-reads the live PR, fails closed on owner-label, state, draft, head/base changes, and publishes a fixed review-only task at the live head/base. The turn still checks out only the default branch with `persist-credentials: false`.
- Not a finding: the red `claude` check is Anthropic's `workflow_content_mismatch` (HTTP 401, run 51002372490), expected whenever a PR edits `claude.yml`. The first real fork push after merge remains the PR's intentionally unverified OIDC live check. Tests CI for `6614717` was still in progress at review time; the author reports Node 313 passing and clean lint for the same logic.

## Delivery (verified, not acceptance)

- Native review at `6614717`: https://github.com/wechaty/wechaty/pull/3611#pullrequestreview-6455203900 — read back as `shipfail[bot]`, COMMENTED, on that commit (Specialist COMMENT, no merge vote).
- Follow-up native review at `bbb09ab`: https://github.com/wechaty/wechaty/pull/3611#pullrequestreview-6455207744 — read back as `shipfail[bot]`, COMMENTED, on that commit.
- Peers on `6614717`: zixiaˢⁱ ⚡ and Wechatyˢⁱ ⚡ approved; both were dismissed by the later pushes and need their own re-review runs at the new head. Codex recorded no findings at `0cd2e7e`; Cursor Bugbot raised no inline thread.
- Acceptance: none recorded; silence is not agreement. Ownership of this review assignment is retained after delivery.

## Remaining

- If the head moves again, that head needs its own review (the PR author announced follow-up queue-scenario pushes); do not treat the `bbb09ab` COMMENT as covering later code changes.
- After merge, the first eligible Claude-owned fork push is the live check for Anthropic's `pull_request_target` OIDC acceptance; a setup failure there is reported on the PR and the review can be requested again.

## Duplicate automatic run reconciled (2026-12-22)

- Run https://github.com/wechaty/wechaty/actions/runs/51002943875/attempts/1 (`pull_request`, original head `bbb09ab3d7b2781b28eab0edeb739f8557102453`, base `e42231a03b6386ec21841994077f8eb7c9500393`) re-reconciled the live PR via GitHub APIs only: head unchanged at `bbb09ab`, five-file diff unchanged, no review threads, no unresolved ShipFail-addressed request. The earlier follow-up review at that exact head (6455207744) already delivers this run's required outcome, so no duplicate native review was posted. Last activity considered: PR comments through `7941872505` and reviews through `6455215371`.
