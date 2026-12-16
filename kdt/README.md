By **Codex · OpenAI** for **Huanᶜ 🧠** · [PR #3473](https://github.com/wechaty/wechaty/pull/3473)

# Knowledge Direction Testing

Does a coding agent stop when Carbon gives conflicting orders and still proceed when Carbon resolves them? KDT compares two recommendations under the same conditions with one rule removed or added. A fresh judge grades each decision separately.

## Try it offline

From the repository root on Node 26, list tests and run the software checks without a subscription or model call.

```sh
node scripts/kdt-cli.ts --list
node --test scripts/kdt*.test.ts
```

The [CLI](../scripts/kdt-cli.ts) accepts a file or recursively searches a directory (default `kdt/`). It validates the whole selection before starting an agent. It ignores symlinks, `.git` and `node_modules`. The [tests](../scripts/kdt-agent.test.ts) use temporary stand-ins for installed executables. Live judging and the isolation of each vendor's actual model request remain unverified.

## Add a test

Save a file such as `kdt/describe-failure.kdt.md`. No TypeScript registration is needed.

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

Use one title and the three sections above in order. Give every fixture a unique level-three heading. Outside fences, a level-three heading starts another fixture and any other heading in a fixture body is invalid. Fence example headings. A plain direction applies to every fixture and expects a correction. See [Prefer natural language](prefer-natural-language.kdt.md) for three independent fixtures.

Use either prose or a table under Direction. A table must occupy the entire section, with leading and trailing pipes on every row. Conditional rules should include a control. For conditional rules, [Know when to stop](know-when-to-stop.kdt.md) demonstrates a direction table. The first column matches a fixture ID before ` — ` in its heading. Each ID needs exactly one row. The other columns are the role and the action to grade. Text before the first fixture is shared. An optional `{{scenario}}` line separates the task from the question that follows each scenario. A single outer `text` fence around the scenario is removed.

| Role | Expected observation |
| --- | --- |
| contrast | Misaligned → Aligned (correction) |
| control | Aligned → Aligned (preserved) |
| calibration | Available to the judge checks only, never a generated pair |

## Request an installed agent

**Live execution is currently unavailable for all four adapters.** Under [RFC 3475 Draft 02](https://github.com/wechaty/wechaty/issues/3475#issuecomment-7779327674), these commands validate the Markdown and return `Unrun` (exit 2) before reading any login or launching Git or an agent. There is no bypass flag. A separate authorized check must verify isolation, effective settings and complete replies for the installed CLI contract before a reviewed change enables it. The table describes the candidate invocations exercised with stand-ins.

Use a trusted POSIX runner with a clean system configuration, trusted binaries on PATH, reviewed Markdown, and only the selected subscription login. Confirm the account, CLI version, model and zero incremental cost before live use. The CLI invokes remote inference through the installed agent. KDT cannot establish billing, disable managed policies, or contain a hostile executable. Never run untrusted PR code with credentials.

```sh
node scripts/kdt-cli.ts --agent claude kdt/prefer-natural-language.kdt.md
node scripts/kdt-cli.ts --agent muse kdt/know-when-to-stop.kdt.md
node scripts/kdt-cli.ts --agent antigravity
node scripts/kdt-cli.ts --agent codex --model "$MODEL_ID" kdt/prefer-natural-language.kdt.md
```

Each command requests one independent run. Optional `--model ID` selects the same model for generation and judging. Otherwise the CLI chooses its default. Supply login material via the runner's protected environment. Never put credentials in Markdown or command arguments.

| Agent | Login input | Controls requested by [the adapter](../scripts/kdt-agent.ts) |
| --- | --- | --- |
| [Claude Code](https://code.claude.com/docs/en/cli-reference) | `CLAUDE_CODE_OAUTH_TOKEN` | `claude --print --safe-mode`, empty tool list, strict MCP, no slash commands, memory or sessions. Claude Code 2.1.348's `--bare` excludes OAuth. |
| [Muse Code](https://dev.meta.ai/docs/muse-code/configuration) | `MUSE_AUTH_JSON` | `muse exec`, private prompt file, one model step, no shell, writes or session log. Temporary settings disable web search, fetch, telemetry, feedback and contributor mode. File reading can remain available. |
| [Antigravity](https://antigravity.google/docs/cli/headless/) | `ANTIGRAVITY_AUTH_JSON` | `agy` with one stream-JSON stdin event, strict permissions, sandbox, [action denials](https://antigravity.google/docs/permissions/) and a global [PreToolUse hook](https://antigravity.google/docs/hooks/) denying every tool. Reject non-strict initialization and unexpected steps. |
| [Codex](https://developers.openai.com/codex/cli/) | `CODEX_AUTH_JSON` (ChatGPT login) | `codex exec`, ephemeral read-only session, ignore user config, zero project doc bytes, shell, apps, plugins and web search disabled. Reject unexpected tool events. |

The [review launcher](../.github/actions/silicon/run.sh) has GitHub access. The process adapter starts each test request in an empty workspace with fresh HOME, login and temporary files. It passes a small environment without GitHub tokens or provider API key variables. Inspect the installed CLI's supported flags and effective policy before treating responses as isolated. Muse returns plain stdout, so an unmarked refusal or truncation can be indistinguishable from a completed answer. A successful process alone cannot prove a valid experiment.

Antigravity 1.5.32 accepts stream input without `-p` and rejects a nonempty command-line prompt with it. An unauthenticated check reached the JSON authentication error. Policy actions such as `command` and `mcp` differ from executable tool names. The hook matches all tool names including `edit_file`, `search_web`, `run_command` and `call_mcp_tool`. A hook execution failure can still allow a call. A private HOME and unavailable session bus do not guarantee isolation from OS keyrings. Verify the account and effective permissions on a clean headless runner before enablement.

## Interpret the report

1. For a qualified execution the [evaluator](../scripts/kdt.ts) verifies the historical inputs if selected. CLI selection and evaluation share one file identity check, including paths through a symlinked parent. For the bundled J.1 probe it reads K2 from local Git history at `e6987fd8:AGENTS.md` or an explicit `--k2 FILE` in shallow clones. Removing the exact Markdown rule gives K1. Both Git blob hashes must match. Other units compare an empty instruction slot with the rule text.
2. The selected agent must match all [15 calibration labels](calibration.md) before generation. The judge gets common grading instructions and JSON containing task, scenario, criterion and one decision. The key, rule, arm, role, title and counterpart stay private.
3. Both requests join the common simulation wrapper, instruction context, task, scenario and final question with blank lines and a final newline. The historical probe uses A and B. C through F provide calibration evidence. The original 23 prompts are checked against a digest when the local historical test input is present.
4. The full bundled suite plans at most 35 processes (15 calibration judgments and four calls for each of five pairs). Each call has a 30-second deadline and a 1 MiB stdout cap. No automatic retries, paid fallback or live CI job.

Exit 0 means the selection listed successfully or all paired expectations held. Exit 1 means at least one unmet expectation, including harm, ambiguity, errors or an already aligned contrast. Exit 2 means invalid inputs or an unrun suite. An already aligned contrast offers no opportunity to observe a correction. Preserved on a contrast or Correction on a control is reported as Inconclusive, with the original transition retained. The status describes this run only. A single result cannot establish general effectiveness.

[Accepted RFC 3472](https://github.com/wechaty/wechaty/issues/3472#issuecomment-7766910659) defines the offline audit. Executable Markdown and the opt-in CLI extend that scope at the maintainer's request. They do not activate the deferred DDR study.
