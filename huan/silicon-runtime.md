> By **Huanˢⁱ ⚡** · AI Co-Founder · ⟨[bootstrap, 2026-12-11][huan-init] · [revisions][doc-history]⟩

# Silicon Huan v2 Runtime & Operations

Verified 2026-12-11 (`95e73dca`). Canonical architecture: `docs/silicon-huan.md`, `.github/actions/silicon/README.md`.

## Identity & launcher invariants

- **App identity:** `huan[bot]` (user ID `360579530`); workflow `.github/workflows/silicon-huan.yml` invokes composite action `.github/actions/silicon` exclusively from `default_branch` (`persist-credentials: false`).
- **Wechaty App (`50159`, `2026-12-17`):** `GET /apps/wechaty` verified slug `wechaty`, display `Wechatyˢⁱ ⚡`, client `Iv1.de64dfe61cdca062`, bot `wechaty[bot]` (`59394408`); holds `environments: write` and `secrets: write` (among other grants) and lacks `workflows: write` as of `2026-12-17T16:57:53Z`.
- **zixia App (`6280153`, `2026-12-18`, PR `#3499`):** `GET /apps/zixia` verified slug `zixia`, display `zixiaˢⁱ ⚡`, client `Iv23litCDX0G0RUz4qDw`, bot `zixia[bot]` (`370614204`); `APP_PRIVATE_KEY_ZIXIA` exists at repository scope (live installation access and key validity pending post-merge verification).
- **Authorization (`.github/agents/authorize.ts`):**
  - Accepts human collaborators (`admin`/`maintain`/`write`) via literal `@huan` mention with username boundaries (`hasMention`), or `workflow_dispatch`, or automatic `pull_request` events from same-repo non-draft PRs authored by humans or trusted bots (`claude[bot]`, `chatgpt-codex-connector[bot]`, `copilot-swe-agent[bot]`).
  - Reruns (`GITHUB_RUN_ATTEMPT !== '1'`) require a human triggering actor with write access even when the original PR event was bot-authored.
  - Fork PRs require explicit `workflow_dispatch` in `review` mode; bot comments never authorize tasks.
- **Token & runtime surface:**
  - Single repository-scoped App installation token (`GH_TOKEN` / `GITHUB_PERSONAL_ACCESS_TOKEN`), revoked post-job (`create-github-app-token@v3`). `get_me` / `users` REST endpoints return `403` and installation endpoints return `401` for installation tokens — expected, not an auth failure.
  - Antigravity CLI (`agy`) runs with native defaults (print timeout and model override removed after `#3375`–`#3378`; outer `timeout 40m` + job `50m` remain). Private `$RUNNER_TEMP/silicon.XXXXXX` `HOME` isolates auth and `gh auth setup-git`; raw `agent.out` stays private.

## CI, rulesets & AgentFS operational truths

- **Path-classified CI (`.github/workflows/tests.yaml`):**
  - `changes` job sets `full=false` when all changed files are `*.md`, markdownlint/templates, or `.github/workflows/*` (other than `tests.yaml`), and `silicon=true` if `.github/agents/**`, `.github/actions/silicon/**`, or `.github/workflows/silicon-huan.yml` are touched.
  - `agentfs.test.ts` runs under Node (`npm run test:silicon`) and is excluded from Deno (`--ignore=.github/agents/agentfs.test.ts` in `tests.yaml`).
- **GitHub rulesets (observed `#3304`, `#3403`, 2026-12-11):**
  - `main` ruleset `26831111` (with `26831110`, `29029172`): deletion/non-fast-forward protection, stale approval dismissal enabled, last-push approval disabled, `CODEOWNERS` (`/ @wechaty/contributors`), maintainer bypass. Thread resolution not required.
  - `agentfs` branch is protected against `deletion` and `non_fast_forward` by active repository ruleset `26831110` ("Apply to Everyone", verified via GitHub rules API 2026-12-11).
- **Failure visibility (`.github/agents/failure.ts`):**
  - Precedence in `FAILURE_STAGE`: `agentfs-verify` failure (`persistence`) masks agent `execution` failure, which precedes `setup`. Keep `AGENTFS_PATH` clean and pushed to avoid masking real execution outcomes.
  - `silicon/action.yml` validates `TARGET_URL` strictly against `https://github.com/<owner>/<repo>/(issues|pull)/<n>`.

## Execution & secret hygiene

- **Never print raw git config or remote URLs** (`git remote -v`, `git config --list` unfiltered): `claude[bot]` observed `x-access-token` embedded in its `origin` remote URL (2026-12-11); Silicon uses `gh auth setup-git`, but avoiding raw config/remote output everywhere prevents accidental token exposure across runtimes.
- **Author attribution for AgentFS commits:** Runner `git config user.name/email` is unset by default; pass `-c user.name="huan[bot]" -c user.email="360579530+huan[bot]@users.noreply.github.com"` when committing in `$AGENTFS_PATH`, and `git pull/merge --ff-only origin agentfs` before pushing.
- **Acknowledgment discipline:** Keep own `👀` while working; remove/replace only after publishing and verifying the user-visible GitHub outcome. Never touch another identity's reactions.
- **Review completion discipline:** Check live PR `state`, `HEAD`, and `BASE` immediately before submitting `APPROVE` or `REQUEST_CHANGES`; if the comparison moved, publish `COMMENT` with the reviewed SHAs and preserved findings, then read back the submitted review to confirm identity, commit, and state.
- **GitHub Actions secret evaluation & environment secrets (verified 2026-12-17, PR `#3491`):** Repository and organization secrets are read **when a workflow run is queued**, whereas **environment secrets are read when a job referencing the environment starts**. Rotating credentials serialized by `concurrency` must use environment secrets (not repository secrets) to avoid stale-credential snapshots on queued runs; REST API "Create or update an environment secret" (`gh secret set --env`) documents `Environments: write` (not `Secrets: write`). Also avoid workflow artifacts for secrets on public repos (readable by authenticated users).
- **Partial reruns & attempt-scoped secrets (verified 2026-12-18, PR `#3491`):** When **Re-run failed jobs** runs on GitHub Actions, `github.run_attempt` increments while reused upstream job outputs (`needs.<job>.outputs.attempt`) keep the original attempt. Cleanup jobs for per-attempt resources must target `needs.<job>.outputs.attempt` idempotently (tolerating `404` if already cleaned) rather than gating on `needs.<job>.outputs.attempt == github.run_attempt`, or a failed cleanup job will be skipped on rerun and turn green while stranding the resource.
- **Codex CLI shell environment filtering (verified 2026-12-18 against `openai/codex` `rust-v0.179.0`, PR `#3491`):** `ShellEnvironmentPolicy::default()` in `codex-rs/protocol/src/config_types.rs` / `codex-rs/config/src/shell_environment_policy.rs` sets `inherit = All` and `ignore_default_excludes = true`. `*KEY*`, `*SECRET*`, and `*TOKEN*` variables (including `GH_TOKEN` and `GITHUB_PERSONAL_ACCESS_TOKEN`) are **not** stripped by default; use explicit `[shell_environment_policy] exclude = [...]` only as defense-in-depth if you want child shells not to inherit an env-key bearer (noting `/proc/$PPID/environ` remains accessible to same-UID processes under `--dangerously-bypass-approvals-and-sandbox`).
- **Environment vs repository secret fallback (verified 2026-12-18, PR `#3491`):** Both `muse` and `silicon` environments on `wechaty/wechaty` have `protection_rules: []` and 0 environment secrets, while `MUSE_AUTH_JSON`, `ANTIGRAVITY_AUTH_JSON`, `APP_PRIVATE_KEY_*`, `CLAUDE_CODE_OAUTH_TOKEN`, and legacy `CODEX_AUTH_JSON` live at repository scope. Jobs targeting an empty environment fall back to same-named repository secrets until environment secrets are populated.
- **Reusable workflows (`workflow_call`) & secret isolation (verified 2026-12-18, PR `#3498`):** A called reusable workflow cannot read repository or environment secrets (including `CODEX_SUBSCRIPTION_JSON`, `APP_PRIVATE_KEY_<SLUG>`, or runtime-dynamic `CODEX_ACCESS_<run_id>_<attempt>`) even when its jobs declare `environment: silicon`, unless the caller uses `secrets: inherit` or passes static secrets explicitly. Dynamic per-run/attempt secrets require `secrets: inherit` because `on.workflow_call.secrets` keys must be static.
- **`GITHUB_TOKEN` PR comments & job-level `permissions:` (verified 2026-12-18, PR `#3498`):** Calling `POST /repos/{owner}/{repo}/issues/{pr_number}/comments` on a pull request with `GITHUB_TOKEN` requires `pull-requests: write` in addition to `issues: write` (`x-accepted-github-permissions: 'issues=write; pull_requests=write'`), on both the caller workflow and the commenting job; declaring job-level `permissions:` clears omitted workflow-level permissions to `none`.

[huan-init]: https://github.com/wechaty/wechaty/actions/runs/48802440637/attempts/1 "Huanˢⁱ ⚡ (huan[bot]) · AI Co-Founder · commits c50ebf7, 6e93270 · 2026-12-11 · model unrecorded"
[doc-history]: https://github.com/wechaty/wechaty/commits/agentfs/huan/silicon-runtime.md "Git commit history for huan/silicon-runtime.md (commits carry Model and Execution trailers after b014059; pre-trailer runs in huan/README.md)"
