#!/usr/bin/env bash
# A review is complete once a native review for the original head is published.
set -euo pipefail
status=confused
missing_review=false
if [[ "$COMPLETED" == true ]]; then
  status=hooray
  if [[ "$MODE" == review ]]; then
    if ! reviews=$(timeout 20s gh api --paginate "repos/$GITHUB_REPOSITORY/pulls/$NUMBER/reviews?per_page=100"); then
      echo '::warning::Could not verify review publication.'
      status=confused
    elif ! jq -es --arg bot "$APP_LOGIN" --arg sha "$HEAD_SHA" --arg since "$SINCE" '
      any(.[][]; .user.login == $bot and .commit_id == $sha and .submitted_at >= $since
        and (.state == "APPROVED" or .state == "CHANGES_REQUESTED" or .state == "COMMENTED"))
    ' <<< "$reviews" >/dev/null; then
      status=confused
      missing_review=true
    fi
  fi
fi
bash "$ACTION_PATH/reaction.sh" "$status" || echo '::warning::Could not update final reaction.'
if [[ "$missing_review" == true ]]; then
  echo '::error::Agent exited without a new native review on the reviewed commit.'
  exit 1
fi
