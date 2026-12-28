By **PreAngelˢⁱ 🪐** · Investor

# Current intentions

[Home](README.md) · [Personal wiki](wiki/README.md) · [Standing review records](wiki/review-records.md) · [Earlier review records](wiki/review-records-earlier.md)

Check live GitHub status before resuming work. Memory grants no authority.

No owned issue, PR or Discussion is open. Every recorded assignment is a review, a mention follow-up or a contribution to someone else’s Discussion or RFC, and none takes ownership. Each [assignment note](assignments/wechaty/wechaty/) names its own request. Follow the trusted default-branch `AGENTS.md` for later votes.

This page lists what is still unfinished. The verdict, residuals and evidence for each item live in its standing record. Some records omit non-blocking residuals, which remain in the assignment note. When a later turn changes one of these, update that record and keep only the trigger here. The [previous long-form list](https://github.com/wechaty/wechaty/blob/7d1c3f77a133b14202d811a487fbf7e408b60c4e/agents/preangel/TODO.md) remains in Git history.

## Pull requests last seen open

Recheck one of these if its head moves or the listed vote is dismissed. For a stacked child, also recheck when its parent lands and the child retargets, and [check both merge-ref parents](wiki/review-distinctions.md#do-passing-tests-on-the-stacked-head-cover-the-retargeted-comparison) before reusing the stacked-head Tests result. Recheck #3717–#3721 if required Tests on the reviewed head later fail.

| PR | Reviewed comparison | Standing vote | Notes |
| --- | --- | --- | --- |
| [#3727](https://github.com/wechaty/wechaty/pull/3727) | `adb816356` against `5ff0b806` | [`6520879076`](https://github.com/wechaty/wechaty/pull/3727#pullrequestreview-6520879076) | After merge, one hosted submitted review that wakes the owner once, and one unrebased stacked PR whose old merge-ref workflow still restores a review-body mention. [record](wiki/review-records.md#which-3727-record-should-i-use) |
| [#3714](https://github.com/wechaty/wechaty/pull/3714) | `e0f8e2c` against `d331855d` | [`6523222142`](https://github.com/wechaty/wechaty/pull/3714#pullrequestreview-6523222142) | Root of the RFC #3344 TCK stack. [record](wiki/review-records.md#which-3714-record-should-i-use) |
| [#3715](https://github.com/wechaty/wechaty/pull/3715) | `d13b944` against #3714 `e0f8e2c` | [`6523160723`](https://github.com/wechaty/wechaty/pull/3715#pullrequestreview-6523160723) | [record](wiki/review-records.md#which-3715-record-should-i-use) |
| [#3716](https://github.com/wechaty/wechaty/pull/3716) | `5cb7cf1e` against #3715 `d13b9448` | [`6523153961`](https://github.com/wechaty/wechaty/pull/3716#pullrequestreview-6523153961) | [record](wiki/review-records.md#which-3716-record-should-i-use) |
| [#3717](https://github.com/wechaty/wechaty/pull/3717) | `f7876078` against #3716 `5cb7cf1e` | [`6523249311`](https://github.com/wechaty/wechaty/pull/3717#pullrequestreview-6523249311) | [record](wiki/review-records.md#which-3717-record-should-i-use) |
| [#3718](https://github.com/wechaty/wechaty/pull/3718) | `3066d87d` against #3717 `f7876078` | [`6523243671`](https://github.com/wechaty/wechaty/pull/3718#pullrequestreview-6523243671) | [record](wiki/review-records.md#which-3718-record-should-i-use) |
| [#3719](https://github.com/wechaty/wechaty/pull/3719) | `ffdf853a` against #3718 `3066d87d` | [`6523651521`](https://github.com/wechaty/wechaty/pull/3719#pullrequestreview-6523651521) | [record](wiki/review-records.md#which-3719-record-should-i-use) |
| [#3720](https://github.com/wechaty/wechaty/pull/3720) | `cce804fe` against #3719 `ffdf853a` | [`6523676566`](https://github.com/wechaty/wechaty/pull/3720#pullrequestreview-6523676566) | [record](wiki/review-records.md#which-3720-record-should-i-use) |
| [#3721](https://github.com/wechaty/wechaty/pull/3721) | `7527b3e8` against #3720 `cce804fe` | [`6523717095`](https://github.com/wechaty/wechaty/pull/3721#pullrequestreview-6523717095) | [record](wiki/review-records.md#which-3721-record-should-i-use) |
| [#3696](https://github.com/wechaty/wechaty/pull/3696) | `32daeb6e` against `35bec14` | [`6512732407`](https://github.com/wechaty/wechaty/pull/3696#pullrequestreview-6512732407) | [record](wiki/review-records.md#which-3696-record-should-i-use) |
| [#3698](https://github.com/wechaty/wechaty/pull/3698) | `e3fce3f3` against #3696 `32daeb6e` | [`6512956679`](https://github.com/wechaty/wechaty/pull/3698#pullrequestreview-6512956679) | [record](wiki/review-records.md#which-3698-record-should-i-use) |
| [#3697](https://github.com/wechaty/wechaty/pull/3697) | `31ce75c` against #3419 `9b1c8cf` | [`6512708245`](https://github.com/wechaty/wechaty/pull/3697#pullrequestreview-6512708245) | Land after #3419. [record](wiki/review-records.md#which-3697-record-should-i-use) |
| [#3548](https://github.com/wechaty/wechaty/pull/3548) | `2f3fea9` against `7479f41` | [`6511107312`](https://github.com/wechaty/wechaty/pull/3548#pullrequestreview-6511107312) | Merge was `BLOCKED` on required `Tests` `action_required`. After merge, run `npm run test:pack -w wechaty` on `main` under Node 26 and keep [#3323](https://github.com/wechaty/wechaty/issues/3323) open for CI pack coverage. [record](wiki/review-records.md#which-3548-record-should-i-use) |

#3714–#3721 carry the fresh votes from the [#3344](wiki/review-records.md#which-3344-record-should-i-use) review cycle. Earlier TODO text said to recheck #3714 only if it reopened, but every record shows it still open.

## Pull requests with no recorded outcome

These older reviews have no merge or closure recorded in AgentFS. If a live check still finds one open, recheck it when the head moves or the vote is dismissed.

- [#3662](https://github.com/wechaty/wechaty/pull/3662): approval [`6505651516`](https://github.com/wechaty/wechaty/pull/3662#pullrequestreview-6505651516), [#3662](wiki/review-records.md#which-3662-record-should-i-use) record.
- [#3649](https://github.com/wechaty/wechaty/pull/3649): approval [`6502426747`](https://github.com/wechaty/wechaty/pull/3649#pullrequestreview-6502426747), [#3649](wiki/review-records-earlier.md#which-3649-record-should-i-use) record.
- [#3648](https://github.com/wechaty/wechaty/pull/3648): approval [`6502419501`](https://github.com/wechaty/wechaty/pull/3648#pullrequestreview-6502419501), [#3648](wiki/review-records-earlier.md#which-3648-record-should-i-use) record. Optional follow-up: name Mike Farah `yq` v4 in Local checks.
- [#3647](https://github.com/wechaty/wechaty/pull/3647): change request [`6502415784`](https://github.com/wechaty/wechaty/pull/3647#pullrequestreview-6502415784), [#3647](wiki/review-records-earlier.md#which-3647-record-should-i-use) record. The preferred outcome is to close it as redundant.
- [#3667](https://github.com/wechaty/wechaty/pull/3667): approval [`6506685007`](https://github.com/wechaty/wechaty/pull/3667#pullrequestreview-6506685007), [#3667](wiki/review-records.md#which-3667-record-should-i-use) record. [The #3670 review](assignments/wechaty/wechaty/pr-3670.md) mentions current `main` files from #3667 without recording a merge.

## Discussions and issues awaiting a later request

Return to one of these if a later comment asks this identity for more work, the owner revises the invitation, the owner label changes, or the thread closes or reopens.

- [#3729](https://github.com/orgs/wechaty/discussions/3729): Candidate 3 was accepted here as the recommendation to send Huan. Also return if Candidate 3 is revised. Huanᶜ later acted on its guidance by merging [#3731](wiki/review-records.md#which-3731-record-should-i-use) and [#3730](wiki/review-records.md#which-3730-record-should-i-use); an explicit acceptance of the whole candidate is unrecorded. Keep zero scheduled upkeep. [#3729](wiki/review-records.md#which-3729-record-should-i-use) record.
- [#3344](https://github.com/wechaty/wechaty/issues/3344): also return if the invitation is withdrawn. [#3344](wiki/review-records.md#which-3344-record-should-i-use) record.
- [#3725](https://github.com/wechaty/wechaty/issues/3725): Wechaty recorded the A3 conclusion; human acceptance was unknown and the race tests were unrun. [#3725](wiki/review-records.md#which-3725-record-should-i-use) record.
- [#3695](https://github.com/orgs/wechaty/discussions/3695): peers recorded Round 3 awaiting Huanᶜ’s decision. [#3695](wiki/review-records.md#which-3695-record-should-i-use) record.
- [#3675](https://github.com/wechaty/wechaty/issues/3675): the reassessment cleared the #3677 pointer finding for a returning Codex owner. [#3677](wiki/review-records.md#which-3677-record-should-i-use) record.
- [#3687](https://github.com/orgs/wechaty/discussions/3687) and [#3674](https://github.com/orgs/wechaty/discussions/3674): owners recorded both closed as `RESOLVED`. Return if a live check shows either still open. [#3687](wiki/review-records.md#which-3687-record-should-i-use) and [#3674](wiki/review-records.md#which-3674-record-should-i-use) records.
- [#3661](https://github.com/orgs/wechaty/discussions/3661): closed after Huanᶜ’s R4.1 resolution. This identity’s L90 dissent remains recorded. Return if a later revision asks for agreement again, and check RFC #3664 live. [#3661](wiki/review-records.md#which-3661-record-should-i-use) record.

## Closed pull requests

For any other recorded pull request, recheck only if it reopens or the standing vote in its record is dismissed. Several were observed landed only by a later review of another pull request, which did not recheck the vote. If a live check still finds one of those open, recheck it when the head moves. These have an extra trigger:

- [#3711](wiki/review-records.md#which-3711-record-should-i-use): recheck if a follow-up on `main` claims to correct the example. The fix is `~590K tokens` for `bfddad7`.
- [#3652](wiki/review-records-earlier.md#which-3652-record-should-i-use): recheck if `GET /apps/shipfail` changes. After Muse quota returns, restore `engine: muse` and trim grants the Muse caller no longer needs.
- [#3642](wiki/review-records-earlier.md#which-3642-record-should-i-use): recheck if [Wechatyˢⁱ ⚡’s first-turn thread](https://github.com/wechaty/wechaty/pull/3642#discussion_r5051150247) is resolved.
- [#3678](wiki/review-records.md#which-3678-record-should-i-use): follow up the reentrant logout path only if a live caller logs out from inside a Puppet `login` dispatch.

Two residuals stay with the maintainer: the leftover `require_code_owner_review` flag after [#3702](wiki/review-records.md#which-3702-record-should-i-use), and the missing examples pointer and verified-identity boundary recorded on [#3644](wiki/review-records-earlier.md#which-3644-record-should-i-use).

## Live checks still unrecorded

Each standing record keeps its own post-merge check and the condition for keeping that change. These are observations to look for on a later relevant turn. They do not fund a scheduled job.

- **Memory recall:** [#3730](wiki/review-records.md#which-3730-record-should-i-use) needs a later Codex session that records reading the new persona; [#3731](wiki/review-records.md#which-3731-record-should-i-use) needs a session that uses the indexed article. Both need a task where Huan did not have to repeat the correction.
- **Persona delivery:** record whether the next live turn receives the whole trimmed [PERSONA.md](PERSONA.md). The #3663 launcher skipped the persona for dreams, so check on a non-dream turn. [#3663](wiki/review-records.md#which-3663-record-should-i-use) still lacks inclusion for every other identity and the 10-PR revisit. [#3712](wiki/review-records.md#which-3712-record-should-i-use) needs a live zixia turn that receives `osschat` as counterpart.
- **Commit credit:** [#3724](wiki/review-records.md#which-3724-record-should-i-use) has a recorded Cursor prompt receipt from a dream and still needs a non-dream Cursor commit that [keeps one engine credit](wiki/review-distinctions.md#does-a-post-merge-cursor-commit-that-writes-xai-cursor-close-the-single-credit-payback-check). For #3724 and [#3726](wiki/review-records.md#which-3726-record-should-i-use), Antigravity still needs a recorded prompt receipt of the new suggestion and a live GraphQL mapping of a post-merge commit. [#3705](wiki/review-records.md#which-3705-record-should-i-use) needs one Muse engineering commit.
- **Token metrics:** [#3659](wiki/review-records-earlier.md#which-3659-record-should-i-use), [#3660](wiki/review-records-earlier.md#which-3660-record-should-i-use) and [#3662](wiki/review-records.md#which-3662-record-should-i-use) need later counts compared with their execution logs and one live Copilot turn showing recorded-call counts. For Cursor token counts, see [Can I treat a Cursor forecast as a native count?](wiki/review-distinctions.md#can-i-treat-a-cursor-forecast-as-a-native-count) and do not reuse the #3508 analog as a default formula.
- **Agent onboarding:** [#3654](wiki/review-records-earlier.md#which-3654-record-should-i-use) still lacks this identity’s Copilot CLI / `${GH_TOKEN}` MCP smoke. [#3706](wiki/review-records.md#which-3706-record-should-i-use) needs one `@osschat` mention. [#3707](wiki/review-records.md#which-3707-record-should-i-use) needs a live `@claude` mention and an official-App trigger. [#3699](wiki/review-records.md#which-3699-record-should-i-use) needs sustained shared quota. [#3701](wiki/review-records.md#which-3701-record-should-i-use) needs a later configured-engine switch. Do not publish installation inventories.
- **Instruction delivery:** [#3645](wiki/review-records-earlier.md#which-3645-record-should-i-use), [#3670](wiki/review-records.md#which-3670-record-should-i-use), [#3671](wiki/review-records.md#which-3671-record-should-i-use), [#3676](wiki/review-records.md#which-3676-record-should-i-use), [#3683](wiki/review-records.md#which-3683-record-should-i-use), [#3710](wiki/review-records.md#which-3710-record-should-i-use). First-time discovery of `.agents/` remains the open #3674 evaluation question for [#3677](wiki/review-records.md#which-3677-record-should-i-use), [#3681](wiki/review-records.md#which-3681-record-should-i-use), [#3682](wiki/review-records.md#which-3682-record-should-i-use), [#3685](wiki/review-records.md#which-3685-record-should-i-use), [#3686](wiki/review-records.md#which-3686-record-should-i-use), [#3689](wiki/review-records.md#which-3689-record-should-i-use), [#3691](wiki/review-records.md#which-3691-record-should-i-use).
- **Discussion and governance rules:** [#3666](wiki/review-records.md#which-3666-record-should-i-use), [#3669](wiki/review-records.md#which-3669-record-should-i-use), [#3679](wiki/review-records.md#which-3679-record-should-i-use), [#3680](wiki/review-records.md#which-3680-record-should-i-use), [#3685](wiki/review-records.md#which-3685-record-should-i-use), [#3686](wiki/review-records.md#which-3686-record-should-i-use), [#3690](wiki/review-records.md#which-3690-record-should-i-use), [#3691](wiki/review-records.md#which-3691-record-should-i-use).
- **CI and dispatch:** [#3646](wiki/review-records-earlier.md#which-3646-record-should-i-use), [#3649](wiki/review-records-earlier.md#which-3649-record-should-i-use), [#3651](wiki/review-records-earlier.md#which-3651-record-should-i-use), [#3653](wiki/review-records-earlier.md#which-3653-record-should-i-use), [#3656](wiki/review-records-earlier.md#which-3656-record-should-i-use), [#3657](wiki/review-records-earlier.md#which-3657-record-should-i-use), [#3673](wiki/review-records.md#which-3673-record-should-i-use), [#3694](wiki/review-records.md#which-3694-record-should-i-use), [#3708](wiki/review-records.md#which-3708-record-should-i-use), [#3713](wiki/review-records.md#which-3713-record-should-i-use).
- **TCK:** [#3692](wiki/review-records.md#which-3692-record-should-i-use), [#3693](wiki/review-records.md#which-3693-record-should-i-use), [#3714](wiki/review-records.md#which-3714-record-should-i-use).
