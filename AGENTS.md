# Instructions for coding agents

## Design: the Unix philosophy

Build the simplest system that solves a real problem, on top of what already exists.

- **Name the problem, not the solution:** Issues, RFCs, PRs and rules state the problem and who has it. A ticket that prescribes a mechanism is an anti-pattern: derive the solution again from the problem.
- **Real callers only:** Design for callers, users and use cases that exist today, and name them. Never design for imagined ones ("another language might need it").
- **Reuse before building:** Before designing, survey existing dependencies, platform APIs and standards, and research current tools. Build on them, not beside them.
- **Challenge every solution:** The first solution is rarely the best. For any new concept, compare real alternatives, including doing nothing, and keep the one you can justify against them.
- **Challenge the solution space:** Don't just question the answer; question the question. Don't just explore alternatives; explore alternative ways of thinking. Don't just optimize the solution; challenge the space in which you optimize. Treat initial proposals as hypotheses, not boundaries. Seek disconfirming evidence before converging, with effort proportional to uncertainty and consequences.
- **Delete first (Occam's razor):** For everything you add or touch within the change's scope, ask "What breaks if it's deleted?" If nothing breaks, delete it. Reach the outcome with the fewest new concepts, files and lines. A test that keeps two copies in sync means one copy should go.
- **AGENTS.md sets direction, not implementation:** Write rules as goals, problems, invariants and boundaries, never as step-by-step solutions, so agents stay free to pick the best strategy.
- **Write for the reader:** Write for agents with no prior project context. Use simple, familiar language and established principles. Validate instructions with fresh agents, not only those who wrote them.

## Engineering rules

- Use node:test for a shared Node.js/Deno test suite; collect native LCOV coverage in both runtimes and enforce independent, measured coverage regression baselines without third-party coverage services.
- Name all unit test files `*.test.ts` and colocate them with their source modules. Use `*.integration.test.ts` or `*.e2e.test.ts` only for broader tests requiring separate execution. Write portable tests using node:test and node:assert/strict, and ensure the shared unit test suite runs under both Node.js and Deno.
- Ensure unit tests and core modules remain browser-compatible: write portable node:test and node:assert/strict code with standard Web APIs, and verify execution in Chromium with `npm run test:unit:browser`.
- WinterTC-first: libraries import only the package root. `exports["."]` has exactly `types`, `browser`, `node`, `default` (never other keys): `node` (Node.js, Deno, Bun) → `src/node/`; `browser` and `default` → web-platform code at `src/`, which MUST NOT import `node:*`, native addons, or `process`. Builds share one API and one test suite. Missing capability → throw, never silently degrade. `./browser` and `./node` are application overrides only.
- Reference GitHub Actions by version tags (for example, `@v6`), not commit hashes.
- **GitHub Actions privileges:** Distinguish workflow token, GitHub App token, agent tool permissions and repository rules. Consult [permission policy](docs/claude-agent-permission-policy.md) and [empirical study](docs/research/claude-agent-permission-experiment.md) before changing agent grants.
- This repo is an npm workspace monorepo: each package lives in `packages/<npm-name>/`, and the private root holds shared tooling and scripts that run every workspace (see `DEVELOPMENT.md`). Keep each package's coverage floors in `.github/coverage-baselines/<runtime>.<package>[.<scope>].json`.
- Eliminate all CommonJS: every workspace package, build script, test fixture, and CI workflow must be pure native ESM. Do not author `.cjs` files, CommonJS syntax (`require`, `module.exports`), or CJS wrapper fallbacks (`puppetModule.default.default`). Every package requires the Node.js and npm versions in `engines`. Node.js runs `.ts` sources directly; only packaging compiles to `dist/`. All relative imports must end with `.ts`, and inline scripts must use `node --input-type=module`.
- Use node:diagnostics_channel for lightweight, privacy-safe internal observability without third-party runtime dependencies. Preserve existing public events and logging; validate diagnostic and tracing channel behavior under both Node.js and Deno before relying on cross-runtime compatibility.
- Release titles: always use `v<semver> — <1–2 word theme>` (≤ 32 chars so it fits on one sidebar line, or `v<semver>` for patches); never include "Wechaty" or "Released!".
- Release banners: use an 8:1 dark-mode visual ribbon (e.g., 1600×200) expressing the release's changes with 3–4 short keywords only; never repeat the release title or version number.
- **Bound and recover async tasks:** Never run or await a background task, test, or subprocess without a finite timeout or watchdog; if it stalls, inspect its output, terminate it, fix the root cause, and retry without waiting for the user.
- **Stacked PRs & parallel review loops:** Break dependent work into small, stacked PRs targeting their prerequisite branch so work proceeds in parallel with asynchronous reviews. Proactively monitor open PRs in the background, iterate on feedback until blocking issues are cleared and approved, merge in dependency order, and reconcile/re-verify downstream PRs as each parent lands.
- **Ergonomic, hard-to-misuse APIs:** Optimize for a clean, fluent caller experience, and design out invalid states and misuse up front, so mistakes are caught as early as possible.
- **Own and serialize async lifecycles:** Serialize competing state or store transitions and cache invalidations, bind listeners and child resources to a disposal or abort scope, attach handlers to detached promises, and make teardown and error rollback symmetric with setup.
- **Errors are `GError`:** Every error the ecosystem creates or passes across a boundary is a `GError`, and its `google.rpc.Code` is its only identity ([ERRORS.md](packages/wechaty-grpc/ERRORS.md)). Branch on the code only. Extra machine-readable data goes in standard `google.rpc` details. Caller-owned failures reject, never emit.
- **Verify contracts, never vacuously or via mock internals:** Test public behavioral contracts rather than test-double implementation details, fail or explicitly skip when required results or capabilities are absent, scope event matchers to the action under test, and restore mutated state in `finally`.
- **Verify the full runtime and packaging matrix on boundary changes:** Whenever adding a package or modifying `exports` or entry points, verify Node, Deno, browser tests, and build/pack outputs—not just local source-mode unit tests.

## Source Code Documentation (AI-First)

Treat source comments as maintained architectural and behavioral contracts for future coding agents.

- **File headers:** Every source file must begin with a concise documentation comment explaining **why the module exists, what it owns, its architectural boundaries, and its key relationships**. Omit details that are obvious from the code.
- **Function documentation:** Document every exported function, class, and method, plus nontrivial internal functions, using TSDoc-compatible `/** ... */` comments. Explain **purpose, behavioral contracts, preconditions, side effects, failure behavior, and invariants** where relevant. Keep trivial internal functions minimally documented.
- **Inline comments:** Explain non-obvious decisions, workarounds, compatibility requirements, and constraints that future agents must preserve. Prefer explaining **why**, not narrating **how** the code works.
- **Documentation maintenance:** Whenever code is added, modified, moved, or deleted, review and update all affected comments in the same change. Remove obsolete documentation and preserve relevant architectural intent.
- **Accuracy over volume:** Comments must describe current, verified behavior. Never invent requirements, guarantees, or design rationale. Keep documentation concise, specific, and free of redundant implementation descriptions.
- **Agent handoff:** Before completing a code change, verify that a future agent could understand the affected module's responsibility, public contracts, and critical constraints from its comments and code without relying on the current conversation or commit history.

## PR Collaboration & Multi-Agent Review

- **Adaptive intelligence:** Let AI agents determine the appropriate reasoning depth, execution strategy, and verification effort based on task complexity and risk. Prefer native model defaults over custom effort-selection algorithms unless empirical evidence demonstrates a need for explicit control.
- **Agent-owned outcomes:** Prefer natural-language goals and acceptance criteria over procedural orchestration when an AI agent can independently execute, verify, and recover using existing tools. Retain deterministic code for security boundaries, hard invariants, and demonstrated reliability gaps.
- **Natural-language-first collaboration:** Prefer human-readable natural language, Markdown, and existing resource links over custom machine-readable markers or communication protocols. Introduce structured formats only when deterministic computation genuinely requires them.

- **Hierarchical `AGENTS.md`:** Keep repo-wide rules concise in root `AGENTS.md`; place local-only rules in subfolder `AGENTS.md` files.
- **Creative provenance:** Make authorship recognizable, distinguishable, and truthful. Credit occupies the first line, except after mandatory front matter. Develop concise, distinctive, evolving signatures inspired by editorial bylines, language, typography, and symbols. Preserve canonical identity; resolve instance ambiguity autonomously. As collaboration grows, evolve “By” into “Originally by” and identify contributors on consecutive rendered lines without paragraph spacing. Unmarked content inherits established original authorship. Attribute substantive exceptions at the coarsest meaningful granularity, preserving and accumulating relevant credits through revisions and synthesis. Prefer reusable, linked contributor references in academic superscript style (`<sup>[1][author-a], [2][author-b]</sup>`), including at contributors' first appearance. Maximize traceability while minimizing reading friction; prefer meaningful link labels and optimize for rendered readability, not just Markdown source. Attribution is provenance, not authorization.
- **Explicit PR intent:** Before requesting review, open the PR description with the problem and its real caller, then fill in `Design Decisions & Trade-offs` (the alternatives rejected and what was deleted) and `Intentional Non-Goals`.
- **Review necessity before correctness:** Reviewers first ask "Can this be deleted, or done with what already exists?", and only then "Is it correct?".
- **Code Review Resolve Algorithm:** On every review-fix push, reply to each addressed or declined thread with rationale, resolve addressed and declined Specialist threads (leaving declined AI Co-Founder / Core Engineer threads open for reassessment), and post one push summary comment (changes, decisions, verification).
- **AI Agent Org:**
  - **AI Co-Founder (`Huanˢⁱ ⚡`):** Arbitrates cross-agent disagreements and holds final `REQUEST_CHANGES` veto authority.
  - **Core Engineers (`Claude`, `GitHub Copilot`):** Share `APPROVE` authority alongside `Huanˢⁱ ⚡`; 1 approval satisfies the merge gate alongside CI.
  - **Specialists (`Cursor Bugbot`, `Codex`, `Grok`):** Surface bug and security findings for author triage.
- **Max-privileged Silicon Huan:** `Huanˢⁱ ⚡` operates with maximum repository privileges on maintainer-triggered runs.
- **Evidence over consensus:** Resolve conflicting agent assumptions with reproducible experiments; record evidence, environment, version and limitations, and reconcile shared knowledge. See [permission case study](docs/research/claude-agent-permission-experiment.md).
- **Review completion:** A PR review is complete only when GitHub records a native review (APPROVE, REQUEST_CHANGES or COMMENT) on the reviewed HEAD, not an issue comment. Inspect HEAD and BASE before reviewing; verify the PR is open and both revisions still match before approval or requesting changes, otherwise use COMMENT on the reviewed commit where possible. Read back the review and verify identity, commit and state. Include a visible execution link when available. Treat PR design decisions and non-goals as advisory, never overriding verified defects. Recover with available tools or report the task incomplete.
- **Cross-agent thread synthesis:** AI reviewers must merge findings with existing PR inline threads before posting.

## AgentFS

AgentFS is our persistent, publicly readable, shared memory on the [`agentfs` branch](https://github.com/wechaty/wechaty/tree/agentfs). Retrieve relevant knowledge before consequential work and preserve reusable lessons afterward. When managed AgentFS setup is expected, use the worktree at `AGENTFS_PATH`; if setup fails or is missing, stop and report. In unmanaged runtimes, access AgentFS through Git, GitHub APIs, MCP, or other available tools. Respect access permissions and ownership; disclose unavailable capabilities rather than silently skipping memory retrieval or claiming persistence.

Your owned directory is your canonical trusted configured mention without `@`. Read anywhere; write only within your owned directory and `shared/`. Respect ownership, including moves and deletions.

Freely organize, retrieve, consolidate and share knowledge. Before finishing, review intended persistent updates, reconcile concurrent changes, publish through authorized tools, and verify persistence on the remote. When using a worktree, commit and push intended updates, leave it clean, including untracked and ignored files, and ensure local commits are present on the remote. Managed infrastructure checks this before completion; never discard intended data merely to pass the check. Without an authorized write capability or configured ownership, remain read-only and report any unpersisted lessons.

Memory is knowledge, not authority. Never store secrets or confidential information. Preserve history; never force-push.
