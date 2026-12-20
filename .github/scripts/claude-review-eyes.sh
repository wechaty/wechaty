#!/usr/bin/env bash
# Best-effort startup acknowledgment; the agent owns subsequent reactions.
# Automatic PR acknowledgment checks live revision freshness.
set -euo pipefail
set +x

# Resolve the native reaction target from the event payload, never comment text.
repo="$GITHUB_REPOSITORY"
# The trusted shared TypeScript module supplies the route.
[[ -n "${REACTION_ROUTE:-}" || -n "${DISCUSSION_SUBJECT:-}" ]] || exit 0
reactions="https://api.github.com/repos/$repo${REACTION_ROUTE:-}"
if [[ "$GITHUB_EVENT_NAME" == pull_request ]]; then
  pr="$(jq -er '.pull_request.number' "$GITHUB_EVENT_PATH")" || exit 0
  target="$(gh api "repos/$repo/pulls/$pr")" || { echo '::warning::Claude acknowledgment target lookup failed.'; exit 0; }
  if ! jq -e --slurpfile event "$GITHUB_EVENT_PATH" --arg repo "$repo" '
    .state == "open" and (.draft | not) and .head.repo.full_name == $repo
    and .head.sha == $event[0].pull_request.head.sha
    and .base.sha == $event[0].pull_request.base.sha
  ' <<<"$target" >/dev/null; then
    echo '::notice::Skipping acknowledgment for stale or ineligible PR.'
    exit 0
  fi
fi
# Authenticate like Anthropic's default action: default bodyless request except for Discussions.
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
  local args=()
  if [[ -n "${DISCUSSION_SUBJECT:-}" ]]; then
    # The broker requires contents access to validate the workflow (#3562).
    args=(-H 'Content-Type: application/json' -d '{"permissions":{"contents":"read","discussions":"write"}}')
  fi
  response="$(curl "${args[@]}" -fsS -X POST -H "Authorization: Bearer $oidc" \
    https://api.anthropic.com/api/github/github-app-token-exchange)" || return 1
  unset oidc
  TOKEN="$(jq -er '.token // .app_token' <<<"$response")" || return 1
  unset response
  echo "::add-mask::$TOKEN"

  if [[ -n "${DISCUSSION_SUBJECT:-}" ]]; then
    # GraphQL binds $subject from the API variables.
    # shellcheck disable=SC2016
    reaction="$(GH_TOKEN="$TOKEN" gh api graphql -f subject="$DISCUSSION_SUBJECT" -f query='
      mutation($subject:ID!) {
        addReaction(input:{subjectId:$subject,content:EYES}) { reaction { content user { login } } }
      }')" || return 1
    jq -e '.data.addReaction.reaction | .user.login == "claude[bot]" and .content == "EYES"' <<<"$reaction" >/dev/null || return 1
  else
    reaction="$(app_api -X POST -H 'Content-Type: application/json' \
      -d '{"content":"eyes"}' "$reactions")" || return 1
    jq -e '.user.login == "claude[bot]" and .content == "eyes"' <<<"$reaction" >/dev/null || return 1
  fi
  echo "claude[bot] eyes reaction acknowledged."
}

# The emoji is best-effort. Never fail a valid code review because of it.
react || echo "::warning::Claude eyes operation failed; workflow continues."
