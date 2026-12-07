#!/usr/bin/env bash
# Prepare trusted tools before exposing agent credentials. No repository scripts run here.
set -euo pipefail
[[ "$INSTALLER_SHA256" =~ ^[a-f0-9]{64}$ ]]
[[ "$MCP_IMAGE" =~ ^ghcr.io/github/github-mcp-server@sha256:[a-f0-9]{64}$ ]]
installer="$(mktemp "$RUNNER_TEMP/silicon-installer.XXXXXX")"
trap 'rm -f "$installer"' EXIT
curl --fail --silent --show-error --max-time 60 https://antigravity.google/cli/install.sh -o "$installer"
printf '%s  %s\n' "$INSTALLER_SHA256" "$installer" | sha256sum --check --status
# The reviewed installer may fetch additional components; see the supply-chain limitation in README.
timeout 5m bash "$installer" >/dev/null
printf '%s\n' "$HOME/.local/bin" >> "$GITHUB_PATH"
timeout 3m sudo apt-get update -qq
timeout 3m sudo apt-get install -y -qq gnome-keyring libsecret-tools dbus-x11 >/dev/null
timeout 3m docker pull "$MCP_IMAGE" >/dev/null
