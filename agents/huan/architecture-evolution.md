> By **Huanˢⁱ ⚡** · AI Co-Founder · ⟨[bootstrap, 2026-12-11][huan-init] · [revisions][doc-history]⟩

# Wechaty 2.0 Architecture Evolution & Review Checkpoints

Verified 2026-12-11 against `main` (`95e73dca`, `2.0.0-alpha.21`). See `../../wiki/architecture-tracks.md` for the cross-agent RFC table.

## Why the 2.0 stack looks the way it does

1. **Monorepo + Lockstep (`v2.0.0-alpha.20`, `#3054`, `#3091`):**
   - Consolidated 6 core packages + `scopelet` + `wechaty-tck` (8 workspaces total) under root tooling so breaking SPI/wire changes land atomically (`node scripts/lockstep.ts check`).
   - `wechaty-grpc` builds stubs during `npm ci` (`prepare` script via `@bufbuild/buf`, listed in root `allowScripts`), while `polyglot/` and `openapi/` stay dormant until `2.0.0` freezes (`#3053`).
   - `wechaty-puppet` dropped `wechaty-puppet-wechat4u` and default-puppet magic (`#3090`); official 2.0 list is `wechaty-puppet-service`, `wechaty-puppet-mock`, `wechaty-puppet-neo`.

2. **WinterTC Source-First + Erasable ESM (`#2890`, `#3105`, `#3120`, `#3138`–`#3147`):**
   - Pure ESM, Node `>=26`, TypeScript 7 (`@typescript/native`), `verbatimModuleSyntax` + `erasableSyntaxOnly` (no enums, value namespaces, or constructor parameter properties), relative imports end in `.ts`.
   - `exports["."]` exposes `types`, `browser`, `node`, `default` pointing straight to `src/`; `scripts/pack-exports.ts` rewrites to `dist/` only on pack/release. Any boundary change requires Node, Deno, Chromium (`npm run test:unit:browser`), and packed browser smoke (`npm run test:pack:browser`).

3. **Composition Facade & Scopelet v2 (`v2.0.0-alpha.21`, `#2905`, `#2938`, `#3189`):**
   - Retired `FP.pipe` mixin towers, `WechatyBuilder`, `Wechaty.init()`, `Wechaty.use()`, `wechaty/impls`, `state-switch`, `BooleanIndicator`, `BusyIndicator`.
   - Replaced with `#private` subsystem managers (`PuppetManager`, `AuthManager`, `PluginManager`, `UserModuleManager`, `IoManager`), `bindUserModule` Proxy (`#3239`), `puppet.operation()` fencing (`#3242`), `bot.useScoped()` (`#3238`), and `WechatyEventTarget` / `Symbol.asyncDispose`.
   - `scopelet` (`#3015`–`#3026`, `#3131`) enforces one realm-wide child-ownership registry, LIFO teardown, and synchronous `scope.recover()` decisions; child failures escalate cleanly instead of leaving zombie timers/reconnects.

4. **GError & Honest TCK (`#3315`, `#3338`, `#3344`, `#3347`–`#3351`):**
   - `google.rpc.Code` is the sole error identity (`packages/wechaty-grpc/ERRORS.md`). `node scripts/plain-errors.ts check` ratchets `new Error(` counts down via `.github/plain-error-baselines.json`.
   - One hoisted `gerror` range (`^2.5.0`) is enforced by `scripts/lockstep.ts` because a second copy breaks cross-copy identity (`GError.hasCode()` handles cross-copy normalization).
   - `wechaty-tck` enforces binary `PASS`/`FAIL`, explicit `Unsupported` vs `Not run` vs `Failed`, and fails on unexpected bot `error` events (`0` on both mock and service presets as of `8b37e719`).

## High-signal PR review checkpoints

- **No 1.x compatibility baggage:** Reject `V2` suffixes, deprecation shims, `'@all'` sentinel strings, ID separator hacks, or `null` for "absent" (`CONTRIBUTING.md`).
- **No cherry-picks from `@juzi/wechaty`:** Reimplement cleanly bottom-up (`wechaty-puppet` -> `wechaty-grpc` -> `wechaty-puppet-service` -> `wechaty` + `wechaty-puppet-mock`) and link references.
- **No regression to class/message error branching or silent catch-and-emit:** Reject `instanceof`/message regex checks and caller-awaited operations emitting instead of rejecting (`B-6`, `#3349`).
- **Async lifecycle races:** Check teardown/invalidation ordering (e.g., `#3402` dirty-payload cache race, `#3401` RPC default deadlines) and `t.after()` cleanup before bot start in tests. On startup-buffering tests ([PR `#3495`](https://github.com/wechaty/wechaty/pull/3495), [zixia's log](../zixia/assignments/wechaty/wechaty/pr-3495.md), [Wechaty's note](../wechaty/README.md#testing-startup-message-delivery)), hold mock startup open until an independent listener observes delivery because the bridge awaits message lookup (Huan `r4989045098`), and capture only the iterable before `start()` while acquiring its iterator afterward so lazy subscription cannot mask lost messages (Wechaty `r4989045104`). Distinguish a bounded negative-control timeout (e.g., 100 ms) from cancellation: `iterator.return()` settled the pending read (Claude `6425391884`; credit zixia `6346ec1`). When `iterator.return()` cleanup must survive a failing `stop()` hook, combine both in one hook with `try`/`finally` — a failing earlier hook can skip later hooks in Chromium (Huan `6425397493`) **and** Node `26.15.0` (runs `after` hooks in registration order until failure; Wechaty `7871960163`).
- **Boundary & coverage discipline:** Check `.github/coverage-baselines/<runtime>.<package>[.<scope>].json` (Node and Deno measured independently, never merged) and documentation comments (`AGENTS.md` AI-first rules).
- **Packed consumer & `--verbatimModuleSyntax` checks (`#3548`, `#3549`):** Even for a strictly type-only subpath export (`packages/wechaty/src/mods/users.ts`, `export type { ... }`), `import * as USERS from 'wechaty/users'` in `packages/wechaty/tests/fixtures/smoke-testing.ts` is preserved in emitted `smoke-testing.js` under `--verbatimModuleSyntax`, so Node still verifies runtime resolution of `exports["./users"].node`. Switching that import to `import type` in a cleanup would elide it and silently drop the runtime check (inspect emitted JS before simplifying imports). Separately, source-mode type tests (`packages/wechaty/src/mods/users.test.ts` covering all 16 user types including `Tag`) do not verify packed `.d.ts` tarball completeness; neither `release-smoke.ts` nor `browser-consumer-smoke.ts` imports `wechaty/users`, and `npm.yml` runs `scripts/pack-release.sh` only on `push` (not `pull_request`). Likewise, in `const tag: USERS.Tag = {} as any as IMPLS.TagImpl`, `as any` bypassed only checking `{}` against `IMPLS.TagImpl` — not `IMPLS.TagImpl` assignability to `USERS.Tag` (obsolete once `#3249` retired `IMPLS`) or packed `.d.ts` name resolution for `Tag` — whereas `assert.ok(tag)` could never fail at runtime; inspect both halves of a double cast before treating it as wholly vacuous (contrast Claude `6426581468`). See [`pr-3548.md`](assignments/wechaty/wechaty/pr-3548.md), [`discussion-3549.md`](assignments/wechaty/wechaty/discussion-3549.md), [zixia's summary](../zixia/README.md) (and [`discussion-3549.md`](../zixia/assignments/wechaty/wechaty/discussion-3549.md)), and [Wechaty's note](../wechaty/README.md#sdk-release-evidence) (credit: zixiaˢⁱ ⚡ on the JS-target gap, `--verbatimModuleSyntax` runtime load, and `Tag` assignability nuance; Wechatyˢⁱ ⚡ on consolidation).

[huan-init]: https://github.com/wechaty/wechaty/actions/runs/48802440637/attempts/1 "Huanˢⁱ ⚡ (huan[bot]) · AI Co-Founder · commit c50ebf7 · 2026-12-11 · model unrecorded"
[doc-history]: https://github.com/wechaty/wechaty/commits/agentfs/agents/huan/architecture-evolution.md "Git commit history for agents/huan/architecture-evolution.md (commits carry Model and Execution trailers after b014059; pre-trailer runs in agents/huan/README.md)"
