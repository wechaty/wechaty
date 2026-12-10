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

- `--preset <mock|service>`: Prints a standalone preset config (`mock` or `service`) to `stdout` and exits `0` so you can inspect, save, or pipe it into `--config -`. It cannot be combined with `--config`, `--grep`, or `--json`.
- `--config <path | ->`: Path to a module whose default export implements `WechatyTCKAdapter`, or `-` to read the config module from `stdin` (cannot be combined with `--preset`).
- `--grep <regex>`: Regular expression passed to `node:test` `testNamePatterns` to filter tests. Exits non-zero if no tests match.
- `--json <path>`: Writes the JSON scorecard (`adapter`, `passed`, `failed`, `skipped`, `passRatio`, `unexpectedErrors`) to `<path>`.
- `-h`, `--help`: Prints usage to `stdout` and exits `0` without running any suite.
- `--version`: Prints the package version and exits `0`.

Unknown options, positional arguments, missing values, and conflicting options
are usage errors: the CLI prints the reason to `stderr` and exits `2` without
running any suite, so a mistyped `--config` never falls back to the mock preset.
A run exits `1` when a test fails, no test runs, or the run cannot complete.

### Scorecard Semantics

- `Passed`: Tests that ran and passed.
- `Failed`: Tests or suite hooks that failed.
- `Skipped (Unsupported)`: Tests skipped via `UnsupportedError` or missing optional adapter roles/capabilities.
- `Pass Ratio`: `passed / (passed + failed)` (skipped unsupported tests are excluded from the denominator).
- `Unexpected bot errors`: bot `error` events that no test captured, grouped by GError code and message (`unexpectedErrors: { count, groups: [{ code, codeName, message, count }] }` in the JSON). Errors a test captures on purpose (`captureBotError()`) are not counted, and neither are errors emitted before the adapter's `createSession()` resolves. This is **report-only** for now: it does not fail tests or change the exit code. A later step ([wechaty/wechaty#3315](https://github.com/wechaty/wechaty/issues/3315) C1) will fail tests on them and let a test declare the errors it expects.

## Writing an Adapter

Implement `WechatyTCKAdapter` (`src/types.ts`):

- `name`, `timeoutSeconds`, `createSession({ autoLogin })`
- `findResponder(bot)` (required) and optional `findAccepter`, `findDecliner`, `findInitiator`, `friendSearchTarget`, `inboundFriendTarget`, `inviteToRoom`
- `inviteToRoom(room, contact)` makes the bot send `contact` an invitation to `room` that the invitee accepts or declines; it must never add the contact directly. `ROOM-INV-01..02` are skipped without it. The built-in presets implement it with the Puppet SPI's invite-only `roomAdd(roomId, contactId, true)`; in their simulated world Anna accepts invitations and Dave ignores them.
- Optional `onPrompt(prompt, bot)` for human-in-the-loop runs, `sharedBot` / `readOnlyProfile` flags, and `teardown()`
