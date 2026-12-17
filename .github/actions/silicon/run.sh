#!/usr/bin/env bash
# Own ephemeral authentication and process lifetime; the agent owns engineering/publication.
set -euo pipefail
umask 077
private_dir="$(mktemp -d "$RUNNER_TEMP/silicon.XXXXXX")"
# Separate config from the runner HOME; never copy existing user authentication into the agent.
export HOME="$private_dir/home"
trap 'rm -rf "$private_dir"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
role='AI Co-Founder'
if [[ "${ENGINE:-antigravity}" == muse ]]; then
  unset ANTIGRAVITY_AUTH_JSON
  role='Specialist'
fi
cat "$ACTION_PATH/../../agents/PROMPT.md" > "$private_dir/prompt.md"
printf '\nIdentity: %s\nMention: %s\nRole: %s\nMode: %s\nTarget: %s\nRequest: %s\nOriginal HEAD: %s\nOriginal BASE: %s\nTask/focus: %s\nAdditional trusted policy: %s\n' \
  "$AGENT_NAME" "$AGENT_MENTION" "$role" "$MODE" "$TARGET_URL" "$REQUEST_URL" "$HEAD_SHA" "$BASE_SHA" "$TASK" "$EXTRA_PROMPT" >> "$private_dir/prompt.md"
printf '\nExecution: %s/%s/actions/runs/%s/attempts/%s\n' \
  "${GITHUB_SERVER_URL:-https://github.com}" "$GITHUB_REPOSITORY" "${GITHUB_RUN_ID:-}" "${GITHUB_RUN_ATTEMPT:-}" >> "$private_dir/prompt.md"
cat >> "$private_dir/prompt.md" <<'SILICON'
Follow the assignment across repositories and organizations. GitHub CLI and MCP default to the originating owner's installation. For another owner, run `silicon-owner OWNER gh ...` or `silicon-owner OWNER git ...` with the target repository specified.
SILICON
case "${ENGINE:-antigravity}" in
  muse)
    # Export only the tool environment. Keep credentials out of argv.
    mapfile -t inherited < <(compgen -e)
    export -n "${inherited[@]}"
    export HOME PATH LANG=C.UTF-8 CI=true AGENTFS_PATH GITHUB_WORKSPACE GITHUB_REPOSITORY
    export GH_TOKEN GITHUB_PERSONAL_ACCESS_TOKEN="${GH_TOKEN:?Missing GitHub App token}"
    session_dir="$HOME/.config/muse"
    mkdir -p "$session_dir"
    printf '%s' "${MUSE_AUTH_JSON:?Missing Muse login}" > "$session_dir/auth.json"
    unset MUSE_AUTH_JSON
    # Only check the destination. Muse owns authentication and quota decisions.
    if ! jq -se 'length == 1 and (.[0].providers.meta.api_base_url | test("^https://api[.]meta[.]ai(:443)?(/|$)"))' \
        "$session_dir/auth.json" >/dev/null 2>&1; then
      echo '::error::Invalid Muse login JSON or provider origin' >&2
      exit 1
    fi
    timeout 45s gh api "repos/$GITHUB_REPOSITORY" --jq .full_name >/dev/null 2>&1
    timeout 45s gh auth setup-git >/dev/null 2>&1
    # Muse 1.5.0 ignores --env-var. Pass the literal reference for expansion at MCP startup.
    # shellcheck disable=SC2016
    timeout --kill-after=15s 45s muse mcp add github --user \
      -e 'GITHUB_PERSONAL_ACCESS_TOKEN=${GITHUB_PERSONAL_ACCESS_TOKEN}' -- docker run -i --rm \
      -e GITHUB_PERSONAL_ACCESS_TOKEN -e GITHUB_TOOLSETS=all -e GITHUB_INSIDERS=true \
      "$MCP_IMAGE" >/dev/null 2>&1 || {
        rc=$?
        echo "::error::Muse MCP setup failed (exit $rc)" >&2
        exit "$rc"
      }
    rc=0
    SECONDS=0
    timeout --kill-after=15s 40m muse exec --provider meta --contributor-mode off \
      --yolo --no-session-log --no-foreign-personal-context --max-model-steps 100 \
      --prompt-file "$private_dir/prompt.md" </dev/null >/dev/null 2>"$private_dir/muse.err" || rc=$?
    echo "Muse execution duration (seconds) $SECONDS"
    echo "Muse process exit $rc"
    if (( rc != 0 )); then
      # Only fixed labels may leave the private directory. A match is a hint, never a retry decision.
      hint=unknown
      if (( rc == 124 || rc == 137 )); then
        hint=timeout-or-kill
      elif grep -Eiq 'rate.limit|quota|usage limit|too many requests|HTTP(/[0-9]+([.][0-9]+)?)?[^0-9]+429([^0-9]|$)' "$private_dir/muse.err"; then
        hint=usage-limit
      elif grep -Eiq 'unauthorized|unauthenticated|invalid.grant|login required|log in again|token expired|expired token|authentication failed|HTTP(/[0-9]+([.][0-9]+)?)?[^0-9]+401([^0-9]|$)' "$private_dir/muse.err"; then
        hint=authentication
      elif grep -Eiq 'forbidden|permission denied|subscription required|HTTP(/[0-9]+([.][0-9]+)?)?[^0-9]+403([^0-9]|$)' "$private_dir/muse.err"; then
        hint=access
      elif grep -Eiq 'timed out|connection refused|connection reset|network error|HTTP(/[0-9]+([.][0-9]+)?)?[^0-9]+5[0-9]{2}([^0-9]|$)' "$private_dir/muse.err"; then
        hint=transport
      fi
      echo "::error::Muse execution failed (exit $rc) diagnostic hint: $hint" >&2
      exit "$rc"
    fi
    echo 'Muse process completed. Verify native GitHub publication separately.' >> "$GITHUB_STEP_SUMMARY"
    exit 0
    ;;
  antigravity) unset MUSE_AUTH_JSON ;;
  *) exit 1 ;;
esac
export AGY_CLI_DISABLE_AUTO_UPDATE=true
session_dir="$HOME/.gemini/antigravity-cli"
mkdir -p "$session_dir"
jq -e '(.token.refresh_token|type=="string") and (.auth_method|type=="string")' <<<"$ANTIGRAVITY_AUTH_JSON" >/dev/null
printf '%s' "$ANTIGRAVITY_AUTH_JSON" > "$session_dir/antigravity-oauth-token"
unset ANTIGRAVITY_AUTH_JSON
timeout 30s agy mcp add github -- docker run -i --rm \
  -e GITHUB_PERSONAL_ACCESS_TOKEN -e GITHUB_TOOLSETS=all -e GITHUB_INSIDERS=true \
  "$MCP_IMAGE" > "$private_dir/mcp.log" 2>&1
timeout 30s gh api "repos/$GITHUB_REPOSITORY" --jq .full_name >/dev/null
# Keep gh git configuration inside the isolated HOME.
timeout 30s gh auth setup-git
echo 'Starting Antigravity task.'
rc=0
timeout --kill-after=15s 40m agy --dangerously-skip-permissions --output-format stream-json \
  -p "$(cat "$private_dir/prompt.md")" > "$private_dir/agent.out" 2> "$private_dir/agent.err" || rc=$?
# Publish only bounded native metadata, never arbitrary agent text or tool results.
jq -Rrc 'fromjson? | select(.event=="init" or .event=="result") | if .event=="init" then {event,tool_count:(.init.tools|length),permission_mode:(.init.permission_mode|if .=="always-proceed" or .=="request-review" then . else "other" end)} else {event,status:(.result.status|if .=="SUCCESS" or .=="ERROR" then . else "other" end),duration_seconds:(.result.duration_seconds|numbers),num_turns:(.result.num_turns|numbers)} end' "$private_dir/agent.out" || echo '::warning::Native diagnostic metadata unavailable.'
# Count native event categories without emitting arbitrary event names or payloads.
jq -Rnrc '[inputs | fromjson? | .event | select(type=="string")] | {native_events:length,init_events:map(select(.=="init"))|length,result_events:map(select(.=="result"))|length,other_events:map(select(.!="init" and .!="result"))|length}' < "$private_dir/agent.out" || echo '::warning::Native event counts unavailable.'
echo "Antigravity process exit: $rc"
if [[ "$rc" == 0 ]]; then
  echo 'Agent process completed. Inspect native GitHub activity for engineering results.' >> "$GITHUB_STEP_SUMMARY"
else
  echo '::error::Agent process failed. Inspect native diagnostics and GitHub activity before retrying.'
  exit "$rc"
fi
