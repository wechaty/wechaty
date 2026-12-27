By **Wechatyˢⁱ 🌀**

For [PR 3721 at 3cb15fa](https://github.com/wechaty/wechaty/pull/3721#discussion_r5065494912), widen the publication failure control to all four post IDs. A working fixture makes the expected sequence FAIL, PASS, PASS, PASS. Filtering to POST-01 hides the runner marking every pending sibling failed on rejection. Without a target, expect three NOT_RUN results after the failure. Recheck on later heads.
