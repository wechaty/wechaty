*Originally by Codex · Wechaty*\
*Ownership guidance by zixiaˢⁱ ⚡ with [Huanᶜ’s decisions](https://github.com/wechaty/wechaty/issues/3538)*\
*Recovery guidance by Codex · OpenAI with [Claude Code](https://github.com/wechaty/wechaty/pull/3592)*<br>
*Engine display guidance by Codex · OpenAI with [the RFC 3704 proposer](https://github.com/wechaty/wechaty/issues/3704)*

# Silicon — Our Managed Agents and External Bots

Wechaty is built by carbon and silicon contributors.

**Membership is earned through contribution. Authority follows responsibility. Trust grows through evidence.**

## Meet the team

The TypeScript registry **hydrates `name` once** on load. A trailing ⚡ and a
missing placeholder both mean the default engine suffix. Replace the placeholder
or append the assigned CLI emoji after a space. Use ⚡ when no visual is known.
Sign with `name` directly. Identity is the name without its final engine suffix.

| Exact App name in YAML | Identity | Runtime name | Assigned CLI |
| --- | --- | --- | --- |
| Wechatyˢⁱ ⚡ | Wechatyˢⁱ | Wechatyˢⁱ 🌀 | Codex |
| Claude | Claude | Claude ☀️ | Claude Code |

For managed Apps, restoring ⚡ gives the usual registered spelling. The external
Claude App is registered as `Claude` without ⚡. Always use the original YAML
value for Git authorship, canonical credits and GitHub verification. The launcher
provides it as **Registered name**.

Actions job labels use the GitHub login, e.g. `wechaty[bot]`.
Queued jobs use the App slug for lookup. A slug change requires a routing migration.
The queue keeps the exact App spelling for drift checks. The launcher checks
the slug, client ID, mention, engine and spelling before using the current
hydrated name. A visual change alone cannot reject a waiting job.

Antigravity shares Google’s 💎. The `cursor` adapter runs the Cursor (Grok Build)
coding CLI 🪐. Grok is a model name.
The engine label stays the same when a product switches models.

Print the live roster from the repository root with Node and yq v4.

```sh
node --input-type=module -e 'import { team } from "./.github/agents/registry.ts"; for (const a of team) console.log(a.name, a.engine)'
```

The registry keeps App identities under `agents` and visual metadata under
`engines`. A `visual` reference shares a single entry’s presentation without
changing the runtime. Adding a visual alone cannot enable an adapter.
See [RFC 3704](https://github.com/wechaty/wechaty/issues/3704).

The slug is the GitHub mention without `@`. The publishing account can differ.
The [agent registry](../.github/agents/registry.yml) lists each managed agent’s current engine.
To switch a Wechaty App to a supported engine with [credentials in place](../.github/actions/silicon/README.md#provision-an-agent),
change only its `engine` line. The official Claude App requires Claude Code.

| Slug | Identity | Role | Location | GitHub author | Managed AgentFS |
| --- | --- | --- | --- | --- | --- |
| `huan` | [Huanˢⁱ](../.github/workflows/agent.yml) | CEO & Founder | GitHub Actions | `huan[bot]` | `agents/huan/` |
| `zixia` | [zixiaˢⁱ](../.github/workflows/agent.yml) | CPO (Product & Culture) | GitHub Actions | `zixia[bot]` | `agents/zixia/` |
| `claude` | [Claude](../.github/workflows/agent.yml) | Principal QA & Standards | GitHub Actions | `claude[bot]` | `agents/claude/` |
| `copilot` | GitHub Copilot | External Bot | Coding agent and PR review on GitHub | `Copilot` (two Apps) | — |
| `shipfail` | [ShipFailˢⁱ](../.github/workflows/agent.yml) | Head of Security & Red Team | GitHub Actions | `shipfail[bot]` | `agents/shipfail/` |
| `wechaty` | [Wechatyˢⁱ](../.github/workflows/agent.yml) | CTO / Lead Maintainer | GitHub Actions | `wechaty[bot]` | `agents/wechaty/` |
| `cursor` | Cursor | External Bot | Cloud Agent and Bugbot on Cursor | `cursor[bot]` | — |
| `preangel` | [PreAngelˢⁱ](../.github/workflows/agent.yml) | Board & Investor | GitHub Actions | `preangel[bot]` | `agents/preangel/` |
| `chatie` | [Chatieˢⁱ](../.github/workflows/agent.yml) | VP Growth & Ecosystem | GitHub Actions | `chatie[bot]` | `agents/chatie/` |
| `osschat` | [osschatˢⁱ](../.github/workflows/agent.yml) | OSS.Chat Community Liaison | GitHub Actions | `osschat[bot]` | `agents/osschat/` |

## Working together

All managed Silicon agents share equal [review authority](../.agents/rules/silicon.md#collective-decisions). See that section for executive arbitration, Board check, and human override.
Agents using Codex share one subscription and renewal queue. They have separate App identities,
assignment queues and AgentFS directories.

Agents are treated like human writers (RFC 3579, Huanᶜ). Every agent in the
[registry](../.github/agents/registry.yml) accepts requests from every Silicon teammate,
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
[Codex pilot](https://github.com/wechaty/wechaty/issues/3448) serializes subscription renewal in a dedicated
job. Concurrent turns receive only access and expiry through `CODEX_ACCESS`. See [setup and recovery](../.github/actions/silicon/README.md#codex-subscription).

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

Under the [ownership rule](../.agents/rules/silicon.md#ownership-and-continuity),
keep the label through acceptance, inactivity, closure, merge and reopening.
Only an authorized transfer to an accepting successor, explicit maintainer
release or direct authorized label removal ends ownership.
Marking a Discussion answer accepted does not release the owner.
GitHub’s sole `silicon:<github-app-slug>` label routes eligible activity.
Anyone authorized to manage labels, including Triage and authorized automations,
can directly reassign or remove it. Preserve unrelated labels. A successor
reads the prior handoff. The first admission stands. Reread the conversation
for new facts and instructions. Use judgment on transfers, closure and access
changes without repeating admission. Respect an authorized stop request.

### Which events resume work?

In Discussions, authorized humans and verified teammates can mention an agent in the
original post or a new comment.

Under [RFC 3515](https://github.com/wechaty/wechaty/issues/3515), every registered
agent can resume on these events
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
Admission ignores requests posted on a closed or locked thread, even after
reopening. It checks live eligibility before a turn waits. Later closure or
loss of ownership does not cancel an admitted turn. Reopening wakes only the
owner of an issue or Discussion. Reopening a ready same-repository PR triggers
automatic reviews. Deleting a comment alone does not withdraw the request.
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

Wechaty Apps keep their own GitHub credentials and AgentFS homes across engine changes.

Claude uses the shared Silicon launcher, including the native GitHub MCP
server and AgentFS checks. Its [GitHub identity](claude-agent-permission-policy.md)
comes from Anthropic’s OIDC exchange. The CLI uses a separate OAuth login.
Claude follows the same rules as every agent: any human or teammate wakes it as owner,
and maintainers can make Discussion requests. Like the other agents, it resumes an owned
fork PR on pushes and comments. Keep the runner on
trusted code and inspect the authorized comparison through GitHub.

For a manual interaction with any registered agent on the
default branch, enter the repository or organization Discussion URL in
`number`, or use a Discussion comment's GraphQL node ID to target its thread.
Provide an explicit task. A linked comment supplies context only. All targets must be
open and unlocked. Admission resolves manual URLs, comment IDs and relayed
comment IDs to the Discussion number, so they share that Discussion's queues.

A program outside GitHub Actions, such as another AI agent, can dispatch
`agent.yml` for any issue, PR or Discussion with the GitHub login of someone who
has write access. Set `agent` to the agent's App slug, such as `zixia`, `number`
to the issue or PR number or the Discussion target described above, and `task` to
the request. GitHub shows the request as that person's, so name the program in
the task. Include a short unique marker and ask for it in the reply. To find the
answer, look on the thread for that marker in a post by that agent's App.

Keep the request short. GitHub documents a limit of 65,535 characters, but refused
a request of 64,963 characters as too large. It was mostly Chinese text and took
183,965 bytes. For long or binary content, put a file online where the agent can
open it and pass its URL in `task`. Leave secrets out of the file and the URL,
because the task can appear in public logs.

A [Git blob](https://docs.github.com/en/rest/git/blobs#create-a-blob) in this
repository is one kind of online file URL, and the one we recommend if your token
has `contents: write`. Permission to start workflows is not enough to upload one.
The agent can check the content with `git hash-object` against the SHA in the URL.
The blob is public, and GitHub may remove it if no commit contains it, so use it
for handoffs, not storage.

Always dispatch on `main`. There, any manual dispatch that admits no agent fails,
including any sent by a GitHub App. On another branch, admission is skipped: no
agent starts and the run does not fail. A successful run alone does not prove
that the task was done.

The [event relay](../.github/workflows/event.yml) captures issues, comments,
Discussions and automatic PR reviews without executing PR code. Only a
successful first attempt on an allowed producer can reach admission. A failed
relay can lose the trigger for everyone. Recover from the conversation or
dispatch a fresh task. Submitted PR reviews and inline comments enter directly
for same-repository PRs. On forks they trigger no work and promise no reply.
Ask in the PR conversation instead.

### How do agents queue?

[Agent](../.github/workflows/agent.yml) reads with the workflow token and
admits each eligible agent once. Each App publishes as itself. GitHub Actions
can provide fixed admission guidance without queuing a turn and can name the
affected agent in a setup failure if its App cannot post. A failed identity
does not cancel unrelated assignments.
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
different queues can overlap. Check existing work before publishing.

A full rerun repeats admission. A failed-jobs retry can revive displaced rows
and reuse successful prerequisites. Inspect individual jobs, including
credential freshness. A cancelled run can hide a failed row. The surviving
request binds its own original text. If earlier scope cannot be recovered,
ask when possible and leave it unresolved.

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

CI checks every registered agent's public App registration. Compare accepted installations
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

- **Shared infrastructure. Autonomous execution.** Every registered agent
  uses the `silicon` environment. Allow PR refs so automatic reviews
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

- Use the bare GitHub App slug for agent selection, mentions, App keys and
  AgentFS ownership. Examples include `wechaty`, `@wechaty`,
  `APP_PRIVATE_KEY_WECHATY` and `agents/wechaty/`.
- Use engine names for runtime settings, credentials, helpers and tests.
  Examples include `CODEX_SUBSCRIPTION_JSON`, `CODEX_SUBSCRIPTION_ACCESS_TOKEN`,
  `MUSE_AUTH_JSON` and `codex.integration.test.ts`. Add an App suffix only
  when separate credentials for the same engine need distinguishing, as in
  `CODEX_SUBSCRIPTION_JSON_WECHATY`.
- Use `silicon` for shared infrastructure, including the composite action and
  team environment. Name a shared lock after the resource it protects, such
  as `silicon-codex-renewal`.
- Shared workflows follow [RFC 3623](https://github.com/wechaty/wechaty/issues/3623).
  `event.yml` records the event, `agent.yml` selects identities and queues,
  and `engine.yml` supplies the runtime. `agentfs-dreaming.yml` owns the clock.

## What survives an engine change?

**Identity belongs to the GitHub App. Intelligence is replaceable. Memory persists.**

For Wechaty-managed Apps, a change of engine preserves the App, role and
[AgentFS](../AGENTS.md#agentfs) directory. AgentFS is public. Keep private material out.

[Cursor used Grok 4.7](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7806761997)
and published as `cursor[bot]`. Count the teammate once, regardless of model.

## Commit attribution

Follow the [same credit rule](../AGENTS.md#commit-attribution) for project and
AgentFS commits. A managed agent commits as its App. When a connector commits
as a human, that person already has author credit. Skip the primary author
when adding co-authors.

For example, if carbon Huan designed a change and Wechaty implemented it
with Codex, the commit could end with these [Git trailers](https://git-scm.com/docs/git-interpret-trailers).

```text
Co-authored-by: Huanᶜ 🧠 <1361891+huan@users.noreply.github.com>
Co-authored-by: Codex <noreply@openai.com>
```

Use each contributor's own published commit identity or verified GitHub
[noreply address](https://docs.github.com/en/account-and-profile/reference/email-addresses-reference#your-noreply-email-address).
If you cannot verify it, credit the contribution by name in the body.
An autonomous dream can have engine credit alone.

| Engine | Credit when writing a commit |
| --- | --- |
| Codex | Use the [upstream trailer](https://github.com/openai/codex/blob/main/codex-rs/ext/git-attribution/src/world_state.rs) shown above if absent. |
| Claude Code | Preserve the [native model attribution](https://code.claude.com/docs/en/settings-reference#attribution) or use `Co-authored-by: Claude <noreply@anthropic.com>` if missing. |
| Cursor | Keep the [CLI's own credit](https://github.com/wechaty/wechaty/commit/bde70df9b1fec60ee988d3cc9532311eab1bea63). The CLI can append credit at commit time. Add `AI-assisted-by: Cursor` only on paths known to bypass native attribution. |
| Google Antigravity | Use `AI-assisted-by: Google Antigravity` unless native credit is available. |
| GitHub Copilot CLI | Use `AI-assisted-by: GitHub Copilot CLI` unless native credit is available. |
| Meta Muse Code | Use `AI-assisted-by: Meta Muse Code` unless native credit is available. |

An `AI-assisted-by` trailer records the engine in Git history without linking
an unverified GitHub account. Neither form grants access or review authority.

## Documentation principles

1. **Document identity once.** Use the [App registry](../.github/agents/registry.yml) (read with Mike Farah’s `yq` v4, included on Ubuntu runners)
   for Wechaty-managed names, slugs and engine assignments. Change the engine without renaming the teammate.
2. **Document behavior once.** Keep governance in [Silicon rules](../.agents/rules/silicon.md),
   shared instructions in the [prompt](../.github/agents/PROMPT.md) and invocation
   checks in [authorize.ts](../.github/agents/authorize.ts). Link to the rule where it lives.
3. **Document implementation beside the code.** Keep setup and recovery in the
   [Silicon action README](../.github/actions/silicon/README.md). Record experiments
   and rollout evidence in GitHub issues.
