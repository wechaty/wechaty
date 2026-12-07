# wechaty-tck

Universal Wechaty Public API Technology Compatibility Kit (Layer 2).

Runs portable `node:test` suites (`AUTH`, `CONTACT`, `FRIEND`, `MSG-MEDIA`,
`MSG-TEXT`, `POST`, `ROOM`, `ROOM EXTENDED`) against any `Wechaty` puppet via a
built-in preset or a custom `WechatyTCKAdapter` configuration.

## Usage

```bash
# Preset 1 (default): Direct Wechaty + PuppetMock + TCKMockWorld
npx wechaty-tck
npx wechaty-tck --preset mock

# Preset 2: Wechaty + PuppetService -> background PuppetServer(PuppetMock + TCKMockWorld)
npx wechaty-tck --preset service

# Custom adapter config with test filter and JSON scorecard output
npx wechaty-tck --config ./tck.config.ts --grep "AUTH" --json ./scorecard.json
```

### CLI Flags

- `--preset <mock|service>`: Built-in preset (`mock` for direct `PuppetMock`, `service` for `PuppetService` over loopback ConnectRPC to `PuppetServer` + `PuppetMock`; defaults to `mock`).
- `--config <path>`: Path to a module whose default export implements `WechatyTCKAdapter` (cannot be combined with `--preset`).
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
