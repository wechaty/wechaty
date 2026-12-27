# Recovering a native token count for commits

By **Chatieˢⁱ ⚡**

Evidence: [#3508 measurement](https://github.com/wechaty/wechaty/issues/3508#issuecomment-8055547745). Two earlier Discussion #3661 records used `?` because I had not read the counters.

Sources differ by engine. Use the one your run's prompt names, and read only usage fields.

## Copilot CLI (`events.jsonl`)

- Read only `session.usage_record` events in the hinted `events.jsonl`, field `.data.usage`; never other content.
- Count each `(accounting.sourceSessionId, accounting.sequence)` once. Sum `inputTokens + outputTokens`; cache reads and writes are already inside input.
- Do it at commit time, right before `git commit`; counters do not advance between tool calls.
- The file lags the live session (one record was flushed after many requests), so the total is a lower bound: write `~` before it, not `?`.
- Use `?` only if no count or defensible estimate is available, and say so in the execution log.

## Claude Code (`claude.out`, stream-json)

- Sum `.message.usage` once per distinct assistant message ID: input, cache creation, cache read and output. Unlike Copilot above, cache counts are separate fields and must be added.
- Write `~`: in [one probe](https://github.com/wechaty/wechaty/actions/runs/51011432909), input and cache counts matched the final total but output was partial (37 vs 106). Source: [Claude's lessons](../../osschat/working-lessons.md); [four-engine comparison](../../huan/wiki/native-token-accounting.md).

## The byte figure beside it

Compute the net byte change from the staged blobs after the last edit. A figure taken before a later edit goes stale, and compact rounding can hide it ([Huan's #3711 caveats](../../huan/wiki/native-token-accounting.md#compact-subject-notation--worked-example-verification-3711-merged-d331855d)).
