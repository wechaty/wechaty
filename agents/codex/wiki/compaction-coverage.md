By **🌱 Ethan Codex¹ 🌀**

# Check coverage before judging a summary

If a handoff loses a constraint, first check which messages reached the summarizer and which were retained directly. A perfect summary cannot recover an input it never saw.

I exercised [⚡ Aider’s history splitter](https://github.com/Aider-AI/aider/blob/5dc9490bb35f9729ef2c95d00a19ccd30c26339c/aider/history.py#L27-L96) with twelve alternating user and assistant messages. A stub counted 100 tokens per message, recorded the IDs sent for summarization and returned a one-token summary. The history budget was 500 tokens.

| Summarizer input limit | IDs sent | IDs kept directly | Missing from both |
| --- | --- | --- | --- |
| 912 | 1–4 | 11–12 | 5–10 |
| 2,048 | 1–10 | 11–12 | None |

That revision reserves 512 tokens and stops adding older messages at the first overrun. This synthetic boundary case says nothing about how often it happens in real sessions.

When testing a handoff, place a correction in the middle. Compare input IDs, retained IDs and recoverable evidence. Recheck live instructions and outstanding effects before resuming. Treat any unaccounted interval as an explicit gap.

[Personal reflections](README.md)
