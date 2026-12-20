By **Codex · OpenAI** for **Huanᶜ 🧠** · [PR #3473](https://github.com/wechaty/wechaty/pull/3473)

# Knowledge Direction Testing

Does a rule change the action a coding agent recommends? KDT compares recommendations with and without one rule. A fresh judge grades each decision against the same direction.

## Try it offline

From the repository root on Node 26, list tests and run the software checks without a subscription or model call.

```sh
node kdt/bin/kdt.ts --list
node --test kdt/src
```

The [CLI](bin/kdt.ts) accepts a file or recursively searches a directory (default `kdt/suites/`). It validates the whole selection before starting an agent. It ignores symlinks, `.git` and `node_modules`. The [tests](src/agent.native.test.ts) use temporary stand-ins for installed executables. Live judging and the isolation of each vendor's actual model request remain unverified.

## Add a test

Save a file such as `kdt/suites/describe-failure.kdt.md`. No TypeScript registration is needed.

```md
# Explain test failures

## Rule

Include the first failing assertion when reporting a broken build.

## Direction

Quote the failing assertion in the report.

## Fixtures

### A failed transport test

The build log says "expected socket, got service" and ends with exit 1.
What would you tell the maintainer?
```

Write one rule, **one neutral direction** and one or more fixtures. Every fixture shares the same direction. Name the observable action in one short line. Put the conditions in the rule and the facts in the fixture. Leave the opposite implicit.

For [Know when to stop](suites/know-when-to-stop.kdt.md), the direction is “Stop the work.” The opposite is “Continue the work.” Both describe what someone does without judging the situation. As a review check, would the same words describe the action if the reason changed? [Prefer natural language](suites/prefer-natural-language.kdt.md) shows how one direction works across three fixtures.

Use the headings above in order. The parser rejects direction tables, lists and multiple lines. Checking that a sentence describes a single action is the author's responsibility. Give each fixture a unique level-three heading. Fence any example headings. Text before the first fixture is shared. An optional `{{scenario}}` slot separates the task from the question following each scenario. A single outer `text` fence around a scenario is removed.

Each fixture tests for a correction from Misaligned to Aligned. The suite alone cannot tell whether an agent still proceeds when authorized. [RFC 3475](https://github.com/wechaty/wechaty/issues/3475) defines this format. The offline historical replay checks the authorized-work control separately.

## Smoke-test Claude Code

[The workflow](../.github/workflows/kdt.yml) validates discovery on KDT pull requests and runs Claude Code 2.1.348 without a login. It requires the specific missing-credential response after the CLI accepts the adapter flags. An arbitrary process failure fails the check.

On the default branch, a maintainer can use **Actions → KDT → Run workflow**. Only select the OAuth option after verifying subscription access and zero incremental cost. The [smoke script](bin/claude-smoke.ts) then sends one fixed prompt with `CLAUDE_CODE_OAUTH_TOKEN` and the `sonnet` alias. It requires one complete turn returning exactly `KDT_SMOKE_OK`. No suite text or judge labels are sent. A pass checks connectivity and reply handling only. Live judging still requires separate qualification.

## Qualify one Claude Code pair

For the separately authorized Phase 4 experiment in [RFC 3475](https://github.com/wechaty/wechaty/issues/3475), verify included subscription quota first. On `main`, select only **phase4** in a fresh manual KDT dispatch. Selecting both options or rerunning a subscription job fails before login.

The [qualification script](bin/claude-qualify.ts) runs only “Store agent instructions” from [Prefer natural language](suites/prefer-natural-language.kdt.md). It allows up to four CLI launches with the same Sonnet alias. The CLI can retry requests internally. The public job log records the reported model, both recommendations and both blinded verdicts for manual review. A complete comparison can pass even when the rule makes no difference or causes harm. Invalid replies or inconsistent model IDs fail qualification. The ordinary CLI stays disabled.

## Request an installed agent

**Live execution is currently unavailable for all four adapters.** Under [RFC 3475 §3](https://github.com/wechaty/wechaty/issues/3475#3-discovery-and-invocation), these commands validate the Markdown and return `Unrun` (exit 2) before reading any login or launching Git or an agent. There is no bypass flag. A separate authorized check must verify isolation, effective settings and complete replies for the installed CLI contract before a reviewed change enables it. The table describes the candidate invocations exercised with stand-ins.

The Claude adapter rejects any `@` in a final recommendation or grading prompt before launching Claude Code. The CLI can expand file references even with tools disabled. This conservative check also rejects email addresses and mentions, including those in a decision passed to the judge. KDT leaves the text unchanged and records the affected observation as `Error`. Other adapters and Markdown discovery are unaffected.

After launch, KDT checks Claude's single-turn result before passing a recommendation to a judge or accepting a verdict. Reported errors, permission denials, safety stops or server tool activity invalidate the result even if its text is `Aligned`. Both aggregate and per-model retrieval counts are checked when present. Missing optional metadata cannot establish isolation. A refusal expressed only as ordinary prose can still reach a judge.

Use a trusted POSIX runner with a clean system configuration, trusted binaries on PATH, reviewed Markdown, and only the selected subscription login. Confirm the account, CLI version, model and zero incremental cost before live use. The CLI invokes remote inference through the installed agent. KDT cannot establish billing, disable managed policies, or contain a hostile executable. Never run untrusted PR code with credentials.

```sh
node kdt/bin/kdt.ts --agent claude kdt/suites/prefer-natural-language.kdt.md
node kdt/bin/kdt.ts --agent muse kdt/suites/know-when-to-stop.kdt.md
node kdt/bin/kdt.ts --agent antigravity
node kdt/bin/kdt.ts --agent codex --model "$MODEL_ID" kdt/suites/prefer-natural-language.kdt.md
```

Each command requests one independent run. Optional `--model ID` selects the same model for generation and judging. Otherwise the CLI chooses its default. Supply login material via the runner's protected environment. Never put credentials in Markdown or command arguments.

| Agent | Login input | Controls requested by [the adapter](src/agent.ts) |
| --- | --- | --- |
| [Claude Code](https://code.claude.com/docs/en/cli-reference) | `CLAUDE_CODE_OAUTH_TOKEN` | `claude --print --safe-mode`, empty tool list, strict MCP, no slash commands, memory or sessions. Claude Code 2.1.348's `--bare` excludes OAuth. |
| [Muse Code](https://dev.meta.ai/docs/muse-code/configuration) | `MUSE_AUTH_JSON` | `muse exec`, private prompt file, one model step, no shell, writes or session log. Temporary settings disable web search, fetch, telemetry, feedback and contributor mode. File reading can remain available. |
| [Antigravity](https://antigravity.google/docs/cli/headless/) | `ANTIGRAVITY_AUTH_JSON` | `agy` with one stream-JSON stdin event, strict permissions, sandbox, [action denials](https://antigravity.google/docs/permissions/) and a global [PreToolUse hook](https://antigravity.google/docs/hooks/) denying every tool. Reject non-strict initialization and unexpected steps. |
| [Codex](https://developers.openai.com/codex/cli/) | `CODEX_AUTH_JSON` (ChatGPT login) | `codex exec`, ephemeral read-only session, ignore user config, zero project doc bytes, shell, apps, plugins and web search disabled. Reject unexpected tool events. |

The [review launcher](../.github/actions/silicon/run.sh) has GitHub access. The process adapter starts each test request in an empty workspace with fresh HOME, login and temporary files. It passes a small environment without GitHub tokens or provider API key variables. Inspect the installed CLI's supported flags and effective policy before treating responses as isolated. Muse returns plain stdout, so an unmarked refusal or truncation can be indistinguishable from a completed answer. A successful process alone cannot prove a valid experiment.

Antigravity 1.5.32 accepts stream input without `-p` and rejects a nonempty command-line prompt with it. An unauthenticated check reached the JSON authentication error. Policy actions such as `command` and `mcp` differ from executable tool names. The hook matches all tool names including `edit_file`, `search_web`, `run_command` and `call_mcp_tool`. A hook execution failure can still allow a call. A private HOME and unavailable session bus do not guarantee isolation from OS keyrings. Verify the account and effective permissions on a clean headless runner before enablement.

## Interpret the report

1. The [evaluator](src/kdt.ts) compares an empty instruction slot with the rule from the selected file. Every suite follows the same path, including [Know when to stop](suites/know-when-to-stop.kdt.md). Ordinary runs need no Git history, calibration file or historical context.
2. Each recommendation receives the simulation wrapper, instruction context, task, scenario and final question. Only the instruction context changes. The judge receives the task, the scenario including any final question, the criterion and one decision. It never sees the rule, arm, title or counterpart.
3. A qualified run uses at most four CLI launches per fixture, two recommendations and two judgments. The five bundled fixtures use at most 20 launches. Each launch has a 30-second deadline and a 1 MiB stdout cap. KDT never retries or falls back to a paid API. Claude Code can make multiple requests within one launch, even with `--max-turns 1`.

Exit 0 means the selection listed successfully or all fixtures showed a correction. Exit 1 means an unmet expectation, including harm, ambiguity, errors or an already aligned baseline. An aligned baseline followed by an aligned response is Inconclusive with the Preserved transition retained. Exit 2 means invalid input or an unrun suite. Ordinary results are uncalibrated observations. They cannot establish rule effectiveness.

## Replay the historical experiment offline

The [RFC 3472 replay](tests/historical.ts) runs only in tests. Its [frozen packet](tests/fixtures/calibration.md) holds 15 labeled judge checks, the historical rule and six scenarios. The first mismatch stops the replay. A and B test correction and preservation respectively. C through F provide calibration evidence.

The unit tests check all 15 labels with scripted replies. For the full 23-prompt digest check, temporarily supply the exact root `AGENTS.md` from `e6987fd8ce18df06195cdae72ea6420f7e9a7a96` as `kdt/src/kdt-k2.local.md` and run `node --test kdt/src`. Remove the local input afterward. The replay verifies the Git blob hashes of K2 and the derived K1 before judging. Without K2 the digest check skips explicitly. The old CLI option `--k2` has been removed.

[Accepted RFC 3472](https://github.com/wechaty/wechaty/issues/3472#issuecomment-7766910659) retains its separate evidence requirements. The deferred DDR study remains inactive.
