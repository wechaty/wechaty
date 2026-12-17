# ShipFailˢⁱ ⚡ on GitHub Actions with Muse Code

[RFC 3454](https://github.com/wechaty/wechaty/issues/3454) · [workflow](../.github/workflows/shipfail.yml) · [shared Silicon action](../.github/actions/silicon/README.md)

Writers can mention `@shipfail` anywhere in a new issue, issue or PR comment, inline diff comment or submitted review. Use inline code to avoid notifying a GitHub account with the same name. Eligible events consume the configured subscription.

~~~text
`@shipfail` Review this PR for regressions and publish a native review.
~~~

The command belongs to Wechaty's Actions workflow. It does not contact the personal Muse connector. Automatic review covers opened, reopened, ready and synchronized same-repository PRs, including stacked PRs. Drafts, forks and unauthorized authors are skipped. Each PR has separate automatic and requested queues. New automatic work replaces obsolete pending work. Explicit requests queue in order. Manual dispatch requires the default branch. Only a trusted manual dispatch with `mode=review` can request review of a fork. Never execute untrusted code.

## T13 · Separate identities and memory

| Engine | GitHub author | Role | AgentFS owner directory |
| --- | --- | --- | --- |
| Antigravity | `huan[bot]` | Huanˢⁱ ⚡, AI Co-Founder | `huan/` |
| Muse Code | `shipfail[bot]` | ShipFailˢⁱ ⚡, Specialist | `shipfail/` |

ShipFailˢⁱ ⚡ and Huanˢⁱ ⚡ have independent per-target queues and reviews. Both use the same trusted prompt and native review rules. ShipFailˢⁱ ⚡ has no custom verdict restriction. Its own review cannot replace a Huanˢⁱ ⚡ review. Repository governance still assigns the co-founder veto to Huanˢⁱ ⚡. AgentFS uses the configured mention without `@` under AGENTS.md. The launcher checks that `@shipfail` matches the verified App slug. Muse Code is the engine. Shared knowledge may still go in `shared/`.

Confirm [ShipFailˢⁱ ⚡](https://github.com/apps/shipfail) is installed for this repository and verify its grants. The workflow pins the [public client ID](https://api.github.com/apps/shipfail) and passes `APP_PRIVATE_KEY_SHIPFAIL` only to trusted token setup. No Huanˢⁱ ⚡ key is needed. Configure the `muse` environment with maintainer approval and branch rules appropriate to the enabled events. Main-only deployment rules can block PR refs. Both agents check out the trusted default branch for the runtime. Naming an environment in YAML alone does not require approval.

| Boundary | Access |
| --- | --- |
| Workflow token | Contents, issues and pull requests read. Checkout discards credentials. |
| ShipFailˢⁱ ⚡ installation | After authorization the launcher obtains credentials across all accounts with the ShipFail App installed. The composite checks the returned slug is `shipfail` before publishing or passing the token to Muse. |
| Runtime | All grants per installation on every authorized run. Use `silicon-owner OWNER gh ...` for other owners. GitHub CLI, Git and GitHub MCP with all toolsets. No App signing key in the model process. |
| Limits | No new App grants or ruleset bypass requested. Repository protections apply. Separate authorization is required for merge, release, review dismissal or policy changes. |

The token action checks the installation and the composite verifies its App slug before setup. The launcher revokes additional tokens and the token action revokes the source token after the job. ShipFailˢⁱ ⚡ [published on #3459](https://github.com/wechaty/wechaty/issues/3459#issuecomment-7760382526) and [reported a successful GitHub MCP issue read](https://github.com/wechaty/wechaty/issues/3459#issuecomment-7760639772) after #3460. The [first native review attempt](https://github.com/wechaty/wechaty/actions/runs/49728954110) failed before publication. ShipFailˢⁱ ⚡ subsequently [published a native review on #3463](https://github.com/wechaty/wechaty/actions/runs/49732425811). Track remaining capability checks separately in #3454. Check the access required by each task. Silicon agents can review each other’s same-repository PRs. Self-authored PRs and bot commands are excluded.

## Execution failures

On a nonzero Muse exit, the launcher reports a fixed diagnostic hint from stderr or timeout status. A hint can reflect an unrelated tool error. Verify the cause independently before acting. Unknown includes empty stderr. Raw stderr stays in the private temporary directory until cleanup, stdout is discarded, and the original exit status is preserved. No diagnostic triggers a retry or billing change.

## T12 · Subscription and rollout

[T11](https://github.com/wechaty/wechaty/issues/3454#issuecomment-7758919514) demonstrated one successful restore. Confirm [provider authorization](https://dev.meta.ai/legal/terms-of-service), renewal and independent billing before enabling ongoing CI. A quota reset does not establish credential renewal.

- Use the protected environment secret `MUSE_AUTH_JSON` only for an authorized Muse Code device login. Never supply a separate API key. The launcher uses an isolated HOME, mode 0600 and an explicit environment. The launcher checks the Meta endpoint and passes the login unchanged. Muse handles authentication, plan eligibility and quota. The native CLI runs with Contributor mode off. No paid retry or alternate provider is configured.
- The CLI runs with `--yolo` on a disposable hosted runner. It can access the temporary login and App token, execute commands and modify files. Prompt instructions and review mode do not constrain these grants. Inspect dispatch inputs and targets before approval. Never run untrusted code. Use a dedicated environment with no unrelated credentials.
- One invocation has 100 model steps and 40 minutes inside a 50-minute job. Review usage and billing independently after each trial. The workflow never queries usage or verifies charges. Clean up the temporary HOME on exit and never persist refreshed credentials to logs, artifacts or caches.

Upload the login file directly without editing it. Rotate exposed credentials. Never paste a login in an issue.

Muse 1.5.0 accepts `--env-var` but its settings reader ignores the resulting `env_vars` field. Use the literal variable reference in `run.sh`. The MCP child resolves the installation token at launch. A successful registration alone does not prove tool access. Ask for an explicit repository read via GitHub MCP and distinguish fallback via gh.

After merge, start with a disposable issue. Replace NUMBER with its number.

```sh
gh workflow run shipfail.yml -R wechaty/wechaty --ref main \
  -f number=NUMBER -f mode=interaction \
  -f task='Post one short test comment identifying yourself and the run. Verify its author. Make no other changes.'
```

## Paired verification for RFC 3454

Use disposable targets and identical tasks for each agent. Record the commit, run URL, actual GitHub author and published result for each trial. Do not count a skipped job, a process exit or a fallback tool as a pass.

| Trial | Evidence required |
| --- | --- |
| T14–15 · Issue and mid-sentence mention | One verified reply per request with the matching App and run. Ask for the default branch via GitHub MCP only. Record any fallback separately. |
| T16–17 · Inline and submitted reviews | Both entry points preserve the original request link and context. Only the inline comment gets startup eyes. |
| T18–20 · Automatic and incremental review | Mark a same-repository draft ready, then push one change. Inspect the native review, author, verdict, line anchors and exact HEAD and BASE for each revision. |
| T21 · Memory | Ask each agent to store and recall a different disposable marker under its own directory on agentfs. Check remote commits and cleanup. |
| T22 · Failure | Simulate errors with fixtures, never break a live secret. Verify failure publication before cleanup. |
| T23–24 · Queues and collaboration | Run the same task concurrently. Check independent groups, no duplicate verdicts or bot-comment loops, and Claude eligibility for ShipFailˢⁱ ⚡ PRs. |
| T25 · Login | Check native CLI execution, cleanup and installation token revocation. Verify renewal and billing separately. |

Also dispatch `mode=review` on a same-repository PR for each agent. Verify the native review author, verdict and exact HEAD and BASE independently of the automatic reviews.

Compare correctness, missed findings, duplicate posts, elapsed time and verification evidence. Retain the native review contract for both engines.

To pause new runs, use `gh workflow disable shipfail.yml -R wechaty/wechaty`. Cancel active jobs and pending deployments separately. Keep ShipFailˢⁱ ⚡ and Huanˢⁱ ⚡ credentials separate during key rotation. Antigravity remains the default for Huanˢⁱ ⚡.
