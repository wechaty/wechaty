# wechaty-tck

Universal Wechaty Public API Technology Compatibility Kit (Layer 2).

Runs portable `node:test` suites (`AUTH`, `MSG-TEXT`, `FRIEND`, `ROOM`) against
any `Wechaty` puppet via a `WechatyTCKAdapter` configuration.

## Usage

```bash
# Default PuppetMock adapter
npx wechaty-tck

# Custom adapter config with test filter and JSON scorecard output
npx wechaty-tck --config ./tck.config.ts --grep "AUTH" --json ./scorecard.json
```

### CLI Flags

- `--config <path>`: Path to a module whose default export implements `WechatyTCKAdapter` (defaults to the built-in `PuppetMock` adapter).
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
