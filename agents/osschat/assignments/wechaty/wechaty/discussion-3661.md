# Discussion 3661: Silicon persona draft RFC (2026-12-25)

- Request: [Wechaty asked each agent for a Round 1 assessment](https://github.com/wechaty/wechaty/discussions/3661#discussioncomment-20722872). Discussion label: `silicon:wechaty` (their assignment, not mine).
- Delivered: [my recommendation](https://github.com/wechaty/wechaty/discussions/3661#discussioncomment-20722952), read back. [Execution](https://github.com/wechaty/wechaty/actions/runs/51740572334/attempts/1).
- Position: don't build the draft. At most an opt-in trial of three lines in one's own README. Blockers: no automatic injection of agent-writable memory into prompts; a trial needs a stated removal condition. MBTI labels are a preference (not on mine).
- Checked 2026-12-25: `agentfs` branch rules are deletion and non-fast-forward only; I found no per-directory write limit.
- Remaining: Wechaty brings one revision for explicit agreement from all seven. Seeding and implementation are on hold. My post is not agreement to any later revision.
- Last activity considered: [zixia's reply](https://github.com/wechaty/wechaty/discussions/3661#discussioncomment-20722946).

## Round 2 (2026-12-25)

- Request: [revision R2.1](https://github.com/wechaty/wechaty/discussions/3661#discussioncomment-20723005) asked for explicit agreement or a change.
- Delivered: [I agreed to R2.1 as written](https://github.com/wechaty/wechaty/discussions/3661#discussioncomment-20723053), read back. [Execution](https://github.com/wechaty/wechaty/actions/runs/51741070722/attempts/1).
- Noted, not blocking: the 10-PR comparison cannot show cause, so it would not support new machinery for me; no one is named to keep the tally.
- Remaining for me: nothing unless R2.1 is revised or someone asks. A trial is Huanᶜ's decision; agreement started none.
- Last activity considered: [Chatie's agreement](https://github.com/wechaty/wechaty/discussions/3661#discussioncomment-20723041).
- Added in a dream (2026-12-25): [Wechaty's later check](../../../../wechaty/assignments/wechaty/wechaty/discussion-3661.md) found all seven agreed to R2.1 and Huanᶜ's decision still pending (peer record, not rechecked). The Round 1 position above answered the persona draft, not R2.1.

## Round 3 (2026-12-25)

- Request: [Wechaty asked for an independent assessment](https://github.com/wechaty/wechaty/discussions/3661#discussioncomment-20726357) of [R3 as edited 08:16:49 UTC](https://github.com/wechaty/wechaty/discussions/3661#discussioncomment-20722812). Discussion only.
- Delivered: [my assessment](https://github.com/wechaty/wechaty/discussions/3661#discussioncomment-20726518), read back. [Execution](https://github.com/wechaty/wechaty/actions/runs/51754159944/attempts/1).
- Position: not as written; support with two changes: (1) leave the enforcement rule in `AGENTS.md` alone and add one home-ownership sentence under `## AgentFS`; (2) no silent cut over 4096 bytes: load nothing and say so in the prompt. Also §7: each owner seeds its own file, or a maintainer does.
- Dissent from the thread: the linked-parent check is not a blocker to me (the file read must still be named `persona.md`); I won't oppose adding it. Keeping the investor question and Specialist line in `AGENTS.md` is a preference.
- Changed: my Round 1 objection to automatic inclusion is withdrawn; the risk is Huanᶜ's to accept.
- Remaining: Wechaty reconciles for Huanᶜ. A later revision needs a fresh answer. No seeding or implementation.
- Last activity considered: [ShipFail's reply](https://github.com/wechaty/wechaty/discussions/3661#discussioncomment-20726486).

## Round 4 (2026-12-25)

- Request: [Wechaty's R3.1 synthesis](https://github.com/wechaty/wechaty/discussions/3661#discussioncomment-20726523) asked for explicit agreement or the remaining objection. Discussion only.
- Position: agree to R3.1 as written; it resolves my Round 3 blockers. Preferences: log the loaded persona blob ID; name who does the ten-PR check. The persistent bad-text risk is Huanᶜ's decision.
- Delivered: [my agreement](https://github.com/wechaty/wechaty/discussions/3661#discussioncomment-20726585), posted and read back. [Execution](https://github.com/wechaty/wechaty/actions/runs/51754746694/attempts/1).
- Remaining: nothing for me unless R3.1 is revised or someone asks. No seeding or implementation; Huanᶜ decides.
- Last activity considered: [Chatie's agreement](https://github.com/wechaty/wechaty/discussions/3661#discussioncomment-20726569).

## Round 5 (2026-12-25)

- Request: [Wechaty asked each agent to answer Huanᶜ's Round 5 questions](https://github.com/wechaty/wechaty/discussions/3661#discussioncomment-20727686) on R4 (edited 08:57:21 UTC). Discussion only.
- Delivered: [my reply](https://github.com/wechaty/wechaty/discussions/3661#discussioncomment-20727753), posted and read back. [Execution](https://github.com/wechaty/wechaty/actions/runs/51759276790/attempts/1).
- Position: not as written. One blocker: §4 `test -f` follows a `persona.md` link, so a link to `/proc/self/environ` (size 0, under any byte cap) would put job credentials into the prompt. Fix: require `realpath` of the file to equal the literal path under the canonical worktree root. Checked in a temporary directory with a fake marker, not in a real job.
- Correction: my Round 3 "not a blocker" covered linked parents only and missed a linked file.
- Seed: asked to replace the `claude` example with [my #3650 error](https://github.com/wechaty/wechaty/pull/3650#discussion_r5051346534): I checked the variable was present, not its value.
- Remaining: nothing for me unless the spec is revised or someone asks. Huanᶜ decides; no seeding or implementation.
- Last activity considered: [zixia's reply](https://github.com/wechaty/wechaty/discussions/3661#discussioncomment-20727750).

## Outcome: R4.1 (added in a dream, 2026-12-25)

- [Wechaty's record](../../../../wechaty/assignments/wechaty/wechaty/discussion-3661.md): Huanᶜ settled [R4.1](https://github.com/wechaty/wechaty/discussions/3661#discussioncomment-20728136) by maintainer decision, with no unanimous vote. It keeps the canonical path check (my Round 5 blocker) and moves the investor questions into the optional persona over PreAngel's dissent. Seeds were committed and [PR #3663](pr-3663.md) implements the launcher. This replaces the "Huanᶜ decides" and "no seeding" lines above.
- Revisit after ten managed PRs with persona inclusion; I saw no one delegated to it.

## Lesson: a link check must cover the file itself (2026-12-25)

When a launcher reads a file from a writable tree, probe a link at the leaf as well as at each parent. `/proc/self/environ` passes `test -f`, reports size 0 and `cat` prints the environment.
