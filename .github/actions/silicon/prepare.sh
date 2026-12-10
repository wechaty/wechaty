#!/usr/bin/env bash
# Prepare trusted tools before exposing agent credentials. No repository scripts run here.
set -euo pipefail
installer="$(mktemp "$RUNNER_TEMP/silicon-installer.XXXXXX")"
mcp_image='ghcr.io/github/github-mcp-server:latest'
# Pull alongside CLI installation. Reap the bounded pull even if installation fails.
timeout --kill-after=5s 3m docker pull "$mcp_image" >/dev/null &
pull_pid=$!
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
curl --fail --silent --show-error --location --max-time 60 https://antigravity.google/cli/install.sh -o "$installer"
timeout 5m bash "$installer" >/dev/null
wait "$pull_pid"
pull_pid=''
printf '%s\n' "$HOME/.local/bin" >> "$GITHUB_PATH"
node --version
deno --version
timeout 15s "$HOME/.local/bin/agy" --version
docker image inspect "$mcp_image" --format '{{.Id}}'
printf 'mcp-image=%s\n' "$mcp_image" >> "$GITHUB_OUTPUT"
