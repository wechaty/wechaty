# Silicon Huan v2: implementation and staged cutover

Implements the agent-centric launcher in [RFC #3281](https://github.com/wechaty/wechaty/issues/3281).
The v2 consumer is `.github/workflows/silicon-huan-v2.yml`; the repository-local
composite action and prompt live in `.github/actions/silicon/`.

## Cutover is deliberately pending

On 2026-12-07, main was inspected at `cf2ef8565faf5fcb0e320e30418192d230435d44`.
The legacy consumer has 655 lines and the reconciler 170. The v2 path uses one
runner job, direct native agent reviews and progress, and one small authorization
module. Tests and documentation are separate from production orchestration.
This is staged code, not evidence of a deployed or successful live v2 review.

Read-only inspection found:

- [Apply to Everyone](https://github.com/wechaty/wechaty/rules/26831110) applies to
  main and protects deletion and non-fast-forward updates.
- [Apply to Non-Maintainers](https://github.com/wechaty/wechaty/rules/26831111)
  applies to main, requires one approval/code owners, but reports
  `dismiss_stale_reviews_on_push: false` and `require_last_push_approval: false`.
  Organization admins and specified repository roles can bypass it.
- Classic branch protection could not be read: GitHub returned 403, resource not
  accessible by integration. Effective installation permissions were not available.
- No ruleset, review or repository variable was changed during implementation.

Therefore deleting the reconciler now is unsafe. Existing legacy workflow behavior
is retained by default. Both legacy jobs have a mutually exclusive cutover condition;
v2 runs only when repository variable `SILICON_V2_CUTOVER` is exactly `ready`.
This variable is a maintainer attestation, not a live verification of protection.
The intermediate tree intentionally contains the two legacy workflows plus the
single v2 consumer. Do not describe this intermediate state as one workflow overall.

## Prerequisites before enabling

1. Obtain separate authorization for any ruleset changes or review dismissals.
   Verify effective stale approval protection on every eligible base, including
   stacked PR branches, and inspect bypass behavior. Current main rules alone do
   not satisfy this prerequisite. Do not enable based on a UI checkbox alone.
2. On an agreed disposable test repository/PR, validate approval invalidation for
   diff and merge-base changes, stacked bases, old-commit reviews and force pushes.
   Check REQUEST_CHANGES persistence and later reassessment; native dismissal of
   approvals is not a promise to dismiss every kind of review on every SHA change.
3. Review the installer and its transitive downloads, then configure repository
   variable `SILICON_AGY_INSTALLER_SHA256`; configure `SILICON_GITHUB_MCP_IMAGE` with
   the official image's reviewed digest. Existing credentials are
   `APP_CLIENT_ID_HUAN`, `APP_PRIVATE_KEY_HUAN`, `ANTIGRAVITY_AUTH_JSON`, and optional
   `ANTIGRAVITY_MODEL`. Check effective App grants and repository scope without
   logging secrets. Automatic reviews need contents read, PR write and issues write.
4. Validate a fresh Ubuntu agent session and actual native publications in the
   approved test environment. Exercise unauthorized actor/rerun, malicious PR text,
   normal review, mid-review HEAD/BASE changes, rejected inline positions, prior
   objections, duplicate findings, long progress, process failure and rerun.
   Repeat representative evaluations; prompt behavior is probabilistic.
5. Stop new legacy intake and drain both legacy agent and reconciler runs. Audit
   active bot verdicts and legacy progress on all open PRs. Resolve existing
   verdicts with maintainers; do not blindly dismiss them or enable both runtimes.
   Pause event generation/workflows during the switch because runs can already
   have passed their condition when a variable changes.
6. Only after recording the evidence, set `SILICON_V2_CUTOVER=ready`. Delete
   `silicon-huan.yml` and `silicon-huan-reconcile.yml` in the cutover change; rename
   `silicon-huan-v2.yml` to `silicon-huan.yml`. Then remove the temporary variable
   gate. This leaves exactly one consumer and no legacy publisher/protocol parser.
   The implementation PR does not perform this operational switch.

For rollback, pause intake and drain v2 first, inspect published reviews, and restore
the baseline workflow pair from Git history. Do not simply flip the variable while
jobs are running. No reasoning session or exactly-once operation recovery exists.

## Native behavior and queue policy

GitHub documents stale approval dismissal on reviewed diff changes, including
merge-base changes. It is not equivalent to comparing every HEAD/BASE SHA.
The agent checks freshness immediately before writing, but check and write are
not atomic. Older findings are preserved as COMMENT with explicit reviewed commits.
Existing REQUEST_CHANGES remains until reassessed according to human review semantics.

Automatic reviews use a per-target `single` pending queue with cancellation of the
running review disabled. New pushes replace the pending automatic review. Requested
work uses the separate per-target native `max` queue (up to 100 pending runs), so
pushes do not displace requests. Queue overflow and ordering limitations are native
platform behavior; no scheduler is implemented. Validate actual hosted queue
acceptance before cutover; the installed actionlint predates the `queue` property.

Sources: [GitHub review rules](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets),
[concurrency](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency),
[token action v3 metadata](https://github.com/actions/create-github-app-token/blob/v3/action.yml).

## Verification record

Authorization and launcher process checks run locally without credentials. Node and
Deno authorization tests cover all subscribed request sources, prefix boundaries,
bot/fork/draft exclusion, each human permission check, stale events, reruns, dispatch
modes, invalid targets and permission API failures. Launcher tests use fake tools;
real subscription restoration, token issuance/revocation, MCP, Linux cancellation
and cleanup require the fresh-runner evaluation above. Native behavior is verified
from current settings and documentation only; no reviews were created or dismissed
as test fixtures. Full monorepo tests and live behavioral evaluations are not implied
by these focused checks. Executed locally: 23 Node tests (20 authorization, 3 subprocess), 20 Deno
authorization tests, 20 focused Chromium tests, 27 repository tooling tests, root
lint, shell syntax/ShellCheck, YAML parsing and diff whitespace checks all passed.
Node authorization coverage measured 100% lines/functions and 93.75% branches.
Deno's optional coverage reporting failed with missing transpiled source on local
Deno 2.5.6; its normal tests passed. No Deno coverage percentage is claimed.
Full package tests were not run because no application/library source changed.

Actionlint 1.7.12 passes after ignoring only its stale `queue` schema and token v3
`app-id`/`client-id` metadata diagnostics. Current official workflow parser schema
includes `queue` with `single`/`max`; current token v3 metadata accepts `client-id`.
Hosted workflow validation and actual queue behavior remain untested. Browser
dependencies were installed without lifecycle scripts and Chromium was downloaded
into the local working directory for the focused run.

The production line target is a budget, not a correctness requirement. Retained
legacy code is excluded from any claimed v2 reduction until actual cutover. Setup
time, queue latency, runner savings, completion, duplicate findings and actual
publication must be measured after deployment; they are currently unmeasured.

See [action inputs and credential limits](../.github/actions/silicon/README.md).
