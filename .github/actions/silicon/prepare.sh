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
case "${ENGINE:-antigravity}" in
  antigravity)
    curl --fail --silent --show-error --location --max-time 60 https://antigravity.google/cli/install.sh -o "$installer"
    timeout 5m bash "$installer" >/dev/null
    cli=agy
    ;;
  muse)
    # Same Linux x86-64 binary as the T11 subscription trial. No auto-updating launcher.
    curl -fsSL --proto '=https' --proto-redir '=https' --max-time 210 \
      'https://lookaside.facebook.com/lookaside/muse/download/?channel=muse&version=1.5.0-R11039.1&file=muse-x86-linux' -o "$installer"
    echo "7dba01d1065a465f30db9a2042cc257cfd754975f34313e26f4ae8ab5240428d  $installer" | sha256sum -c -
    install -Dm700 "$installer" "$HOME/.local/bin/muse"
    cli=muse
    ;;
  codex)
    # Pinned: login refresh and exec flags are verified per release (RFC #3448).
    timeout 5m npm install --global --prefix "$HOME/.local" --no-audit --no-fund --loglevel=error @openai/codex@0.178.0 >/dev/null
    cli=codex
    ;;
  *) exit 1 ;;
esac
wait "$pull_pid"
pull_pid=''
printf '%s\n' "$HOME/.local/bin" >> "$GITHUB_PATH"
node --version
deno --version
timeout 15s "$HOME/.local/bin/$cli" --version
docker image inspect "$mcp_image" --format '{{.Id}}'
printf 'mcp-image=%s\n' "$mcp_image" >> "$GITHUB_OUTPUT"
