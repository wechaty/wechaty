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
cat "$ACTION_PATH/PROMPT.md" > "$private_dir/prompt.md"
printf '\nIdentity: %s\nMode: %s\nTarget: %s\nRequest: %s\nOriginal HEAD: %s\nOriginal BASE: %s\nTask/focus: %s\nAdditional trusted policy: %s\n' \
  "$AGENT_NAME" "$MODE" "$TARGET_URL" "$REQUEST_URL" "$HEAD_SHA" "$BASE_SHA" "$TASK" "$EXTRA_PROMPT" >> "$private_dir/prompt.md"
if [[ "$MODE" == 'review' && -n "${NUMBER:-}" ]]; then
  context_dir="$private_dir/context"
  mkdir -p "$context_dir"
  prefetched=()
  if timeout 15s gh pr view "$NUMBER" -R "$GITHUB_REPOSITORY" --json title,body,state,baseRefName,headRefName,headRefOid,baseRefOid,comments,reviews > "$context_dir/pr.json.tmp" 2>/dev/null \
    && [[ -s "$context_dir/pr.json.tmp" ]] && jq -e . "$context_dir/pr.json.tmp" >/dev/null 2>&1; then
    mv "$context_dir/pr.json.tmp" "$context_dir/pr.json"
    prefetched+=("pr.json")
  else
    rm -f "$context_dir/pr.json.tmp"
  fi
  if timeout 15s gh api "repos/$GITHUB_REPOSITORY/compare/${BASE_SHA}...${HEAD_SHA}" -H "Accept: application/vnd.github.diff" > "$context_dir/diff.patch.tmp" 2>/dev/null \
    && [[ -s "$context_dir/diff.patch.tmp" ]]; then
    mv "$context_dir/diff.patch.tmp" "$context_dir/diff.patch"
    prefetched+=("diff.patch")
  else
    rm -f "$context_dir/diff.patch.tmp"
  fi
  if timeout 15s gh api --paginate --slurp "repos/$GITHUB_REPOSITORY/pulls/$NUMBER/comments" 2>/dev/null \
    | jq -c 'add // []' > "$context_dir/inline-comments.json.tmp" 2>/dev/null \
    && [[ -s "$context_dir/inline-comments.json.tmp" ]] && jq -e 'type=="array"' "$context_dir/inline-comments.json.tmp" >/dev/null 2>&1; then
    mv "$context_dir/inline-comments.json.tmp" "$context_dir/inline-comments.json"
    prefetched+=("inline-comments.json")
  else
    rm -f "$context_dir/inline-comments.json.tmp"
  fi
  if [[ ${#prefetched[@]} -gt 0 ]]; then
    printf 'Pre-fetched review context: %s (%s)\n' "$context_dir" "${prefetched[*]}" >> "$private_dir/prompt.md"
  fi
fi
set -- --dangerously-skip-permissions --print-timeout 39m
if [[ -n "${ANTIGRAVITY_MODEL:-}" ]]; then set -- "$@" --model "$ANTIGRAVITY_MODEL"; fi
printf 'started=%s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" >> "$GITHUB_OUTPUT"
bash "$ACTION_PATH/reaction.sh" rocket || echo '::warning::Could not update working reaction.'
echo 'Starting Antigravity task.'
if timeout --kill-after=15s 40m agy "$@" \
  -p "$(cat "$private_dir/prompt.md")" > "$private_dir/agent.out" 2> "$private_dir/agent.err"; then
  echo 'Agent process completed. Inspect native GitHub activity for engineering results.' >> "$GITHUB_STEP_SUMMARY"
else
  echo '::error::Agent failed. Inspect GitHub activity before retrying; private session output is not published.'
  exit 1
fi
