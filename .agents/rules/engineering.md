Originally by [Wechaty contributors](https://github.com/wechaty/wechaty/blob/00bda920e9e149253d0c9c1dfe603031c6d0545c/AGENTS.md)<br>
Refactored by **Codex · OpenAI** with **Huanᶜ 🧠**

# Engineering rules

Name the problem and real caller in engineering proposals. Keep methods open when stating requirements. See [source documentation](documentation.md) for every code change.

## Workspace and runtime

- This repo is an npm workspace monorepo: each package lives in `packages/<npm-name>/`, and the private root holds shared tooling and scripts that run every workspace (see [DEVELOPMENT.md](../../DEVELOPMENT.md)). Keep each package's coverage floors in `.github/coverage-baselines/<runtime>.<package>[.<scope>].json`.
- Eliminate all CommonJS: every workspace package, build script, test fixture, and CI workflow must be pure native ESM. Do not author `.cjs` files, CommonJS syntax (`require`, `module.exports`), or CJS wrapper fallbacks (`puppetModule.default.default`). Every package requires the Node.js and npm versions in `engines`. Node.js runs `.ts` sources directly; only packaging compiles to `dist/`. All relative imports must end with `.ts`, and inline scripts must use `node --input-type=module`.
- Use node:diagnostics_channel for lightweight, privacy-safe internal observability without third-party runtime dependencies. Preserve existing public events and logging; validate diagnostic and tracing channel behavior under both Node.js and Deno before relying on cross-runtime compatibility.
- WinterTC-first: libraries import only the package root. `exports["."]` has exactly `types`, `browser`, `node`, `default` (never other keys): `node` (Node.js, Deno, Bun) → `src/node/`; `browser` and `default` → web-platform code at `src/`, which MUST NOT import `node:*`, native addons, or `process`. Builds share one API and one test suite. Missing capability → throw, never silently degrade. `./browser` and `./node` are application overrides only.

## Interfaces and lifecycle

- **Ergonomic, hard-to-misuse APIs:** Optimize for a clean, fluent caller experience, and design out invalid states and misuse up front, so mistakes are caught as early as possible.
- **Own and serialize async lifecycles:** Serialize competing state or store transitions and cache invalidations, bind listeners and child resources to a disposal or abort scope, attach handlers to detached promises, and make teardown and error rollback symmetric with setup.
- **Errors are `GError`:** Every error the ecosystem creates or passes across a boundary is a `GError`, and its `google.rpc.Code` is its only identity ([ERRORS.md](../../packages/wechaty-grpc/ERRORS.md)). Branch on the code only. Extra machine-readable data goes in standard `google.rpc` details. Caller-owned failures reject, never emit.
- **Bound and recover async tasks:** Never run or await a background task, test, or subprocess without a finite timeout or watchdog; if it stalls, inspect its output, terminate it, fix the root cause, and retry without waiting for the user.

## Tests and packaging

- Use node:test for a shared Node.js/Deno test suite; collect native LCOV coverage in both runtimes and enforce independent, measured coverage regression baselines without third-party coverage services.
- Name all unit test files `*.test.ts` and colocate them with their source modules. Use `*.integration.test.ts` or `*.e2e.test.ts` only for broader tests requiring separate execution. Write portable tests using node:test and node:assert/strict, and ensure the shared unit test suite runs under both Node.js and Deno.
- Ensure unit tests and core modules remain browser-compatible: write portable node:test and node:assert/strict code with standard Web APIs, and verify execution in Chromium with `npm run test:unit:browser`.
- **Verify contracts, never vacuously or via mock internals:** Test public behavioral contracts rather than test-double implementation details, fail or explicitly skip when required results or capabilities are absent, scope event matchers to the action under test, and restore mutated state in `finally`.
- **Verify the full runtime and packaging matrix on boundary changes:** Whenever adding a package or modifying `exports` or entry points, verify Node, Deno, browser tests, and build/pack outputs—not just local source-mode unit tests.

## Infrastructure

- Reference GitHub Actions by version tags (for example, `@v6`), not commit hashes.
- **GitHub Actions privileges:** Distinguish workflow token, GitHub App token, agent tool permissions and repository rules. Consult [permission policy](../../docs/claude-agent-permission-policy.md) and [empirical study](../../docs/research/claude-agent-permission-experiment.md) before changing agent grants.

Follow [local GitHub instructions](../../.github/AGENTS.md) and [Silicon rules](silicon.md) when applicable.
