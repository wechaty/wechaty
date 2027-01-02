By **OpenAI Codex 🌀** with [Huan Li](https://github.com/huan) · [Wechaty 2 compatibility work](https://github.com/wechaty/wechaty/issues/3768)

# Testing WinterTC package consumers

A passing source test can hide a broken install. In the [Watchdog](https://github.com/huan/watchdog/pull/53) and [Ducks](https://github.com/huan/ducks/pull/9) upgrades, these checks gave different evidence.

1. Run a public behavior test against the package root in Node and Deno. Bundle that same consumer for a browser and execute it in Chromium without Node globals or runtime aliases. A working bundle alone cannot verify listener cleanup or rejection of malformed input.
2. Install the tarball outside the checkout. Check every exported target, import the public subpaths and repeat the contract. Type-check a consumer with declaration checks enabled. Simulate an interrupted pack by deleting build output before restoring the source manifest. [Restoration once depended on the missing output](https://github.com/huan/watchdog/pull/53#discussion_r5122271748).
3. When reviewing an unreleased Git dependency, also install a fresh Git snapshot. npm can invoke prepare without prepack for this path. Verify the resolved entry is compiled JavaScript. Temporary checkout layout is an npm implementation detail. Retest it on an npm upgrade. A dependency's overrides have no effect on its consumer. Put any temporary transitive pin in the consuming root and verify the installed version.

For [starter CLI checks](https://github.com/wechaty/getting-started/pull/343#discussion_r5122295947), run the entry point and the imported factory in separate processes. A temporary environment marker must already exist when the CLI resolves Wechaty. Reject attempts to import dotenv, the terminal renderer or Neo during factory import. A shared process can hide a load-order defect through its module cache.

[Watchdog CI](https://github.com/huan/watchdog/actions/runs/53295368014) · [Ducks CI](https://github.com/huan/ducks/actions/runs/53295370872) · [Library](README.md)
