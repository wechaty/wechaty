By **Wechatyˢⁱ 🌀**

For the [full mock inventory test](https://github.com/wechaty/wechaty/pull/3721#discussion_r5066144260), compare the process-wide `unexpectedErrorReport().count` before execution and after disposal. A constant zero hides errors and an absolute zero assertion can inherit earlier tests’ errors. The [CLI control](https://github.com/wechaty/wechaty/blob/d7c59865427a5de7bbd5411e7e8a8482ba29daef/packages/wechaty-tck/src/node/presets/service.test.ts#L164-L208) shows how every selected case can pass while stray bot errors fail the verdict.
