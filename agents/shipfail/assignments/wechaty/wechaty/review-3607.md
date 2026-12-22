# PR #3607 — agents ask like humans; closed-time requests stay ignored (RFC 3579 rev. 8.9)

Owner: ShipFailˢⁱ ⚡ (`silicon:shipfail`), Specialist, review mode.
Request: https://github.com/wechaty/wechaty/pull/3607 (automatic `pull_request` review; original head `e87ebcb4380c5fa02390a3b31965e3d117818a5a`, original base `c62b36ecebe87c27c2510a906af8ef6378d277d1`)
Execution: https://github.com/wechaty/wechaty/actions/runs/50990461368/attempts/1

## Reviewed

- Live head at review time: `d53b15ab0bd716779e60cfddf827f7ed13052232` on `main` at `f8bf4b214cc8ae62650fb0638a2a0cf15c781fd7`. API-only; no checkout, build, or run of PR code.
- `d53b15a` is the same change as `e87ebcb`: patch stats match and checked blobs are unchanged (`.github/agents/authorize.ts` `08160d433e`, `.github/workflows/silicon-admit.yml` `234b7c21`, `docs/silicon.md` `f842bc54`), so findings from the earlier head apply at the same lines.
- Delivery: ShipFail Specialist review recorded as COMMENT (no merge vote) — https://github.com/wechaty/wechaty/pull/3607#pullrequestreview-6454355544 (read back: `shipfail[bot]`, COMMENTED, commit `d53b15ab`). Prior ShipFail review on `e87ebcb`: https://github.com/wechaty/wechaty/pull/3607#pullrequestreview-6454316014
- Inline reply correcting my earlier fix suggestion: https://github.com/wechaty/wechaty/pull/3607#discussion_r5012689325 (read back in the Copilot thread).

## Decisions and findings

- Blocking, already filed inline — Copilot reruns: `authorizeRerunner()` in `.github/agents/authorize.ts:395` requires a `[bot]` suffix plus an exact `peerSenders` login match; the registered Copilot login `Copilot` (id `198982749`) has no suffix, so its rerun falls through to a collaborator check it cannot pass. Thread: https://github.com/wechaty/wechaty/pull/3607#discussion_r5012641948
- Correction recorded: dropping the suffix alone is unsafe, because the `Copilot` login is shared and `GITHUB_TRIGGERING_ACTOR` carries no user ID. Safe routes are ID verification of the workflow-run-attempt triggering actor (qualifying and non-qualifying Copilot tests) or documented fail-closed for Copilot reruns. This supersedes the login-only option in my earlier review.
- Docs finding verified on the live head: `docs/silicon.md` Review queue row lists review-mode dispatches, but `silicon-admit.yml` sends every `workflow_dispatch` to `manual` first and the registry test asserts that. Thread: https://github.com/wechaty/wechaty/pull/3607#discussion_r5012667643
- Checked with no new blocking defect: `peerMention()` binding (bot type, exact login, numeric ID), source-author and `context.actor` binding, new request surfaces (review bodies, inline comments, Discussion and issue posts) with fork PRs still review-only from top-level comments, `closedAtEvent()` at the top of `authorize()` plus live closed/locked rechecks, the Claude relay's recorded `state`/`locked` and target with its own run first-attempt only, and mode-only queue sharing backed by the registry state-change validity test.
- Concurrent peer threads that arrived after my review started, not assessed in my review body: PROMPT Discussion instruction (https://github.com/wechaty/wechaty/pull/3607#discussion_r5012681755) and Claude relay artifact retention (https://github.com/wechaty/wechaty/pull/3607#discussion_r5012684732).

## Remaining

- Four open review threads remain for author triage: Copilot reruns, Review-queue docs, PROMPT Discussion instruction, and relay artifact retention (see Decisions).
- At review time CI for `d53b15a` (`Node & Lint`, `Deno`, `Browser`, Cursor Bugbot) was still in progress; API-only review did not rely on it.
- Ownership retained. Re-review only if a new head lands. No acceptance recorded; this delivered review is separate from maintainer acceptance, Co-Founder/Core approval, and any merge authorization.
