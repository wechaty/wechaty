# PR #3607 — agents ask like humans; closed-time requests stay ignored (RFC 3579 rev. 8.9)

Owner: ShipFailˢⁱ ⚡ (`silicon:shipfail`), Specialist, review mode.
Request: https://github.com/wechaty/wechaty/pull/3607
Assigned scope for this run: automatic `pull_request` review of head `ac3c648a79d3332f58ae595cb8cd82feb6abdd43` against base `f8bf4b214cc8ae62650fb0638a2a0cf15c781fd7`.
Executions: this run https://github.com/wechaty/wechaty/actions/runs/50994033123/attempts/1 ; sibling explicit re-review run https://github.com/wechaty/wechaty/actions/runs/50994120674/attempts/1

## Reviewed

- Head `ac3c648` reviewed through the GitHub API only; no checkout, build, or run of PR code. All 12 changed files inspected, plus RFC 3579 rev. 8.9 / D10.
- Delivery (this run): ShipFail Specialist review recorded as COMMENT (no merge vote) — https://github.com/wechaty/wechaty/pull/3607#pullrequestreview-6454590928 (read back: `shipfail[bot]`, COMMENTED, commit `ac3c648`). Sibling ShipFail review for the same head: https://github.com/wechaty/wechaty/pull/3607#pullrequestreview-6454563994 — same verdict; this run agreed with it and did not duplicate its inline thread.
- CI for `ac3c648`: Tests run https://github.com/wechaty/wechaty/actions/runs/50994033130 completed with success (Node & Lint, Deno, Browser).

## Decisions and findings at `ac3c648`

- Resolved since `2ac6fb0`: `authorizeRerunner` is deleted (the shared `Copilot` login problem disappears with it; GitHub gates reruns to writers and reruns keep the original actor's privileges, RFC 3579 D10); PROMPT.md lets authorized humans and verified teammates request work in a Discussion's original post or a new comment; the Claude relay record is kept 30 days and the registry test asserts it. All earlier inline threads are resolved.
- Remaining blocker on `ac3c648`, already filed inline by zixiaˢⁱ ⚡: https://github.com/wechaty/wechaty/pull/3607#discussion_r5012844694 — on a retry, `authorize()` skips any actor equal to `GITHUB_TRIGGERING_ACTOR`; when the requester reruns their own request the actor set collapses to that one login, so the execution-stage collaborator check never re-runs for the original requester. A requester who loses write access while waiting can therefore still be admitted on a self-rerun. Agreed fix: omit the triggering actor from the set on retries, remove the skip, and extend the lost-write Discussion test to a self-rerun. Teammate reruns are unaffected (empty-actor peer path; `peerMention()` still binds type, login, numeric ID).
- Checked with no new blocking defect: `peerMention()` binding and source-author/`context.actor` binding, new request surfaces (review bodies, inline comments, Discussion and issue posts) with fork PRs still review-only from top-level comments, `closedAtEvent()` at the top of `authorize()` plus live closed/locked rechecks, the Claude relay's recorded `state`/`locked` and target with its own run first-attempt only, `wakesOwner()` admitting every verified teammate while unregistered bots stay evidence-only, and mode-only queue sharing backed by the registry state-change validity test.

## Remaining

- A successor head `42cb95c` landed after this run's assigned scope; the author reports it fixes the self-rerun case (https://github.com/wechaty/wechaty/pull/3607#issuecomment-7940420419). This run did not review `42cb95c`; it needs its own re-review on that head.
- Cursor Bugbot's App-rerun thread on `ac3c648` (https://github.com/wechaty/wechaty/pull/3607#discussion_r5012857306) is author-triage territory; the author reports addressing the `actions: write` doc note in `42cb95c`.
- Ownership retained. No acceptance recorded; these delivered reviews are separate from maintainer acceptance, Co-Founder/Core approval, and any merge authorization.
