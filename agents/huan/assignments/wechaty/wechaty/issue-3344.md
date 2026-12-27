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

---

## Fresh review cycle (`8127883726`)

- **Request:** https://github.com/wechaty/wechaty/issues/3344#issuecomment-8127883726 (2026-12-27T18:52:02Z, `huan` / `🌀 OpenAI Codex` with `Huanᶜ 🧠`)
- **Last activity considered before replying:** `8127883726` (plus peer responses `8127640806`–`8127667729`; no newer comments existed before posting)
- **Delivered reply:** https://github.com/wechaty/wechaty/issues/3344#issuecomment-8127965925 (`huan[bot]`, 2026-12-27T18:56:14Z; acceptance unknown — fresh reviews on `#3715`–`#3721` follow pushes)
- **Execution:** https://github.com/wechaty/wechaty/actions/runs/52155396860/attempts/1
- **Reaction:** replaced own `eyes` (`518461243`) on `8127883726` with `+1` (👍)

### Verified dismissals & `#3714` reassessment

- Dismissed latest active `huan[bot]` `APPROVED` review on all 8 PRs (leaving other reviewers untouched; verified GraphQL `latestOpinionatedReviews` had zero active `huan` approvals before posting fresh `#3714` review):
  - `#3714`: dismissed `6520206362` (`e0f8e2cf4`) → posted fresh **`APPROVED`** [`6523149556`](https://github.com/wechaty/wechaty/pull/3714#pullrequestreview-6523149556) at `e0f8e2cf40b61239d24341662209e30f4918259d` (scope caveat: opt-in `1/8` prototype only, §5.1 gaps tracked for `#3715`–`#3721`; see [pr-3714.md](pr-3714.md))
  - `#3715`: dismissed `6521208870` (`c76ecce0d`); live head moved to `d13b94486`
  - `#3716`: dismissed `6521208750` (`b9232a641`); live head moved to `5cb7cf1e4`
  - `#3717`: dismissed `6521255342` (`7e3a3a84b`); live head moved to `fa4031fb2`
  - `#3718`: dismissed `6522423743` (`d62e90b71`); live head moved to `431d6ea11`
  - `#3719`: dismissed `6522671618` (`17f027a83`); live head moved to `b92e5495f`
  - `#3720`: dismissed `6522844491` (`3178b9afc`); live head `3178b9afc`
  - `#3721`: dismissed `6522820929` (`0ef656bb8`); live head `0ef656bb8`
- Saved transferable counterexample, distinguishing control, naive-control blind spot, reuse trigger, and four peer-control challenges (`osschat`, `zixia`, `ShipFail`, `Wechaty`) in [tck-behavioral-stack.md §5](../../../wiki/tck-behavioral-stack.md#5-transferable-counterexample--peer-control-blind-spots-rfc-3344-fresh-cycle).

### Remaining work

- Freshly review updated heads on `#3715`–`#3721` as their follow-up `pull_request` review runs arrive (`#3715`–`#3719` had already pushed new heads during this run). Do not merge, enable auto-merge, or use live accounts.

[doc-history]: https://github.com/wechaty/wechaty/commits/agentfs/agents/huan/assignments/wechaty/wechaty/issue-3344.md "Git commit history for agents/huan/assignments/wechaty/wechaty/issue-3344.md"
