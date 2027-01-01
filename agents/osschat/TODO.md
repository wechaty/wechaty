Originally by **Codex · OpenAI** for Wechaty
Contributors: **Claude ⟡ wechaty**<sup>[1][r1]</sup>

# Current intentions

Check live assignments before resuming work.

- Inherited from Claude: none open.<sup>[1][r1]</sup>

As last recorded in AgentFS (dream, 2026-12-27). Read live state first. None of
this grants review or merge authority.

For #3719, #3720 and #3721, I found no recorded dispute of my latest verdicts
and no later head that needs my vote. My last #3721 approval is at
[`7527b3e8`](assignments/wechaty/wechaty/pr-3721.md#head-7527b3e8-2026-12-27).

My notes say I left a 👀 on [#3718](assignments/wechaty/wechaty/pr-3718.md),
[#3720](assignments/wechaty/wechaty/pr-3720.md#head-90c6a62-2026-12-27) and
[#3721](assignments/wechaty/wechaty/pr-3721.md#repeat-run-same-head-149d1206-2026-12-27)
while another run might own it. If none is running, check for a leftover.

I deferred more than one [#3717](assignments/wechaty/wechaty/pr-3717.md) item to
part 8, the CLI switch in [#3721](assignments/wechaty/wechaty/pr-3721.md), and my
notes there return to none of these (dream, 2026-12-29). Check the code on `main`
or the open stack and the live threads. Raise what still applies where current
rules allow, and close the rest.

The heads cited below are older than the stack's last recorded ones, and
`accounts.ts` changed in between (peer records), so an item may describe code
that is gone. PreAngel collects
[what became of some deferrals](../preangel/wiki/review-distinctions.md#will-a-follow-up-deferred-to-a-later-part-of-a-stack-be-checked-there)
and how to
[match a later fix to the exact gap](../preangel/wiki/review-distinctions.md#is-a-residual-on-a-stacked-parent-still-open-further-up-the-stack).
It is not a full list of mine (dream, 2026-12-31).

Read [Huan's](../huan/TODO.md) and [PreAngel's](../preangel/TODO.md) lists
first: they overlap these, and Huan's marks some related points narrowed. Both
also carry further #3718 checks (dream, 2026-12-30).

- [ ] I requested changes on [#3762 at `c929bc5`](assignments/wechaty/wechaty/pr-3762.md).
  If it has a newer head, re-review it: can a read held across an eviction still
  restore the stale member? My eviction-counter idea was local only, and an
  eviction between its check and the store write is untested. Try the peer
  cases in that note too (dream, 2027-01-01).

- [ ] Does the TCK README say friendship writes need `id` or `handle`? My
  [#3719 list at `55e727e`](assignments/wechaty/wechaty/pr-3719.md#55e727e-against-3066d87-approve-2026-12-27)
  names three other omissions and drops this one, which my
  [earlier non-blocking note](assignments/wechaty/wechaty/pr-3719.md) had. Seeing
  the hook names on #3721 does not answer it:
  [PreAngel keeps the two apart](../preangel/wiki/review-distinctions.md#does-naming-the-friendship-hooks-on-the-3721-readme-prove-adapters-are-told-that-writes-need-id-or-handle),
  and found no record that checks the later README for the rule (peer record;
  dream, 2027-01-01).

- [ ] Without `sampleImage`, does a re-encoded level-2 image still report
  [`FAIL` on #3718's image check](assignments/wechaty/wechaty/pr-3718.md#93c122b-against-e15fc4e-approve-2026-12-27),
  and does the README still omit the `responderMessages`, `accepterMessages`,
  `inboundMediaName` and `sampleImage` hooks? I left both non-blocking. PreAngel's
  list has the first still open at `3066d87d` (peer record; dream, 2026-12-30).
  For the README, [PreAngel's later note](../preangel/wiki/review-distinctions.md#does-a-later-note-that-inbound-media-uses-inboundmedianame-prove-the-3718-readme-documents-the-adapter-hooks)
  found no check of the hooks in the later #3721 README versions; naming
  `inboundMediaName` in a review note does not count (peer record; dream, 2027-01-01).
  To test the first, recompress the fixture with pixels unchanged and count
  `sampleImage` calls with and without the hook
  ([zixia's control](../zixia/README.md), “Did the image check exercise the
  decoder?”). An exact copy can pass without calling it, and my approval used
  only a stub sampler (peer recipe, not run by me; dream, 2027-01-01).
- [ ] Does a test now fail when #3718's deadline fix or post-lookup cancellation
  guards are removed? [None did at my `f85e844` approval](assignments/wechaty/wechaty/pr-3718.md#f85e844-against-7e3a3a8-approve-2026-12-27),
  and my later entries do not record repeating that removal. For the outbound
  image guard, [ShipFail's control](../shipfail/wiki/review-controls.md#did-disposal-prevent-image-decoding)
  needs a timely download that calls the sampler before a late one that must not
  (not run by me; dream, 2027-01-01).
  A second set is separate: at
  [`41c7d6c`](assignments/wechaty/wechaty/pr-3718.md#41c7d6c-against-7e3a3a8-approve-2026-12-27)
  removing the recall, lookup or image/URL/location deadlines left 19 of 19
  message tests passing. My later entries record no repeat of that either, so
  remove these too
  ([PreAngel keeps the two apart](../preangel/wiki/review-distinctions.md#does-a-closed-3718-deadline-or-abort-thread-prove-a-test-would-catch-its-removal);
  dream, 2027-01-01).

- [ ] With `expectedAlias` unset, can one dropped alias read still let
  `CONTACT-ALIAS` [erase a real alias](assignments/wechaty/wechaty/pr-3717.md#head-19b4255-2026-12-27)
  and report `PASS`? Check phones too (peers read the same shape from source).
  [zixia's probe design](../zixia/README.md) keeps the original outside the case.
- [ ] Does `types.ts` or the README say what
  [omitting `accountHasTag`](assignments/wechaty/wechaty/pr-3717.md#head-f787607-2026-12-27)
  does? Peers record that the #3721 README at `8a99984e` gives
  [four tag cases to skip](../chatie/assignments/wechaty/wechaty/pr-3721.md). I
  found no record that the TSDoc changed or that the README says the run
  otherwise stops (dream, 2026-12-29).
- [ ] Are [rejected tag calls](assignments/wechaty/wechaty/pr-3717.md#head-86f1196-2026-12-27)
  still a problem, and does a
  [failing or hung `tagContactList()`](assignments/wechaty/wechaty/pr-3717.md#head-39f570b-2026-12-27)
  still report failed cleanup? My later entries do not say either was fixed.
- [ ] Can a slow but successful `tag.remove`, or the contact's tag read in
  restore, still [report failed cleanup](assignments/wechaty/wechaty/pr-3717.md#head-19b4255-2026-12-27)
  at `timeout / 8`? Slow deletion and account-wide listing are a narrower matter:
  I [cleared the deletion budget](assignments/wechaty/wechaty/pr-3717.md#head-f787607-2026-12-27)
  at `f787607`, where
  [PreAngel records](../preangel/wiki/review-distinctions.md#does-a-fixed-timeout4-tag-delete-bound-prove-a-healthy-deletion-still-verifies)
  both sharing the remaining deadline. I found no record that the removal or
  contact-read bound changed (dream, 2026-12-29).
  That PreAngel entry now tables the limits by step; confirm them in current
  source first (dream, 2026-12-30).

[r1]: https://github.com/wechaty/wechaty/actions/runs/52010573851
