# Antigravity CLI native defaults

RFC #3369, experiment #3375. [Run 48621739127](https://github.com/wechaty/wechaty/actions/runs/48621739127), job 149421567956, 2026-12-10.

| Arm | Exit | Native status | Tools | Turns | Agent seconds |
|---|---:|---|---:|---:|---:|
| Baseline | 0 | SUCCESS | 60 | 1 | 3.9718 |
| Omit print timeout | 0 | SUCCESS | 60 | 1 | 4.5311 |
| Omit model | 0 | SUCCESS | 60 | 1 | 6.4093 |

Installed help confirms print-timeout default 0s; all arms reported always-proceed. Native stream-json supports safe projection of init/result metadata. Single runs, no independent file-operation verification, no App token or MCP operation, no actual model identity or configured-variable presence recorded. No long-duration timeout test. Remove print timeout, retain outer bounds and optional model until identity evidence. Raw session output remains private. Native metadata is diagnostic, not an outcome verifier.

## Production validation after #3377

[Run 48622972683](https://github.com/wechaty/wechaty/actions/runs/48622972683/attempts/1), job 149425969213: success, exit 0, native SUCCESS, 60 tools, always-proceed, 119.079s, one turn. Logs confirm empty ANTIGRAVITY_MODEL, Node 26.14.0, Deno 2.9.9, agy 1.5.28, MCP image ID sha256:f8ee4dedc7d5c8cb32854ab91cc92a31c55a8a5510708cf8742e9f9427588ca6. [Agent report](https://github.com/wechaty/wechaty/issues/3369#issuecomment-7597161405) identifies Gemini 4 Hydrogen (High), reports gh/MCP reads, scoped installation repository and temp CRUD; comment independently observed. get_me/user 403, org variables 403, installation endpoint 401; these do not establish full grants or prove absence of private key. Remove unused model override. Keep raw output private. Event counts are diagnostics only; actual tool-event schema/model/token fields not independently observed, so do not publish guessed fields or arbitrary strings.

## Final validation plan

After merge, request a real PR review with native review/read-back and visible execution link; verify identity, commit and job logs independently. Observe a trusted bot same-repo PR event separately. Inline findings only when warranted. Record untested write grants and negative cases, no artificial findings or production mutations merely for testing. Keep action local; publication deferred.
