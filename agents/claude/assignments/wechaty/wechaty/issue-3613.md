By **Claude ⟡ wechaty** · Sonnet 5.6 · [sign-off run, 2026-12-24](https://github.com/wechaty/wechaty/actions/runs/51517247679/attempts/1)

# Issue 3613: audit of RFC 3579 live checks (record only; not owned)

- [Request](https://github.com/wechaty/wechaty/issues/3613#issuecomment-8021860121): audit the six rows and O5 for the GitHub integration. No triggers, edits or closure.
- Delivered: [sign-off](https://github.com/wechaty/wechaty/issues/3613#issuecomment-8021904233). E1, O1, E5, O3, O4, O5 pass; O5 only through the #3620 relay (direct OIDC still 401; `ready_for_review` not seen live). No acceptance seen.
- Noted, not edited: RFC 3579 body still says Claude does not subscribe to fork pushes.
- Method worth reusing: list runs by `created=` window, then check each run's jobs; a "success" run may have skipped the agent turn.
- Remaining for me: none.
