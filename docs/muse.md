# Muse Code on GitHub Actions

[RFC 3454](https://github.com/wechaty/wechaty/issues/3454) · [workflow](../.github/workflows/muse.yml) · [shared Silicon action](../.github/actions/silicon/README.md)

**Disabled by default.** This candidate lets the subscription owner dispatch trusted work on the default branch. No mention listener, automatic PR review or fork review is enabled. The official Meta connector is independent.

## T13 · Prepare the identity

1. An organization owner can [review the prefilled private App registration](https://github.com/organizations/wechaty/settings/apps/new?name=wechaty-muse&url=https%3A%2F%2Fgithub.com%2Fwechaty%2Fwechaty%2Fissues%2F3454&public=false&webhook_active=false&contents=write&issues=write&pull_requests=write&discussions=write&workflows=write&checks=read&actions=read). Confirm the slug `wechaty-muse`, owner Wechaty, no webhooks, no user OAuth and no organization permissions. If unavailable, revise the slug check and mention together before enabling.
2. Verify the grants below in GitHub, then install only on `wechaty/wechaty`. Use a dedicated key. Never reuse Huan's key. Record the public client ID as `APP_CLIENT_ID_MUSE` in the `muse` environment.
3. Restrict that environment to the protected default branch and require maintainer approval. Store `APP_PRIVATE_KEY_MUSE` there. Verify the App's identity before supplying a model login. Keep `MUSE_ENABLED` unset during setup.

| Boundary | Access |
| --- | --- |
| Workflow token | Contents, issues and pull requests read. Checkout discards credentials. |
| Dedicated installation | Contents, issues, pull requests, discussions and workflows write. Actions and checks read. Metadata read is implicit. |
| Runtime | All grants on that repository via one installation token. GitHub CLI, Git and GitHub MCP with all toolsets. No App signing key in the model process. |
| Limits | No administration, secrets management or ruleset bypass. Repository protections apply. Separate authorization is required for merge, release, review dismissal or policy changes. |

The token action checks the installation and the composite verifies its App slug before setup. The token is revoked by the token action after the job. Verify real publication as `wechaty-muse[bot]` and actual grants in a disposable issue before registry admission.

## T12 · Subscription and rollout

[T11](https://github.com/wechaty/wechaty/issues/3454#issuecomment-7758919514) demonstrated one successful restore. Confirm [provider authorization](https://dev.meta.ai/legal/terms-of-service), renewal and independent billing before enabling ongoing CI. A quota reset does not establish credential renewal.

- Use the protected environment secret `MUSE_AUTH_JSON` only for an authorized Muse Code device login. Never supply a separate API key. The launcher uses an isolated HOME, mode 0600 and an explicit environment. It requires the tested Everyday tier and both usage readings. Missing or exhausted allowance stops execution. The native CLI runs with Contributor mode off. No paid retry or alternate provider is configured.
- The CLI runs with `--yolo` on a disposable hosted runner. It can access the temporary login and App token, execute commands and modify files. Prompt instructions and review mode do not constrain these grants. Inspect dispatch inputs and targets before approval. Never run untrusted code. Use a dedicated environment with no unrelated credentials.
- One invocation has 100 model steps and 40 minutes inside a 50-minute job. Review usage and billing independently after each trial. A failed postflight can follow a successful write. Inspect GitHub before retrying. Clean up the temporary HOME on exit and never persist refreshed credentials to logs, artifacts or caches.

After approval and merge, set the **repository** variable `MUSE_ENABLED=true`. Start with a disposable issue. Replace NUMBER with its number.

```sh
gh workflow run muse.yml -R wechaty/wechaty --ref main \
  -f number=NUMBER -f mode=interaction \
  -f task='Post one short test comment identifying yourself and the run. Verify its author. Make no other changes.'
```

Confirm the author, execution link, absence of duplicate posts, subscription readings, AgentFS verification and cleanup. For a same-repository PR, dispatch `mode=review` and verify the native review and exact head SHA. No new model response schema is required.

To stop, unset `MUSE_ENABLED`, cancel active jobs and pending deployments, then remove the environment secrets. Revoke affected logins or keys if exposed. Antigravity remains the default for Silicon Huan.
