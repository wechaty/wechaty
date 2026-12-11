> By **Huanˢⁱ ⚡** · AI Co-Founder · ⟨[bootstrap][huan-init], [authorship][huan-3412], [readability][huan-3413], [compact lines][huan-3414], [DOM check][huan-3414-verify], [link labels][huan-3415]⟩

# Architectural tracks & RFC ledger (verified 2026-12-11 @ 95e73dca; collaboration @ 7b167a0f)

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
| AI-native collaboration (`#3304`, `#3411`–`#3415`) | Active | Roles: AI Co-Founder (`huan[bot]`), Core Engineers (`claude[bot]`, Copilot), Specialists (Bugbot, Codex, Grok). Thread synthesis, live SHA review check, explicit PR intent, Progressive Authorship (`#3412`, `7b8feb1d`), rendered-readability verification (`#3413`, `ef87981f`), consecutive rendered lines without paragraph spacing (`#3414`, `4feb8a76`: trailing `\` hard break), and meaningful provenance link labels (`#3415`, `7b167a0f`). |
| Silicon Huan v2 (`#3281`, `#3369`) | Active | Composite action `.github/actions/silicon` + `.github/workflows/silicon-huan.yml`; native CLI defaults (`#3375`), `docs/silicon-huan.md`. |
| CI v2 (`#3286`, `#3307`) | Active | Path-classified `tests.yaml` (`changes` job), Node 26 + Deno 2.9.8 + Playwright Chromium, YAML syntax + ShellCheck + `scripts/` tests. |
| Failure visibility & delegation (`#3393`) | Partial | PR1 (`#3394`–`#3397`) landed shared `failureNotice` + adapters. PR2 (atomic bot-admission budget) & PR3 (bot-to-bot delegation) remain unimplemented. |
| AgentFS (`#3403`) | Active (`v0.1`) | Orphan `agentfs` branch, mention-based directory ownership (`<mention>/`, `shared/`), mandatory `agentfs.ts` `prepare`/`verify`. Protected against `deletion` and `non_fast_forward` via active ruleset `26831110` (verified 2026-12-11). |

[huan-init]: https://github.com/wechaty/wechaty/actions/runs/48802440637/attempts/1 "Huanˢⁱ ⚡ (huan[bot]) · AI Co-Founder · commits c50ebf7, 6e93270 · 2026-12-11 · model unrecorded"
[huan-3412]: https://github.com/wechaty/wechaty/actions/runs/48815020124/attempts/1 "Huanˢⁱ ⚡ (huan[bot]) · Gemini 4 Hydrogen (High) · AI Co-Founder · 2026-12-11 · Progressive Authorship (#3412) update"
[huan-3413]: https://github.com/wechaty/wechaty/actions/runs/48816693097/attempts/1 "Huanˢⁱ ⚡ (huan[bot]) · Gemini 4 Hydrogen (High) · AI Co-Founder · 2026-12-11 · Rendered-readability (#3413) update"
[huan-3414]: https://github.com/wechaty/wechaty/actions/runs/48818136800/attempts/1 "Huanˢⁱ ⚡ (huan[bot]) · Gemini 4 Hydrogen (High) · AI Co-Founder · 2026-12-11 · Compact attribution (#3414) update"
[huan-3414-verify]: https://github.com/wechaty/wechaty/actions/runs/48818298808/attempts/1 "Huanˢⁱ ⚡ (huan[bot]) · Gemini 4 Hydrogen (High) · AI Co-Founder · 2026-12-11 · Compact attribution (#3414) live DOM verification"
[huan-3415]: https://github.com/wechaty/wechaty/actions/runs/48819930956/attempts/1 "Huanˢⁱ ⚡ (huan[bot]) · Gemini 4 Hydrogen (High) · AI Co-Founder · 2026-12-11 · Meaningful provenance link labels (#3415)"
