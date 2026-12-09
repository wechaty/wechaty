# DEVELOPMENT

Tips:

- [Mashup Font of FiraCode and Script12](https://github.com/kencrocken/FiraCodeiScript)
- [Monospaced font with programming ligatures](https://github.com/tonsky/FiraCode)
- [Combined programming mono font with italics and font ligatures made from Fira Code and Pacifico for Italics](https://github.com/kosimst/Firicico)

## Monorepo layout

This repository is an npm workspace monorepo ([#3053](https://github.com/wechaty/wechaty/issues/3053), plan in [#3054](https://github.com/wechaty/wechaty/issues/3054)):

- The root `package.json` is private. It holds shared tooling (`tsconfig.base.json`,
  `biome.json`, the lockfile, CI) and scripts that run every workspace:
  `npm run lint`, `npm run test:unit`, `npm run test:unit:deno`,
  `npm run coverage:node`, and `npm run coverage:deno`.
- Each package lives in `packages/<npm-name>/` with its own `package.json`,
  `tsconfig.json` (extending `../../tsconfig.base.json`), sources, tests, and
  package scripts. Today there are seven: `packages/scopelet`, `packages/wechaty-token`,
  `packages/wechaty-puppet`, `packages/wechaty-puppet-mock`,
  `packages/wechaty-grpc`, `packages/wechaty-puppet-service` and
  `packages/wechaty`.
- A package joins the root `workspaces` list only after it follows these rules.
- npm runs a dependency's install script only when the root `package.json`
  lists it in `allowScripts`. Today that is `@bufbuild/buf`, whose install
  script downloads the `buf` CLI that `wechaty-grpc` generates its stubs with.
  `wechaty-grpc`'s own `prepare` script generates them during `npm ci`, so
  packages that import it from source (`wechaty-puppet-service`) find them.
- All workspace packages follow pure WinterTC "source-first" exports:
  `exports["."]` maps `types`, `browser`, `node`, and `default` directly to
  TypeScript sources in `src/`. Node.js 26+ and Deno execute these sources
  natively with zero custom conditions or CLI flags (the custom `--conditions=wechaty-source`
  flag was historically used during early modularization and has now been completely retired
  monorepo-wide). Packaging (`npm pack` / `scripts/pack-release.sh`) compiles to
  `dist/` and rewrites export maps in tarballs for external consumers via
  `scripts/pack-exports.ts`.
- Dependencies install once at the root (`npm ci`). Run a package script from
  its folder, or from the root with `--workspace`, for example
  `npm run test:unit:file --workspace wechaty -- src/plugin.test.ts`.

Paths below are relative to `packages/wechaty` unless they start with `.github/`.

## TypeScript and modules

Wechaty is ESM-only. Modern Node.js (>=26) natively supports loading Wechaty
via `import` as well as CommonJS `require('wechaty')` (via Node.js native `require(esm)`
and WinterTC `"node"` export condition). Dedicated legacy CommonJS build outputs are
no longer generated.

The project requires Node.js 26 and npm 10 or newer. `npm run build` and
`npm run lint:ts` use TypeScript 7 via the `@typescript/native` npm alias.
Type-only dependencies must use `import type` or inline `type` modifiers;
`verbatimModuleSyntax` is enabled for both the build and semantic check.
No decorator syntax or emitted decorator metadata is used, so the legacy
decorator compiler options are omitted.
`npm run lint:biome` runs TypeScript lint rules without depending on the
TypeScript compiler API.

Node.js runs the TypeScript sources directly with its built-in type stripping:
tests, scripts, examples, and the `cli`, `doctor`, `io-client`, and
`puppet-install` npm scripts need no build step. Compilation to `dist/` happens
only when packaging, in `scripts/npm-pack-testing.sh` and the Dockerfiles, which
run on pushes to `main` and version branches (`v[0-9]*`) through the npm and Docker workflows. The Tests workflow runs on every pull request and release-branch push, combining lint, ShellCheck, Node.js and Deno native coverage, and Chromium validation on one Ubuntu runner.

Type stripping imposes two rules, both enforced by `npm run lint:ts`:

- Relative imports use `.ts` extensions. `rewriteRelativeImportExtensions`
  rewrites them to `.js` in the compiled JavaScript. Generated `.d.ts` files
  keep `.ts` specifiers, which TypeScript 5.0 and later resolve, so
  downstream TypeScript users need TypeScript 5.0 or later.
- Only erasable syntax is allowed (`erasableSyntaxOnly`): no enums,
  namespaces with values, or constructor parameter properties. Declare a class
  field and assign it in the constructor instead of `constructor (public id)`.

TypeScript's semantic check remains required: type stripping does not check
types, so it does not replace `npm run lint:ts`. Other runtimes may use
different type checkers, so their execution success is not a substitute for
the canonical TypeScript check.

The Docker entrypoint still runs user bot files with `tsx`, because user code
may use syntax that Node.js cannot strip.

Commit `package-lock.json` alongside dependency changes. Use `npm ci` for a
clean installation from the lockfile.

## Tests

Unit tests use `node:test` and `node:assert/strict`. `npm test` lints and runs the
complete unit suite with Node.js directly from the `*.test.ts` sources, without a
build. Run one Node test file with
`npm run test:unit:file -- src/plugin.test.ts`.
For Deno, use
`NODE_BINARY="$(command -v node)" npm run test:unit:deno:file -- src/plugin.test.ts`.
Every package measures coverage with the shared runner in the root
`scripts/coverage.ts`, which its `coverage:node` and `coverage:deno` scripts
call from the package folder. The package's `coverage.json` sets its test
folders, generated sources to leave out, scoped floors, and extra Deno
permissions; the runner's self-check fixtures live in the root
`tests/fixtures/`.

`npm run coverage` (or `npm run coverage:node`) collects Node.js native
coverage for the complete `src/**/*.ts` production scope and writes LCOV and
totals under `coverage/node/`. It requires Node.js 26.13.0. No HTML report is
generated. Native Node coverage
includes unloaded source files without importing them. Specs, declaration
files, and generated `src/package-json.ts` are excluded.
Branch totals are available in the Node LCOV and machine-readable report.

The same suite runs under Deno 2.9.8 with
`NODE_BINARY="$(command -v node)" npm run test:unit:deno`. Deno is not a
supported runtime yet; all Deno tests and coverage checks are blocking in the
Tests workflow. The command grants access to
the repository and `/tmp`, only the Git and Node subprocesses used by the
fixtures, and the hostname system query required by `cuid`. The command starts
Deno with a sanitized environment containing only `PATH`, `HOME`, `CI`, and
`NODE_BINARY`; the broad env permission is needed by a dependency that
enumerates `process.env`. It may also read the monorepo root's `node_modules`,
where npm workspaces install the dependencies. The payload cache stores data in
LMDB, so the command may load the native module under `node_modules/@lmdb` and
read `/usr/bin/ldd`, which tells its loader whether the system uses glibc or
musl. Without that read the loader falls back to a process report, which needs
many more system permissions.
Deno uses `--no-check` because its checker cannot resolve a declaration import
inside the `json-rpc-peer` dependency; `npm run lint:ts` remains the mandatory
canonical check.

Run `npm run coverage:deno` with Node.js 26.13.0 and Deno 2.9.8 to
collect Deno-native profiles and write LCOV and totals under
`coverage/deno/`. Deno's native report covers loaded modules only. To represent
the other production files without importing them, the LCOV report adds
zero-hit records for only those missing files from a separate Node native
include-all run. The Node LCOV reporter can report `LH` hits for type-only
lines whose `DA` counters are all zero, so the supplement validates those
counters and normalizes its added records to zero hits. Deno's loaded-file
counts remain Deno-native. The runtimes are never averaged or merged.
Machine-readable totals use the detailed `DA`, `FNDA`, and `BRDA` records
instead of inconsistent aggregate LCOV tags.
`coverage/node/` and `coverage/deno/` are written locally, and in CI each runtime
is checked directly against its reviewed baseline in the repository root's
`.github/coverage-baselines/`, one file per runtime and package:
`<runtime>.<package>.json`.

The committed line/function/branch floors in
`.github/coverage-baselines/node.wechaty.json` and
`.github/coverage-baselines/deno.wechaty.json` were measured independently from
the full shared suite at the versions above. Baseline changes require review; the
workflow never lowers them automatically.

Some parts of the tree also have floors of their own, checked from the same
LCOV report after the package-wide ones. Each is a scope in the package's
`coverage.json`, and its floors live in
`.github/coverage-baselines/<runtime>.<package>.<scope>.json`. Today there is one:
`kernel` in `packages/scopelet`, its `src/` without its contract
suite and examples. Its floors are its measured coverage minus two points, so a
real regression fails while ordinary churn does not (wechaty/wechaty#2974).

`npm run lint:ts` remains the canonical TypeScript check; the test runner does
not replace it. Lifecycle tests register `t.after()` cleanup before starting
bots. Windows-specific puppet-installer exclusions remain limited to the
existing symlink/shebang fixtures.

## Versioning

All seven packages release together at one version (lockstep,
[#3054](https://github.com/wechaty/wechaty/issues/3054)), and each depends on
the others at `^<version>`. `node scripts/lockstep.ts check` (also a unit test
in `scripts/`) fails when a version or range drifts, or when the root
`workspaces` list stops being a valid build order.

The same check keeps the gerror family (`gerror`, `gerror-protobuf`,
`gerror-connect`) on one range in every package and on one hoisted copy in
`package-lock.json` ([#3316](https://github.com/wechaty/wechaty/issues/3316)):
a second copy has its own `GError` class and turns its errors into
`Code.Unknown`. To upgrade gerror, change the range in every package at once.

Errors are GErrors with a code. `node scripts/plain-errors.ts check` (also a
unit test in `scripts/`) keeps a per-package count of plain `new Error(` in
`src/` at or below `.github/plain-error-baselines.json`
([#3320](https://github.com/wechaty/wechaty/issues/3320)). When you convert
some, run `node scripts/plain-errors.ts update` to lower the baseline.

There is no Git hook. To release, bump every package in a pull request:

```sh
node scripts/lockstep.ts set 2.0.0-alpha.20
```

It rewrites each `package.json`, the internal ranges in source code
(`scripts/lockstep.ts` lists those files) and the lockfile. After the pull
request merges to `main`, the npm workflow publishes the version and tags the
commit `v<version>`.

## npm publishing

The npm workflow validates Ubuntu, macOS and Windows using Node.js 26. Its Ubuntu matrix job runs `scripts/pack-release.sh`: it builds every
package's tarball in dependency order, installs all of them into a fresh
project and runs `scripts/fixtures/release-smoke.ts` (every package reports
the release version, and a bot over `wechaty-puppet-mock` answers `ding`
with `dong`). The Publish job, on pushes to `main` or version branches, runs
`scripts/publish-release.sh` on exactly those tarballs: dependencies first,
skipping versions npm already has, so re-running a failed job finishes a
partial release. Then it creates the `v<version>` tag. Prereleases go to the
`next` dist-tag.

Publishing uses npm Trusted Publishing with GitHub OIDC instead of an npm
token: every package must list this repository and `npm.yml` as a trusted
publisher. A new package must already exist on npm before its trusted
publisher can be set up, so publish it once by hand first. Publishing requires
npm 11.5.1 or newer. To try the release
locally, run `scripts/pack-release.sh <dir>`, then
`DRY_RUN=1 scripts/publish-release.sh <dir> next`.

## Docker image publishing

The Docker workflow validates pushes to `main` or a branch beginning with `v` followed by a digit, and manual dispatches. Only pushes publish; manual runs build and test images without publishing. ShellCheck runs in Tests. It uploads untagged
candidate images and tests them by digest, then promotes those digests to the
rolling version tag and the `latest` (stable) or `next` (development) tag. The
same process publishes both `wechaty/wechaty` and `wechaty/onbuild`.

Both the workflow and `scripts/docker.sh deploy` use the same rolling-tag
conversion: keep `major.minor`, append the first prerelease identifier when
present, and drop the patch version and prerelease counter. For example,
`2.0.1` becomes `2.0`, `2.0.1-alpha.10` becomes `2.0-alpha`,
`2.0.1-beta.3` becomes `2.0-beta`, and `2.0.1-rc.2` becomes `2.0-rc`.
Prereleases never update the stable `2.0` tag. Build metadata is ignored.

The channel follows Wechaty's even/odd minor-version convention: releases
without a prerelease suffix and with an even minor version use `latest`.
Odd minor versions and all prereleases use `next`. For example, `2.1.9`
publishes `2.1` and `next`, while `2.2.9` publishes `2.2` and `latest`.

Prefer Docker Hub OIDC when the `wechaty` Docker organization is eligible.
Create a connection that permits this repository and the publishing branches,
then set the GitHub Actions repository variable
`DOCKERHUB_OIDC_CONNECTIONID` to its connection ID. OIDC requires an eligible
Docker organization plan/program; it does not work with a personal namespace.
When OIDC is not configured, the workflow signs in as `zixia` using the
existing `DOCKER_PERSONAL_ACCESS_TOKEN` Actions secret. That account must
have push access to both image repositories. Use an expiring personal token
with read/write permission and no delete permission. Leave
`DOCKERHUB_OIDC_CONNECTIONID` unset to use this fallback; a configured OIDC
connection that fails authentication does not fall back to the personal token.

Candidates are pushed by digest without creating `ci-*` tags. Only tested
images receive rolling version and channel tags. Existing `ci-*` tags require
a one-time tag cleanup in Docker Hub; the workflow does not need delete permission.

## FiraCode

`Font Book` -> New Collection -> Downloaded -> Save Fira Code TTFs in it.

`.vscode/settings.json`

```json
  , "editor.fontFamily": "'Fira Code iScript', 'Fira Code', 'Courier New', Consolas, monospace"
  , "editor.fontLigatures": true
```

## Generate Changelog

```shell
npm run changelog
```

1. `403 - You have triggered an abuse detection mechanism. Please wait a few minutes before you try again. // See: https://developer.github.com/v3/#abuse-rate-limits'`

See: <https://github.com/github-changelog-generator/github-changelog-generator/issues/722#issuecomment-526980247>
