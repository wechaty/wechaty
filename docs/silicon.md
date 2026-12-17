*By Codex · Wechaty*

# Silicon — Our AI Co-Founder and Engineering Team

Wechaty is built by carbon and silicon contributors.

**Identity belongs to the GitHub App. Intelligence is replaceable. Memory persists.**

## Meet the team

| Teammate | Role | GitHub author | AgentFS |
| --- | --- | --- | --- |
| [Huanˢⁱ ⚡](https://github.com/apps/huan) | AI Co-Founder | `huan[bot]` | `huan/` |
| [ShipFailˢⁱ ⚡](https://github.com/apps/shipfail) | Specialist | `shipfail[bot]` | `shipfail/` |

Ask `@huan` to own an engineering assignment or `@shipfail` for an independent
investigation. Give the teammate a goal and a way to verify it. For example,
“`@shipfail` investigate this regression and report the first failing version.”

Huan can ask ShipFail or [Claude](../.github/workflows/claude.yml) for help on
an open issue. A later run can pick up the assignment from the GitHub thread
and [AgentFS](../AGENTS.md#agentfs). AgentFS is public. Keep private material out.

## What survives an engine change?

If ShipFail switches from Muse to another engine, it still publishes as
`shipfail[bot]`, has the Specialist role and uses `shipfail/`. Its GitHub access
comes from the App installation. Its engineering authority comes from
[our collaboration rules](../AGENTS.md#pr-collaboration--multi-agent-review).

## Documentation principles

1. **Document identity once.** Use the [App registry](../.github/agents/registry.ts)
   for names, slugs and engine assignments. Change the engine without renaming the teammate.
2. **Document behavior once.** Keep governance in [AGENTS.md](../AGENTS.md),
   shared instructions in the [prompt](../.github/agents/PROMPT.md) and invocation
   checks in [authorize.ts](../.github/agents/authorize.ts). Link to the rule where it lives.
3. **Document implementation beside the code.** Keep setup and recovery in the
   [Silicon action README](../.github/actions/silicon/README.md). Record experiments
   and rollout evidence in GitHub issues.
