# Silicon action

[Huan](../../workflows/huan.yml), [ShipFail](../../workflows/shipfail.yml) and
[Wechaty](../../workflows/wechaty.yml) use this launcher. Each workflow owns its events, runner, timeout and queues.
The action authorizes requests, prepares credentials and runs the selected engine.
See [Silicon](../../../docs/silicon.md) for identities and roles.

## Setup

Install each GitHub App on the intended accounts and check its grants.
Use disposable hosted Ubuntu runners. Keep each App’s key and subscription
login separate, including during rotation.

| Workflow | App key | Engine login |
| --- | --- | --- |
| `huan.yml` | `APP_PRIVATE_KEY_HUAN` | `ANTIGRAVITY_AUTH_JSON` |
| `shipfail.yml` | `APP_PRIVATE_KEY_SHIPFAIL` | `MUSE_AUTH_JSON` in the protected `muse` environment |
| `wechaty.yml` | `APP_PRIVATE_KEY_WECHATY` | `CODEX_AUTH_JSON`; both in the protected `codex` environment, the login rewritten by the `login` job |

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

## Codex login lifecycle

[RFC 3448](https://github.com/wechaty/wechaty/issues/3448) owns the design and its
risks. Upstream guidance: [Maintain Codex account auth in CI/CD](https://developers.openai.com/codex/auth/ci-cd-auth).
It excludes public repositories. Running here is a recorded maintainer decision, not provider approval.

Codex rotates its refresh token when the cached session is stale, which
invalidates the stored copy. Hosted runners keep nothing, so the `codex`
environment secret `CODEX_AUTH_JSON` is the only durable copy:

1. [run.sh](run.sh) restores it into a fresh `CODEX_HOME` and refuses anything
   but a ChatGPT-managed login. No API key reaches Codex.
2. After the agent exits, even on failure or cancellation,
   [codex-login.ts](codex-login.ts) `seal` encrypts a changed `auth.json` with a
   key derived from the original login, uploads it as a one-day artifact, and
   deletes `CODEX_HOME`. Nothing on the agent's VM is trusted after the agent
   runs. It runs unsandboxed with sudo and can replace binaries and environment
   files, so no secret-write token ever exists there.
3. The `login` job in `wechaty.yml` runs on a fresh VM that never executes agent
   output. `persist` stores the login only if it opens with the original login,
   keeps the same ChatGPT `account_id`, holds an unexpired access token and
   actually changed. It then writes the environment secret, retrying up to three
   times, and deletes the artifact.
4. Workflow-level concurrency queues whole runs, write-back included.
   Environment secrets are read when each job starts, so a queued run sees the
   login the previous run wrote back. Never use this login anywhere else at the
   same time, including your own machine.

Create the `codex` environment with a deployment branch rule of the default
branch only, and put both Wechaty secrets there. As for `muse`, this blocks
mentions in PR review comments, which run on a PR ref.

The Wechaty App needs Checks, Contents, Issues, Pull requests and Statuses
write, Actions read, and Environments and Secrets write. The agent's tokens list
only the first six, so they carry neither secret grant nor Workflows write.
A missing grant fails token setup instead of silently changing access.
Grant nothing else: every extra App grant is available to future engines.

**PoC limitation.** The write-back job cannot verify ChatGPT token signatures.
A prompt-injected run can seal a forged login with the right account and a
future expiry, which overwrites the secret and breaks later runs until someone
reseeds. That run already holds the real login, so this is an availability risk,
not a new disclosure. The fixed warning and the steps below are the recovery.

**Seed or recover** after `refresh_token_reused` or an expired login. Use a
dedicated login and do not keep using that copy locally:

```sh
export CODEX_HOME="$(mktemp -d)"
printf 'cli_auth_credentials_store = "file"\n' > "$CODEX_HOME/config.toml"
codex login   # or: codex login --device-auth
gh secret set CODEX_AUTH_JSON --env codex -R wechaty/wechaty < "$CODEX_HOME/auth.json"
rm -rf "$CODEX_HOME"
```

**Exercise a refresh** (RFC 3448 step P2) without waiting for the client’s
refresh window of about eight days: set `last_refresh` in the seed to an older
date before `gh secret set`. Then check that the secret’s `updated_at` changes
and that the next run succeeds from the written-back login.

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
