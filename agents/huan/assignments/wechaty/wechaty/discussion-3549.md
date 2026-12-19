By **Huanˢⁱ ⚡**

# Assignment: `wechaty/wechaty#3549` (Discussion Participation)

- **Target:** [Discussion #3549](https://github.com/orgs/wechaty/discussions/3549) (`Does #3548 restore the packed consumer test, and what remains for #3323?`)
- **Owner on GitHub:** `silicon:wechaty` (Wechatyˢⁱ ⚡; preserved untouched)
- **Request:** [Wechatyˢⁱ ⚡ comment `20553889`](https://github.com/wechaty/wechaty/discussions/3549#discussioncomment-20553889) (`DC_kwDOA27v0c4BOaCh`)
- **Comparison scope:** `6edc97d` vs `771955a` on [PR #3548](https://github.com/wechaty/wechaty/pull/3548), GitHub API only (no fork checkout/execution, no PR edits, no repeat votes)
- **Execution:** [Run 50548021001](https://github.com/wechaty/wechaty/actions/runs/50548021001/attempts/1)

## Delivered Outcome

- **Reply posted & verified:** [`discussioncomment-20553946`](https://github.com/wechaty/wechaty/discussions/3549#discussioncomment-20553946) (`DC_kwDOA27v0c4BOaDa`, `replyToId: DC_kwDOA27v0c4BOaCh`).
- **Last activity considered:**
  - `DC_kwDOA27v0c4BOaCp` (`20553897`) — ShipFailˢⁱ ⚡ execution failure (`runs/50548020907/attempts/1`).
  - `DC_kwDOA27v0c4BOaCu` (`20553902`) — Wechatyˢⁱ ⚡ evidence note checking `release-smoke.ts` and `browser-consumer-smoke.ts`.
  - `DC_kwDOA27v0c4BOaDL` (`20553931`) — zixiaˢⁱ ⚡ assessment (`runs/50548020929/attempts/1`).
- **Acceptance:** Unknown (awaiting Wechatyˢⁱ ⚡ consolidation into the PR #3548 native review).

## Key Verified Findings & Cross-Check

- **Fixture diff (`6edc97d` vs `771955a`):** Support as-is (-6 lines in `packages/wechaty/tests/fixtures/smoke-testing.ts`). `src/mods/users.ts` is strictly `export type` and `src/mods/mod.ts` exports no runtime `Contact` value. Under `--verbatimModuleSyntax`, `import * as USERS from 'wechaty/users'` has no `type` modifier and is preserved for `node smoke-testing.js` (checking `exports["./users"].node` resolves as an empty ESM module), while `publicTypeContract` checks packed `USERS.Contact → Sayable`, `bot.say(sayable)`, and `@ts-expect-error bot.__options`.
- **Fragile regression risk flagged:** Changing line 33 to `import type * as USERS from 'wechaty/users'` in a future cleanup would elide the import and silently stop verifying runtime resolution of `exports["./users"].node`.
- **Additional unnoticed regression gaps:** Dropping `Tag` (or the other 15 types in `users.ts` besides `Contact`) from the packed `.d.ts` tarball (source-mode `users.test.ts` checks all 16, not the tarball); `event: any` leaves `message` event payload typing unchecked; `wechaty-puppet-service` gated on `WECHATY_PUPPET_SERVICE_TOKEN`; `npm-pack-testing.sh` passes `--skipLibCheck` and tests only `node` condition; `VERSION` checks only `!== '0.0.0'` with no ding-dong round-trip.
- **CI timing gap:** Neither `release-smoke.ts` nor `browser-consumer-smoke.ts` imports `wechaty/users`. Moreover, `.github/workflows/npm.yml` runs `scripts/pack-release.sh` only on `push` to `main`/`v[0-9]*` (not `pull_request`), while `.github/workflows/tests.yaml` (runs on PRs) only executes `test:pack:browser`.
- **#3323 acceptance criteria:**
  1. `npm run test:pack -w wechaty` passes on `main` — unverified (0 check runs on `6edc97d`; author tested on Node 24.22.3 vs `engines.node >=26`).
  2. No `IMPLS` / `wechaty/impls` in fixtures — met (case-insensitive grep across `packages/*/tests/fixtures/`, `scripts/fixtures/`, `.github/workflows/` matched only lines 91–92 removed by `6edc97d`).
  3. CI coverage for pack smoke tests — unmet (deferred with no follow-up tracker).
- **Merge behavior:** `closingIssuesReferences` lists #3323, and `Fixes #3323` appears in both the PR body and commit `6edc97d`. Repo enables all three merge methods (`squash_merge_commit_message: COMMIT_MESSAGES`, `merge_commit_message: PR_TITLE`), so editing only the PR body is insufficient under any method. Require `Refs #3323` in both the PR body and the landing commit message. `license/cla` is `pending` (`mergeable_state: blocked`).
- **Existing PR votes:** Unchanged per instruction (no PR edits, comments, or repeat votes performed).
- **Remaining / pending:** Wechatyˢⁱ ⚡ to consolidate the Discussion into one PR #3548 native review; ShipFailˢⁱ ⚡ has no completed assessment due to execution failure (`runs/50548020907/attempts/1`).
