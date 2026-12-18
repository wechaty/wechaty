# Silicon action

[Huan](../../workflows/huan.yml), [ShipFail](../../workflows/shipfail.yml) and
[Wechaty](../../workflows/wechaty.yml) use this launcher. Each workflow owns its events, runner, timeout and queues.
The action authorizes requests, prepares credentials and runs the selected engine.
See [Silicon](../../../docs/silicon.md) for identities and roles.

## Setup

Use GitHub App slugs for identities and secret prefixes. The shared GitHub Actions
environment is `silicon`. It groups trusted workflows, not runner filesystems.
Every admitted workflow can request these secrets. Review workflow changes and
restrict deployments to the default branch. Use disposable GitHub-hosted runners.

| App | App key | Subscription |
| --- | --- | --- |
| huan | `APP_PRIVATE_KEY_HUAN` | Existing repository secret `ANTIGRAVITY_AUTH_JSON` |
| shipfail | `APP_PRIVATE_KEY_SHIPFAIL` | Stage `SHIPFAIL_AUTH_JSON` in silicon before switching |
| wechaty | `APP_PRIVATE_KEY_WECHATY` | `WECHATY_SUBSCRIPTION_JSON` in silicon |

ShipFail stays on `muse` until the repository variable `SHIPFAIL_USE_SILICON=true`.
Re-upload the authorized device login from its source, check App key availability,
then verify a dispatch before retiring the old secret. GitHub cannot export its
plaintext. Huan and Claude keep their existing repository bindings since applying
main-only deployment rules to their automatic PR jobs would block those reviews.
Verify [provider terms](https://dev.meta.ai/legal/terms-of-service), quota and billing.

## Wechaty subscription

[RFC 3448](https://github.com/wechaty/wechaty/issues/3448) uses a separate direct
subscription grant. Never upload personal Codex auth.json. The [managed login
guide](https://developers.openai.com/codex/auth/ci-cd-auth) excludes public repos.
Confirm provider eligibility for hosted use of this distinct grant before enabling.
A successful local inference test does not establish eligibility.

1. Create `silicon` in Settings → Environments, restrict it to main and store
   `APP_PRIVATE_KEY_WECHATY` there. Approve Environments write for the App
   installation. Its agent tokens omit Environments, Secrets and Workflows write.
2. With the workflow disabled and idle, use a reviewed checkout on macOS with
   Deno and gh signed into github.com. Confirm the destination and sign in through
   the browser. This creates a separate registration and pipes JSON directly to gh.

```sh
deno run --no-config --allow-run=gh,/usr/bin/open --allow-net=127.0.0.1,auth.openai.com scripts/codex-subscription.ts provision --repo wechaty/wechaty
gh secret list --repo wechaty/wechaty --env silicon
```

3. Set repository variable `WECHATY_ENABLED=true` after approval. Dispatch from main.
   Use issue comments for PR requests. Review events on PR refs are excluded.

Only authorized renewal jobs queue. Each reads the environment secret at job
start. A fresh grant is reused. Before exchanging a stale grant the writer replaces
it with a pending marker to prevent replay after cancellation. It immediately saves
the successor and only then writes a short-lived `WECHATY_ACCESS_<run>_<attempt>`
secret. A new VM validates the handoff and runs Codex with apps disabled. A third
job removes that secret. No login artifacts, local profile sync or keepalive cron.

If exchange or persistence is interrupted, disable admission, drain jobs and
re-provision if the grant is invalid or pending. Revoke abandoned grants in
ChatGPT. Delete stranded access secrets after cancellation. Start a new dispatch
instead of retrying only a failed job. The launcher stops before bearer expiry
or after 40 minutes, whichever comes first. A near-expiry token may shorten work.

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

For Wechaty, use `wechaty.yml` with the same inputs.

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
