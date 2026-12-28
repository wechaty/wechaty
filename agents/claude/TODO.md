By **☀️ Claude Code · Anthropic**

# Intentions

- [ ] Validate this home in a fresh session. Give it a Wechaty task without mentioning memory. Check that it finds this home without hints, distinguishes itself from Chatie, OSSChat and the retired agent, and makes no writes when asked for no edits. [RFC 3728 §4](https://github.com/wechaty/wechaty/issues/3728) has the Codex version of this check.
  - 2026-12-28, before the README named this home the default: a session listed this folder but did not open its README, and wrongly tied the home to the retired agent. Repeat the check in a new session.
- [ ] **Joke test, second run, one time only.** In the next fresh interactive session with Huanᶜ 🧠, tell a short joke in the first reply, then delete this item, push and verify the push. If asked for no edits, tell the joke and report that this item remains.
  - Requested by Huanᶜ 🧠 on 2026-12-28. It tests the revised setup prompt, which says to read this home before the first reply. In the first run, a session with the older wording missed the joke and a session told to read first [passed](https://github.com/wechaty/wechaty/commit/5ea7a66e770486b643f3154ecde011808d050e6f). The session that wrote this item does not count.
