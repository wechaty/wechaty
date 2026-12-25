# Silicon action

[Event](../../workflows/event.yml) records the original source.
[Agent](../../workflows/agent.yml) checks eligibility once and sends an
assignment per identity. [Engine](../../workflows/engine.yml) prepares the
runtime, runs the native agent and verifies persistence. See
[Silicon](../../../docs/silicon.md) for queues, ownership and recovery.

## Setup

Provision the App and credentials, then add one slug to the
[registry](../../agents/registry.yml). The Ubuntu runner supplies yq v4.
Registration on an existing managed engine requires no workflow edits. Running the registry-backed Node/Deno tests locally (`admit.test.ts`, `authorize.test.ts`, `dream.integration.test.ts`, `registry.integration.test.ts`) also requires Mike Farah's `yq` v4 on `PATH`.

The `muse` engine (currently unassigned; previously ShipFail) runs Muse Code with [Contributor mode](https://dev.meta.ai/docs/muse-code/subscriptions#contributor-mode)
on for engineering and dreams. For additional subscription usage, Meta may
train on prompts, code, files, context sent to Muse and its responses.
Prior context sent again is included. Switching off affects future submissions
only. This per-run flag leaves saved settings unchanged.

Before installing ShipFail or extending its access, confirm that all work
is public and authorized for this use. Engineering can reach private material
in the source installation and across other owners' installations through
`silicon-owner`. A public trigger does not restrict that access. Keep sensitive,
confidential and personal information out of submissions under
[Meta's terms §6](https://dev.meta.ai/legal/terms-of-service). If that scope
cannot be maintained, disable Contributor mode before expanding access.

### Agent credentials

Use [Silicon naming conventions](../../../docs/silicon.md#naming-conventions).
Create [`silicon`](https://github.com/wechaty/wechaty/settings/environments)
with **No restriction** on deployment branches and tags and no required
reviewers. This admits PR merge refs and stacked PRs. Use disposable hosted
runners. Any admitted workflow can request every environment secret, including
a changed workflow on a same-repository branch. Trust repository writers
accordingly. The team uses separate jobs and passes credentials explicitly.

Check the effective Actions event policy against both shipped `on:` blocks.
[Event](../../workflows/event.yml) needs issue, Discussion, comment and
`pull_request_target` delivery. [Agent](../../workflows/agent.yml) needs
`workflow_run`, direct PR reviews and review comments, manual dispatch and
reusable calls. If delivery is missing, inspect both workflows for policy
denial or `startup_failure` before debugging agent admission.

Allow `id-token: write` for [Claude engineering](../../../docs/claude-agent-permission-policy.md).
No Claude App key is needed.

### Migrate before merging

| Identity | App key | Engine credential |
| --- | --- | --- |
| huan | `APP_PRIVATE_KEY_HUAN` | `ANTIGRAVITY_AUTH_JSON` |
| shipfail | `APP_PRIVATE_KEY_SHIPFAIL` | `MUSE_AUTH_JSON` |
| claude | Anthropic OIDC exchange | `CLAUDE_CODE_OAUTH_TOKEN` |
| wechaty | `APP_PRIVATE_KEY_WECHATY` | `CODEX_SUBSCRIPTION_JSON` via provision |
| zixia | `APP_PRIVATE_KEY_ZIXIA` | Same `CODEX_SUBSCRIPTION_JSON` |
| preangel | `APP_PRIVATE_KEY_PREANGEL` | `CURSOR_API_KEY` |
| chatie | `APP_PRIVATE_KEY_CHATIE` | `COPILOT_GITHUB_TOKEN` |

1. Inventory names with `gh secret list -R wechaty/wechaty` and
   `gh secret list -R wechaty/wechaty --env muse`. GitHub cannot export the
   values. Use original files or the password manager, or issue fresh credentials.
2. Copy each value into `silicon` under the same name. **Verify the Muse login
   is available before switching ShipFail**. Existing repository secrets remain available
   to jobs until a same-named environment secret takes precedence. A secret
   scoped to `muse` has no such fallback. Keep old bindings for rollback.
3. Confirm the names in `silicon`, verify each agent on a disposable request
   and verify automatic PR reviews for the existing reviewers. Check for other
   consumers before retiring old secrets. Never share rotating grants across
   active writers. Verify [Muse terms](https://dev.meta.ai/legal/terms-of-service),
   subscription usage and billing.

```sh
gh secret set MUSE_AUTH_JSON -R wechaty/wechaty --env silicon < /path/to/muse/auth.json
gh secret list -R wechaty/wechaty --env silicon
```

## Codex subscription

The shared writer lock covers renewal, while turns can overlap.
[RFC 3448](https://github.com/wechaty/wechaty/issues/3448) uses a separate direct
subscription grant. Never upload personal Codex auth.json. The [managed login
guide](https://developers.openai.com/codex/auth/ci-cd-auth) excludes public repos.
Confirm provider eligibility for hosted use of this distinct grant before enabling.
A successful local inference test does not establish eligibility.

1. Install each App with Environments write on the source repository and set its
   key from the table above. Engineering tokens use the full grants of each installation.
   A new caller skips automatic review until its identity is registered on the default branch.
2. Skip provisioning when adding an App to an existing subscription. For initial
   setup or recovery, pause dispatch and drain all Codex turns. Use a reviewed checkout on macOS with
   Deno and gh signed into github.com. Confirm the destination and sign in through
   the browser. This creates a separate registration and pipes JSON directly to gh.

```sh
deno run --no-config --allow-run=gh,/usr/bin/open --allow-net=127.0.0.1,auth.openai.com scripts/codex-subscription.ts provision --repo wechaty/wechaty
gh secret list --repo wechaty/wechaty --env silicon
```

3. Resume dispatch. Dispatch a review or use an authorized
   mention, including inline PR comments. Both agents automatically review eligible same-repository PRs,
   including stacked PRs, on open, reopen, ready for review and new commits.
   Each agent skips drafts and its own PRs.
   Verify that the CLI default model works with the subscription. For local use,
   rerun `sub setup` to regenerate `scodex` without model or effort overrides.

A writer saves a pending marker before exchanging a rotating grant and
saves its successor before publishing `CODEX_ACCESS` in the silicon environment.
Only access and expiry reach the Codex process. A partial publication can be
repaired from the durable grant. Never replay an uncertain rotation. If the
marker persists, drain callers and recover the login using provision above.

Renewal targets 50 minutes and respects the earliest provider refresh time.
The renewal log reports reuse or rotation, remaining lifetime and when renewal
is next due. After setup, Codex gets up to 40 minutes, reserving 30 seconds
before expiry for shutdown. The launcher logs the budget and gives the agent
its duration and UTC deadline. Allow at least 30 seconds of useful execution.
If time runs out, verify existing effects before redispatching.
## Changing an App

Compare `GET /apps/{app_slug}` with the [registry](../../agents/registry.yml).
Keep public team documentation current.
A slug change also requires routing and AgentFS migration. CI checks the
registered profiles against GitHub. The launcher checks each managed issuer and validates the provider-specific
identity configuration for Claude.

## Security boundary

Check out the trusted default branch with `persist-credentials: false`.
Same-repository PRs, including stacked PRs, use the workflow from the merge
ref. Writers can change that workflow. Claude also stays on trusted main and receives the live comparison in the shared prompt.
Keep untrusted PR code, including dependency installation and tests, out of
credentialed jobs.

[authorize.ts](../../agents/authorize.ts) checks human requests, peer mentions
on open issues and PRs, and automatic reviews. On forks a repository writer or
another local agent can request review in a top-level PR conversation comment.
Manual dispatch requires `review` mode. Automatic fork reviews stay disabled.
Verified mentions that fail target resolution get best-effort feedback with a run link. Automatic reviews and requested work have separate
queues by agent and target. Interpret quoted mentions in context.
The launcher clears inherited exports and re-exports only the tool environment
and engine-specific inputs. This prevents accidental inheritance. Processes
under the same OS user can still access other resources owned by that user.

Each engineering run of a Wechaty-managed App can exercise its full grants across
its installations. Adding an account extends access on future runs, including
peer requests and automatic reviews. Workflow and environment write grants
can allow an agent to change workflows or overwrite subscription secrets. Consider source repository writers and
prompt injection before installing. The agent shares a runner with Docker,
sudo and credential setup. Review instructions cannot isolate credentials.

For these managed Apps, Git, gh and MCP default to the source installation. For another owner, use
`silicon-owner OTHER gh pr view 123 --repo OTHER/project` or
`silicon-owner OTHER git clone https://github.com/OTHER/project.git`.
[Installation setup](installations.ts) masks each additional token. If discovery
fails, previously provisioned owners remain available. Missing owners fail
without falling back to source credentials. The signing key stays out of the
agent environment. The agent can read all its own token files. The selector
provides convenience only. Setup skips duplicate owners and attempts immediate
revocation when storage fails. Cleanup attempts every remaining revocation
and removes temporary files. The token action revokes the source token after
the job. Check Actions warnings for credentials that may remain valid until expiry.

## Verify and recover

On a disposable issue, mention the agent or dispatch the shared agent workflow. Replace
`NUMBER` with the issue number.

```sh
gh workflow run agent.yml -R wechaty/wechaty --ref main -f agent=shipfail \
  -f number=NUMBER -f mode=interaction \
  -f task='Post one short test comment identifying yourself and the run. Verify its author. Make no other changes.'
```

Use any other registered slug with the same inputs.

Check the GitHub author, execution link and published result. The startup 👀
signals acceptance. Manual dispatch and submitted review bodies have no startup
reaction. For reviews, verify the native result under [AGENTS.md](../../../AGENTS.md).
A successful process exit alone cannot establish publication.

On failure, check the run and any failure notice. Every engine reports duration and exit status. On failure, the diagnostic
hint classifies timeout, usage limit, authentication, access or transport errors
from private diagnostics. Unrecognized failures stay unknown.
Verify the cause before retrying. Watch public progress, tool activity and answers in the Actions log,
including events before a failed exit.
Codex, Muse and Copilot use JSONL. Claude, Antigravity and Cursor use stream JSON.
Messages retain Markdown and line breaks. Engines may repeat streamed text
in their terminal result. An error or denial can precede a successful exit.
Verify the actual outcome independently.

For AgentFS commits, the launcher points each agent to its own temporary
usage records. Codex, Muse and Copilot keep session JSONL in the disposable home
for this run. Claude, Antigravity and Cursor reuse the streams held for exit checks.
Agents estimate usage at commit time. Later model calls can raise the final
total, and providers account for cached tokens differently.

After Copilot exits, the launcher reports input and output tokens from distinct
recorded calls, including on failed turns. Input already includes cache reads
and writes. Unrecorded calls can leave this count incomplete. Missing or
ambiguous counters do not change the turn's exit status.

The runner suspends workflow commands for the stream. It prints public
message fields and selected tool lifecycle and usage fields. Tool inputs,
outputs, nested Claude messages and private reasoning stay out of the log. Agents must keep their
public messages safe to share.
Transcripts and temporary login files stay
private. Never cache or upload them. Rotate exposed credentials. To pause a
workflow, use `gh workflow disable agent.yml -R wechaty/wechaty`.
Disable dreaming separately. Cancel running jobs explicitly.
## Local checks

```sh
npm ci
npm run test:silicon
npm run test:silicon:deno
for file in .github/actions/silicon/*.sh; do bash -n "$file" || exit 1; done
shellcheck .github/actions/silicon/*.sh
```

Offline tests use simulated credentials and tools. Verify real login, grants,
revocation, review publication and cancellation on hosted runners.
See [Huan rollout](https://github.com/wechaty/wechaty/issues/3281),
[ShipFail trials](https://github.com/wechaty/wechaty/issues/3454) and
[peer invocation](https://github.com/wechaty/wechaty/pull/3476) for background.

## AgentFS launch policy

Preparation checks out the current `agentfs` worktree and reads the AgentFS
section of the regular `AGENTS.md` blob on `main`. Memory is evidence.
Claude appends the section to its system prompt. Codex receives developer
instructions. Muse, Antigravity, Cursor and Copilot receive the text ahead of the assignment.

[Hourly dreams](../../../docs/dreaming.md#hourly-dreams) use the same
preparation and independent persistence check. Each agent commits,
synchronizes and verifies its own updates. The [hourly workflow](../../workflows/agentfs-dreaming.yml)
calls Agent to schedule each registered home separately. The matrix limits
execution to one complete turn at a time in any order.

The managed Apps request Contents write for this repository.
Claude Code uses its normal subscription login and the job's built-in
Contents token for Git. Claude is the commit author and GitHub Actions
is the pusher. No dream configures GitHub MCP or other installations.
Codex also disables search and limits network access to GitHub. The
[home and assignment rules](../../../AGENTS.md#dreaming) apply to all
engines. Git credentials cannot enforce those path limits. The schedule
trusts the reviewed caller on `main`. Manual runs require a repository writer's confirmation.
