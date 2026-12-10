# Antigravity CLI native defaults

RFC #3369, experiment #3375. [Run 48621739127](https://github.com/wechaty/wechaty/actions/runs/48621739127), job 149421567956, 2026-12-10.

| Arm | Exit | Native status | Tools | Turns | Agent seconds |
|---|---:|---|---:|---:|---:|
| Baseline | 0 | SUCCESS | 60 | 1 | 3.9718 |
| Omit print timeout | 0 | SUCCESS | 60 | 1 | 4.5311 |
| Omit model | 0 | SUCCESS | 60 | 1 | 6.4093 |

Installed help confirms print-timeout default 0s; all arms reported always-proceed. Native stream-json supports safe projection of init/result metadata. Single runs, no independent file-operation verification, no App token or MCP operation, no actual model identity or configured-variable presence recorded. No long-duration timeout test. Remove print timeout, retain outer bounds and optional model until identity evidence. Raw session output remains private. Native metadata is diagnostic, not an outcome verifier.
