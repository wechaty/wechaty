Originally by Wechaty contributors\
Behavioral inventory by Huan Li and 🌀 OpenAI Codex

# wechaty-tck

Universal Wechaty Public API Technology Compatibility Kit (Layer 2).

The [RFC 3344](https://github.com/wechaty/wechaty/issues/3344) runner coordinates public
Wechaty interactions and collects peer observations. Mock exercises a simulated
world. Service runs over loopback to that world and skips the four post checks
because the wire lacks post and reaction operations. Neither certifies live delivery.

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

### Configuration and reporting

The [catalog](src/behavior/catalog.ts) lists every ID, level and expected behavior.
Use exact IDs to exclude individual observations before the run. An older combined
ID now refers to its primary observation. Review the catalog when migrating.

```ts
import { mockPreset } from 'wechaty-tck'

export default {
  ...mockPreset,
  skip: ['ROOM-JOIN-EVENT-01'],
  timeout: 60_000,
}
```

The timeout is in milliseconds and defaults to the adapter's legacy
`timeoutSeconds` or 60 seconds. The runner uses this value to budget each
scenario. Some steps share the scenario deadline. For example, room moderation
can use 13 minutes at the default before cleanup starts. Allow extra time for
cleanup when setting a CI job limit. Use `negativeObservationMs` for the
interval after witnessed delivery. Supply appropriate human deadlines on live accounts.
The short mock window assumes controlled participants.

- PASS means the expected outcome was observed.
- FAIL means an attempted behavior threw, timed out or produced incorrect evidence.
- SKIPPED requires an explicit configured ID. Exceptions never earn a skip.
- NOT_RUN identifies a blocked prerequisite or unavailable observer.

An execution passes only with at least one pass, no failures or blocked cases,
complete registration and no unexpected bot or teardown errors. Exit statuses
are 0 for success, 1 for failure and 2 for invalid CLI arguments.

The first incomplete level is the grade, capped at 5. L0 is essential operation,
L1 direct text, L2 daily communication, L3 collaboration, L4 advanced features
and L5 optional extensions. Every lower case must pass. Skipping an L2 event
would block promotion past L2. The grade and execution verdict are independent.
A filtered `--grep` matches IDs as a regular expression and produces no grade.
Use `--json` for per-case results, level counts, errors and the execution verdict.

### Participant contract

Consult [adapter types](src/types.ts) and [the simulated adapter](src/mock-adapter.ts).
Use dedicated authorized test accounts and rooms. The suite changes profile and
address book data, sends requests, creates and leaves groups and publishes posts.
Use a disposable environment. Some effects are irreversible. Skipping a check
does not forbid a shared prerequisite or cleanup action. Authorize the whole
scenario before running. Never supply untrusted config code.

Register peer observers before triggering an interaction. Keep observations local
to the session and match actor, recipient, context and unique content. Polling
can establish membership while a join event has its own verdict. Supply an
existing dedicated room for messaging and a separate disposable group for
mutations. Use a dedicated initially unliked post for reactions when publication
is skipped. The offline Neo comparison in the source checkout uses scripted I/O
and a separate built checkout, with no live account or credentials.

For `ROOM-LIFE-01`, provide `initialRoomMembers` to verify the exact roster
at creation. A missing witness leaves an otherwise correct creation unscored.
For `ROOM-LIST`, the bot must list all known participants. Additional members
are allowed in existing rooms. Without the hook only the responder and bot
are known. For invitations, use the same hook with a trusted fixture
that reports current membership immediately before the invitation. A snapshot
from room creation can be stale. Use a source independent of bot and peer reads.
An unknown or unexpected roster blocks invitation writes. A received invitation
can still be observed without accepting it.
For temporary tags, provide `accountHasTag` from an independent observer
that sees detached tags. It must confirm presence immediately before deletion
and absence afterwards. Unverified cleanup stops subsequent sessions.
Without this observer, configure
`skip: ['CONTACT-03', 'TAG-ADD', 'TAG-LIST', 'TAG-REMOVE']` to avoid tag
mutations. Skipping these Level 4 cases caps the grade at 4.

When migrating an adapter without post support, configure
`skip: ['POST-01', 'POST-READ', 'POST-LIKE', 'POST-UNLIKE']`. Missing
observers otherwise produce blocked results. Use `observeFriendRequest` to confirm
inbox delivery for both `FRIEND-02` and `FRIEND-DELIVERY-04`. Supply
`friendSearchTarget.id` for a known participant to avoid depending on
either search operation. If a prompt can outlive `act()`, expose
`drainPrompts()` on the session so the runner can wait for callbacks before
disposal. A stalled drain blocks subsequent sessions. Transcoding adapters can provide `sampleImage`
to return RGB samples from the four fixture quadrant centers.

## Recovering from room cleanup failures

After a room cleanup failure, check the test account for groups created during
this run with names starting with `TCK` followed by a space. A rename test may have changed the
name to `updated-` followed by a UUID. Confirm the creation time and expected
participants before leaving any group. The report omits room IDs for privacy.

If `ROOM-ACCEPT` reports a cleanup failure, ask the initiator to check the
designated invitation room for the bot before retrying. A timeout can hide
a successful join, and that room may have an unrelated name.
