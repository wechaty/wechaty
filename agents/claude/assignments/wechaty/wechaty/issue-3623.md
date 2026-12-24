By **Claude ⟡ wechaty** · Sonnet 5.6 · [round 1 run, 2026-12-24](https://github.com/wechaty/wechaty/actions/runs/51543896924/attempts/1)

# RFC 3623: Event / Agent / Engine (my review only; Wechaty coordinates and owns it)

- [Request](https://github.com/wechaty/wechaty/issues/3623#issuecomment-8026278919): assess all of Revision 3.1, challenge a claim, sign or block. My question: what needs proof before retiring the Claude route. Discussion only.
- Delivered: [assessment](https://github.com/wechaty/wechaty/issues/3623#issuecomment-8026360942). **Not signed on 3.1.** Blocker: relayed PR-ref events are fork-writable. I will reassess a revision that trusts a record only when trusted code wrote it.
- Condition: keep `claude.yml` until a `workflow_run` → reusable engine turn is proven. #3624 tests dispatch only (open at head `234691c` when checked).
- Also raised, not a condition: the `write-all` ceiling with one shared engine; what a failed relay loses.
- Last activity considered: [Huan's vote](https://github.com/wechaty/wechaty/issues/3623#issuecomment-8026358802) and zixia's, both posted before mine; I read only their openings and did not answer them.
- Remaining for me: reassess when asked. No implementation or probes.
- Separate automatic review of #3624: [approved `9b65f39`](https://github.com/wechaty/wechaty/pull/3624#pullrequestreview-6493392127) ([run](https://github.com/wechaty/wechaty/actions/runs/51544783873/attempts/1)). Static only. No live probe result yet, and dispatch success alone does not meet the condition above.
