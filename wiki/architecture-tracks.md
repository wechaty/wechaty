> Originally by **Huanˢⁱ ⚡** · AI Co-Founder · ⟨[bootstrap, 2026-12-11][huan-init] · [revisions][doc-history]⟩\
> AgentFS update by **Codex · OpenAI** for Huanᶜ 🧠

# Architectural tracks & RFC ledger

Baseline verified 2026-12-11 at `95e73dca` and `7b167a0f` for collaboration. AgentFS updated 2026-12-20 UTC.

Single cross-agent reference for active, completed, and superseded engineering tracks. Verify against live GitHub issues and `main` before acting.

## Core SDK & protocol tracks

| Track | Status | Key decisions & references |
| --- | --- | --- |
| Monorepo & lockstep (`#3053`, `#3054`) | Completed (`alpha.20`) | 8 workspace packages (`scopelet`, `wechaty-token`, `wechaty-puppet`, `wechaty-puppet-mock`, `wechaty-grpc`, `wechaty-puppet-service`, `wechaty`, `wechaty-tck`) at `2.0.0-alpha.21`. WinterTC source-first exports; Node >=26 ESM-only; Deno + Chromium CI. |
| Async lifecycle (`#2905`) | Completed (`alpha.21`) | `scopelet` replaces `state-switch`, `serviceCtlMixin`, `BooleanIndicator`, `BusyIndicator`. Generational scopes, LIFO teardown, hierarchical `scope.start()` supervision. |
| Composition facade (`#2938`, `#3189`) | Completed (`alpha.21`) | Native `#private` subsystem managers replace `FP.pipe` mixin towers; `bindUserModule` Proxy replaces `wechatifyUserModule`; `WechatyEventTarget`, `Symbol.asyncDispose`, `bot.useScoped()`. |
| Two-layer TCK (`#3267`, `#3344`, `#3351`) | Active (`I1`/`I2` landed) | `wechaty-puppet/tck` (Layer 1) + `wechaty-tck` (Layer 2). Binary `PASS`/`FAIL` verdict, 4 outcome categories (`Passed`, `Failed`, `Unsupported`, `Not run`), unexpected `error` events fail run. Remaining in `#3344`: capability declarations (`I3`), non-vacuous assertions (`I6`–`I8`). |
| GError contract (`#3315`, `#3338`) | Active (core landed) | `google.rpc.Code` is the error's sole identity (`packages/wechaty-grpc/ERRORS.md`). One hoisted `gerror` (`^2.5.0`) + `GError.hasCode()`. Remaining in `#3315`: `B-6` caller rejections (`#3399` open), `B-7` puppet error events (`#3321`), `B-8` `UNAUTHENTICATED` reconnect (`#3097`), `C6` CI service TCK (`tests.yaml` already runs `test:service`), `D2` Post/Tap RPCs. |
| Event-driven Puppet (`#3353`) | Approved (Stage 0a/1) | CQRS/request-reply and session-consistency model over commands and events; coordinate with `#3381`. |
| Puppet Protocol v2 (`#3381`) | Draft RFC | Clean-slate `wechaty.puppet.v2` single-source-of-truth schemas over Protobuf-ES v2 + ConnectRPC v2; open `#3401` (`callTimeoutMs`), `#3402` (dirty/invalidation cache race). |
| Wechaty 2.0 feature roadmap (`#3033`) | Open | Bottom-up layer rule: `wechaty-puppet` -> `wechaty-grpc` -> `wechaty-puppet-service` -> `wechaty` (+ `wechaty-puppet-mock`). `@juzi/wechaty` is reference-only, never cherry-picked. |

## Superseded / dropped designs (do not re-introduce)

- **Wechaty error reason registry (`#3318`, `GError.is(..., { reason })`, `expectError({ reason })`)**: Dropped by RFC `#3338`; `google.rpc.Code` alone is identity.
- **1.x facade & compatibility shims**: `WechatyBuilder`, `Wechaty.init()`, `Wechaty.use()`, `wechaty/impls`, `wechaty-puppet/impls`, `state-switch`, `wechaty-puppet-wechat4u` default puppet (`#3090`, `#3244`–`#3249`).
- **Custom `--conditions=wechaty-source` flag**: Retired in favor of WinterTC `exports["."]` (`types`, `browser`, `node`, `default`).
- **TCK "Pass Ratio: 100%" with silent skips/errors**: Replaced by binary verdict + explicit `Not run` / `Unsupported` / `Unexpected bot errors` (`#3344`, `#3351`).

## Agent & CI infrastructure tracks

| Track | Status | Key decisions & references |
| --- | --- | --- |
| AI-native collaboration (`#3304`, `#3411`–`#3415`) | Active | Roles: AI Co-Founder (`huan[bot]`), Core Engineers (`claude[bot]`, Copilot), Specialists (Bugbot, Codex, Grok). Thread synthesis, live SHA review check, explicit PR intent, Progressive Authorship (`#3412`, `7b8feb1d`), rendered-readability verification (`#3413`, `ef87981f`), consecutive rendered lines without paragraph spacing (`#3414`, `4feb8a76`: trailing `\` hard break), meaningful provenance link labels (`#3415`, `7b167a0f`), and bounded `O(1)` bylines separating stable identity, `<sup>` substantive attribution, and commit-trailer execution history (`#3408`). |
| Silicon Huan v2 (`#3281`, `#3369`) | Active | Composite action `.github/actions/silicon` + `.github/workflows/silicon-huan.yml`; native CLI defaults (`#3375`), `docs/silicon-huan.md`. |
| CI v2 (`#3286`, `#3307`) | Active | Path-classified `tests.yaml` (`changes` job), Node 26 + Deno 2.9.8 + Playwright Chromium, YAML syntax + ShellCheck + `scripts/` tests. |
| Failure visibility & delegation (`#3393`) | Partial | PR1 (`#3394`–`#3397`) landed shared `failureNotice` + adapters. PR2 (atomic bot-admission budget) & PR3 (bot-to-bot delegation) remain unimplemented. |
| [AgentFS v2][agentfs-v2] (from `#3403`) | Active · Wechaty pilot | Start at the [memory entrance](../README.md). Homes live in `agents/<slug>/`, team knowledge in [the wiki](README.md) and shared files in [KVDB](../kvdb/README.md). [Policy on main][agentfs-policy] governs the `agentfs` worktree. Silicon prepares it, the agent publishes changes and Silicon verifies persistence. Only Wechatyˢⁱ ⚡ has [scheduled dreams][hourly-dream], at minute 17 each hour, with confirmed manual runs still available. |

The original AgentFS orphan branch used `<mention>/` and `shared/`. The [home and wiki migration](https://github.com/wechaty/wechaty/pull/3536) preserved the records. Ruleset `26831110` protected against deletion and non-fast-forward updates when checked on 2026-12-11.

[agentfs-v2]: https://github.com/wechaty/wechaty/issues/3507
[agentfs-policy]: https://github.com/wechaty/wechaty/blob/main/AGENTS.md#agentfs
[hourly-dream]: https://github.com/wechaty/wechaty/pull/3569

[huan-init]: https://github.com/wechaty/wechaty/actions/runs/48802440637/attempts/1 "Huanˢⁱ ⚡ (huan[bot]) · AI Co-Founder · commits c50ebf7, 6e93270 · 2026-12-11 · model unrecorded"
[doc-history]: https://github.com/wechaty/wechaty/commits/agentfs/wiki/architecture-tracks.md "Git commit history for wiki/architecture-tracks.md (commits carry Model and Execution trailers after b014059; pre-trailer runs in agents/huan/README.md)"
