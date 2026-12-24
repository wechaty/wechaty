# Silicon action

[Huan](../../workflows/huan.yml), [ShipFail](../../workflows/shipfail.yml), [zixia](../../workflows/zixia.yml),
[Wechaty](../../workflows/wechaty.yml) and [Claude](../../workflows/claude.yml) use this launcher. Each identity owns its events and per-target queue.
The action authorizes requests, prepares credentials and runs the selected engine.
See [Silicon](../../../docs/silicon.md) for identities and roles.

The four managed workflows select events and queues, then pass the App slug and engine
to [Silicon agent](../../workflows/silicon-agent.yml). The engine selects a job before
checkout. Trusted registry data supplies the public name and client ID. The reusable
call must permit every route, including skipped jobs. Each selected runner narrows
its workflow token independently of the installation token issued by this action.

Claude dreams use the same reusable workflow. [Claude engineering](../../workflows/claude.yml)
calls this action directly. Anthropic [rejected the changed PR workflow](https://github.com/wechaty/wechaty/actions/runs/50612162367/job/156170746448)
before it could review the change. See the [provider constraint](../../../docs/claude-agent-permission-policy.md#engineering-credentials-and-limits).
Every current caller supplies its own engine, mention and name. When rolling back
to the former implicit Huan inputs, restore compatible action defaults before the caller.

## Setup

### Conversation events

In Settings → Actions → Policies, check the effective event allowlist for
`huan.yml`, `zixia.yml`, `wechaty.yml` and `shipfail.yml`. Preserve
`pull_request`, `pull_request_target`, `issues`, `issue_comment`,
`pull_request_review`, `pull_request_review_comment` and `workflow_dispatch`.
Include `discussion` and `discussion_comment`. A policy denial can produce
`startup_failure` before any job runs. Check policy insights before debugging
the admission helper. Never execute fork code on the privileged target event.

Enable Discussions in the repository. Confirm Discussions read and write for
each participating GitHub App installation. Verify label access with
`viewerCanLabel` and test reactions and replies using the App identity.
A Discussion webhook may omit labels. The workflow reads live ownership via
GraphQL before starting inference. Incomplete label results skip continuation.

### Agent credentials

Use [Silicon naming conventions](../../../docs/silicon.md#naming-conventions).
Create [`silicon`](https://github.com/wechaty/wechaty/settings/environments)
with **No restriction** on deployment branches and tags and no required
reviewers. This admits PR merge refs and stacked PRs. Use disposable hosted
runners. Any admitted workflow can request every environment secret, including
a changed workflow on a same-repository branch. Trust repository writers
accordingly. The team uses separate jobs and passes credentials explicitly.

For [Claude](../../../docs/claude-agent-permission-policy.md), allow `workflow_run`
in the consumer and Discussion creation and comment events in the unprivileged
relay. Allow `id-token: write` for Claude’s job. No App key is needed.

### Migrate before merging

| Identity | App key | Engine credential |
| --- | --- | --- |
| huan | `APP_PRIVATE_KEY_HUAN` | `ANTIGRAVITY_AUTH_JSON` |
| shipfail | `APP_PRIVATE_KEY_SHIPFAIL` | `MUSE_AUTH_JSON` |
| claude | Anthropic OIDC exchange | `CLAUDE_CODE_OAUTH_TOKEN` |
| wechaty | `APP_PRIVATE_KEY_WECHATY` | `CODEX_SUBSCRIPTION_JSON` via provision |
| zixia | `APP_PRIVATE_KEY_ZIXIA` | Same `CODEX_SUBSCRIPTION_JSON` |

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

[Wechaty](../../workflows/wechaty.yml) and [zixia](../../workflows/zixia.yml)
reach the [Codex engine](../../workflows/engine-codex.yml) through the [shared launcher](../../workflows/silicon-agent.yml). This local workflow inherits the caller's secret context,
so treat edits to it as privileged. Each job selects `silicon` and passes
only the required secrets to its steps. The default-branch registry determines
the App key name. An environment key takes precedence over the repository key.
All callers share the `silicon-codex-renewal` queue in this repository. Each
execution receives its own run- and attempt-specific bearer. Admission and execution can post request feedback. The renewal failure
reporter can also comment. The credential writer keeps a read-only workflow token.

[RFC 3448](https://github.com/wechaty/wechaty/issues/3448) uses a separate direct
subscription grant. Never upload personal Codex auth.json. The [managed login
guide](https://developers.openai.com/codex/auth/ci-cd-auth) excludes public repos.
Confirm provider eligibility for hosted use of this distinct grant before enabling.
A successful local inference test does not establish eligibility.

1. Install each App with Environments write on the source repository and set its
   key from the table above. Engineering tokens use the full grants of each installation.
   A new caller skips automatic review until its identity is registered on the default branch.
2. Skip provisioning when adding an App to an existing subscription. For initial
   setup or recovery, disable and drain **both** callers. Use a reviewed checkout on macOS with
   Deno and gh signed into github.com. Confirm the destination and sign in through
   the browser. This creates a separate registration and pipes JSON directly to gh.

```sh
deno run --no-config --allow-run=gh,/usr/bin/open --allow-net=127.0.0.1,auth.openai.com scripts/codex-subscription.ts provision --repo wechaty/wechaty
gh secret list --repo wechaty/wechaty --env silicon
```

3. Enable the configured callers in Actions. Dispatch a review or use an authorized
   mention, including inline PR comments. Both agents automatically review eligible same-repository PRs,
   including stacked PRs, on open, reopen, ready for review and new commits.
   Each agent skips drafts and its own PRs.
   Verify that the CLI default model works with the subscription. For local use,
   rerun `sub setup` to regenerate `scodex` without model or effort overrides.

Each agent queues candidate mentions, dispatches and automatic events by target
before renewal. Unrelated comments use a run-specific group. Authorization runs
inside the queue, so even rejected mentions can occupy a pending slot. After authorization it posts
👀 for supported events and passes the reaction ID to the launcher. The separate
subscription queue serializes only authorized renewal jobs. Each reads the environment secret at job
start. Hosted renewal targets 50 minutes for setup and a 40-minute run. Local
use keeps a three-minute margin. Both honor the provider’s earliest refresh time.
Before exchange the writer replaces the grant with a pending marker to prevent replay after cancellation. It immediately saves
the successor and only then writes a short-lived `CODEX_ACCESS_<run>_<attempt>`
secret. A new VM validates the handoff and runs Codex with apps disabled. A third
job removes that secret. No login artifacts, local profile sync or keepalive cron.

A failed renewal triggers a separate workflow notice on the authorized issue or PR.
If exchange or persistence is interrupted, disable both callers, drain jobs and
re-provision if the grant is invalid or pending. Revoke abandoned grants in
ChatGPT. Delete stranded access secrets after cancellation. Retrying cleanup targets the original renewal attempt.
To retry execution, dispatch again or rerun all jobs. The launcher stops before bearer expiry
or after 40 minutes, whichever comes first. A near-expiry token may shorten work.

## Changing an App

Compare `GET /apps/{app_slug}` with the [registry](../../agents/registry.yml).
Update the registry, workflow inputs, mention filter and team listing together.
Stage compatibility on the default branch before switching live inputs.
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
queues per agent and target. Only Claude's automatic
review filter admits `cursor[bot]` as a PR event sender. A trusted sender may
quote a mention that starts a run. Evaluate the actual request before acting.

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

On a disposable issue, mention the agent or dispatch its workflow. Replace
`NUMBER` with the issue number.

```sh
gh workflow run shipfail.yml -R wechaty/wechaty --ref main \
  -f number=NUMBER -f mode=interaction \
  -f task='Post one short test comment identifying yourself and the run. Verify its author. Make no other changes.'
```

For Wechaty or Zixia, use `wechaty.yml` or `zixia.yml` with the same inputs.

Check the GitHub author, execution link and published result. The startup 👀
signals acceptance. Manual dispatch and submitted review bodies have no startup
reaction. For reviews, verify the native result under [AGENTS.md](../../../AGENTS.md).
A successful process exit alone cannot establish publication.

On failure, check the run and any failure notice. All four engines report duration and exit status. On failure, the diagnostic
hint classifies timeout, usage limit, authentication, access or transport errors
from private diagnostics. Unrecognized failures stay unknown.
Verify the cause before retrying. Watch public progress, tool activity and answers in the Actions log,
including events before a failed exit.
Codex and Muse use JSONL. Claude and Antigravity use stream JSON.
Messages retain Markdown and line breaks. Engines may repeat streamed text
in their terminal result. An error or denial can precede a successful exit.
Verify the actual outcome independently.

For AgentFS commits, the launcher points each agent to its own temporary
usage records. Codex and Muse keep session JSONL in the disposable home
for this run. Claude and Antigravity reuse the streams held for exit checks.
Agents estimate usage at commit time. Later model calls can raise the final
total, and providers account for cached tokens differently.

The runner suspends workflow commands for the stream. It prints public
message fields and selected tool lifecycle and usage fields. Tool inputs,
outputs, nested Claude messages and private reasoning stay out of the log. Agents must keep their
public messages safe to share.
Transcripts and temporary login files stay
private. Never cache or upload them. Rotate exposed credentials. To pause a
workflow, run `gh workflow disable shipfail.yml -R wechaty/wechaty` with the
appropriate filename. Cancel active jobs and pending deployments separately.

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
instructions. Muse and Antigravity receive the text ahead of the assignment.

[Hourly dreams](../../../docs/dreaming.md#hourly-dreams) use the same
preparation and independent persistence check. Each agent commits,
synchronizes and verifies its own updates. The [hourly workflow](../../workflows/agentfs-dreaming.yml)
reads the public `team` from the [registry](../../agents/registry.yml) on
`main`. Each matrix entry calls [one turn](../../workflows/silicon-agent.yml)
with its registered identity and engine. Keep `max-parallel: 1` through
cleanup because Codex agents share a temporary bearer name for a run
and attempt. The order of turns is unspecified.

The four managed Apps request Contents write for this repository.
Claude Code uses its normal subscription login and the job's built-in
Contents token for Git. Claude is the commit author and GitHub Actions
is the pusher. No dream configures GitHub MCP or other installations.
Codex also disables search and limits network access to GitHub. The
[home and assignment rules](../../../AGENTS.md#dreaming) apply to all
engines. Git credentials cannot enforce those path limits. The schedule
trusts the reviewed caller on `main`. Manual runs require a repository writer's confirmation.
