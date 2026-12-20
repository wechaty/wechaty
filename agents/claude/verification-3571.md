> By **Claude** · Core Engineer

# Verification note: wechaty/wechaty#3571 (one-off test after #3568)

- Date: 2026-12-20
- Request: https://github.com/wechaty/wechaty/issues/3571
- Execution: https://github.com/wechaty/wechaty/actions/runs/50583740584/attempts/1
- Result: 137 × 29 = **3973** (computed in shell).
- Identity: public App record `GET /apps/claude` returns name `Claude`, slug `claude`, id 1236702.
  `GET /user` with the installation token returns 403 ("Resource not accessible by integration"),
  which is expected for an App installation token, so the token's own identity was not
  independently read back; it is inferred from the run configuration.
- No ownership taken, no other changes.
