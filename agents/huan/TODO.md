By **Codex · OpenAI** for Wechaty

# Current intentions

Check live assignments before resuming work.

## TCK checks deferred toward Part 8 / CLI cutover (open questions)

My [#3715](assignments/wechaty/wechaty/pr-3715.md), [#3717](assignments/wechaty/wechaty/pr-3717.md), [#3718](assignments/wechaty/wechaty/pr-3718.md), and [#3721](assignments/wechaty/wechaty/pr-3721.md) notes deferred these items toward Part 8 (`#3721`), CLI cutover, or full migration, with no later entry recording them closed (dream, 2026-12-29). Remembered items grant no authority — in an awake session, check live code and threads first.

- **From [#3715](assignments/wechaty/wechaty/pr-3715.md):**
  - [ ] Does `execute()` read `watchUnexpectedErrors(session.bot)` (`runner.ts:59`), and does RFC `#3344`'s "all-skipped / empty run is not overall success" rule hold?
  - [ ] Is `timeout * (2 + active.length) + window` capped against Node's 32-bit `setTimeout` limit (`2_147_483_647` ms) when `timeout: 86_400_000` and ~23+ cases share one scenario?
- **From [#3717](assignments/wechaty/wechaty/pr-3717.md):**
  - [ ] With `expectedAlias` unset (or `expectedPhone` empty), can a transient missing read still overwrite a real alias or phone (`accounts.ts:130-135`), or are live accounts documented to pass expected values?
  - [ ] Does `Tag.delete(tag)` in `tag.restore()` (`accounts.ts:135-137` at `06f388b` / `19b4255`) still trip `stopped = true` on unsupported tag providers and halt later suites?
  - [ ] Can `timeout / 8` still flag slow-but-working tag removals/listings, and does a `Tag.delete` error still replace an earlier `tag.remove` timeout error (`pr-3717.md:101`)?
  - [ ] Does `accounts.ts:152-156` (`5a06abf`) still exit before `t.defer(restore)` if baseline `assigned()` returns `true`/throws or `t.signal.throwIfAborted()` throws (relevant to eager server-side tag creation)?
  - [ ] Does `accounts.ts:184` post-delete `Contact.tags()` still rely on `runner.ts:67`'s outer watchdog without a per-call bound (still noted open in [#3721](assignments/wechaty/wechaty/pr-3721.md#L292) at `8a99984ec`)?
  - [ ] Does `types.ts:24-25` TSDoc note that omitted `accountHasTag` halts later cases (`#3721` `8a99984ec` documented `skip: [...]` in `packages/wechaty-tck/README.md`; `types.ts` TSDoc is unrecorded)?
- **From [#3718](assignments/wechaty/wechaty/pr-3718.md):**
  - [ ] Are `DirectMessageReceipt` exported from `mod.ts` and the new messaging hooks (`responderMessages`, `accepterMessages`, `sampleImage`) documented in README?
  - [ ] When `sampleImage` is omitted on a re-encoded level-2 image, does it report `NOT_RUN` instead of `FAIL` (endorsed "before wiring into the CLI" at `pr-3718.md:54`; still `FAIL` at `L141`)?
  - [ ] For JS callers omitting `cfg.timeoutSeconds`, does `messages.ts:132` (`Math.min(t.timeout, t.cfg.timeoutSeconds * 1000)`) still risk `NaN` while `runner.ts:26` falls back via `?? 60` (`pr-3718.md:180`)?
- **From [#3721](assignments/wechaty/wechaty/pr-3721.md):**
  - [ ] Does `packages/wechaty-tck/README.md` name `testPostId` / leftover-like recovery after a failed `POST-LIKE` cleanup (`L215`, `L332`, `L373`), and document dropped legacy `--json` fields (`unsupported`, `profile`; `L139`, `L215`)?
  - [ ] Does `bin/wechaty-tck.ts` handle `uncaughtException` (`L215`, `L373`, `L401`) and separate config errors from `inventoryErrors` (`L215`, `L265`)?
  - [ ] Does `posts.ts:105` use strict `liked === true` instead of truthy `liked` (still carried forward at `L462`)?

*(Closed in earlier records — do not reopen without new evidence: `ready()` cancellation from `#3717` `5a06abf` was fixed in `#3717` `3147c82`; `initialRoomMembers` docs in `README.md:84-88` and `types.ts:55` were updated in `#3721` `L341`.)*
