#!/usr/bin/env bash
# Own ephemeral authentication and process lifetime; the agent owns engineering/publication.
set -euo pipefail
umask 077
private_dir="$(mktemp -d "$RUNNER_TEMP/silicon.XXXXXX")"
# Separate config from the runner HOME; never copy existing user authentication into the agent.
export HOME="$private_dir/home"
mkdir -p "$HOME"
cleanup() {
  if [[ -n "${DBUS_SESSION_BUS_PID:-}" ]]; then
    timeout 10s secret-tool clear service gemini username antigravity 2>/dev/null || true
    kill "$DBUS_SESSION_BUS_PID" 2>/dev/null || true
  fi
  if [[ -n "${keyring_pid:-}" ]]; then kill "$keyring_pid" 2>/dev/null || true; fi
  rm -rf "$private_dir"
}
on_exit() {
  local exit_code=$?
  cleanup
  exit "$exit_code"
}
trap on_exit EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
export AGY_CLI_DISABLE_AUTO_UPDATE=true
unset DBUS_SESSION_BUS_ADDRESS DBUS_SESSION_BUS_PID
session_env="$(timeout 15s dbus-launch --sh-syntax)"
eval "$session_env"
pw="$(openssl rand -hex 24)"
echo "::add-mask::$pw"
mkdir -p "$HOME/.local/share/keyrings"
# Own the foreground daemon through a bounded supervisor, never kill another session.
printf '%s' "$pw" | timeout --kill-after=5s 45m gnome-keyring-daemon \
  --unlock --foreground --components=secrets > "$private_dir/keyring.log" 2>&1 &
keyring_pid=$!
unset pw
# Check that the private Secret Service can store and clear an item before sending credentials.
for attempt in {1..8}; do
  if printf 'ready' | timeout --kill-after=1s 1s secret-tool store \
    --label='Silicon readiness probe' service silicon-readiness 2>/dev/null; then
    if ! timeout --kill-after=1s 2s secret-tool clear service silicon-readiness; then
      echo '::warning::Could not clear the keyring readiness probe. Continuing with the private keyring.'
    fi
    break
  fi
  if [[ "$attempt" == 8 ]]; then
    echo '::error::Secret Service did not become ready in the private keyring.'
    exit 1
  fi
  sleep 1
done
jq -e '(.token.refresh_token|type=="string") and (.auth_method|type=="string")' <<<"$ANTIGRAVITY_AUTH_JSON" >/dev/null
printf '%s' "$ANTIGRAVITY_AUTH_JSON" | timeout 15s secret-tool store --label='gemini:antigravity' service gemini username antigravity
unset ANTIGRAVITY_AUTH_JSON
timeout 30s agy mcp add github -- docker run -i --rm \
  -e GITHUB_PERSONAL_ACCESS_TOKEN -e GITHUB_TOOLSETS=all -e GITHUB_INSIDERS=true \
  "$MCP_IMAGE" > "$private_dir/mcp.log" 2>&1
timeout 30s gh api "repos/$GITHUB_REPOSITORY" --jq .full_name >/dev/null
# Keep gh git configuration inside the isolated HOME.
timeout 30s gh auth setup-git
cat "$ACTION_PATH/PROMPT.md" > "$private_dir/prompt.md"
printf '\nIdentity: %s\nMode: %s\nTarget: %s\nRequest: %s\nOriginal HEAD: %s\nOriginal BASE: %s\nTask/focus: %s\nAdditional trusted policy: %s\n' \
  "$AGENT_NAME" "$MODE" "$TARGET_URL" "$REQUEST_URL" "$HEAD_SHA" "$BASE_SHA" "$TASK" "$EXTRA_PROMPT" >> "$private_dir/prompt.md"
set -- --dangerously-skip-permissions --print-timeout 39m
if [[ -n "${ANTIGRAVITY_MODEL:-}" ]]; then set -- "$@" --model "$ANTIGRAVITY_MODEL"; fi
if timeout --kill-after=15s 40m agy "$@" \
  -p "$(cat "$private_dir/prompt.md")" > "$private_dir/agent.out" 2> "$private_dir/agent.err"; then
  echo 'Agent process completed. Inspect native GitHub activity for engineering results.' >> "$GITHUB_STEP_SUMMARY"
else
  echo '::error::Agent failed. Inspect GitHub activity before retrying; private session output is not published.'
  exit 1
fi
