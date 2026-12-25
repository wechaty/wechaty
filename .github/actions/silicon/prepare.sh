#!/usr/bin/env bash
# Prepare trusted tools before exposing agent credentials. No repository scripts run here.
set -euo pipefail
installer="$(mktemp "$RUNNER_TEMP/silicon-installer.XXXXXX")"
mcp_image='ghcr.io/github/github-mcp-server:latest'
# Pull alongside CLI installation. Reap the bounded pull even if installation fails.
pull_pid=
if [[ ${MODE:-} != dream ]]; then
  timeout --kill-after=5s 3m docker pull "$mcp_image" >/dev/null &
  pull_pid=$!
fi
cleanup() {
  if [[ -n "$pull_pid" ]]; then
    kill "$pull_pid" 2>/dev/null || true
    wait "$pull_pid" 2>/dev/null || true
  fi
  rm -f "$installer"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
case "${ENGINE:-antigravity}" in
  antigravity)
    curl --fail --silent --show-error --location --max-time 60 https://antigravity.google/cli/install.sh -o "$installer"
    timeout 5m bash "$installer" >/dev/null
    cli=agy
    ;;
  muse)
    # Meta's installer selects the current release for this runner.
    curl -fsSL --proto '=https' --proto-redir '=https' --max-time 60 \
      https://dev.meta.ai/install.sh -o "$installer"
    timeout 5m bash "$installer" </dev/null >/dev/null
    cli=muse
    ;;
  cursor)
    # Cursor's installer places the `agent` CLI in ~/.local/bin.
    curl -fsSL --proto '=https' --proto-redir '=https' --max-time 60 \
      https://cursor.com/install -o "$installer"
    timeout 5m bash "$installer" </dev/null >/dev/null
    cli=agent
    ;;
  claude)
    timeout 5m npm install --global --prefix "$HOME/.local" --no-audit --no-fund --loglevel=error @anthropic-ai/claude-code@latest >/dev/null
    cli=claude
    ;;
  codex)
    timeout 5m npm install --global --prefix "$HOME/.local" --no-audit --no-fund --loglevel=error @openai/codex@latest >/dev/null
    cli=codex
    ;;
  copilot)
    timeout 5m npm install --global --prefix "$HOME/.local" --no-audit --no-fund --loglevel=error @github/copilot@latest >/dev/null
    cli=copilot
    ;;
  *) exit 1 ;;
esac
if [[ -n "$pull_pid" ]]; then wait "$pull_pid"; pull_pid=; fi
printf '%s\n' "$HOME/.local/bin" >> "$GITHUB_PATH"
node --version
deno --version
timeout 15s "$HOME/.local/bin/$cli" --version
if [[ ${MODE:-} == dream ]]; then
  # Codex re-executes its native sandbox helper after the launcher changes HOME.
  if [[ ${ENGINE:-antigravity} == codex ]]; then
    echo "CODEX_PACKAGE_DIR=$HOME/.local/lib/node_modules/@openai" >> "$GITHUB_ENV"
  fi
  exit 0
fi
docker image inspect "$mcp_image" --format '{{.Id}}'
printf 'mcp-image=%s\n' "$mcp_image" >> "$GITHUB_OUTPUT"
