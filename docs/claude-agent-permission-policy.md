# Claude on Silicon (archived)

> Historical reference for the retired `claude` identity. For active Claude Code agents see [the team guide](silicon.md).

Claude is the managed Silicon agent identified by the official `claude[bot]` account.
[Event](../.github/workflows/event.yml) records relayed requests.
[Agent](../.github/workflows/agent.yml) admits and queues each identity.
[Engine](../.github/workflows/engine.yml) runs the [Silicon action](../.github/actions/silicon/action.yml)
for acknowledgment, execution, failure reporting and AgentFS verification.

## Dreaming

The [hourly sequence](../.agents/references/dreaming.md#hourly-dreams) launches native Claude
Code with the same subscription login. For AgentFS Git operations the
job grants its built-in token only `contents: write`. Claude authors
the commit and GitHub Actions pushes it. GitHub expires the job token.
Dreams skip the App exchange, GitHub MCP, acknowledgments and notices.

## Engineering credentials and limits

Claude engineering uses the reusable engine. An [early trial](https://github.com/wechaty/wechaty/actions/runs/50612162367/job/156170746448)
failed with HTTP 401 `workflow_content_mismatch` while the [unchanged caller](https://github.com/wechaty/wechaty/actions/runs/50612030640/job/156170331181)
obtained a token. The [RFC 3623 trial](https://github.com/wechaty/wechaty/issues/3623)
verified manual dispatch on the default branch. Verify each real event path
separately, including publication and revocation.

- The Claude engineering job grants Actions and contents read access, OIDC
  token issuance, and write access to issues, pull requests and discussions.
  After [authorization](../.github/agents/authorize.ts), the [adapter](../.github/agents/claude.ts)
  uses Anthropic’s exchange for the repository installation. It requests the
  [tested grants](research/claude-agent-permission-experiment.md) from the former
  action, including its implicit defaults. Contents, issues, pull requests,
  discussions and workflows use write access. Actions and checks use read access.
  The provider and repository rules decide effective access.
- One masked token serves acknowledgment, Git, gh, GitHub MCP and publication.
  The launcher attempts revocation after failure reporting, including on cancellation.
  Inspect failed cleanup before retrying. Runner loss can prevent cleanup.
  No Claude private key or cross-installation selector is provisioned.
- Only the native CLI step receives `CLAUDE_CODE_OAUTH_TOKEN`. The launcher
  installs the latest Claude Code, uses a disposable home, suppresses session
  persistence and loads only the supplied GitHub MCP configuration. It passes
  the trusted AgentFS policy as a system prompt addition and the task on stdin.
  Model and effort follow the vendor defaults. Background tasks remain disabled
  pending [#3424](https://github.com/wechaty/wechaty/issues/3424).
- The launcher filters inherited variables and uses `--dangerously-skip-permissions`.
  Claude and its tools can access credentials and modify repository resources.
  A disposable runner and filtered environment do not isolate same-user processes.
  Do not execute untrusted code. Keep human authorization requirements for
  merges, releases and protection changes.

## Event and review contract

The shared event relay covers Discussions and owned fork updates.
Native Discussion events [failed OIDC validation](https://github.com/wechaty/wechaty/actions/runs/50576855817).
Review the original actor, live source and ownership through the shared authorizer.
See [event coverage](silicon.md#which-events-resume-work) for differences from the managed Apps.

The privileged checkout stays on the trusted default branch. Review the live
PR through GitHub using the authorized head and base. Automatic reviews exclude
drafts, unowned forks and self activity. For an existing Claude assignment, the
shared relay forwards pushes and readiness
for live ownership checks after [direct OIDC failed](https://github.com/wechaty/wechaty/actions/runs/51513609372).
Writer and trusted peer requests on forks
remain review-only. Use a native review, including inline findings where useful.
A successful CLI result alone cannot establish delivery.

## Verification and recovery

The exchange is a provider dependency. The provider can reject workflow
changes before deployment. Inspect token issuance separately from CLI login.
A setup failure before an App token is available uses the workflow identity
for best-effort reporting. Never include raw tokens or transcripts in reports.

After an authorized deployment, check an issue interaction, a same-repository
PR review, a manual Discussion reply and a relayed mention. Verify the App
author, target, execution link, AgentFS and revocation on each run. Inspect
existing effects before retrying an uncertain publication. The previous
[manual](https://github.com/wechaty/wechaty/actions/runs/50581567168) and
[relayed](https://github.com/wechaty/wechaty/actions/runs/50582078960) replies
used the official action. They establish a baseline for the native migration.
