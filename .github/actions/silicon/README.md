# Silicon action

[Huan](../../workflows/huan.yml) and [ShipFail](../../workflows/shipfail.yml)
use this launcher. Each workflow owns its events, runner, timeout and queues.
The action authorizes requests, prepares credentials and runs the selected engine.
See [Silicon](../../../docs/silicon.md) for identities and roles.

## Setup

Install each GitHub App on the intended accounts and check its grants.
Use disposable hosted Ubuntu runners. Keep the two Apps’ keys and subscription
logins separate, including during rotation.

| Workflow | App key | Engine login |
| --- | --- | --- |
| `huan.yml` | `APP_PRIVATE_KEY_HUAN` | `ANTIGRAVITY_AUTH_JSON` |
| `shipfail.yml` | `APP_PRIVATE_KEY_SHIPFAIL` | `MUSE_AUTH_JSON` in the protected `muse` environment |

Configure reviewers and deployment branches on the environment itself.
Main-only rules can block PR runs. Upload the authorized Muse device login
file unchanged. Never use a separate API key or paste credentials in an issue.
Verify [provider terms](https://dev.meta.ai/legal/terms-of-service), renewal,
quota and billing independently. A successful restore proves only that login worked.

[Action inputs](action.yml) select the engine, identity and subscription.
[prepare.sh](prepare.sh) installs Antigravity from upstream or a pinned Muse
binary and pulls the latest GitHub MCP image. [run.sh](run.sh) owns login,
MCP configuration, timeouts and cleanup. Preserve its literal token reference
when upgrading Muse and verify a real MCP read separately from CLI access.

## Changing an App

Compare `GET /apps/{app_slug}` with the [registry](../../agents/registry.ts).
Update the registry, workflow inputs, mention filter and team listing together.
Stage compatibility on the default branch before switching live inputs.
A slug change also requires routing and AgentFS migration. CI checks the
registered profiles against GitHub. The launcher checks the issuing App
before handing over credentials or publishing a failure notice.

## Security boundary

Check out the trusted default branch with `persist-credentials: false`.
Same-repository PRs, including stacked PRs, use the workflow from the merge
ref. Writers can change that workflow. Never check out or execute untrusted
PR code, including dependency installation or tests, in a credentialed job.

[authorize.ts](../../agents/authorize.ts) checks human requests, peer mentions
on open issues and automatic reviews. Fork PRs require explicit default-branch
dispatch in `review` mode. Automatic reviews and requested work have separate
queues per agent and target. Of the three workflows, only Claude's automatic
review filter admits `cursor[bot]` as a PR event sender. A trusted sender may
quote a mention that starts a run. Evaluate the actual request before acting.

Every admitted run can exercise the full grants of the running App across
its installations. Adding an account extends access on future runs, including
peer requests and automatic reviews. Consider source repository writers and
prompt injection before installing. The agent shares a runner with Docker,
sudo and credential setup. Review instructions cannot isolate credentials.

Git, gh and MCP default to the source installation. For another owner, use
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

Check the GitHub author, execution link and published result. The startup 👀
signals acceptance. Manual dispatch and submitted review bodies have no startup
reaction. For reviews, verify the native result under [AGENTS.md](../../../AGENTS.md).
A successful process exit alone cannot establish publication.

On failure, check the run and any failure notice. A Muse diagnostic is a hint.
Verify the cause before retrying. Raw output and temporary login files stay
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
