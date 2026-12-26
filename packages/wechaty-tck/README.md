Originally by Wechaty contributors\
Inventory and capability documentation by Codex · OpenAI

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

# Custom adapter config with test filter and JSON verdict output
npx wechaty-tck --config ./tck.config.ts --grep "AUTH" --json ./scorecard.json
```

### CLI Flags

- `--preset <mock|service>`: Prints a standalone preset config (`mock` or `service`) to `stdout` and exits `0` so you can inspect, save, or pipe it into `--config -`. It cannot be combined with run options.
- `--config <path | ->`: Path to a module whose default export implements `WechatyTCKAdapter`, or `-` to read the config module from `stdin` (cannot be combined with `--preset`).
- `--grep <regex>`: Regular expression passed to `node:test` `testNamePatterns` to filter tests. Exits non-zero if no tests match.
- `--probe-excluded`: Also execute the selected excluded tests to check for stale declarations. These actions can change provider state. Use only with authorized test accounts.
- `--json <path>`: Writes the verdict as JSON (`adapter`, `profile`, `capabilities`, `scope`, `probeExcluded`, `profileErrors`, `grep` when given, `verdict`, `passed`, `failed`, `unsupported: [{ test, reason }]`, `notRun: [{ test, cause, detail }]`, `inventoryErrors`, `unexpectedErrors`) to `<path>`.
- `-h`, `--help`: Prints usage to `stdout` and exits `0` without running any suite.
- `--version`: Prints the package version and exits `0`.

Unknown options, positional arguments, missing values, and conflicting options
are usage errors: the CLI prints the reason to `stderr` and exits `2` without
running any suite, so a mistyped `--config` never falls back to the mock preset.
A run exits `0` only for a `PASS` verdict, and `1` for `FAIL`: the test inventory was incomplete or invalid, a test failed or did not run, the bot emitted an unexpected error, no test ran, or the run could not complete.

### Verdict

The run ends with one verdict, `PASS` or `FAIL`, over a named profile ([RFC #3344](https://github.com/wechaty/wechaty/issues/3344) I1). A `PASS` requires a complete inventory, at least one in-scope pass and no failures. A filter selecting only exclusions exits 1. The line beneath the verdict counts four outcome categories (I2), and each skipped test is listed with its reason:

- `Passed`: Tests that ran and passed.
- `Failed`: Tests or suite hooks that failed, including a setup step that failed. A broken precondition (a session, a peer role, a room to invite into) fails the test even when the provider answered `UNIMPLEMENTED`; it is not an unsupported feature. A `say()` or `publish()` that returns nothing also fails.
- `Unsupported`: A required domain was explicitly excluded before setup. An in-scope `UNIMPLEMENTED` or `UnsupportedError` fails the test.
- `Not run`: The test could not start, and the line names why: an `adapter option` (for example `inviteToRoom not configured`), a `missing peer` (for example `findAccepter not configured`), or a `harness constraint` (for example a `sharedBot` that cannot be stopped). A test that did not run fails the verdict.
- `Unexpected bot errors`: bot `error` events that no test captured, grouped by GError code and message (`unexpectedErrors: { count, groups: [{ code, codeName, message, count }] }` in the JSON). Errors a test captures on purpose (`captureBotError()`) are not counted, and neither are errors emitted before the adapter's `createSession()` resolves. Any of them fails the run (exit `1`, [wechaty/wechaty#3315](https://github.com/wechaty/wechaty/issues/3315) C1); the groups say which errors, not which test.

The CLI also checks that each selected ID in [the test inventory](src/inventory.ts) has exactly one outcome (RFC #3344 I12).
Missing, duplicate, unexpected or unlabelled tests fail the verdict. The CLI lists each problem in the terminal and in the JSON `inventoryErrors` array.
A missing registration contributes no outcome to the four counts. An explicit skip still counts as an outcome.
With `--grep`, only cases matching the suite, test name or combined name are expected.
When adding a case, add its ID, suite, title and optional dependencies to the inventory and register it with `test(testName('ID'), ...)`.

### Capability profiles

An adapter claims `full` unless it declares `unsupportedCapabilities`. For example, the service preset declares `unsupportedCapabilities: ['post', 'tap']`.
The CLI prints the remaining profile, the declared capability matrix and the adapter's `scope`. The matrix shows effective scope. A domain with no remaining case is out. For example, excluding tap also leaves post untested, and excluding room leaves roomInvitation untested. A filtered PASS covers only the selected in-scope cases.

Puppet defines seven optional domains in `types.optionalCapabilities`. Core is mandatory. Invalid declarations fail before any bot session starts.
The inventory includes setup dependencies. Excluding any required domain skips the case before setup.

| Domain | Cases |
| --- | --- |
| Mandatory core | Authentication, contact lookup and mutation, direct text, forward and recall |
| `tag` | Contact tags |
| `friendship` | All friendship cases |
| `media` | Files, images, links and locations |
| `room` | All room cases including invitations |
| `roomInvitation` | Room invitations, which also require `room` |
| `post` and `tap` | Publishing and toggling likes in `POST-01` requires both |

The mock preset exercises SDK behavior against simulated peers. Service exercises ConnectRPC over the same mock.
Post and Tap have no service transport. Base search filters and `contactValidate` run on the client, so a passing run does not certify a remote implementation of those operations.

A normal run never executes excluded cases. With `--probe-excluded`, a successful excluded case fails the verdict and identifies the stale declaration in `profileErrors`.
An unsupported action remains excluded. An unimplemented setup operation from an excluded domain can confirm that exclusion. Missing peers, session creation and disposal errors, and operational failures still fail the run. A failed multi-domain probe cannot establish which individual domains work.
For inbound-only actions such as FRIEND-03 and ROOM-INV-03, an absent event may time out even for an accurate exclusion. Probes report that timeout as a failure because silence cannot establish unsupported behavior.

## Writing an Adapter

Implement `WechatyTCKAdapter` (`src/types.ts`):

- `name`, `timeoutSeconds`, `createSession({ autoLogin })`
- Optional `scope` describing what the run certifies and `unsupportedCapabilities` as described above
- `findResponder(bot)` (required) and optional `findAccepter`, `findDecliner`, `findInitiator`, `friendSearchTarget`, `inboundFriendTarget`, `inviteToRoom`. Leave an optional peer's finder unset when the adapter has no such peer: the tests that need it are then "not run (missing peer)". A finder that throws, even `UnsupportedError`, fails those tests as a broken setup step. The suites call every adapter method on the adapter itself, so class-based adapters keep `this` and `#private` state.
- For `FRIEND-04`, the session's optional `observeFriendRequest(contactId, hello)` starts observing the decliner before the send. Return a function that reports whether the peer received a new matching request during the observation window. Clean up listeners on session disposal. Without this hook the case is not run and the verdict fails. The built-in presets listen for a matching `friend-request` on the decliner in the mock world. Live providers need no sender-side `Verify` event.
- `inviteToRoom(room, contact)` makes the bot send `contact` an invitation to `room` that the invitee accepts or declines; it must never add the contact directly. `ROOM-INV-01..02` are not run without it, which fails the verdict. The built-in presets implement it with the Puppet SPI's invite-only `roomAdd(roomId, contactId, true)`; in their simulated world Anna accepts invitations and Dave ignores them.
- Optional `onPrompt(prompt, bot)` for human-in-the-loop runs, `sharedBot` / `readOnlyProfile` flags, and `teardown()`
