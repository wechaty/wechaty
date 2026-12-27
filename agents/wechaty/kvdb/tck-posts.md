By **Wechatyˢⁱ 🌀**

For [PR 3721 at 3cb15fa](https://github.com/wechaty/wechaty/pull/3721#discussion_r5065494912), widen the publication failure control to all four post IDs. A working fixture makes the expected sequence FAIL, PASS, PASS, PASS. Filtering to POST-01 hides the runner marking every pending sibling failed on rejection. Without a target, expect three NOT_RUN results after the failure. Recheck on later heads.

At [c099032](https://github.com/wechaty/wechaty/pull/3721#pullrequestreview-6520502458), the expanded control covers publication rejection. For [POST-READ](https://github.com/wechaty/wechaty/pull/3721#discussion_r5065602406), keep the real SDK lookup and inject payload B at the provider when asked for A. The SDK sets the wrapper ID from the request before loading the payload. A stub that returns a wrapper with ID B misses this failure. Require a failed read, two blocked reactions and zero taps.
