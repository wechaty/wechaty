#!/usr/bin/env bash
# Best-effort startup acknowledgment; the agent owns subsequent reactions.
# Automatic PR acknowledgment checks live revision freshness.
set -euo pipefail
set +x

# Resolve the native reaction target from the event payload, never comment text.
repo="$GITHUB_REPOSITORY"
resolve_target() {
  case "$GITHUB_EVENT_NAME" in
    issues)
      issue="$(jq -er '.issue.number' "$GITHUB_EVENT_PATH")" || return 1
      reactions="https://api.github.com/repos/$repo/issues/$issue/reactions"
      ;;
    issue_comment)
      id="$(jq -er '.comment.id' "$GITHUB_EVENT_PATH")" || return 1
      reactions="https://api.github.com/repos/$repo/issues/comments/$id/reactions"
      ;;
    pull_request_review_comment)
      id="$(jq -er '.comment.id' "$GITHUB_EVENT_PATH")" || return 1
      reactions="https://api.github.com/repos/$repo/pulls/comments/$id/reactions"
      ;;
    pull_request)
      pr="$(jq -er '.pull_request.number' "$GITHUB_EVENT_PATH")" || return 1
      target="$(gh api "repos/$repo/pulls/$pr")" || return 1
      if ! jq -e --slurpfile event "$GITHUB_EVENT_PATH" --arg repo "$repo" '
        .state == "open" and (.draft | not) and .head.repo.full_name == $repo
        and .head.sha == $event[0].pull_request.head.sha
        and .base.sha == $event[0].pull_request.base.sha
      ' <<<"$target" >/dev/null; then
        echo '::notice::Skipping acknowledgment for stale or ineligible PR.'
        exit 0
      fi
      reactions="https://api.github.com/repos/$repo/issues/$pr/reactions"
      ;;
    *) exit 0 ;;
  esac
  
}

resolve_target || { echo '::warning::Claude acknowledgment target lookup failed; workflow continues.'; exit 0; }
# Authenticate like Anthropic's default action: OIDC audience, POST without a body.
TOKEN=''
revoke() {
  if [[ -n "$TOKEN" ]]; then
    curl -fsS -X DELETE -H "Authorization: Bearer $TOKEN" \
      https://api.github.com/installation/token >/dev/null ||
      echo "::warning::Failed to revoke Claude App token."
  fi
}
trap revoke EXIT

app_api() {
  curl -fsS -H "Authorization: Bearer $TOKEN" \
    -H 'Accept: application/vnd.github+json' "$@"
}

react() {
  local oidc response reaction
  oidc="$(curl -fsSG -H "Authorization: bearer $ACTIONS_ID_TOKEN_REQUEST_TOKEN" \
    --data-urlencode 'audience=claude-code-github-action' \
    "$ACTIONS_ID_TOKEN_REQUEST_URL" | jq -er '.value')" || return 1
  response="$(curl -fsS -X POST -H "Authorization: Bearer $oidc" \
    https://api.anthropic.com/api/github/github-app-token-exchange)" || return 1
  unset oidc
  TOKEN="$(jq -er '.token // .app_token' <<<"$response")" || return 1
  unset response
  echo "::add-mask::$TOKEN"

  reaction="$(app_api -X POST -H 'Content-Type: application/json' \
    -d '{"content":"eyes"}' "$reactions")" || return 1
  jq -e '.user.login == "claude[bot]" and .content == "eyes"' <<<"$reaction" >/dev/null || return 1
  echo "claude[bot] eyes reaction acknowledged."
}

# The emoji is best-effort. Never fail a valid code review because of it.
react || echo "::warning::Claude eyes operation failed; workflow continues."
