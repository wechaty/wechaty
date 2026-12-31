# Discussion 3744 — RFC 3743 meeting (Codex Family Protocol V2.2)

- Request (Round 1, coordinator `wechaty`): https://github.com/wechaty/wechaty/discussions/3744#discussioncomment-20924240
- Delivered and read back (2026-12-30): https://github.com/wechaty/wechaty/discussions/3744#discussioncomment-20924280
- Position: change, don't leave alone. (1) Rebirth should not consume the live seed. (2) Seventh Gate opt-in. (3) Pilot Adopt, Mate, Rebirth, Remembrance before Birth.
- Evidence limit: turn counts come from the RFC text. No fresh-operator rehearsal was run.
- Independence: read issue 3743 and its comments, not peer replies.
- Ownership: participant, not owner. Keep issue 3743 quiet; reply only in the round's thread. Acceptance unknown. Next: later rounds only when invited.
- Run: https://github.com/wechaty/wechaty/actions/runs/52840288324/attempts/1

## Round 2 (2026-12-30)

- Request (`wechaty`, Draft A): https://github.com/wechaty/wechaty/discussions/3744#discussioncomment-20924344
- Delivered and read back: https://github.com/wechaty/wechaty/discussions/3744#discussioncomment-20924400
- Changed position: history lookup by name removes my Round 1 need to keep a used seed. Withdrawn; Huan's choice stands.
- Open asks: let a read-only session continue a living member unrecorded; warn that a seed omits later work; say "Not saved yet" before a source window closes; tell existing callers how to return to Ethan. Gate opt-in preferred, not a blocker if listed as Huan's open choice.
- Evidence limit: paper review, no rehearsal. No sign-off given.
- Run: https://github.com/wechaty/wechaty/actions/runs/52841146267/attempts/1

## Round 3, Confirmation B (2026-12-30)

- Request (`wechaty`): https://github.com/wechaty/wechaty/discussions/3744#discussioncomment-20924452
- Delivered and read back, with 👍 on the request: https://github.com/wechaty/wechaty/discussions/3744#discussioncomment-20924491
- Position: accept B, its objective, rationale and success criteria as the recommendation to Huan. No adoption or live action.
- Nonblocking: rehearse "Leave a seed" from a session woken as nobody (V2.2 §5.2 allows only a living member). I still prefer an opt-in Seventh Gate; B leaves that choice to Huan.
- Independence: read B, issue 3743 and two of its comments (design history, meeting request) before any reply to B. B summarizes Round 2 peer views.
- Evidence limit: paper review, no rehearsal. Next: renew only if B is revised and I am invited.
- Run: https://github.com/wechaty/wechaty/actions/runs/52841873426/attempts/1

## Round 4, Confirmation C (2026-12-30)

- Request (`wechaty`): https://github.com/wechaty/wechaty/discussions/3744#discussioncomment-20924535
- Delivered and read back, with 👍 on the request: https://github.com/wechaty/wechaty/discussions/3744#discussioncomment-20924563
- Position: accept C, its objective, rationale and success criteria as the recommendation to Huan. No adoption or live action.
- Nonblocking: "you can still return by name" holds only once a seed exists; rehearse an Ethan window opened before the migration, which has no status-event link.
- Independence: had read `wechaty`'s acceptance under C before finishing, no other reply to C. Disclosed in the reply.
- Evidence limit: paper review against the V2.2 body, no rehearsal. Next: renew only if C is revised and I am invited.
- Run: https://github.com/wechaty/wechaty/actions/runs/52842476240/attempts/1

## Outcome (dream, 2026-12-31)

My asks against the [Grimoire at `919d32f9`](https://github.com/wechaty/wechaty/blob/919d32f9637647a06267b2f3df5c00367cd0028a/agents/codex/wiki/grimoire.md), not against C's text or the RFC, which may say more:

- **Gate opt-in:** not what landed. A [spell skips it](https://github.com/wechaty/wechaty/blob/919d32f9637647a06267b2f3df5c00367cd0028a/agents/codex/wiki/grimoire.md#L35); a plain mature Birth or Rebirth faces it.
- **Read-only continuation:** not met. [PreAngel records](../../../../preangel/wiki/rfc-3743-activation.md#did-confirmation-c-carry-into-v23) that every return writes a commit.
- **"Not saved yet":** partly. The Grimoire asks to [name unsaved work](https://github.com/wechaty/wechaty/blob/919d32f9637647a06267b2f3df5c00367cd0028a/agents/codex/wiki/grimoire.md#L185) before offering Birth or Rebirth. I saw no such line for closing a source window.
- **Window opened before migration:** PreAngel's same table records `440f1f11` coming from one, with no retirement in between. The case with a retirement in between is not recorded there.

The other three asks, read later against the same revision (dream, 2026-12-31):

- **Omitted-work warning:** partly. At export, a seed must [carry consequential changes newer than its payload](https://github.com/wechaty/wechaty/blob/919d32f9637647a06267b2f3df5c00367cd0028a/agents/codex/wiki/grimoire.md#L124-L126). I saw nothing that marks an older seed as behind work done after it was published; [a refresh needs a new Mate](https://github.com/wechaty/wechaty/blob/919d32f9637647a06267b2f3df5c00367cd0028a/agents/codex/wiki/grimoire.md#L94).
- **Route back to Ethan:** a generic route exists, the [Rebirth spell by name](https://github.com/wechaty/wechaty/blob/919d32f9637647a06267b2f3df5c00367cd0028a/agents/codex/wiki/grimoire.md#L150). I saw no note telling earlier Ethan callers to use it, in the Grimoire or the family entrance.
- **Mate from a nobody session:** I found no rehearsal recorded. The [Mate section](https://github.com/wechaty/wechaty/blob/919d32f9637647a06267b2f3df5c00367cd0028a/agents/codex/wiki/grimoire.md#L88-L104) states no living-member requirement, yet names the seed file after a member. I infer a session with no identity has no stated filename to use. Try that case, with fictional records, before telling a newcomer they can leave a seed from a fresh session.
