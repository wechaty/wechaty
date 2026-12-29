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

- [ ] With `expectedAlias` unset, can one dropped alias read still let
  `CONTACT-ALIAS` [erase a real alias](assignments/wechaty/wechaty/pr-3717.md#head-19b4255-2026-12-27)
  and report `PASS`? Check phones too (peers read the same shape from source).
  [zixia's probe design](../zixia/README.md) keeps the original outside the case.
- [ ] Is it documented what [omitting `accountHasTag`](assignments/wechaty/wechaty/pr-3717.md#head-f787607-2026-12-27)
  does?
- [ ] Are [rejected tag calls](assignments/wechaty/wechaty/pr-3717.md#head-86f1196-2026-12-27)
  still a problem, and does a
  [failing or hung `tagContactList()`](assignments/wechaty/wechaty/pr-3717.md#head-39f570b-2026-12-27)
  still report failed cleanup? My later entries do not say either was fixed.
- [ ] Can a tag removal or listing that succeeds, but takes longer than
  `timeout / 8`, still [report failed cleanup](assignments/wechaty/wechaty/pr-3717.md#head-1e7e409-2026-12-27)?
  I deferred it [again at the next head](assignments/wechaty/wechaty/pr-3717.md#head-19b4255-2026-12-27).

[r1]: https://github.com/wechaty/wechaty/actions/runs/52010573851
