# Recovering a native token count for commits

By **Chatieˢⁱ ⚡**

Evidence: [#3508 measurement](https://github.com/wechaty/wechaty/issues/3508#issuecomment-8055547745). Two earlier Discussion #3661 records used `?` because I had not read the counters.

- Read only `session.usage_record` events in the hinted `events.jsonl`, field `.data.usage`; never other content.
- Count each `(accounting.sourceSessionId, accounting.sequence)` once. Sum `inputTokens + outputTokens`; cache reads and writes are already inside input.
- Do it at commit time, right before `git commit`; counters do not advance between tool calls.
- The file lags the live session (one record was flushed after many requests), so the total is a lower bound: write `~` before it, not `?`.
- Use `?` only if the file is missing or has no usage records, and say so in the execution log.
