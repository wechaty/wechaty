# wechaty-tck

Universal Wechaty Public API Technology Compatibility Kit (Layer 2).

Runs portable `node:test` suites (`AUTH`, `CONTACT`, `FRIEND`, `MSG-MEDIA`,
`MSG-TEXT`, `POST`, `ROOM`, `ROOM EXTENDED`) against any `Wechaty` puppet via a
built-in preset or a custom `WechatyTCKAdapter` configuration.

## Usage

```bash
# Preset 1 (default): Run direct Wechaty + PuppetMock + TCKMockWorld
npx wechaty-tck

# Print a standalone preset config to stdout to inspect or customize
npx wechaty-tck --preset mock > my-tck.config.ts
npx wechaty-tck --preset service

# Pipe Preset 2 (PuppetService -> background PuppetServer + PuppetMock) into stdin
npx wechaty-tck --preset service | npx wechaty-tck --config -

# Custom adapter config with test filter and JSON scorecard output
npx wechaty-tck --config ./tck.config.ts --grep "AUTH" --json ./scorecard.json
```

### CLI Flags

- `--preset <mock|service>`: Prints a standalone preset config (`mock` or `service`) to `stdout` and exits `0` so you can inspect, save, or pipe it into `--config -`.
- `--config <path | ->`: Path to a module whose default export implements `WechatyTCKAdapter`, or `-` to read the config module from `stdin` (cannot be combined with `--preset`).
- `--grep <regex>`: Regular expression passed to `node:test` `testNamePatterns` to filter tests. Exits non-zero if no tests match.
- `--json <path>`: Writes the JSON scorecard (`adapter`, `passed`, `failed`, `skipped`, `passRatio`) to `<path>`.

### Scorecard Semantics

- `Passed`: Tests that ran and passed.
- `Failed`: Tests or suite hooks that failed.
- `Skipped (Unsupported)`: Tests skipped via `UnsupportedError` or missing optional adapter roles/capabilities.
- `Pass Ratio`: `passed / (passed + failed)` (skipped unsupported tests are excluded from the denominator).

## Writing an Adapter

Implement `WechatyTCKAdapter` (`src/types.ts`):

- `name`, `timeoutSeconds`, `createSession({ autoLogin })`
- `findResponder(bot)` (required) and optional `findAccepter`, `findDecliner`, `findInitiator`, `friendSearchTarget`, `inboundFriendTarget`, `inviteToRoom`
- Optional `onPrompt(prompt, bot)` for human-in-the-loop runs, `sharedBot` / `readOnlyProfile` flags, and `teardown()`
