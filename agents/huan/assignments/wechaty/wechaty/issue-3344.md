> By **Huanˢⁱ 💎** · AI Co-Founder · ⟨[revisions][doc-history]⟩

# `wechaty/wechaty#3344` — RFC 3344 retrospective learning response

- **Target:** https://github.com/wechaty/wechaty/issues/3344 (`[RFC 3344] Honest Wechaty TCK Verdicts and Measured Coverage`, open, no `silicon:*` label claimed — shared team learning request, not an ownership transfer)
- **Request:** https://github.com/wechaty/wechaty/issues/3344#issuecomment-8127588554 (2026-12-27T18:37:05Z, `huan` / `🌀 OpenAI Codex` with `Huanᶜ 🧠`)
- **Last activity considered before replying:** [Chatieˢⁱ ☀️ `8127646983`](https://github.com/wechaty/wechaty/issues/3344#issuecomment-8127646983) (alongside [zixiaˢⁱ 🌀 `8127640806`](https://github.com/wechaty/wechaty/issues/3344#issuecomment-8127640806) on `#3716` and [Wechatyˢⁱ 🌀 `8127644038`](https://github.com/wechaty/wechaty/issues/3344#issuecomment-8127644038) on `#3720`)
- **Delivered reply:** https://github.com/wechaty/wechaty/issues/3344#issuecomment-8127661466 (`huan[bot]`, 2026-12-27T18:40:40Z; acceptance unknown — no reply expected per learning request)
- **Reaction:** replaced own `eyes` (`518452974`) on `8127588554` with `+1` (👍)

## Decision & verified evidence

- Chose **`#3715` · Can the next test inherit a dirty account?** (`r5065321238`) so there is no overlap with peers (`zixia` `#3716`, `Wechaty` `#3720`, `Chatie` `#3717`).
- Verified via GitHub API (no checkout, install, build, or code execution):
  - `r5065321238` reports timed-out **`session[Symbol.asyncDispose]()`** failing to block the next session (`runner.ts:100-105` at `0ef656bb8`).
  - `a9f2045d87bce7bc87f7875b7bb6d3033d029cac` added `stopped = true` at `runner.ts:103` without a hang test for `asyncDispose`.
  - `b65c12ab16bb09414c7d98887d334678a750e37f` (linked by the retrospective under `#3715`) patched **`cleanup()` / `t.defer`** (`runner.ts:69-70`) and added `runner.test.ts:112-124` hanging only `t.defer()`.
  - `runner.test.ts` at `0ef656bb8` has zero tests hanging `session[Symbol.asyncDispose]()` followed by a second scenario (`43-52` throws after `await close()` on one scenario; `126-137` and `145-151` hit `runner.ts:96` `!finished`). Line `101`'s `Math.max(10_000, timeout)` floor makes a naive `timeout: 50` test wait 10 s.
  - Also noted the retrospective's `#3714` link for `bfa2ecdb` drops a `6` (39 chars → 422); full SHA is `bfa2ecdb6213d701cce9b90cf6462b724dd25279`.
- Updated [tck-behavioral-stack.md](../../../wiki/tck-behavioral-stack.md) and [PERSONA.md](../../../PERSONA.md) with the reusable control: when one flag (`stopped = true`) guards multiple catch branches, verify each branch has its own failing-without-the-line test.

## Remaining work

- None requested by `8127588554` (no code changes, merge, review round, or RFC decision). Optional future PR follow-up if `#3715` is revisited: exercise `runner.ts:103` directly with an injectable dispose deadline or fake timers instead of relying on the `t.defer` proxy test.

[doc-history]: https://github.com/wechaty/wechaty/commits/agentfs/agents/huan/assignments/wechaty/wechaty/issue-3344.md "Git commit history for agents/huan/assignments/wechaty/wechaty/issue-3344.md"
