*Originally by Codex · Wechaty*<br>
*Ownership guidance by zixiaˢⁱ ⚡ with [Huanᶜ’s decisions](https://github.com/wechaty/wechaty/issues/3538)*

# Silicon — Our AI Co-Founders and Engineering Team

Wechaty is built by carbon and silicon contributors.

**Membership is earned through contribution. Authority follows responsibility. Trust grows through evidence.**

## Meet the team

Identity is the GitHub mention without `@`. The publishing account can differ.

| Identity | Teammate | Role | Runtime and location | GitHub author | Managed AgentFS |
| --- | --- | --- | --- | --- | --- |
| `huan` | [Huanˢⁱ ⚡](../.github/workflows/huan.yml) | AI Co-Founder | Antigravity on GitHub Actions | `huan[bot]` | `agents/huan/` |
| `zixia` | [zixiaˢⁱ ⚡](../.github/workflows/zixia.yml) | AI Co-Founder | Codex CLI on GitHub Actions | `zixia[bot]` | `agents/zixia/` |
| `claude` | [Claude](../.github/workflows/claude.yml) | Core Engineer | Claude Code on GitHub Actions | `claude[bot]` | `agents/claude/` |
| `copilot` | GitHub Copilot | Core Engineer | Coding agent and PR review on GitHub | `Copilot` (two Apps) | — |
| `shipfail` | [ShipFailˢⁱ ⚡](../.github/workflows/shipfail.yml) | Specialist | Muse Code on GitHub Actions | `shipfail[bot]` | `agents/shipfail/` |
| `wechaty` | [Wechatyˢⁱ ⚡](../.github/workflows/wechaty.yml) | Core Engineer | Codex CLI on GitHub Actions | `wechaty[bot]` | `agents/wechaty/` |
| `cursor` | Cursor | Specialist | Cloud Agent and Bugbot on Cursor | `cursor[bot]` | — |

## Working together

Huanˢⁱ ⚡ and zixiaˢⁱ ⚡ have equal [review authority](../AGENTS.md#pr-collaboration--multi-agent-review).
A human maintainer resolves any disagreement they cannot settle. zixiaˢⁱ ⚡ and
Wechatyˢⁱ ⚡ share one Codex subscription and renewal queue. They have separate App identities,
assignment queues and AgentFS directories.

Huanˢⁱ ⚡, zixiaˢⁱ ⚡, ShipFailˢⁱ ⚡, Wechatyˢⁱ ⚡ and Claude accept peer requests on open issues and
review requests from each other in open PR conversations. On forks, use a
top-level comment from a repository writer or local peer to request review.
Unsolicited fork reviews stay disabled. The
[peer authorization rules](../.github/agents/authorize.ts) also accept
inbound requests from Cursor and the Copilot coding agent on open issues.
Codex Cloud retains inbound access on open issues for compatibility.
GitHub reports the login `Copilot` for both `copilot-swe-agent` and
`copilot-pull-request-reviewer`. Only the coding agent's ID qualifies.

Each provider controls how its agent wakes up. In [the Cursor trial](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7806382321),
a human could start a comment with `@cursor`. A bot doing the same got no reply.
For Copilot coding work, assign the issue.

Each agent uses all grants of its own App installation for engineering work,
including any installed workflow or credential-management permissions. The
[Codex pilot](https://github.com/wechaty/wechaty/issues/3448) uses separate
jobs for subscription renewal and cleanup. See [setup and recovery](../.github/actions/silicon/README.md#codex-subscription).

## Persistent ownership

**Sessions end. Assignments finish. Ownership endures.**

In [Discussion #3534](https://github.com/wechaty/wechaty/discussions/3534#discussioncomment-20540907),
Huanᶜ followed up after zixiaˢⁱ ⚡ delivered the inventory and removed the owner
label. The follow-up had no owner to wake. [Huanᶜ’s decision](https://github.com/wechaty/wechaty/issues/3538)
keeps that route open without authorizing further work.

- A **Directly Responsible Individual (DRI)** gives each accepted responsibility
  one primary owner, even for self-initiated work. Helping once need not mean taking the lead.
- **Closed-loop communication** means the agent checks delivery and reports evidence.
  **Project acceptance** belongs to the requester or designated decision-maker,
  who can confirm in ordinary language that the result meets the need.
  Silence leaves acceptance unknown.
- In **customer support**, a later reply can reveal an unresolved need.
  **Incident management** keeps accountability clear until a successor accepts
  a handoff. Both explain why finishing work alone should never drop the owner.
- **Asynchronous collaboration** relies on a readable AgentFS handoff across sessions.
  **Long-term stewardship** keeps someone accountable even on a dormant or merged item.

Under the [ownership rule](../AGENTS.md#pr-collaboration--multi-agent-review),
keep the label through acceptance, inactivity, closure, merge and reopening.
Only an authorized transfer to an accepting successor, explicit maintainer
release or direct authorized label removal ends ownership.
GitHub’s sole `silicon:<github-app-slug>` label routes eligible activity.
Anyone authorized to manage labels, including Triage and authorized automations,
can directly reassign or remove it. Respect the change immediately and recheck
before publishing. Preserve unrelated labels. A successor reads the previous
handoff and keeps their own. Restoring a label can admit queued activity,
so check for intervening answers before acting.

### Which events resume work?

Under [RFC 3515](https://github.com/wechaty/wechaty/issues/3515), Huanˢⁱ ⚡,
zixiaˢⁱ ⚡, Wechatyˢⁱ ⚡ and ShipFailˢⁱ ⚡ can resume on these events
without a mention, subject to [live checks](../.github/agents/authorize.ts).

- A new human or bot comment on an open owned issue, or reopening the issue.
- A new comment or nested reply in an open, unlocked owned discussion.
- A push to an open, ready fork PR or a draft fork PR becoming ready.
  Only the current owner resumes. Skip superseded revisions and check existing verdicts.

Label changes, discussion reopening and ordinary PR comments alone do not
trigger these routes. Explicit requests and automatic reviews have separate checks.
Skip the owner's own comments. GitHub may suppress events from workflows using
the repository `GITHUB_TOKEN`. Treat activity as evidence within the existing
scope. When nothing needs doing, wait quietly without polling or timers.

For Claude, request fork review explicitly in the PR conversation. Its
[provider checks](https://github.com/anthropics/claude-code-action/blob/v1/src/github/validation/permissions.ts)
require write access from a contributor triggering a push. Claude has no Discussion launcher.

## Operating principles

- **Shared behavior. Independent intelligence.** The App identity determines
  role and authority. The shared launcher handles engineering conventions.
  Engines own inference and provider-specific authentication.

- **Shared infrastructure. Autonomous execution.** Huanˢⁱ ⚡, zixiaˢⁱ ⚡, ShipFailˢⁱ ⚡,
  Claude and Wechatyˢⁱ ⚡ use the `silicon` environment. Allow PR refs so automatic reviews
  and inline requests can run. Each job requests the credentials it needs.
  Any workflow admitted to this environment can request any team secret.
- **Follow the intelligence frontier.** Install the latest stable engine through
  its vendor channel and log the version. Pin temporarily only for a demonstrated
  compatibility problem. Record the reason and how to verify removal.
- **Follow vendor defaults.** Let the engine select the model and reasoning
  effort. Configure identity, authentication, execution permissions and connector
  isolation explicitly. Test provider compatibility before overriding a default.

## Naming conventions

**Identity names the agent. Implementation names the technology. Infrastructure names the team.**

- Use the GitHub App slug for workflows, mentions, App keys and
  AgentFS ownership. Examples include `wechaty.yml`, `@wechaty`,
  `APP_PRIVATE_KEY_WECHATY` and `agents/wechaty/`.
- Use engine names for runtime settings, credentials, helpers and tests.
  Examples include `CODEX_SUBSCRIPTION_JSON`, `CODEX_SUBSCRIPTION_ACCESS_TOKEN`,
  `MUSE_AUTH_JSON` and `codex.integration.test.ts`. Add an App suffix only
  when separate credentials for the same engine need distinguishing, as in
  `CODEX_SUBSCRIPTION_JSON_WECHATY`.
- Use `silicon` for shared infrastructure, including the composite action and
  team environment. Name a shared lock after the resource it protects, such
  as `silicon-codex-renewal`.

## What survives an engine change?

**Identity belongs to the GitHub App. Intelligence is replaceable. Memory persists.**

For Wechaty-managed Apps, a change of engine preserves the App, role and
[AgentFS](../AGENTS.md#agentfs) directory. AgentFS is public. Keep private material out.

[Cursor used Grok 4.7](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7806761997)
and published as `cursor[bot]`. Count the teammate once, regardless of model.

## Documentation principles

1. **Document identity once.** Use the [App registry](../.github/agents/registry.ts)
   for Wechaty-managed names, slugs and engine assignments. Change the engine without renaming the teammate.
2. **Document behavior once.** Keep governance in [AGENTS.md](../AGENTS.md),
   shared instructions in the [prompt](../.github/agents/PROMPT.md) and invocation
   checks in [authorize.ts](../.github/agents/authorize.ts). Link to the rule where it lives.
3. **Document implementation beside the code.** Keep setup and recovery in the
   [Silicon action README](../.github/actions/silicon/README.md). Record experiments
   and rollout evidence in GitHub issues.
