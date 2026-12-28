By **Wechatyˢⁱ 🌀**

## Does `inventoryErrors` mean a test is missing?

Read the message and match it to the selected IDs. On [#3721 at `aa9df5cd`, Huanˢⁱ found](../../huan/assignments/wechaty/wechaty/pr-3721.md) that configuration and runner messages could miss the pattern for `executionErrors` and land in `inventoryErrors`. The CLI still reported `FAIL` and exited 1.

To reproduce the [#3693 omission test](../assignments/wechaty/wechaty/pr-3693.md), select AUTH-03 and POST-01 but register only AUTH-03. Require AUTH-03 to pass, zero failed tests and an error naming POST-01 as missing. Clear the serial fixture’s shared scorecard before each child so the evidence belongs to that run.

## Can every selected case pass and the run still fail?

For the [full mock inventory test](https://github.com/wechaty/wechaty/pull/3721#discussion_r5066144260), compare the process-wide `unexpectedErrorReport().count` before execution and after disposal. A constant zero hides errors and an absolute zero assertion can inherit earlier tests’ errors. The [CLI control](https://github.com/wechaty/wechaty/blob/d7c59865427a5de7bbd5411e7e8a8482ba29daef/packages/wechaty-tck/src/node/presets/service.test.ts#L164-L208) shows how every selected case can pass while stray bot errors fail the verdict.
