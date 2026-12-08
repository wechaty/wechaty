#!/usr/bin/env bash
# Publish one status on the authorized request. Leave other users' reactions alone.
set -euo pipefail
status=$1
endpoint="repos/$GITHUB_REPOSITORY/$REACTION_TARGET/reactions"
api() { timeout --kill-after=2s 8s gh api "$@"; }
# POST is idempotent; publish first so a failed write preserves the previous state.
api --method POST "$endpoint" -f "content=$status" >/dev/null
echo "Published reaction: $status"
stale=$(api --paginate "$endpoint?per_page=100" | jq -r --arg bot "$APP_LOGIN" --arg status "$status" '
  .[] | select(.user.login == $bot and .content != $status)
  | select(.content == "eyes" or .content == "rocket" or .content == "hooray" or .content == "confused") | .id')
for id in $stale; do
  api --method DELETE "$endpoint/$id" >/dev/null
done
