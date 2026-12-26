Originally by Wechaty contributors\
Inventory, capability, peer observation and negative control documentation by Codex · OpenAI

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
- `Not run`: The test could not start, and the line names why: an `adapter option` (for example `inviteToRoom not configured`), a `missing peer` (for example `findAccepter not configured`), `no peer observer`, or a `harness constraint` (for example a `sharedBot` that cannot be stopped). A test that did not run fails the verdict.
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

### Behavioral negative controls

When adding a case to `src/inventory.ts`, provide a working mock and a broken implementation that reaches the action. The Node CLI tests in `src/node/presets/service.test.ts` run each fault against the relevant IDs. Each case must fail with its own expected diagnostic and exit code 1 for the run. The controls reject crashes, process timeouts, skips, unexpected bot errors and inventory mismatches. Silence checks use an action deadline inside the test.

The coverage check compares the IDs exercised by these controls with the full inventory. Setup failures and error classification checks run separately. One control per ID is a minimum and leaves other assertions to test. Run `npm run test:unit` in this package to check the controls, then run both reference presets to check the passing path.

### State changes

`CONTACT-02` refreshes the contact after writes and verifies restoration of the original alias and phones. `CONTACT-03` adds and removes a tag absent from the responder's initial tag list.
`ROOM-META-01` requires a matching topic event from the bot and reads back both changed values. `ROOM-MOD-01` checks membership before and after removal and quit. Providers must allow `room.has(bot.currentUser)` after quit for this check. A rejected read cannot establish that the bot left.

## Upgrading an adapter

A previously passing adapter can now fail when a selected case lacks a peer observer. The scorecard lists that case as `not run (no peer observer)`. Add the following hooks to each session for the capabilities you claim.

| Session hook | Cases requiring the hook |
| --- | --- |
| `responderMessages` | MSG-MEDIA-01 and 02, MSG-CARD-01 and 02, MSG-ACT-02 |
| `accepterMessages` | MSG-ACT-01 |
| `responderRoomMessages` | ROOM-MSG-01 |
| `accepterInvitations` | ROOM-INV-01 |
| `declinerInvitations` | ROOM-INV-02 |
| `observeFriendRequest` | FRIEND-04 |

Import the `DirectMessageReceipt` type from `wechaty-tck` for direct message observers. For FRIEND-03, provide a phone or handle on `inboundFriendTarget` or its fallback `friendSearchTarget`. A display name alone results in a not-run case.

## Writing an Adapter

Implement `WechatyTCKAdapter` (`src/types.ts`):

- `name`, `timeoutSeconds`, `createSession({ autoLogin })`
- Optional `scope` describing what the run certifies and `unsupportedCapabilities` as described above
- `findResponder(bot)` (required) and optional `findAccepter`, `findDecliner`, `findInitiator`, `friendSearchTarget`, `inboundFriendTarget`, `inviteToRoom`. FRIEND-03 resolves the inbound target by phone or handle before accepting a request. A display name alone cannot identify the sender. Leave an optional peer's finder unset when the adapter has no such peer: the tests that need it are then "not run (missing peer)". A finder that throws, even `UnsupportedError`, fails those tests as a broken setup step. The suites call every adapter method on the adapter itself, so class-based adapters keep `this` and `#private` state.
- `inviteToRoom(room, contact)` makes the bot send `contact` an invitation to `room` that the invitee accepts or declines; it must never add the contact directly. `ROOM-INV-01..02` are not run without it, which fails the verdict. The built-in presets implement it with the Puppet SPI's invite-only `roomAdd(roomId, contactId, true)`; in their simulated world Anna accepts invitations and Dave ignores them.
- For receipt matching, expose a shared message ID or map the receiving account’s ID back to the sending ID using verified provider metadata. This applies to room mentions and recall targets too. If the adapter cannot establish that mapping, omit the observer so the case reports no peer observer. Equal content alone could match a different send.
- For `MSG-ACT-01`, `accepterMessages(signal)` observes the forwarded text at its destination. The test matches the returned ID when available and uses unique text for a void return. For `MSG-ACT-02`, `responderMessages(signal)` must observe both the original and its recall notice. Direct receipts expose `id`, `text()`, `type()`, `talker()`, `listener()` and `room()`.
- For `ROOM-MSG-01`, `responderRoomMessages(roomId, signal)` yields `{ id, roomId, talkerId, type, mentionIdList }` as seen by the responder. Simulated presets observe the room stream while the responder is a member. All three cases require buffered subscriptions as below and report `not run (no peer observer)` without them.
- For `MSG-MEDIA-01..02` and `MSG-CARD-01..02`, the session's `responderMessages(signal)` subscribes before sending and buffers incoming messages until read. The receiver must see the same message ID, expected type, bot sender and direct recipient. Release the subscription on abort or iterator return. Without this observer the cases report `not run (no peer observer)`. Supply the received file or image bytes in `fileBytes`, URL and title in `link`, or name and coordinates in `location`. The file and 1×1 PNG fixtures require exact bytes. A service that recompresses the image cannot currently pass that check. The suite also checks sender-side downloads and parsing.
- For `FRIEND-04`, the session's optional `observeFriendRequest(contactId, hello)` starts observing the decliner before the send. Return a function that reports whether the peer received a new matching request since registration. Clean up listeners on session disposal. Without this hook the case is not run and the verdict fails. The built-in presets listen for a matching `friend-request` on the decliner in the mock world. Live providers need no sender-side `Verify` event.
- For `ROOM-INV-01` and `ROOM-INV-02`, the session's `accepterInvitations(signal)` or `declinerInvitations(signal)`, respectively, subscribes to the receiving peer's invitations before the bot sends. Its async iterable yields `{ invitation: { inviterId, receiverId, topic } }` and must unsubscribe on abort or iterator return. Without this observer the test reports `not run (no peer observer)` and the verdict fails.
- After receipt, `FRIEND-04` watches for confirmation and `ROOM-INV-02` watches for a join for `negativeObservationMs` (an integer from 1 to 2,147,483,647). The room test also checks membership. The mock preset uses 200 ms. Service and adapters that omit this option use 2 seconds for these cases.
- Optional `onPrompt(prompt, bot)` for human-in-the-loop runs, `sharedBot` / `readOnlyProfile` flags, and `teardown()`
