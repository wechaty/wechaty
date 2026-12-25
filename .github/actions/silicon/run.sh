#!/usr/bin/env bash
# Launch Silicon sessions with ephemeral credentials. Agents publish before the shared AgentFS check.
set -euo pipefail
umask 077
private_dir="$(mktemp -d "$RUNNER_TEMP/silicon.XXXXXX")"
# Separate config from the runner HOME; never copy existing user authentication into the agent.
export HOME="$private_dir/home"
trap 'rm -rf "$private_dir"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
# Map a failed provider process to a fixed label. Only labels may leave the private
# directory, never matched text. A match is a hint, never a retry decision.
diagnose() {
  local rc=$1
  local hint=''
  shift
  if (( rc == 124 || rc == 137 )); then
    hint='timeout-or-kill'
  elif grep -Eiqs 'rate.limit|quota|usage limit|too many requests|HTTP(/[0-9]+([.][0-9]+)?)?[^0-9]+429([^0-9]|$)' "$@"; then
    hint='usage-limit'
  elif grep -Eiqs 'unauthorized|unauthenticated|invalid.grant|refresh.token|login required|log in again|sign in again|token expired|expired token|authentication failed|HTTP(/[0-9]+([.][0-9]+)?)?[^0-9]+401([^0-9]|$)' "$@"; then
    hint='authentication'
  elif grep -Eiqs 'forbidden|permission denied|subscription required|HTTP(/[0-9]+([.][0-9]+)?)?[^0-9]+403([^0-9]|$)' "$@"; then
    hint='access'
  elif grep -Eiqs 'timed out|connection refused|connection reset|network error|HTTP(/[0-9]+([.][0-9]+)?)?[^0-9]+5[0-9]{2}([^0-9]|$)' "$@"; then
    hint='transport'
  else
    hint='unknown'
  fi
  if [[ -n ${GITHUB_OUTPUT:-} ]]; then printf 'diagnostic_hint=%s\n' "$hint" >> "$GITHUB_OUTPUT"; fi
  echo "$hint"
}
test -s "${AGENTFS_POLICY_FILE:?Missing AgentFS policy from main}"
dream=false
if [[ ${MODE:-} == dream ]]; then
  dream=true
  home="$AGENTFS_PATH/agents/${AGENT_SLUG:?Missing registered slug}"
  test -d "$home" && test "$(realpath "$home")" = "$home" || exit 1
  mkdir "$private_dir/work"
  cd "$private_dir/work"
  if [[ ${ENGINE:-antigravity} != codex && ${ENGINE:-} != claude ]]; then
    cat "$AGENTFS_POLICY_FILE"
    printf '\n'
  fi
  printf 'You are %s. Dream about your AgentFS home at %s. See %s/docs/dreaming.md for guidance.\n' \
    "$AGENT_NAME" "$home" "$GITHUB_WORKSPACE"
  printf 'Include this run in any memory commit: %s/%s/actions/runs/%s\n' "$GITHUB_SERVER_URL" "$GITHUB_REPOSITORY" "$GITHUB_RUN_ID"
else
  cat "$ACTION_PATH/../../agents/PROMPT.md"
  if [[ ${ENGINE:-antigravity} != codex && ${ENGINE:-} != claude ]]; then
    printf '\n'
    cat "$AGENTFS_POLICY_FILE"
  fi
  printf '\nIdentity: %s\nMention: %s\nRole: %s\nMode: %s\nTarget: %s\nRequest: %s\nOriginal HEAD: %s\nOriginal BASE: %s\n' \
    "$AGENT_NAME" "$AGENT_MENTION" "${AGENT_ROLE:?Missing registered role}" "$MODE" "$TARGET_URL" "$REQUEST_URL" "$HEAD_SHA" "$BASE_SHA"
  if [[ -n ${REPLY_TO:-} ]]; then printf 'Discussion replyToId: %s\n' "$REPLY_TO"; fi
  printf 'Trigger: %s\n' "${SOURCE_EVENT:-${GITHUB_EVENT_NAME:-unknown}}"
  if [[ ${ADMITTED:-} == true ]]; then
    printf 'Task/focus: '
    cat "$RUNNER_TEMP/silicon-task"
    rm -f "$RUNNER_TEMP/silicon-task"
  else
    printf 'Task/focus: %s' "$TASK"
  fi
  printf '\nAdditional trusted policy: %s\n' "$EXTRA_PROMPT"
  # Include the agent's optional self-evolving working perspective from AgentFS.
  # Reuse dream mode's canonical-path check so symlinks cannot pull unrelated
  # host files (such as /proc/self/environ) into the prompt before a model runs.
  if [[ -n ${AGENTFS_PATH:-} && -n ${AGENT_SLUG:-} && -d $AGENTFS_PATH ]]; then
    persona_file="$(realpath "$AGENTFS_PATH")/agents/$AGENT_SLUG/PERSONA.md"
    if test -f "$persona_file" && test -s "$persona_file" && test -r "$persona_file" && test "$(realpath "$persona_file")" = "$persona_file"; then
      persona_bytes=$(wc -c < "$persona_file")
      printf '\n## Working Perspective (AgentFS — non-authoritative)\n\n'
      if (( persona_bytes <= 4096 )); then
        cat "$persona_file"
        printf '\n'
      else
        # In UTF-8, 0x0A (\n) never appears inside a multi-byte sequence, so
        # cutting at the last newline within 4096 bytes never splits characters.
        persona_prefix="$(mktemp "$private_dir/persona.XXXXXX")"
        head -c 4096 "$persona_file" > "$persona_prefix"
        if (( $(wc -l < "$persona_prefix") > 0 )); then
          if (( $(LC_ALL=C tail -c 1 "$persona_prefix" | wc -l) == 1 )); then
            cat "$persona_prefix"
          else
            sed '$d' "$persona_prefix"
          fi
        fi
        printf '\n*(PERSONA.md truncated at last newline ≤ 4096 bytes)*\n'
        rm -f "$persona_prefix"
      fi
      # Explicitly close the non-authoritative section so trusted launcher lines
      # (Execution, token counters, privacy warning, Codex budget) sit outside it.
      printf '\n## Execution & Trusted Guidance\n'
    fi
  fi
  printf '\nExecution: %s/%s/actions/runs/%s/attempts/%s\n' \
    "${GITHUB_SERVER_URL:-https://github.com}" "$GITHUB_REPOSITORY" "${GITHUB_RUN_ID:-}" "${GITHUB_RUN_ATTEMPT:-}"
  if [[ ${ENGINE:-} == claude ]]; then
    echo 'Use the source repository App token. Inspect PR revisions through GitHub from the trusted default branch.'
  else
    cat <<'SILICON'
Follow the assignment across repositories and organizations. GitHub CLI and MCP default to the originating owner's installation. For another owner, run `silicon-owner OWNER gh ...` or `silicon-owner OWNER git ...` with the target repository specified.
SILICON
  fi
fi > "$private_dir/prompt.md"

# Point the agent at its own live records. Only the agent knows when it is about to commit.
case "${ENGINE:-antigravity}" in
  codex) usage="$private_dir/codex/sessions JSONL, .payload.usage.total_tokens per distinct .payload.response_id across this turn’s threads" ;;
  claude) usage="$private_dir/claude.out, .message.usage per distinct assistant message ID including cache reads and creation" ;;
  muse) usage="$HOME session JSONL, .payload.event.usage per completion (also mirrored in record.quantity)" ;;
  cursor) usage="$private_dir/cursor.out, .usage fields per completed event when emitted by Cursor CLI" ;;
  copilot) usage="$HOME/.copilot/session-state/*/events.jsonl, session.usage_record .data.usage: sum inputTokens + outputTokens once per (accounting.sourceSessionId, accounting.sequence). Input includes cache reads and writes" ;;
  antigravity) usage="$private_dir/agent.out, .step_update.usage.total_tokens per model response" ;;
  *) exit 1 ;;
esac
printf '\nPrivate native token counters for AgentFS commits: %s. Read only usage fields.\n' "$usage" >> "$private_dir/prompt.md"
printf '\nYour progress messages and final answer are public in GitHub Actions. Keep sensitive information private.\n' >> "$private_dir/prompt.md"

# Print native public activity as it arrives. Keep the original stream for exit checks.
# Suspend Actions commands so quoted commands are plain text, even across deltas.
stream_events() {
  local marker rc=0
  marker=$(openssl rand -hex 16) || return 1
  echo "::stop-commands::$marker"
  tee "$1" | jq --unbuffered -Rjc "fromjson? | objects | try ($2) catch empty" 2>/dev/null || rc=$?
  printf '\n::%s::\n' "$marker"
  return "$rc"
}

# Retain shell-local inputs for setup. Export only the common tool environment.
mapfile -t inherited < <(compgen -e)
export -n "${inherited[@]}"
export HOME PATH LANG=C.UTF-8 CI=true AGENTFS_PATH GITHUB_WORKSPACE GITHUB_REPOSITORY
export GH_TOKEN="${GH_TOKEN:?Missing GitHub App token}"
if [[ $dream == true ]]; then
  mkdir -p "$HOME"
  git config --global user.name "$AGENT_NAME"
  git config --global user.email "${AGENT_EMAIL:?Missing registered email}"
  git config --global credential.https://github.com.helper '!gh auth git-credential'
else
  export GITHUB_PERSONAL_ACCESS_TOKEN="$GH_TOKEN"
fi

# Verify GitHub API access, configure git credentials inside the isolated HOME, and
# optionally set the git author identity when an email is passed (Claude, Cursor).
setup_github_git() {
  local email="${1:-}" quiet="${2:-}"
  if [[ $quiet == quiet ]]; then
    timeout 45s gh api "repos/$GITHUB_REPOSITORY" --jq .full_name >/dev/null 2>&1
    timeout 45s gh auth setup-git >/dev/null 2>&1
  else
    timeout 45s gh api "repos/$GITHUB_REPOSITORY" --jq .full_name >/dev/null
    timeout 45s gh auth setup-git >/dev/null
  fi
  if [[ -n $email ]]; then
    git config --global user.name "$AGENT_NAME"
    git config --global user.email "$email"
  fi
}

# Write the MCP server config for engines that read an mcp.json file. Pass true as
# the second arg when the CLI requires an explicit ${env:...} reference (Cursor).
write_mcp_json() {
  local path="$1" include_env_ref="${2:-false}"
  if [[ $dream == true ]]; then
    printf '%s\n' '{"mcpServers":{}}' > "$path"
  elif [[ $include_env_ref == true ]]; then
    # Cursor passes only a short default env to stdio MCP servers; reference the token by name.
    jq -n --arg image "${MCP_IMAGE:?Missing MCP image}" '{
      mcpServers: {github: {command: "docker", args: ["run","-i","--rm",
        "-e","GITHUB_PERSONAL_ACCESS_TOKEN","-e","GITHUB_TOOLSETS=all","-e","GITHUB_INSIDERS=true",$image],
        env: {GITHUB_PERSONAL_ACCESS_TOKEN: "${env:GITHUB_PERSONAL_ACCESS_TOKEN}"}}}
    }' > "$path"
  else
    # Docker inherits the App credential by name. Never embed credentials in JSON or argv.
    jq -n --arg image "${MCP_IMAGE:?Missing MCP image}" '{
      mcpServers: {github: {command: "docker", args: ["run","-i","--rm",
        "-e","GITHUB_PERSONAL_ACCESS_TOKEN","-e","GITHUB_TOOLSETS=all","-e","GITHUB_INSIDERS=true",$image]}}
    }' > "$path"
  fi
}

# Emit fixed-label diagnostics on failure or record completion in the step summary.
finish_engine() {
  local label="$1" rc="$2" summary="$3"
  shift 3
  if (( rc != 0 )); then
    echo "::error::$label execution failed (exit $rc) diagnostic hint: $(diagnose "$rc" "$@")" >&2
    exit "$rc"
  fi
  if [[ $dream == true ]]; then exit 0; fi
  echo "$summary" >> "$GITHUB_STEP_SUMMARY"
  exit 0
}

case "${ENGINE:-antigravity}" in
  claude)
    : "${CLAUDE_CODE_OAUTH_TOKEN:?Missing Claude subscription login}"
    mkdir -p "$HOME"
    if [[ $dream == false ]]; then
      setup_github_git '209825114+claude[bot]@users.noreply.github.com'
    fi
    write_mcp_json "$private_dir/mcp.json"
    rc=0
    SECONDS=0
    export CLAUDE_CODE_OAUTH_TOKEN CLAUDE_CODE_DISABLE_BACKGROUND_TASKS=1
    timeout --kill-after=15s 40m claude -p --verbose --output-format stream-json --no-session-persistence \
      --dangerously-skip-permissions --strict-mcp-config --mcp-config "$private_dir/mcp.json" \
      --append-system-prompt-file "$AGENTFS_POLICY_FILE" \
      < "$private_dir/prompt.md" 2> "$private_dir/claude.err" |
      stream_events "$private_dir/claude.out" '
        if .type == "assistant" and .parent_tool_use_id == null and (.is_api_error_message != true) and (.error == null) then
          .message.content[] | if .type == "text" then (.text | strings), "\n"
          elif .type == "tool_use" then {type, name:(.name | strings)}, "\n" else empty end
        elif .type == "user" then
          .message.content[] | select(.type == "tool_result") | {type, is_error:(.is_error == true)}, "\n"
        elif .type == "result" and .parent_tool_use_id == null then
          (if .subtype == "success" and .is_error == false then (.result | strings), "\n" else empty end),
          ({num_turns, duration_ms, total_cost_usd} | with_entries(select(.value | type == "number"))), "\n",
          (.usage | objects | with_entries(select(.value | type == "number"))), "\n"
        else empty end' || rc=$?
    unset CLAUDE_CODE_OAUTH_TOKEN
    echo "Claude execution duration (seconds) $SECONDS"
    echo "Claude process exit $rc"
    # A zero exit without a successful terminal result is inconclusive.
    if (( rc == 0 )) && ! jq -Rne '[inputs | fromjson? | objects | select(.type == "result" and .parent_tool_use_id == null)] |
      length == 1 and .[0].subtype == "success" and .[0].is_error == false' "$private_dir/claude.out" >/dev/null 2>&1; then
      rc=1
    fi
    if (( rc != 0 )); then
      jq -Rr 'fromjson? | objects | select(.type == "result" and .parent_tool_use_id == null and .is_error == true) | (.subtype, .error, .errors[]?) // empty' \
        "$private_dir/claude.out" > "$private_dir/claude.errors" 2>/dev/null || true
    fi
    finish_engine Claude "$rc" 'Claude process completed. Verify native GitHub publication separately.' "$private_dir/claude.err" "$private_dir/claude.errors"
    ;;
  muse)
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
    if [[ $dream == false ]]; then
      setup_github_git "" quiet
      # Pass the literal reference for expansion at MCP startup.
      # shellcheck disable=SC2016
      timeout --kill-after=15s 45s muse mcp add github --user \
        -e 'GITHUB_PERSONAL_ACCESS_TOKEN=${GITHUB_PERSONAL_ACCESS_TOKEN}' -- docker run -i --rm \
        -e GITHUB_PERSONAL_ACCESS_TOKEN -e GITHUB_TOOLSETS=all -e GITHUB_INSIDERS=true \
        "$MCP_IMAGE" >/dev/null 2>&1 || {
          rc=$?
          echo "::error::Muse MCP setup failed (exit $rc)" >&2
          exit "$rc"
        }
    fi
    rc=0
    SECONDS=0
    timeout --kill-after=15s 40m muse exec --json --provider meta --contributor-mode on \
      --yolo --no-foreign-personal-context --max-model-steps 100 \
      --prompt-file "$private_dir/prompt.md" </dev/null 2>"$private_dir/muse.err" |
      stream_events /dev/null '
        if .payload_type == "run.output.delta" then .payload.text | strings
        elif .payload_type == "run.terminal.completed" then "\n", (.payload.text | strings)
        elif .payload_type == "tool.result" or .payload_type == "task.lifecycle.failed"
          or .payload_type == "task.lifecycle.started" or .payload_type == "task.lifecycle.completed"
          then {payload_type}, "\n"
        elif .payload_type == "run.usage" then
          def counters: with_entries(select(.value | type == "number"));
          {payload_type, payload:(.payload | ({calls, completed_calls, failed_calls, cancelled_calls} | counters) + {
            models: [.models | if type == "object" and has("input_tokens") then . else .[]? end
              | objects | select(.input_tokens | type == "number")
              | {input_tokens, cached_tokens, output_tokens, reasoning_tokens, total_tokens} | counters]
          })}, "\n"
        else empty end' || rc=$?
    echo "Muse execution duration (seconds) $SECONDS"
    echo "Muse process exit $rc"
    finish_engine Muse "$rc" 'Muse process completed. Verify native GitHub publication separately.' "$private_dir/muse.err"
    ;;
  codex)
    # The renewal job has already persisted rotation. Never restore a personal profile.
    codex_home="$private_dir/codex"
    mkdir -m 700 "$codex_home" "$codex_home/sessions"
    if ! payload="$(printf '%s' "${CODEX_ACCESS_JSON:-}" | jq -ser \
      --arg admitted "${ADMITTED:-false}" --arg run "${GITHUB_RUN_ID:?}" --arg attempt "${GITHUB_RUN_ATTEMPT:?}" '
      select(length == 1) | .[0] | select(if $admitted == "true" then
        .run == null and .attempt == null
        else .run == $run and .attempt == $attempt end)
      | select(.expires | type == "number" and . > (now + 60) * 1000 and . < 1e14)
      | select(.access | type == "string" and test("^[A-Za-z0-9._~+/=-]+$") and (test("[[:space:]]") | not))
      | "\(.expires | floor) \(.access)"' 2>/dev/null)"; then
      echo '::error::Invalid or expired Codex bearer, or at most 60s remaining' >&2
      exit 1
    fi
    unset CODEX_ACCESS_JSON
    # CODEX_ACCESS_TOKEN is reserved for the CLI login flow.
    read -r expires CODEX_SUBSCRIPTION_ACCESS_TOKEN <<< "$payload"
    unset payload
    instructions="$(jq -Rs . < "$AGENTFS_POLICY_FILE")"
    search=live
    if [[ $dream == true ]]; then search=disabled; fi
    cat > "$codex_home/config.toml" <<TOML
developer_instructions = $instructions
model_provider = "subscription"
web_search = "$search"
[shell_environment_policy]
exclude = ["CODEX_SUBSCRIPTION_ACCESS_TOKEN"]
[model_providers.subscription]
name = "ChatGPT Subscription"
base_url = "https://api.openai.com/v1"
wire_api = "responses"
requires_openai_auth = false
env_key = "CODEX_SUBSCRIPTION_ACCESS_TOKEN"
TOML
    export CODEX_HOME="$codex_home"
    mkdir -p "$HOME"
    if [[ $dream == true ]]; then
      # Git locks packed-refs in the common directory. Keep configuration and hooks read-only.
      cat >> "$codex_home/config.toml" <<TOML
[features]
apps = false
multi_agent = false
network_proxy = true
[permissions.dream.filesystem]
":minimal" = "read"
"$GITHUB_WORKSPACE/.git" = "write"
"$GITHUB_WORKSPACE/.git/config" = "read"
"$GITHUB_WORKSPACE/.git/hooks" = "read"
"$GITHUB_WORKSPACE/.git/info" = "read"
"$(git -C "$AGENTFS_PATH" rev-parse --absolute-git-dir)" = "write"
"/etc/ssl/certs" = "read"
"$HOME/.gitconfig" = "read"
"$codex_home/sessions" = "read"
"$GITHUB_WORKSPACE/docs" = "read"
"$CODEX_PACKAGE_DIR" = "read"
"$(command -v deno)" = "read"
"$AGENTFS_PATH" = "write"
"$private_dir/work" = "write"
[permissions.dream.network]
enabled = true
domains = { "github.com" = "allow" }
TOML
      # Sample the installed profile before exporting the bearer. Positional
      # parameters belong to the sandboxed shell, so defer their expansion.
      # shellcheck disable=SC2016
      timeout 30s codex sandbox --permission-profile dream -- sh -ec '
        test ! -r "$1/prompt.md"
        test -r "$1/codex/sessions"
        test ! -r "/proc/$2/environ"
        test -r "$4/README.md"
        git -C "$3" rev-parse --verify HEAD >/dev/null
        test -w "$3"
        test -w "$4"
        test -w "$(git -C "$3" rev-parse --absolute-git-dir)"
        test -w "$GITHUB_WORKSPACE/.git"
        test ! -w "$GITHUB_WORKSPACE/.git/config"
        test ! -w "$GITHUB_WORKSPACE/.git/hooks"
      ' probe "$private_dir" "$$" "$AGENTFS_PATH" "$home" || { echo '::error::Dream sandbox check failed' >&2; exit 1; }
      flags=(--strict-config --skip-git-repo-check -c 'default_permissions="dream"'
        -c 'approval_policy="never"' -c project_doc_max_bytes=0)
    else
      cat >> "$codex_home/config.toml" <<TOML
[features]
apps = false
multi_agent = true
[mcp_servers.github]
command = "docker"
args = ["run", "-i", "--rm", "-e", "GITHUB_PERSONAL_ACCESS_TOKEN", "-e", "GITHUB_TOOLSETS=all", "-e", "GITHUB_INSIDERS=true", "${MCP_IMAGE:?Missing MCP image}"]
env_vars = ["GITHUB_PERSONAL_ACCESS_TOKEN"]
TOML
      flags=(--dangerously-bypass-approvals-and-sandbox)
      setup_github_git
    fi
    export CODEX_SUBSCRIPTION_ACCESS_TOKEN
    rc=0
    SECONDS=0
    now=$(date +%s)
    remaining=$((expires / 1000 - now))
    duration=$((remaining - 30))
    if (( duration < 30 )); then
      echo "::error::Codex has only ${remaining}s remaining after setup. Need 30s to run and 30s to shut down." >&2
      exit 1
    fi
    if (( duration > 2400 )); then duration=2400; fi
    echo "Codex at launch: ${remaining}s token lifetime remaining, ${duration}s execution budget"
    TZ=UTC printf '\nExecution budget: %ss from launch. Finish and publish before %(%Y-%m-%d %H:%M:%S UTC)T.\n' \
      "$duration" "$((now + duration))" >> "$private_dir/prompt.md"
    timeout --kill-after=15s "${duration}s" codex exec "${flags[@]}" --json --color never - \
      < "$private_dir/prompt.md" 2> "$private_dir/codex.err" |
      stream_events "$private_dir/codex.out" '
        if .type == "item.completed" and .item.type == "agent_message" then (.item.text | strings), "\n"
        elif (.type == "item.started" or .type == "item.completed") and
          (.item.type | IN("command_execution","mcp_tool_call","file_change","web_search","collab_tool_call"))
        then {type, item:(.item | {type, status, exit_code} | with_entries(select(.value | type == "string" or type == "number")))}, "\n"
        else empty end' || rc=$?
    echo "Codex execution duration (seconds) $SECONDS"
    echo "Codex process exit $rc"
    # Keep usage even if the final turn failed.
    jq -Rnc '[inputs | fromjson? | select(type == "object")] as $events
      | ($events | map(select(.type == "turn.completed") | .usage // {})) as $usage
      | {events: ($events | length),
         turns_completed: ($usage | length),
         turns_failed: ($events | map(select(.type == "turn.failed")) | length),
         errors: ($events | map(select(.type == "error")) | length),
         input_tokens: ($usage | map(.input_tokens | numbers) | add // 0),
         cached_input_tokens: ($usage | map(.cached_input_tokens | numbers) | add // 0),
         output_tokens: ($usage | map(.output_tokens | numbers) | add // 0)}' \
      < "$private_dir/codex.out" || echo '::warning::Codex diagnostic metadata unavailable.'
    if (( rc != 0 )); then
      # Only provider error events: the transcript also holds issue text and tool output.
      jq -Rc 'fromjson? | objects | select(.type == "error" or .type == "turn.failed")' < "$private_dir/codex.out" > "$private_dir/codex.errors" || true
    fi
    finish_engine Codex "$rc" 'Codex process completed. Verify native GitHub publication separately.' "$private_dir/codex.err" "$private_dir/codex.errors"
    ;;
  cursor)
    : "${CURSOR_API_KEY:?Missing Cursor API key}"
    mkdir -p "$HOME/.cursor"
    if [[ $dream == false ]]; then
      setup_github_git "${AGENT_EMAIL:?Missing registered email}"
    fi
    write_mcp_json "$HOME/.cursor/mcp.json" true
    rc=0
    SECONDS=0
    export CURSOR_API_KEY
    timeout --kill-after=15s 40m agent -p --trust --force --approve-mcps --output-format stream-json \
      < "$private_dir/prompt.md" 2> "$private_dir/cursor.err" |
      stream_events "$private_dir/cursor.out" '
        if .type == "assistant" and (.message.content | type == "array") then
          .message.content[] | if .type == "text" then (.text | strings), "\n" else empty end
        elif .type == "tool_call" then
          ({
            type,
            subtype: ((.subtype | strings) // null),
            call_id: ((.call_id | strings) // null),
            tool: ((.tool_call | objects | (keys | map(select(endswith("ToolCall"))) | .[0]) // (if has("function") then "function" else null end)) // null)
          } | with_entries(select(.value != null and .value != ""))), "\n"
        elif .type == "result" then
          (if (.is_error != true and .subtype != "error") then (.result | strings), "\n" else empty end),
          (.usage | objects | with_entries(select(.value | type == "number"))), "\n"
        elif .type == "error" then {type}, "\n"
        else empty end' || rc=$?
    unset CURSOR_API_KEY
    echo "Cursor execution duration (seconds) $SECONDS"
    echo "Cursor process exit $rc"
    # A zero exit without a successful terminal result is inconclusive.
    if (( rc == 0 )) && ! jq -Rne '[inputs | fromjson? | objects | select(.type == "result")] |
      length == 1 and (.[0].is_error != true and .[0].subtype != "error")' "$private_dir/cursor.out" >/dev/null 2>&1; then
      rc=1
    fi
    if (( rc != 0 )); then
      # Only provider error events: the transcript also holds issue text and tool output.
      jq -Rc 'fromjson? | objects | select(.type == "error" or (.type == "result" and (.is_error == true or .subtype == "error")))' \
        "$private_dir/cursor.out" > "$private_dir/cursor.errors" 2>/dev/null || true
    fi
    finish_engine Cursor "$rc" 'Cursor process completed. Verify native GitHub publication separately.' "$private_dir/cursor.err" "$private_dir/cursor.errors"
    ;;
  copilot)
    : "${COPILOT_GITHUB_TOKEN:?Missing Copilot Requests token}"
    mkdir -p "$HOME/.copilot"
    # Pre-trust the working directory so headless runs never stall on a trust prompt.
    jq -n --arg dir "$PWD" '{trustedFolders: [$dir]}' > "$HOME/.copilot/config.json"
    if [[ $dream == true ]]; then
      printf '%s\n' '{"mcpServers":{}}' > "$HOME/.copilot/mcp-config.json"
    else
      setup_github_git "${AGENT_EMAIL:?Missing registered email}"
      # Keep COPILOT_GITHUB_TOKEN for inference only; Copilot withholds GITHUB_PERSONAL_ACCESS_TOKEN
      # from stdio MCP expansion, so reference ${GH_TOKEN} (the App installation token) instead.
      jq -n --arg image "${MCP_IMAGE:?Missing MCP image}" '{
        mcpServers: {github: {type: "stdio", command: "docker", args: ["run","-i","--rm",
          "-e","GITHUB_PERSONAL_ACCESS_TOKEN","-e","GITHUB_TOOLSETS=all","-e","GITHUB_INSIDERS=true",$image],
          env: {GITHUB_PERSONAL_ACCESS_TOKEN: "${GH_TOKEN}"},
          tools: ["*"]}}
      }' > "$HOME/.copilot/mcp-config.json"
    fi
    rc=0
    SECONDS=0
    # Pass prompt on stdin to avoid Linux's 128 KiB single-argument limit.
    # Disable built-in MCP servers so only the App-authenticated server (or none in dream mode) is active.
    export COPILOT_GITHUB_TOKEN
    timeout --kill-after=15s 40m copilot --allow-all --no-ask-user --disable-builtin-mcps \
      --output-format json -s \
      < "$private_dir/prompt.md" 2> "$private_dir/copilot.err" |
      stream_events "$private_dir/copilot.out" '
        if .type == "assistant.message" then (.data.content | strings), "\n"
        elif .type == "tool.execution_start" or .type == "tool.execution_complete" then
          ({type, tool: ((.data.toolName | strings) // null), toolCallId: ((.data.toolCallId | strings) // null)} | with_entries(select(.value != null and .value != ""))), "\n"
        elif .type == "session.error" or .type == "error" then {type}, "\n"
        elif .type == "result" then
          ({exitCode: (.exitCode | numbers), usage: (.usage | objects | with_entries(select(.value | type == "number")))} | with_entries(select(.value != null))), "\n"
        else empty end' || rc=$?
    unset COPILOT_GITHUB_TOKEN
    echo "Copilot execution duration (seconds) $SECONDS"
    echo "Copilot process exit $rc"
    if (( rc == 0 )) && ! jq -Rne '[inputs | fromjson? | objects] as $e |
      ($e | all(.type != "error" and .type != "session.error")) and
      ([$e[] | select(.type == "result")] | length == 1 and (.[0].exitCode == 0))' "$private_dir/copilot.out" >/dev/null 2>&1; then
      rc=1
    fi
    if (( rc != 0 )); then
      jq -Rc 'fromjson? | objects | select(.type == "error" or .type == "session.error" or (.type == "result" and (.exitCode != 0)))' \
        "$private_dir/copilot.out" > "$private_dir/copilot.errors" 2>/dev/null || true
    fi
    # Copilot's terminal result reports requests and time. Count recorded calls before HOME is removed.
    timeout 10s jq -Rnec '
      def count: type == "number" and . >= 0 and floor == .;
      [inputs | fromjson | objects | select(.type == "session.usage_record") | .data.usage
       | {key: [.accounting.sourceSessionId, .accounting.sequence], inputTokens, outputTokens}]
      | unique
      | select(length > 0 and all(
          (.key[0] | type == "string" and length > 0) and (.key[1] | count) and
          (.inputTokens | count) and (.outputTokens | count)))
      | select(length == (unique_by(.key) | length))
      | {copilotRecordedCalls: length, inputTokens: (map(.inputTokens) | add),
         outputTokens: (map(.outputTokens) | add)}' \
      "$HOME"/.copilot/session-state/*/events.jsonl 2>/dev/null || echo 'Copilot token counts unavailable.'
    finish_engine Copilot "$rc" 'Copilot process completed. Verify native GitHub publication separately.' "$private_dir/copilot.err" "$private_dir/copilot.errors"
    ;;
  antigravity)
    unset MUSE_AUTH_JSON CODEX_ACCESS_JSON CURSOR_API_KEY COPILOT_GITHUB_TOKEN
    export AGY_CLI_DISABLE_AUTO_UPDATE=true
    session_dir="$HOME/.gemini/antigravity-cli"
    mkdir -p "$session_dir"
    jq -e '(.token.refresh_token|type=="string") and (.auth_method|type=="string")' <<<"$ANTIGRAVITY_AUTH_JSON" >/dev/null
    printf '%s' "$ANTIGRAVITY_AUTH_JSON" > "$session_dir/antigravity-oauth-token"
    unset ANTIGRAVITY_AUTH_JSON
    if [[ $dream == false ]]; then
      timeout 30s agy mcp add github -- docker run -i --rm \
        -e GITHUB_PERSONAL_ACCESS_TOKEN -e GITHUB_TOOLSETS=all -e GITHUB_INSIDERS=true \
        "$MCP_IMAGE" > "$private_dir/mcp.log" 2>&1
      # Keep gh git configuration inside the isolated HOME.
      setup_github_git
    fi
    input="$private_dir/prompt.md"
    # agy silently drops input after about 192,000 bytes (google-antigravity/antigravity-cli#1761).
    # Lead with the complete file, because the request itself sits near the end.
    if (( $(wc -c < "$input") > 190000 )); then
      input="$private_dir/stdin.md"
      {
        printf 'This input is too long and will be cut off. Before acting, read the complete assignment in parts from %s to its end.\n\n' "$private_dir/prompt.md"
        cat "$private_dir/prompt.md"
      } > "$input"
    fi
    echo 'Starting Antigravity task.'
    rc=0
    SECONDS=0
    # Piped input selects print mode. Adding -p would make agy ignore stdin.
    timeout --kill-after=15s 40m agy --dangerously-skip-permissions --output-format stream-json \
      < "$input" 2> "$private_dir/agent.err" |
      stream_events "$private_dir/agent.out" '
        if .event == "step_update" then .step_update |
          if .step_type == "agent_response" then .text_delta | strings
          elif .step_type == "tool" then
            {step_type, tool_name, state, duration_seconds} | with_entries(select(.value | type == "string" or type == "number")), "\n"
          else empty end
        elif .event == "result" then .result | objects |
          {denied_actions: (((.denied_actions | arrays) // []) | length), usage: (((.usage | objects) // {}) | with_entries(select(.value | type == "number")))}, "\n",
          (select(.status == "SUCCESS") | .response | strings)
        else empty end' || rc=$?
    echo "Antigravity execution duration (seconds) $SECONDS"
    # Keep native diagnostics separate from the final response.
    jq -Rrc 'fromjson? | objects | select((.event=="init" and (.init|type)=="object") or (.event=="result" and (.result|type)=="object")) | if .event=="init" then {event,tool_count:(.init.tools|length),permission_mode:(.init.permission_mode|if .=="always-proceed" or .=="request-review" then . else "other" end)} else {event,status:(.result.status|if .=="SUCCESS" or .=="ERROR" then . else "other" end),duration_seconds:(.result.duration_seconds|numbers),num_turns:(.result.num_turns|numbers)} end' "$private_dir/agent.out" || echo '::warning::Native diagnostic metadata unavailable.'
    # Count native event categories without emitting arbitrary event names or payloads.
    jq -Rnrc '[inputs | fromjson? | objects | .event | select(type=="string")] | {native_events:length,init_events:map(select(.=="init"))|length,result_events:map(select(.=="result"))|length,other_events:map(select(.!="init" and .!="result"))|length}' < "$private_dir/agent.out" || echo '::warning::Native event counts unavailable.'
    echo "Antigravity process exit: $rc"
    if (( rc != 0 )); then
      # Never classify text in normal agent messages, which can quote unrelated errors.
      jq -Rc 'fromjson? | objects | select(.event=="error" or (.event=="result" and (.result|type)=="object" and .result.status=="ERROR")) | (.error // .result.error // empty)' \
        < "$private_dir/agent.out" > "$private_dir/agent.errors" || true
    fi
    finish_engine Antigravity "$rc" 'Agent process completed. Inspect native GitHub activity for engineering results.' "$private_dir/agent.err" "$private_dir/agent.errors"
    ;;
  *) exit 1 ;;
esac
