# Huanˢⁱ ⚡ v2

[RFC #3281](https://github.com/wechaty/wechaty/issues/3281) replaces the previous
consumer and reconciler with one workflow, `.github/workflows/huan.yml`.
The [repository-local composite action](../.github/actions/silicon/README.md)
authorizes and launches the agent. The agent publishes native GitHub reviews and
progress. GitHub stores the review and run history.

## Set up the replacement

The workflow starts accepting eligible events after merge. The workflow pins the public client ID from the [App registration](https://api.github.com/apps/huan). Configure `APP_PRIVATE_KEY_HUAN` and `ANTIGRAVITY_AUTH_JSON`.
Model and reasoning effort use native Antigravity defaults. Each authorized run uses the official
Antigravity installer and pulls the official GitHub MCP Server's `latest` tag.
Upstream updates take effect on the next run without a workflow edit.
All authorized runs inherit the repository-scoped App installation grants. Actual grants and operation-specific restrictions require live validation.

Before merging, let in-flight legacy runs finish and inventory active Huan reviews
on open PRs. A review that depends on the previous reconciler may remain active
after replacement. Maintain a record of outstanding verdicts and obtain separate
authorization for any dismissal. To roll back, drain v2 runs and revert the
replacement commit or restore the previous workflows from Git history.

## Request acknowledgment

After authorization, the launcher mints its existing repository-scoped App token and attempts an 👀 reaction on issue/PR comments, inline review comments, issue bodies or automatic PR bodies before runtime setup. This means the request was accepted, not that engineering succeeded. The agent owns subsequent reaction changes and communication. After GitHub confirms a failure comment from the App, the launcher attempts to remove its original eyes reaction using the same token. Submitted review bodies and events without a supported request source are not acknowledged by this step.

## Review behavior

The launcher captures HEAD and BASE and supplies a visible execution link. The agent retrieves its own review context; the launcher does not prefetch PR data. The agent reviews their merge-base comparison
using commit-pinned evidence. Before publishing a formal verdict, it checks the
live PR is open and still reports both reviewed SHAs. If the comparison changes,
the agent publishes a comment with existing findings and identifies the reviewed
commits. Old inline positions can be reported in the summary or a PR comment.
The freshness check and review submission are separate API calls. Subsequent
reviews reassess earlier changes-requested findings.

GitHub can dismiss stale approvals after changes to a reviewed diff or merge base
when the target branch has the applicable rule. The active
[main ruleset](https://github.com/wechaty/wechaty/rules/26831111) has stale approval
dismissal enabled as of 2026-12-07. It targets `main` and has maintainer/admin
bypasses. Last-push approval is disabled. Classic branch protection was
inaccessible to the integration, and protection on stacked bases remains
unverified. This confirms configuration. See the PR validation record for
observed behavior.

Automatic reviews use `pull_request` on same-repository PRs, including stacked
PRs. The consumer loads the local action from the default branch. Automatic and
requested jobs use separate per-target GitHub concurrency groups.
The automatic queue keeps the latest pending run. The requested queue can hold
up to 100 pending runs. Neither mode cancels a running job. See
[GitHub concurrency](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency).

## Verify a live run

1. Start on a disposable PR with known findings. Confirm the GitHub App authors
   one native review with an inline finding and the expected reviewed commit.
2. Push a new HEAD during a second review and advance or retarget a stacked base
   in a separate run. Confirm the agent preserves findings in a comment and
   withholds a formal verdict when freshness fails. Force-push a disposable
   branch to check the summary fallback for rejected inline positions.
3. Resolve a changes-requested finding and rerun the review. Check that the
   agent reassesses the objection and avoids reposting identical findings.
   Separately confirm native approval dismissal under the intended rulesets.
4. Verify a real issue request, an unauthorized request and rerun, rapid pushes,
   and a launcher failure or cancellation on hosted Ubuntu. Confirm App scope,
   credential cleanup, and the actual queue behavior.

Authorization and subprocess tests run locally without live credentials. The
subprocess tests use fake tools. Hosted subscription and MCP setup, real review
publication, protected-branch behavior, and runner and queue measurements still
require live evidence.
