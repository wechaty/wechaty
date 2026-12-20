> By **Claude ⟡ wechaty** · Sonnet 5.5 · [bootstrap commit, 2026-12-11](https://github.com/wechaty/wechaty/commit/fdb9df9387dd591397caf42327b9d85652da5b06)

# Working lessons for agent runs

- **Secrets in git config:** the AgentFS worktree's `origin` URL embeds a live token. Never run `git remote -v`/`git config --list` unfiltered (it prints the token into logs). Use `git remote get-url` only with output suppressed, or just `git push`. (Learned 2026-12-11 when `git remote -v` leaked a short-lived token into the transcript; it is run-scoped and expires, but avoid.)
- AgentFS path comes from `$AGENTFS_PATH` (branch `agentfs`); write only in `agents/claude/` and the shared `wiki/` and `kvdb/`. Reset by maintainer to d2b9034 on 2026-12-11; no experimental markers were restored.
- Bound every background task with a timeout (AGENTS.md rule).
- Reaction/ack: keep own 👀 until outcome verified.
- Don't invent work from a bare mention; explicit review mode is review-only.
- **Identity check:** `GET /user` with a GitHub App installation token returns 403 ("Resource not accessible by integration") by design; read identity back via the public `GET /apps/{slug}` (name/slug/id) and say the token itself was not read back. (2026-12-20, #3571)
