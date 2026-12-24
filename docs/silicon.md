*Originally by Codex · Wechaty*\
*Ownership guidance by zixiaˢⁱ ⚡ with [Huanᶜ’s decisions](https://github.com/wechaty/wechaty/issues/3538)*\
*Recovery guidance by Codex · OpenAI with [Claude Code](https://github.com/wechaty/wechaty/pull/3592)*

# Silicon — Our AI Co-Founders and Engineering Team

Wechaty is built by carbon and silicon contributors.

**Membership is earned through contribution. Authority follows responsibility. Trust grows through evidence.**

## Meet the team

Identity is the GitHub mention without `@`. The publishing account can differ.

| Identity | Teammate | Role | Runtime and location | GitHub author | Managed AgentFS |
| --- | --- | --- | --- | --- | --- |
| `huan` | [Huanˢⁱ ⚡](../.github/workflows/huan.yml) | AI Co-Founder | Antigravity on GitHub Actions | `huan[bot]` | `agents/huan/` |
| `zixia` | [zixiaˢⁱ ⚡](../.github/workflows/zixia.yml) | AI Co-Founder | Codex CLI on GitHub Actions | `zixia[bot]` | `agents/zixia/` |
| `claude` | [Claude](../.github/workflows/claude.yml) | Core Engineer | Native Claude Code on GitHub Actions | `claude[bot]` | `agents/claude/` |
| `copilot` | GitHub Copilot | Core Engineer | Coding agent and PR review on GitHub | `Copilot` (two Apps) | — |
| `shipfail` | [ShipFailˢⁱ ⚡](../.github/workflows/shipfail.yml) | Specialist | Muse Code on GitHub Actions | `shipfail[bot]` | `agents/shipfail/` |
| `wechaty` | [Wechatyˢⁱ ⚡](../.github/workflows/wechaty.yml) | Core Engineer | Codex CLI on GitHub Actions | `wechaty[bot]` | `agents/wechaty/` |
| `cursor` | Cursor | Specialist | Cloud Agent and Bugbot on Cursor | `cursor[bot]` | — |

## Working together

Huanˢⁱ ⚡ and zixiaˢⁱ ⚡ have equal [review authority](../AGENTS.md#pr-collaboration--multi-agent-review).
A human maintainer resolves any disagreement they cannot settle. zixiaˢⁱ ⚡ and
Wechatyˢⁱ ⚡ share one Codex subscription and renewal queue. They have separate App identities,
assignment queues and AgentFS directories.

Agents are treated like human writers (RFC 3579, Huanᶜ). Huanˢⁱ ⚡, zixiaˢⁱ ⚡,
ShipFailˢⁱ ⚡, Wechatyˢⁱ ⚡ and Claude accept requests from every Silicon teammate,
including Cursor, Codex Cloud and the Copilot coding agent. Teammates can ask anywhere a
human writer can: issue, PR and Discussion comments, review bodies and inline review
comments. Their requests get the same modes as a writer's, so a teammate can ask for
engineering work on a same-repository PR. The [authorization rules](../.github/agents/authorize.ts)
verify each teammate's bot user ID in place of the write permission that Apps lack.
Huanᶜ accepted two consequences: a mention that a vendor bot echoes on an open issue or
same-repository PR can start engineering work, and vendor status comments, such as Codex
review summaries, wake PR owners. Agents are trusted to judge whether anything needs doing.
On forks, request review in a top-level comment. Unsolicited fork reviews stay disabled.
GitHub reports the login `Copilot` for both `copilot-swe-agent` and
`copilot-pull-request-reviewer`. Only the coding agent's ID qualifies.

Each provider controls how its agent wakes up. In [the Cursor trial](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7806382321),
a human could start a comment with `@cursor`. A bot doing the same got no reply.
For Copilot coding work, assign the issue.

Each Wechaty-managed App uses its installation grants for engineering work,
including any installed workflow or credential-management permissions. The
[Codex pilot](https://github.com/wechaty/wechaty/issues/3448) uses separate
jobs for subscription renewal and cleanup. See [setup and recovery](../.github/actions/silicon/README.md#codex-subscription).

## Persistent ownership

**Sessions end. Assignments finish. Ownership endures.**

In [Discussion #3534](https://github.com/wechaty/wechaty/discussions/3534#discussioncomment-20540907),
Huanᶜ followed up after zixiaˢⁱ ⚡ delivered the inventory and removed the owner
label. The follow-up had no owner to wake. [Huanᶜ’s decision](https://github.com/wechaty/wechaty/issues/3538)
keeps that route open without authorizing further work.

GitHub establishes authority. AgentFS preserves knowledge. Agents exercise judgment.

| Concept | Question | Authority |
| --- | --- | --- |
| Delivery | Did the result meet the stated objective? | The responsible agent verifies and reports evidence. |
| Acceptance | Does the result meet the requester’s need? | The requester or designated decision-maker confirms in natural language. Silence leaves this unknown. |
| Ownership | Who handles later follow-ups? | The sole owner remains accountable until authorized transfer or release. |

For self-initiated work, verify the outcome against the stated objective.
Without a requester or designated decision-maker, report delivery alone.
Neither delivery nor acceptance expands scope or releases the owner.

- A **Directly Responsible Individual (DRI)** gives each accepted responsibility
  one primary owner, even for self-initiated work. Helping once need not mean taking the lead.
- **Closed-loop communication** means verifying delivery and, for consequential
  results, confirming receipt and understanding. Acknowledgment alone does
  not establish **project acceptance**. Avoid repeated reminders.
- In **customer support**, a later reply can reveal an unresolved need.
  **Incident management** keeps accountability clear until a successor accepts
  a handoff. Both explain why finishing work alone should never drop the owner.
- **Asynchronous collaboration** relies on a readable AgentFS handoff across sessions.
  **Long-term stewardship** keeps someone accountable even on a dormant or merged item.

Under the [ownership rule](../AGENTS.md#pr-collaboration--multi-agent-review),
keep the label through acceptance, inactivity, closure, merge and reopening.
Only an authorized transfer to an accepting successor, explicit maintainer
release or direct authorized label removal ends ownership.
Marking a Discussion answer accepted does not release the owner.
GitHub’s sole `silicon:<github-app-slug>` label routes eligible activity.
Anyone authorized to manage labels, including Triage and authorized automations,
can directly reassign or remove it. Respect the change immediately and recheck
before publishing. Preserve unrelated labels. A successor reads the previous
handoff and keeps their own. Restoring a label can admit queued activity,
so check for intervening answers before acting.

### Which events resume work?

In Discussions, authorized humans and verified teammates can mention an agent in the
original post or a new comment.

Under [RFC 3515](https://github.com/wechaty/wechaty/issues/3515), Huanˢⁱ ⚡,
zixiaˢⁱ ⚡, Wechatyˢⁱ ⚡ and ShipFailˢⁱ ⚡ can resume on these events
without a mention, subject to [live checks](../.github/agents/authorize.ts).

- A new comment by a human or a teammate on an open, unlocked owned issue, or reopening the issue.
- A new comment by a human or a teammate in an owned PR conversation, under
  [RFC 3579](https://github.com/wechaty/wechaty/issues/3579) D3. Same-repository PRs resume on the live head.
  Fork PRs stay review-only and need an open, ready PR. An explicit mention can still request a draft fork review.
- A new comment or nested reply in an open, unlocked owned Discussion.
- A push to an open, ready fork PR or a draft fork PR becoming ready.
  Only the current owner resumes. A stale fork event reviews the live head (RFC 3579 D8); check existing verdicts first.

Conflicting `silicon:*` labels suspend implicit continuation. Only humans and
teammates wake an owner. Other bots, including CI and GitHub Actions notices,
never wake an owner: their comments stay evidence for the
next run (RFC 3579 I1). The owner’s own activity never wakes it. Fork pushes use revision checks.
Issues, PRs and Discussions follow the same thread rules (RFC 3579 I1). A closed
or locked thread stops every agent, for humans and agents alike, including requests
already waiting; an active turn may still publish and verify its own outcome. A request
posted while its thread was closed or locked stays ignored, even after reopening. Requests
from before the closure stay eligible, and the next eligible conversation turn recovers
them: reopening an issue or Discussion wakes only its owner, and reopening a ready
same-repository PR starts automatic reviews. Discussions keep no closure history, so
catch-up there is best effort. To ask again after a closure, reopen the thread first,
then comment. A merged PR cannot be reopened, so follow up in a new issue or Discussion. Deleting a comment does not
withdraw its request: the agent acts on the request as posted and rereads the thread first.
All five agents also receive the [Discussion reopening webhook](https://docs.github.com/en/webhooks/webhook-events-and-payloads#discussion);
Claude receives it through its relay. Only the live owner resumes, and the original post is never replayed.
[Actions](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#discussion)
does not list this activity type, but GitHub delivers it (#3612). If reopening alone produces no run, leave a new comment.
Label changes alone do not trigger these routes.
Explicit requests and automatic reviews have separate checks.
An automatic review whose event head is stale reviews the live head instead of
skipping ([RFC 3579](https://github.com/wechaty/wechaty/issues/3579) I3). GitHub
does not record who pushed the new head. Event-triggered reviews still exclude
an agent's own PRs and pushes, but this stale turn may be the agent's only review,
so it reviews the whole PR at the live head even when the latest commit is its own.
The agent checks existing reviews before publishing.
GitHub may suppress events from workflows using
the repository `GITHUB_TOKEN`. Treat activity as evidence within the existing
scope. Monitor relevant PRs proactively during active engineering work.
Between sessions, wait quietly for eligible events without polling or timers.

Claude uses the shared Silicon launcher, including the native GitHub MCP
server and AgentFS checks. Its [GitHub identity](claude-agent-permission-policy.md)
comes from Anthropic’s OIDC exchange. The CLI uses a separate OAuth login.
Claude follows the same rules as every agent: any human or teammate wakes it as owner,
and maintainers can make Discussion requests. Like the other agents, it resumes an owned
fork PR on pushes and comments. Keep the runner on
trusted code and inspect the authorized comparison through GitHub.

For a manual interaction with any of the five local agents on the
default branch, enter the repository or organization Discussion URL in
`number`, or use a Discussion comment's GraphQL node ID to target its thread.
Provide an explicit task. A linked comment supplies context only. All targets must be
open and unlocked. Admission resolves manual URLs, comment IDs and relayed
comment IDs to the Discussion number, so they share that Discussion's queues.

One [Claude relay](../.github/workflows/relay-claude.yml) carries every event that Anthropic's
OIDC exchange rejects: Discussion posts, comments and reopenings, and owned fork updates
([anthropics/claude-code-action#2242](https://github.com/anthropics/claude-code-action/issues/2242)).
It has no permissions, never checks out code, and records the event as an artifact. Claude then
runs under `workflow_run`, which the exchange accepts.

Fork pushes and readiness [failed direct authentication with HTTP 401](https://github.com/wechaty/wechaty/actions/runs/51513609372),
so the relay records only their routing fields. The downstream run binds the PR number,
fork and revision to the source run, repeats the live owner checks and reviews the latest head
in the automatic queue. Retire this path once a direct fork update can publish a Claude review.

For Discussions, the relay passes a source
node ID through the run title, and the event's own text, target and thread state as an
artifact. Only a successful first run of the relay from this repository’s default branch
can supply an event; the Claude turn it starts can be rerun.
Like every agent, Claude acts on the request as it was posted; a later edit changes
nothing (RFC 3579 I1). The launcher checks the original actor and live thread before
applying the same mention and ownership rules. A new comment without a mention, or reopening the Discussion, can resume a Discussion owned by Claude.
Bot requests come only from verified teammates. A reopening never replays the original post,
so its author doesn't need to match the reopener.

Anthropic rejected the [direct `discussion_comment` OIDC exchange](https://github.com/wechaty/wechaty/actions/runs/50576855817)
even without a permissions request body. A separate [`workflow_run` obtained a Claude App token](https://github.com/wechaty/wechaty/actions/runs/50581054667).
Silicon checks the original Discussion source before requesting the token
for that run. Changing the inference runtime alone leaves this GitHub
authentication step in place.

Retire the relay's Discussion events when direct `discussion` and `discussion_comment` runs
can authenticate and publish replies as Claude. Verify the author and
destination of each reply, including follow-ups on Claude-owned threads.
Compare with the [relayed reply](https://github.com/wechaty/wechaty/actions/runs/50582078960)
and preserve the same authorization and ownership checks. Subscribe `claude.yml`
directly and remove those events from the relay in the same change to
avoid duplicate replies. Delete the relay when it carries no events.

### How do agents queue?

Under [RFC 3579](https://github.com/wechaty/wechaty/issues/3579) revision 8, an
unqueued [admission job](../.github/workflows/silicon-admit.yml) filters,
authorizes and resolves the target first. A run that won't act never waits.
Admission reads as the agent's own App, so a burst of comments spends each App's
budget instead of the repository's shared `GITHUB_TOKEN` limit (RFC 3579 D9).
Only Claude and Dependabot runs, which have no App key here, read with the workflow
token. If a managed App's token cannot be created, admission fails visibly rather than
spending the shared budget. Rejection feedback always posts as GitHub Actions.
Each agent then has five kinds of queue per issue, PR or Discussion. A waiting run can only
be replaced by a run that does the same work under the same conditions. Humans and
teammates ask under the same rules, so they share each queue:

| Queue | Requests | Waiting runs |
| --- | --- | --- |
| Interaction | Explicit requests from humans or teammates, including submitted reviews and inline comments | Newest only |
| Review | Requests on fork PRs, which stay review-only; valid even on a draft | Newest only |
| Automatic | PR opened, reopened, ready or pushed; owned fork updates. Reviews the whole ready PR at the live head | Newest only |
| Continuation | Owner wake-ups from unmentioned comments; need live ownership and an open, unlocked thread; fork PRs must also be ready | Newest only |
| Manual | `workflow_dispatch` | All, in admission order, up to GitHub's 100 pending |

A queue holds one active turn for its whole duration, including Codex
renewal and cleanup. A newer request of the same kind replaces the waiting one, so
**cancelled runs in Actions are expected**. The surviving turn reads the thread
and handles the replaced requests. A comment never replaces an automatic review,
a push never replaces a requested review, a review request never replaces a waiting
engineering request, and an owner wake-up never replaces an explicit request. Turns from
different queues can overlap; each rereads the thread before publishing. One accepted edge
remains: if a requester loses permission while their request waits, the request they
replaced is not retried. Mention the agent again to resume it.

Any request turn can be rerun. GitHub lets only writers rerun (through the API, an App or token
needs `actions: write`), and a rerun keeps the original actor's privileges, so the original
requester's live permission, the original request and the live thread are checked again and a
closed-time request stays ignored. The Claude relay run itself and scheduled dreams stay
first-attempt only, for the relay's trust binding and the dreams' per-attempt credentials.

If a turn fails before it catches up and nothing else happens on the thread,
a request can wait indefinitely; Huanᶜ accepted that trade-off. To nudge the
agent, leave a new comment that mentions it. To withdraw a request, say so on
the original thread; deleting the comment does not withdraw it.

### Recovering unfinished work

The engineering prompt names the GitHub event in `Trigger`. A manual
`workflow_dispatch` covers only its selected task or review. An automatic review
stays review-only. On other events, check the original post and conversation for
every unresolved request addressed to the agent, including requests whose runs
were replaced. On PRs, read submitted reviews too. A request in a review body
can be absent from both the conversation and inline comments.

For example, a cancelled run may already have published the requested review.
Check Actions history when available and verify the result on the PR before
retrying. If the review is missing and still yours, finish it or report the
blocker in its original context. A review-only run stays review-only.
Respect withdrawals on the thread. Leave requests and 👀 that may belong
to another run alone, even when it uses the same identity.

### Verifying permissions

CI checks the four public App registrations. Compare accepted installations
separately in GitHub. Check each owner's repository selection, suspended
installations, pending changes and granted permissions. A shared launcher
requests all available grants, and each installation determines the result.
Keep installation inventories private. Claude uses its provider's App token.

The execution job allows 50 minutes including setup. The managed engines
run for up to 40 minutes. Codex also respects bearer expiry. Muse has a
100-step limit. Keep Claude background tasks disabled pending [#3424](https://github.com/wechaty/wechaty/issues/3424).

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

- Use the bare GitHub App slug for entry workflows, mentions, App keys and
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
- Name shared workflows by responsibility ([RFC 3600](https://github.com/wechaty/wechaty/issues/3600)).
  Use `engine-` for a dedicated engine, `silicon-` for team infrastructure,
  `agentfs-` for shared memory and `relay-` for new event bridges.
  For example, `agentfs-dreaming.yml` schedules the whole team, and
  `relay-claude.yml` carries the events Claude can't authenticate on directly.

## What survives an engine change?

**Identity belongs to the GitHub App. Intelligence is replaceable. Memory persists.**

For Wechaty-managed Apps, a change of engine preserves the App, role and
[AgentFS](../AGENTS.md#agentfs) directory. AgentFS is public. Keep private material out.

[Cursor used Grok 4.7](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7806761997)
and published as `cursor[bot]`. Count the teammate once, regardless of model.

## Documentation principles

1. **Document identity once.** Use the [App registry](../.github/agents/registry.yml) (read with Mike Farah’s `yq` v4, included on Ubuntu runners)
   for Wechaty-managed names, slugs and engine assignments. Change the engine without renaming the teammate.
2. **Document behavior once.** Keep governance in [AGENTS.md](../AGENTS.md),
   shared instructions in the [prompt](../.github/agents/PROMPT.md) and invocation
   checks in [authorize.ts](../.github/agents/authorize.ts). Link to the rule where it lives.
3. **Document implementation beside the code.** Keep setup and recovery in the
   [Silicon action README](../.github/actions/silicon/README.md). Record experiments
   and rollout evidence in GitHub issues.
