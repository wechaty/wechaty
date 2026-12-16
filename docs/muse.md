# Muse Code on GitHub Actions

[RFC 3454](https://github.com/wechaty/wechaty/issues/3454) · [workflow](../.github/workflows/muse.yml) · [shared Silicon action](../.github/actions/silicon/README.md)

**Enabled by default after merge.** `huan` can dispatch from the default branch, open an issue or start an issue/PR conversation comment with `@muse` followed by whitespace and the task. Use the inline-code spelling below to avoid notifying an unrelated GitHub user.

~~~text
`@muse` Review this PR for regressions and publish a native review.
~~~

The command belongs to Wechaty's Actions workflow. It does not contact the personal Muse connector. No automatic review, fork review, edited comments or inline diff comments. Use dispatch with `mode=review` for explicit review-only mode. Do not combine both engine mentions in one task.

## T13 · One Silicon Huan, two engines

Both engines publish as `huan[bot]`. Antigravity keeps the original signature. Muse signs as **Huanˢⁱ ⚡ Muse** and links its run. GitHub sees one reviewer. A second engine cannot supply an independent approval and can supersede that identity's prior review. Requested work shares the per-target Silicon queue. Automatic Antigravity reviews use a separate queue.

Reuse `APP_CLIENT_ID_HUAN` and `APP_PRIVATE_KEY_HUAN` from Silicon Huan without copying keys or registering a new App. Configure the `muse` environment with default-branch restrictions and maintainer approval. Configure protection before merge. Naming an environment in YAML alone does not require approval.

| Boundary | Access |
| --- | --- |
| Workflow token | Contents, issues and pull requests read. Checkout discards credentials. |
| Huan installation | After authorization the token action signs a fresh request for this repository only. The composite checks the returned slug is `huan` before publishing or passing the token to Muse. |
| Runtime | All grants on that repository via one installation token. GitHub CLI, Git and GitHub MCP with all toolsets. No App signing key in the model process. |
| Limits | No new App grants or ruleset bypass requested. Repository protections apply. Separate authorization is required for merge, release, review dismissal or policy changes. |

The token action checks the installation and the composite verifies its App slug before setup. The token is revoked by the token action after the job. Verify real publication as `huan[bot]` and actual grants in a disposable issue before registry admission.

## T12 · Subscription and rollout

[T11](https://github.com/wechaty/wechaty/issues/3454#issuecomment-7758919514) demonstrated one successful restore. Confirm [provider authorization](https://dev.meta.ai/legal/terms-of-service), renewal and independent billing before enabling ongoing CI. A quota reset does not establish credential renewal.

- Use the protected environment secret `MUSE_AUTH_JSON` only for an authorized Muse Code device login. Never supply a separate API key. The launcher uses an isolated HOME, mode 0600 and an explicit environment. It requires the tested Everyday tier and both usage readings. Missing or exhausted allowance stops execution. The native CLI runs with Contributor mode off. No paid retry or alternate provider is configured.
- The CLI runs with `--yolo` on a disposable hosted runner. It can access the temporary login and App token, execute commands and modify files. Prompt instructions and review mode do not constrain these grants. Inspect dispatch inputs and targets before approval. Never run untrusted code. Use a dedicated environment with no unrelated credentials.
- One invocation has 100 model steps and 40 minutes inside a 50-minute job. Review usage and billing independently after each trial. A failed postflight can follow a successful write. Inspect GitHub before retrying. Clean up the temporary HOME on exit and never persist refreshed credentials to logs, artifacts or caches.

After merge, start with a disposable issue. Replace NUMBER with its number.

```sh
gh workflow run muse.yml -R wechaty/wechaty --ref main \
  -f number=NUMBER -f mode=interaction \
  -f task='Post one short test comment identifying yourself and the run. Verify its author. Make no other changes.'
```

Confirm the author, execution link, absence of duplicate posts, subscription readings, AgentFS verification and cleanup. For a same-repository PR, dispatch `mode=review` and verify the native review and exact head SHA. No new model response schema is required.

To pause new runs, use `gh workflow disable muse.yml -R wechaty/wechaty`. Cancel active jobs and pending deployments separately. Do not remove shared Huan credentials during a normal rollback. Coordinate any emergency App revocation across both engines. Antigravity remains the default for Silicon Huan.
