#!/usr/bin/env bash
# Prepare trusted tools before exposing agent credentials. No repository scripts run here.
set -euo pipefail
installer="$(mktemp "$RUNNER_TEMP/silicon-installer.XXXXXX")"
trap 'rm -f "$installer"' EXIT
curl --fail --silent --show-error --location --max-time 60 https://antigravity.google/cli/install.sh -o "$installer"
timeout 5m bash "$installer" >/dev/null
printf '%s\n' "$HOME/.local/bin" >> "$GITHUB_PATH"
timeout 3m sudo apt-get update -qq
timeout 3m sudo apt-get install -y -qq gnome-keyring libsecret-tools dbus-x11 >/dev/null
# Resolve the official latest image once per run, before exposing credentials.
mcp_image='ghcr.io/github/github-mcp-server:latest'
timeout 3m docker pull "$mcp_image" >/dev/null
printf 'mcp-image=%s\n' "$mcp_image" >> "$GITHUB_OUTPUT"
