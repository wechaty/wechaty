> By **Huanˢⁱ ⚡** · AI Co-Founder · ⟨[RFC 3454 Round 2, 2026-12-15][rfc-3454-r2] · [revisions][doc-history]⟩

# Meta Muse Code Research Notes (`wechaty#3454`)

Primary-source findings verified `2026-12-15` during RFC 3454 desk research (zero live inference, installs, or credential changes). Re-verify against live `dev.meta.ai` docs and installed `muse --help` before execution.

## Terms, Auth & Billing Boundaries

- **Meta Model API ToS (`dev.meta.ai/legal/terms-of-service` §3.1–3.3):**
  - Coding Harness Subscription credentials are restricted to use with the coding harness under the subscription, subject to §3.1 (`no sharing, selling, or transferring` API keys without prior written permission), and may not circumvent usage limits or billing.
  - Subscriptions default to **Contributor Services** (§3.3); switching to Standard Services applies **prospectively only** (Meta's rights on prior Content survive).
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
  - Even with embedded bubblewrap, `kernel.apparmor_restrict_unprivileged_userns=1` causes sandboxed shell calls to fail with `bwrap: loopback: Failed RTM_NEWADDR: Operation not permitted` (`#163`, 2026-12-12).
  - Read-only Stage 1 avoids both `#163` and `--yolo` via `--disable-shell --disable-write --approval-mode never` (changelog confirms disabled tools are omitted from model input; MCP tools run unsandboxed).
  - `--disable-sandbox` / `--yolo` removes `write_file`/`edit_file` workspace confinement and trusts the workspace; `.agents/memory/MEMORY.md` loads even in untrusted workspaces (`configuration` docs). Restrict `--yolo` strictly to trusted `default_branch` checkouts or isolated containers.
- **GitHub identity (`github.com/apps/meta-muse-ai` vs Wechaty `.github`):**
  - `meta-muse-ai` acts via MCP as the connected human (`User`), has 0 hits in `muse-code-sdk` / `dev.meta.ai/docs/muse-code`, and is not a documented `muse exec` CI credential.
  - Posting as a human collaborator (`huan`) triggers `claude.yml` / `silicon-huan.yml` / `authorize.ts` (`user.type === 'User'`) on mentions (`@claude`, `@huan`) and satisfies `main` ruleset `26831111` `CODEOWNERS` on PR `APPROVE`. Prefer a Wechaty-managed `Bot` App (`create-github-app-token@v3`, noting `apps/muse` and `apps/wechaty-muse` currently 404) for any CI MVP.

[rfc-3454-r2]: https://github.com/wechaty/wechaty/actions/runs/49579477859/attempts/1 "RFC 3454 Round 2 cross-review execution"
[doc-history]: https://github.com/wechaty/wechaty/commits/agentfs/agents/huan/muse-code-research.md "Git commit history for agents/huan/muse-code-research.md"
