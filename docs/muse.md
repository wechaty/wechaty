# ShipFail on GitHub Actions with Muse Code

[RFC 3454](https://github.com/wechaty/wechaty/issues/3454) · [workflow](../.github/workflows/shipfail.yml) · [shared Silicon action](../.github/actions/silicon/README.md)

Writers can mention `@shipfail` anywhere in a new issue, issue or PR comment, inline diff comment or submitted review. Use inline code to avoid notifying a GitHub account with the same name. Eligible events consume the configured subscription.

~~~text
`@shipfail` Review this PR for regressions and publish a native review.
~~~

The command belongs to Wechaty's Actions workflow. It does not contact the personal Muse connector. Automatic review covers opened, reopened, ready and synchronized same-repository PRs, including stacked PRs. Drafts, forks and unauthorized authors are skipped. Each PR has separate automatic and requested queues. New automatic work replaces obsolete pending work. Explicit requests queue in order. Manual dispatch requires the default branch. Only a trusted manual dispatch with `mode=review` can request review of a fork. Never execute untrusted code.

## T13 · Separate identities and memory

| Engine | GitHub author | Role | AgentFS owner directory |
| --- | --- | --- | --- |
| Antigravity | `huan[bot]` | Silicon Huan, AI Co-Founder | `huan/` |
| Muse Code | `shipfail[bot]` | ShipFail, trial Specialist | `shipfail/` |

ShipFail and Silicon Huan have independent per-target queues and reviews. Both use the same trusted prompt and native review rules. ShipFail has no custom verdict restriction. Its own review cannot replace a Huan review. Repository governance still assigns the co-founder veto to Silicon Huan. AgentFS uses the configured mention without `@` under AGENTS.md. The launcher checks that `@shipfail` matches the verified App slug. Muse Code is the engine. Shared knowledge may still go in `shared/`.

Confirm [ShipFail](https://github.com/apps/shipfail) is installed for this repository and verify its grants. The workflow pins the [public client ID](https://api.github.com/apps/shipfail) and passes `APP_PRIVATE_KEY_SHIPFAIL` only to the token action. No Huan key is needed. Configure the `muse` environment with maintainer approval and branch rules appropriate to the enabled events. Main-only deployment rules can block PR refs. Both agents check out the trusted default branch for the runtime. Naming an environment in YAML alone does not require approval.

| Boundary | Access |
| --- | --- |
| Workflow token | Contents, issues and pull requests read. Checkout discards credentials. |
| ShipFail installation | After authorization the token action signs a fresh request for this repository only. The composite checks the returned slug is `shipfail` before publishing or passing the token to Muse. |
| Runtime | All grants on that repository via one installation token. GitHub CLI, Git and GitHub MCP with all toolsets. No App signing key in the model process. |
| Limits | No new App grants or ruleset bypass requested. Repository protections apply. Separate authorization is required for merge, release, review dismissal or policy changes. |

The token action checks the installation and the composite verifies its App slug before setup. The token is revoked by the token action after the job. Verify real publication as `shipfail[bot]` and actual grants in a disposable issue before registry admission.

## T12 · Subscription and rollout

[T11](https://github.com/wechaty/wechaty/issues/3454#issuecomment-7758919514) demonstrated one successful restore. Confirm [provider authorization](https://dev.meta.ai/legal/terms-of-service), renewal and independent billing before enabling ongoing CI. A quota reset does not establish credential renewal.

- Use the protected environment secret `MUSE_AUTH_JSON` only for an authorized Muse Code device login. Never supply a separate API key. The launcher uses an isolated HOME, mode 0600 and an explicit environment. It requires one of the [documented subscription plans](https://dev.meta.ai/docs/muse-code/subscriptions) (Everyday, High, Power or Maximum Usage) and both usage readings. Missing or exhausted allowance before execution stops the run. The native CLI runs with Contributor mode off. No paid retry or alternate provider is configured.
- The CLI runs with `--yolo` on a disposable hosted runner. It can access the temporary login and App token, execute commands and modify files. Prompt instructions and review mode do not constrain these grants. Inspect dispatch inputs and targets before approval. Never run untrusted code. Use a dedicated environment with no unrelated credentials.
- One invocation has 100 model steps and 40 minutes inside a 50-minute job. Review usage and billing independently after each trial. The post-run reading is diagnostic. An unavailable meter warns without announcing task failure or retrying a completed write. Neither reading proves zero separate charges. Clean up the temporary HOME on exit and never persist refreshed credentials to logs, artifacts or caches.

Validate a fresh login locally before uploading it. Run `jq -e '.providers.meta.subs_active == true' ~/.config/muse/auth.json >/dev/null` and stop on any error. Rotate exposed credentials. Never paste a login in an issue.

Muse 1.5.0 accepts `--env-var` but its settings reader ignores the resulting `env_vars` field. Use the literal variable reference in the adapter. The MCP child resolves the installation token at launch. A successful registration alone does not prove tool access. Ask for an explicit repository read via GitHub MCP and distinguish fallback via gh.

After merge, start with a disposable issue. Replace NUMBER with its number.

```sh
gh workflow run shipfail.yml -R wechaty/wechaty --ref main \
  -f number=NUMBER -f mode=interaction \
  -f task='Post one short test comment identifying yourself and the run. Verify its author. Make no other changes.'
```

Confirm the author, execution link, absence of duplicate posts, subscription readings, AgentFS verification and cleanup. For a same-repository PR, dispatch `mode=review` and verify the native review and exact head SHA. No new model response schema is required.

To pause new runs, use `gh workflow disable shipfail.yml -R wechaty/wechaty`. Cancel active jobs and pending deployments separately. Keep ShipFail and Huan credentials separate during key rotation. Antigravity remains the default for Silicon Huan.
