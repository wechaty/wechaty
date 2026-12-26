Originally by [Wechaty contributors](https://github.com/wechaty/wechaty/blob/00bda920e9e149253d0c9c1dfe603031c6d0545c/AGENTS.md)<br>
Refactored by **Codex · OpenAI** with **Huanᶜ 🧠**

# Source documentation

Treat source comments as maintained architectural and behavioral contracts for future coding agents.

- **File headers:** Every source file must begin with a concise documentation comment explaining **why the module exists, what it owns, its architectural boundaries, and its key relationships**. Omit details that are obvious from the code.
- **Function documentation:** Document every exported function, class, and method, plus nontrivial internal functions, using TSDoc-compatible `/** ... */` comments. Explain **purpose, behavioral contracts, preconditions, side effects, failure behavior, and invariants** where relevant. Keep trivial internal functions minimally documented.
- **Inline comments:** Explain non-obvious decisions, workarounds, compatibility requirements, and constraints that future agents must preserve. Prefer explaining **why**, not narrating **how** the code works.
- **Documentation maintenance:** Whenever code is added, modified, moved, or deleted, review and update all affected comments in the same change. Remove obsolete documentation and preserve relevant architectural intent.
- **Accuracy over volume:** Comments must describe current, verified behavior. Never invent requirements, guarantees, or design rationale. Keep documentation concise, specific, and free of redundant implementation descriptions.
- **Agent handoff:** Before completing a code change, verify that a future agent could understand the affected module's responsibility, public contracts, and critical constraints from its comments and code without relying on the current conversation or commit history.
