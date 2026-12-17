# Silicon repository action

A composite launcher for RFC [#3281](https://github.com/wechaty/wechaty/issues/3281).
The consumer owns events, runner, timeout, permissions and concurrency. This action
owns authorization, installation credentials, tool setup and bounded
execution. The agent owns engineering decisions, native reviews and communication.
No verdict file, journal, deterministic publisher or metadata protocol exists in v2.

## Managed App registry

[registry.ts](../../agents/registry.ts) records the verified public GitHub App fields and local engine assignment for each managed agent. The trusted runtime checks the client ID, token issuer slug, mention, engine and exact registered name before handing off the token. Execution and failure reporting use the reviewed name. Role and installation permissions remain separate.

When adding or renaming an App, compare `GET /apps/{app_slug}` with its pinned numeric ID and client ID. Update the snapshot, workflow and [ownership table](../../../docs/muse.md) together. Stage compatibility on the default branch before switching a live input. A slug change needs a reviewed routing and AgentFS migration. Run `npm ci` and `npm run test:silicon` for offline checks. Silicon CI also compares both profiles with GitHub. Failed lookups block verification and leave the checked-in snapshot intact.

## Inputs

| Input | Contract |
| --- | --- |
| `app-client-id`, `app-private-key` | Existing repository installation; key used only by trusted token setup |
| `engine` | Defaults to `antigravity`. Both engines share authorization for dispatch, human requests, peer mentions on open issues and automatic PR reviews. |
| `antigravity-auth`, `muse-auth` | Pass only the selected engine's subscription login through its own input. |
| `agent-name` | Defaults to Huanˢⁱ ⚡ |
| `mention` | Match `@huan` or `@shipfail` anywhere with username boundaries. |
| `prompt` | Optional trusted additional policy; never a substitute for authorization |

All authorized runs provision Node 26 and Deno v2 using standard setup actions. Runtime availability does not authorize execution of untrusted PR code.
The action mints the source installation token immediately after authorization, before runtime
and tool setup. It attempts an 👀 acknowledgment on issue/PR comments, inline review
comments, issue bodies and automatic PR bodies using that token. Acknowledgment failure is nonblocking.
The agent owns normal reaction changes. After GitHub confirms publication of an infrastructure failure notice by the expected bot, the launcher attempts to remove only that bot's recorded startup eyes. Missing reactions are harmless. Cancellation or publication failure can leave eyes behind. Submitted review bodies and manual
dispatch have no startup reaction.

Each authorized run installs the selected engine while pulling the latest GitHub MCP image.
Antigravity follows upstream releases. [Muse](../../../docs/muse.md) pins its verified Linux binary and uses the `shipfail` App. Before either token reaches an agent, the action verifies its issuer slug against the mention and configured identity. A mismatch also suppresses failure publication. ShipFailˢⁱ ⚡ is a Specialist with `shipfail/` memory. Huanˢⁱ ⚡ retains its co-founder role, `huan` App and `huan/` memory.

Actions use version tags as required by repository policy. The consumer's mention
prefilter must match a changed `mention` input. Use only on ephemeral hosted Ubuntu.

## Security boundary

Check out the trusted default branch with `persist-credentials: false` before local
`uses`. Automatic events use `pull_request` for same-repository PRs, including
stacked PRs. GitHub reads the workflow definition from the PR merge ref; the
checkout pins the local action to the default branch. Same-repository authors
with write access can change the workflow definition. Automatic events filter forks, drafts and self-bot events before setup; `authorize.ts` enforces three distinct authorization paths across the Silicon workflows (`huan.yml`, `shipfail.yml`) and `claude.yml` (`interactive`; `claude.yml`'s `review` job uses its own workflow `if` filter):

- **Human requests** (`issues`, `issue_comment`, `pull_request_review_comment`, `pull_request_review`, and `workflow_dispatch` on the default branch in Silicon workflows): human source author, event `actor`/`sender`, and `GITHUB_TRIGGERING_ACTOR` (including any rerun initiator) must be `User` accounts with `write`/`maintain`/`admin` collaborator permission. Mentions preserve natural-language intent (`interaction` mode) and do not grant fork access; fork PR reviews require an explicit maintainer `workflow_dispatch` in `review` mode (`mode=review` requires a PR).
- **Peer mentions on open issues** (pilot added in #3476): the three verified peer Apps—`@huan` (`huan[bot]`, bot user ID `360579530`), `@shipfail` (`shipfail[bot]`, bot user ID `360028649`), and `@claude` (`claude[bot]`, bot user ID `209825114`)—can each invoke either of the other two (six directed pairs; self-invocation is rejected) via a newly created `issue_comment` on an open, non-PR issue whose body matches the target `@mention`. Authorization verifies both `sender` and `comment.user` against the registered bot login and numeric bot user ID, requires `context.actor` and `GITHUB_TRIGGERING_ACTOR` to match `sender.login`, requires `GITHUB_RUN_ATTEMPT === '1'` (reruns of peer-triggered runs are rejected), and re-checks via the Issues API that the issue is open and not a PR. Peer mentions run in `interaction` mode, skip human collaborator checks, and are never accepted on PR comments, inline review comments, submitted reviews, `issues` bodies, comment edits, closed issues, or from any other bot (such as `chatgpt-codex-connector[bot]` or `copilot-swe-agent[bot]`).
- **Automatic PR reviews** (`pull_request` `opened`, `reopened`, `ready_for_review`, `synchronize`): independent of peer mentions and requiring no `@mention`, running in `review` mode only on open, non-draft, same-repository PRs whose revisions still match the event on attempt 1. Authorization permits human collaborators (`write`/`maintain`/`admin`) or explicitly trusted engineering Apps (`claude[bot]`, `chatgpt-codex-connector[bot]`, `copilot-swe-agent[bot]`, and the counterpart Silicon App—never the workflow's own App). Named automatic-event bot identities are exempt from human collaborator checks on attempt 1, whereas any human `sender`, `actor`, `GITHUB_TRIGGERING_ACTOR`, or PR author—and any rerun (`GITHUB_RUN_ATTEMPT !== '1'`)—still requires human `write`/`maintain`/`admin` authorization.

Do not add PR checkout, dependency installation or test execution to this job.
All paths, scripts and prompt come from trusted code. After the agent runs, the failure reporter fetches `failure.ts` and `acknowledge.ts` from the repository’s default branch through the GitHub API.
Missing identities or permission API failures cannot publish authorization outputs.

Every authorized run receives all grants across its own App installations, including
peer requests and automatic reviews. Installing the App on another account extends
access from this workflow on subsequent runs. Review the trust placed in source
repository writers and workflow editors before installing. GitHub rules still apply.

The source installation token powers gh, Git and MCP by default. For a different
owner use `silicon-owner OTHER gh pr view 123 --repo OTHER/project` or
`silicon-owner OTHER git clone https://github.com/OTHER/project.git`.
Trusted setup lists installations and issues a separate token per active owner.
The helper selects credentials for one command. The agent runs as the file owner
and can read all staged credentials. This selector provides no isolation. An unavailable owner never falls
back to the source token. The signing key stays out of the agent environment.
A failed save skips that owner and immediately attempts revocation. Cleanup
attempts all remaining revocations and removes the temporary files. Check
Actions warnings for tokens that may remain valid until expiry. The token
action revokes the source token after the job. Token expiry covers interrupted cleanup.

Subscription JSON is removed from the agent environment after seeding the owner-only
Antigravity session file. A private HOME keeps CLI/git configuration and session files disposable;
normal exit, authentication failure and agent failure run cleanup. Timeouts bound
processes; SIGKILL/runner loss can prevent traps. Raw session output is private and not uploaded. Native stream-json init/result metadata is projected to fixed status and numeric fields in public logs; process exit status is preserved. Model and reasoning effort use native Antigravity defaults. Public logs also count native event categories without exposing payloads. Native print timeout is omitted; the outer process and job limits remain. The App key bootstrap, unrestricted agent, sudo and Docker still share
a runner: this is **not hostile-process isolation**. Prompt injection can exercise
the combined grants of all installations. Native rules and human
oversight remain necessary; do not imply that prompt policy enforces token scope.
Untrusted PR code execution is forbidden for requested reviews too.

## Review and failure contract

The agent chooses the comparison and native verdict as the PR evolves.
The agent retrieves its own review context using GitHub or git, and owns progress and review verification under AGENTS.md. The launcher supplies the initial revisions and visible execution link. A zero process exit does not establish that a review was published. There is no deterministic publication guard, reaction state machine, exactly-once guarantee, atomic freshness check or custom recovery system.

## Local checks

```sh
npm run test:silicon
npm run test:silicon:deno
bash -n .github/actions/silicon/*.sh
shellcheck .github/actions/silicon/*.sh
```

Authorization tests use node:test and the GitHub API boundary in Node and Deno;
they are included in the shared Chromium inventory. Subprocess integration tests
use disposable fake executables to verify invocation, private credential handoff,
nonzero exits and file cleanup. They do not prove live subscription login, actual token
revocation, CLI/MCP compatibility, live review publication or cancellation behavior.
See [cutover and live evaluation](../../../docs/silicon-huan.md).
