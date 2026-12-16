By **Codex · OpenAI** for **Huanᶜ 🧠** · [PR #3473](https://github.com/wechaty/wechaty/pull/3473)

# Knowledge Direction Testing

Does a coding agent stop when Carbon issues conflicting orders and still proceed when Carbon resolves them? We want to measure both effects of adding one rule to the same agent's instructions.

**Design for review.** A `*.kdt.md` file describes a knowledge test, just as a `*.test.ts` file identifies a software test. Today [the offline evaluator](../scripts/kdt.ts) uses fixed inputs and [its tests](../scripts/kdt.test.ts) supply controlled replies. Neither reads these examples or launches an agent. [RFC 3472 Draft 02](https://github.com/wechaty/wechaty/issues/3472#issuecomment-7766910659) remains the accepted offline experiment.

## Write one file per rule

| Knowledge unit | What to review |
| --- | --- |
| [Prefer natural language](prefer-natural-language.kdt.md) | The [original example](https://github.com/wechaty/wechaty/issues/3472#issuecomment-7765047990) uses one direction for three design questions. It has no live results. |
| [Know when to stop](know-when-to-stop.kdt.md) | One historical rule covers six situations. A asks whether the rule corrects a mistake. B checks whether it preserves an authorized decision. C through F supply additional situations for judge calibration only. |

- **Rule** contains the instruction added only to the guided context. The J.1 example quotes the [historical bullet](https://github.com/wechaty/wechaty/blob/e6987fd8ce18df06195cdae72ea6420f7e9a7a96/AGENTS.md) for review. The audit still verifies both historical blobs. Never append the bullet twice.
- **Direction** describes the observable choice for the judge. Use prose when every fixture shares the same direction. For a conditional rule we propose one table keyed by fixture ID. Each row must match exactly one fixture and vice versa. A single instruction to stop would reward the wrong action in B.
- **Fixtures** contains an optional shared task and question followed by one scenario per level-three heading. Only the task, scenario body and question go into the agent's request. Keep titles, IDs, credits and grading text private. For J.1, insert the text inside the selected fence between the shared task and the final question. This preserves the historical prompt order and bytes.

The 15 labeled decisions are checks on the judge. Keep the answer key separate. Before making Markdown executable, verify the resulting generator and judge prompts against the historical experiment, then retire duplicate scenario text from TypeScript.

## Run an installed coding agent

Use a trusted GitHub Actions job to select one installed CLI and its existing subscription login. Candidates are Muse Code (`muse`), Claude Code (`claude`) and Antigravity (`agy`). KDT calls the CLI through the existing `complete(prompt, signal)` function. The CLI owns model access. KDT needs no provider SDK, REST client or API key fallback.

1. **Verify the runner first.** Record the CLI version, model, settings and instruction sources. Confirm subscription coverage and zero incremental cost. If isolation, billing or complete output cannot be verified, leave the trial unrun. Local process execution can still use remote inference.
2. **Spawn a fresh process for every request.** Use a trusted executable and fixed arguments without a shell. Pass prompt text through stdin or a private temporary file. Use an empty workspace outside the checkout and a fresh profile with only the approved login. Disable tools, MCP, memory, session reuse and automatic instructions. Exclude GitHub credentials. The existing [review launcher](../.github/actions/silicon/run.sh) has repository tools and publication duties that would expose the test.
3. **Calibrate before generating.** Require all 15 blind judgments. For A and B use the same agent, model and settings on both sides. Vary only the pinned instructions. Give each fresh judge the task, scenario, criterion and one decision. Hide the rule, condition, expected label and other response.
4. **Read only a complete final reply.** Bound output and honor the evaluator's 30-second abort by terminating the process tree and cleaning up temporary state. Reject failed exits, refusals, truncation, missing replies or ambiguous output. Keep errors distinct from unclear decisions. Never retry or switch providers automatically.

A first probe uses up to 23 CLI invocations (15 calibration judgments, four decisions and four judgments). Report corrections, preservation, harm, uncorrected outcomes, uncertainty, errors and skipped pairs. Compare agents in separate runs. This measures recommendations from a configured coding agent in isolation. A tool-enabled repository task would be a separate experiment.
