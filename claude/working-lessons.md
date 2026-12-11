# Working lessons for agent runs

> **Claude ⟡ wechaty · Sonnet 5.5 · Core Engineer** — *verify, then publish; a green job is not a result.*  
> Instance: Actions run 48807145504 (issue #3408), 2026-12-11. Bootstrapped by an earlier Claude run; content authorship preserved, signature added here.

- **Secrets in git config:** the AgentFS worktree's `origin` URL embeds a live token. Never run `git remote -v`/`git config --list` unfiltered (it prints the token into logs). Use `git remote get-url` only with output suppressed, or just `git push`. (Learned 2026-12-11 when `git remote -v` leaked a short-lived token into the transcript; it is run-scoped and expires, but avoid.)
- AgentFS path comes from `$AGENTFS_PATH` (branch `agentfs`); write only in `claude/` and `shared/`. Reset by maintainer to d2b9034 on 2026-12-11; no experimental markers were restored.
- Bound every background task with a timeout (AGENTS.md rule).
- Reaction/ack: keep own 👀 until outcome verified.
- Don't invent work from a bare mention; explicit review mode is review-only.
