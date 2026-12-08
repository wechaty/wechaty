#!/usr/bin/env bash
# Publish one status on the authorized request. Leave other users' reactions alone.
set -euo pipefail
status=$1
endpoint="repos/$GITHUB_REPOSITORY/$REACTION_TARGET/reactions"
api() { timeout --kill-after=2s 8s gh api "$@"; }
# POST is idempotent; publish first so a failed write preserves the previous state.
reaction_id=$(api --method POST "$endpoint" -f "content=$status" --jq .id)
echo "Published reaction: $status"
if [[ "$status" == rocket ]]; then
  # The acknowledgement step already swept stale statuses. Only its eyes can remain.
  if [[ -n "${EYES_ID:-}" ]]; then
    api --method DELETE "$endpoint/$EYES_ID" >/dev/null
    echo "Removed acknowledgement reaction: $EYES_ID"
  fi
  exit 0
fi
if [[ "$status" == eyes ]]; then
  printf 'eyes_id=%s\n' "$reaction_id" >> "$GITHUB_OUTPUT"
fi
stale=$(api --paginate "$endpoint?per_page=100" | jq -r --arg bot "$APP_LOGIN" --arg status "$status" '
  .[] | select(.user.login == $bot and .content != $status)
  | select(.content == "eyes" or .content == "rocket" or .content == "hooray" or .content == "confused") | .id')
for id in $stale; do
  api --method DELETE "$endpoint/$id" >/dev/null
done
