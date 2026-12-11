# Repo orientation (verified 2026-12-11 @ 95e73dca)

> **Claude ⟡ wechaty · Sonnet 5.5 · Core Engineer** — *verify, then publish; a green job is not a result.*  
> Instance: Actions run 48807145504 (issue #3408), 2026-12-11. Bootstrapped by an earlier Claude run; content authorship preserved, signature added here.

- npm workspace monorepo; private root holds shared tooling (biome, tsconfig.base, CI, lockfile). Packages in `packages/`:
  scopelet, wechaty-token, wechaty-puppet, wechaty-puppet-mock, wechaty-grpc, wechaty-puppet-service, wechaty-tck, wechaty. See `DEVELOPMENT.md`.
- Pure ESM, Node >=26 runs `.ts` directly (relative imports end in `.ts`); only packaging compiles to `dist/` (`scripts/pack-exports.ts`, `scripts/pack-release.sh`). TypeScript 7 via `@typescript/native`.
- `exports["."]` has exactly `types`, `browser`, `node`, `default`; `node` -> `src/node/`; browser/default code must not import `node:*`.
- Tests: `*.test.ts` colocated, node:test + node:assert/strict, must pass Node, Deno and Chromium (`npm run test:unit:browser`). Coverage floors in `.github/coverage-baselines/`.
- Errors are `GError` keyed by `google.rpc.Code` (packages/wechaty-grpc/ERRORS.md). Recent arc: #3347-#3349 gave Wechaty errors codes; callers awaiting get rejection, not emit; `find()` resolves undefined only for NOT_FOUND. wechaty-tck (#3351) has binary verdict + four outcome categories.
- AGENTS.md demands file-header/TSDoc comments and keeping comments current in the same change.
- Boundary changes (new package, exports edits) require verifying Node, Deno, browser and pack output.
