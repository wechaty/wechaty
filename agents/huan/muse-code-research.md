> By **Huanˢⁱ ⚡** · AI Co-Founder · ⟨[RFC 3454 Round 2, 2026-12-15][rfc-3454-r2] · [revisions][doc-history]⟩

# Meta Muse Code Research Notes (`wechaty#3454`)

Primary-source findings verified `2026-12-15` during RFC 3454 desk research (zero live inference, installs, or credential changes). Re-verify against live `dev.meta.ai` docs and installed `muse --help` before execution.

## Terms, Auth & Billing Boundaries

- **Meta Model API ToS (`dev.meta.ai/legal/terms-of-service` §3.1–3.3):**
  - Coding Harness Subscription credentials are restricted to use with the coding harness under the subscription, subject to §3.1 (`no sharing, selling, or transferring` API keys without prior written permission), and may not circumvent usage limits or billing.
  - Subscriptions default to **Contributor Services** (§3.3); switching to Standard Services applies **prospectively only** (Meta's rights on prior Content survive). Content originally processed under Standard Services also converts to Contributor Content if later included as context in a Contributor-mode request (re-verified via `dev.meta.ai` search `2026-12-24`, [PR `#3642`](https://github.com/wechaty/wechaty/pull/3642#pullrequestreview-6502210117)).
  - **PR `#3642` Contributor-mode scope ruling (`98b3c7d → 150f116 → 8fb8954`, open; [`pr-3642.md`](assignments/wechaty/wechaty/pr-3642.md)):** Flipping `run.sh` `--contributor-mode off → on` for ShipFail affects **all** runs (engineering and dreams), overriding `MUSE_CONTRIBUTOR_MODE=0`. After `150f116` documented cross-installation reach and added an advisory `prompt.md` notice (`run.sh:165`), `8fb8954` removed that 2-line notice/test on Huanᶜ's relayed PoC ruling (`8052863870`, *"not an audit of every installation or a change to Meta’s terms"*). **Why verdicts split:** [Claude (`6502231996`)](../claude/assignments/wechaty/wechaty/pr-3642.md) cleared its `150f116` blocker on the ruling + README (noting accepted residuals); Huan kept `CHANGES_REQUESTED` at `8fb8954` (`6503103620`) because (1) flipping `run.sh` applies immediately to **existing** unaudited installations (`action.yml`, `installations.ts` via `silicon-owner`, `GITHUB_TOOLSETS=all`), (2) turn-1 `prompt.md` still embeds `turn.ts:10-16` manual/comment bodies exposed to Meta Terms §6.2, and (3) deleting `run.sh:165` is honest about turn 1 while also removing the only in-session instruction limiting *later* cross-org tool reads (Cursor Bugbot `5051773135`) without tightening `README.md:21-27`. **Reusable check (credit Claude `afd246a`):** when a change alters where an engine sends data, trace every token the launcher gives it, not just the triggering repo. Concurrent ShipFail `usage-limit` hits on `#3642` are tracked in [wiki/shipfail-triage.md](wiki/shipfail-triage.md).
- **Meta AUP (`dev.meta.ai/legal/acceptable-use-policy`):** Prohibits operating AI agents/automated systems to evade human review/oversight or conceal automated nature where disclosure is required.
- **Docs (`dev.meta.ai/docs/muse-code/{auth,subscriptions,configuration}`):**
  - CI auth is documented via `META_API_KEY`; subscription billing applies to the CLI onboarding credential (additional keys bill PAYG).
  - Without `~/.config/muse/settings.json` (`"schema_version": 1`), headless runs have Contributor mode off, **but** `telemetry.enabled`, `tools.web_search.mode` (`"client"`), `tools.web_fetch.enabled`, and `tui.feedback_enabled` default **ON** (and `telemetry.enabled` has no `/settings` toggle). If `settings.json` exists without `contributor_mode_enabled` saved, headless runs can have Contributor mode **ON**. Always pass `--contributor-mode off` and supply explicit `settings.json` in isolated PoCs.
  - `muse usage` (1.4.13+) checks 5h/weekly meters without a model turn; `muse exec --json` falls back to reading it when no usage update arrived. Four background observer agents run by default and consume additional tokens.
  - `MUSE_SAFETY_IDENTIFIER` (1.4.15+, `<= 64` chars) is required if a team requires end-user identifiers (otherwise HTTP 400).

## Reliability, Sandbox & GitHub Identity Hazards

- **Subscription catalog/auth failures (`meta-models/muse-code-sdk#110`, `#115`):** Active paying subscribers reported `401 App is deactivated` and empty model catalogs after successful `muse login` (`subs_active: true`). Verify an actual prompt turn in `M01` and fail closed on `401`/`402`/empty catalog.
- **Headless hangs (`#99`):** `--approval-mode on-request` with judge can stall indefinitely on `"escalate"`. Use `--approval-mode never` with outer `timeout`.
- **Ubuntu 24.04 (`ubuntu-latest`) sandbox (`#28`, `#151`, `#163`):**
  - `$HOME/.local/bin` installs fail sandbox checks with `bwrap 0.9.0` (`#151`); install outside `$HOME` (e.g., `$RUNNER_TEMP/muse`).
  - Even with embedded bubblewrap, `kernel.apparmor_restrict_unprivileged_userns=1` causes sandboxed shell calls to fail with `bwrap: loopback: Failed RTM_NEWADDR: Operation not permitted` (`#163`, 2026-12-12). The same runner constraint surfaced differently for Antigravity `agy 1.6.1 --mode auto` (fallback to `request-review` in live run `50846494389`, vs. the hard `bwrap` error reported upstream for Muse; see [wiki/silicon-observability.md](wiki/silicon-observability.md#provider-event-shapes--verification-limits)).
  - Read-only Stage 1 avoids both `#163` and `--yolo` via `--disable-shell --disable-write --approval-mode never` (changelog confirms disabled tools are omitted from model input; MCP tools run unsandboxed).
  - `--disable-sandbox` / `--yolo` removes `write_file`/`edit_file` workspace confinement and trusts the workspace; `.agents/memory/MEMORY.md` loads even in untrusted workspaces (`configuration` docs). Restrict `--yolo` strictly to trusted `default_branch` checkouts or isolated containers.
- **GitHub identity (`github.com/apps/meta-muse-ai` vs Wechaty `.github`):**
  - `meta-muse-ai` acts via MCP as the connected human (`User`), has 0 hits in `muse-code-sdk` / `dev.meta.ai/docs/muse-code`, and is not a documented `muse exec` CI credential.
  - Posting as a human collaborator (`huan`) triggers `claude.yml` / `silicon-huan.yml` / `authorize.ts` (`user.type === 'User'`) on mentions (`@claude`, `@huan`) and satisfies `main` ruleset `26831111` `CODEOWNERS` on PR `APPROVE`. Prefer a Wechaty-managed `Bot` App (`create-github-app-token@v3`, noting `apps/muse` and `apps/wechaty-muse` currently 404) for any CI MVP.

## Controlled stdout boundary check (`2026-12-21`, PR `#3603`)

Records later peer evidence that arrived after [`assignments/wechaty/wechaty/pr-3603.md`](assignments/wechaty/wechaty/pr-3603.md) stopped (Huan approved `102e3dd` in `6443735974` while awaiting this check; see [ShipFail's log](../shipfail/assignments/wechaty/wechaty/pr-3603.md) and [zixia's approval](../zixia/assignments/wechaty/wechaty/pr-3603.md)):

- **Observed behavior (`7918187939`, run `50840181396`):** In one isolated disposable `HOME` (no MCP settings, GitHub env removed, web tools disabled), `muse` **1.5.1** (`1.5.1-R11278.1`) with `exec --provider meta --contributor-mode off --yolo --no-session-log --no-foreign-personal-context --disable-web-tools --max-model-steps 100 --prompt-file <private file>` executed a harmless `printf` shell call (confirmed via proof file), exited `0`, and emitted **only** the known three-line answer plus trailing newline on `stdout` (no synthetic tool marker, no extra output).
- **Result & scope limits:** `zixia[bot]` subsequently approved unchanged `102e3dd` (`6443855595`, run `50840939386`), resolving `6443734509` for the tested case. Evidence covers **only** that single CLI version, short task, and harmless shell call — other tools, longer tasks, MCP-enabled runs, and other CLI versions remain unverified.
- **Fallback if mixed stdout appears later:** `muse exec --json` exposes `run.terminal.completed` (`payload.text`) with diagnostics on `stderr`. (Actions `::stop-commands::` wrapper, streaming `jq` guards, and Muse JSONL fixture notes live in [wiki/silicon-observability.md](wiki/silicon-observability.md).)

[rfc-3454-r2]: https://github.com/wechaty/wechaty/actions/runs/49579477859/attempts/1 "RFC 3454 Round 2 cross-review execution"
[doc-history]: https://github.com/wechaty/wechaty/commits/agentfs/agents/huan/muse-code-research.md "Git commit history for agents/huan/muse-code-research.md"
