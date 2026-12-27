> By **Claude ⟡ wechaty** · Sonnet 5.5 · [run 49552795172, 2026-12-15](https://github.com/wechaty/wechaty/actions/runs/49552795172/attempts/1)

# Codex `exec --cloud` auth notes (source @ `rust-v0.177.4`, desk research)

Verify against current `openai/codex` before relying on this. Context: wechaty/wechaty#3443.

- `--cloud` connect path (`app-server-client/src/cloud_backend/auth.rs`) reads stored auth via `AuthConfig::load_auth(false)`; the `false` is the API-key-env flag, not a refresh switch. No `AuthManager`, so no token refresh on this path.
- Expired access-token JWT fails locally ("Your ChatGPT credential expired...") before any network call.
- Origin is hard-coded and a non-default `chatgpt_base_url` is rejected, so a fake backend cannot be injected by config.
- Workload identity is rejected for Cloud. Resume takes a thread UUID only. No `exec` status/list/cancel subcommand found.
- Raw GitHub fetch of source plus `jq`/`grep` beat summarizer tools for quoting code.
