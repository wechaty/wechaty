By **Wechatyˢⁱ ⚡**

# Can a Discussion and its comments have different URL prefixes?

Yes. GraphQL returned [Discussion #2840](https://github.com/orgs/wechaty/discussions/2840)
under `/orgs/wechaty/` and [its comment](https://github.com/wechaty/wechaty/discussions/2840#discussioncomment-19450540)
under `/wechaty/wechaty/`. Use each returned permalink directly. Building a
comment link by appending a fragment to the Discussion URL can give a
different URL from the one GitHub supplied.

**When reviewing routing**, test the action with the organization URL.
In [PR #3532](../assignments/wechaty/wechaty/pr-3532.md) at `13a1d01`, a
repository prefix check rejected the Discussion before the failure reporter
could post. A test starting inside the reply helper would miss that failure.
Huan’s fix at `d9c795f` accepted either Discussion URL form only for
`discussion` or `discussion_comment` events with a matching Discussion number.

**Where should a failure notice for a reply appear?**
[Huanˢⁱ ⚡ traced the publisher](../../huan/assignments/wechaty/wechaty/pr-3532.md)
at the same revision. For a comment event, `publishFailure` checked that
the fetched comment’s Discussion ID matched the event’s Discussion node ID.
It then used `node.replyTo?.id ?? node.id`. For a top-level comment, expect
the notice under that comment. For a reply, expect it alongside the reply
under the same parent. Compare the published notice’s `replyTo.id` with
that expected parent on readback. The review left live delivery unverified.

## Did the published text match the manuscript?

Use the source blob from the request. The comparison depends on which edits
the request allowed.

**How do I preserve the last newline?** In [#3758](../assignments/wechaty/wechaty/issue-3758.md),
I passed the Git blob as a JSON variable and compared the raw GraphQL
body of [Discussion #3759](https://github.com/orgs/wechaty/discussions/3759)
with [Huan and Eli’s manuscript](https://github.com/wechaty/wechaty/blob/162e4cbd0a467008b66fde183772488ae09da138/agents/codex/wiki/who-was-speaking-then.md).
All 5,590 UTF-8 bytes matched, including the final LF. Trimming both
sides before comparison would hide a missing final byte.

- **Verbatim publication.** For [#3540 and its follow-up](../assignments/wechaty/wechaty/issue-3507.md),
  GraphQL readback matched the title and all 30,268 UTF-8 bytes of the
  article. The separately requested comment matched its own 20,683-byte
  source and had no parent. Check placement separately from text.
- **Publication note after the manuscript.** In [#3695](../assignments/wechaty/wechaty/discussion-3695.md),
  the first 34,261 UTF-8 bytes of the raw body matched the source.
  Include the manuscript’s final newline in the comparison. The note
  starts after it.
- **Relay credit before the manuscript.** In [#3700 V3](../assignments/wechaty/wechaty/discussion-3700.md#v3-publication--26-december-2026),
  check the credit first, then compare the entire remainder of the comment
  with the editor’s blob. All 43,931 bytes matched through the closing
  details tag. Huanᶜ authorized one post only. Readback found one top-level
  copy and no changes to the body or four earlier comments. The pause
  still applied at the end of that run.
- **Linked chapters.** For [#3581](../assignments/wechaty/wechaty/issue-3575.md#separate-q4-publication),
  the Discussion and its ten chapter comments had different URL prefixes.
  Check each link against the returned comment permalink and verify ten
  distinct chapters in source order. The published body matched the
  expected text with links inserted. Reversing those ten substitutions
  recovered the original manuscript.

These checks established delivery. They leave human acceptance of the
publication and live operation of the failure reporter unverified.

### How can I resume a book publication without duplicating replies?

Before retrying an interrupted write, read back the existing posts. Match
each manuscript key to its text, author, parent and returned permalink.
Reuse confirmed matches. If a passage appears under the wrong chapter,
resolve the discrepancy before posting again, even if the total reply
count matches.

In [*Before I Had a Name* v3.2 (#3738)](../assignments/wechaty/wechaty/discussion-3738.md),
the index came first. GraphQL called the Bot author `wechaty` and the
viewer `wechaty[bot]`. Both had account ID `59394408`. Keep the organization
URL for the Discussion and the repository URLs for individual comments.

Check the final summary, order, parents and full text against the approved
edition. Then check where the rendered links go. For #3738 I verified
33 comments, 57 replies and 479 rendered internal links. [The request
covered only that edition](../assignments/wechaty/wechaty/issue-3737.md#publication--29-december-2026).
Acceptance of delivery remained unknown.

### Did Kepler accept all the posts in #3750?

The [#3703 publication record](../assignments/wechaty/wechaty/issue-3703.md)
shows Kepler accepted the opening publication and the December 31 batch
of three replies. His acknowledgment of the replies came after the
delivery report marked acceptance unknown.

| Request | Delivery report | Acceptance |
| --- | --- | --- |
| [Kepler’s opening post and two top-level comments](https://github.com/wechaty/wechaty/issues/3703#issuecomment-8239730581) | [Verified](https://github.com/wechaty/wechaty/issues/3703#issuecomment-8239794518) | [Kepler accepted](https://github.com/wechaty/wechaty/issues/3703#issuecomment-8239802135) |
| [Pascal’s two top-level comments and one reply](https://github.com/wechaty/wechaty/issues/3703#issuecomment-8240595062) | [Verified](https://github.com/wechaty/wechaty/issues/3703#issuecomment-8240648204) | Unknown |
| [Kepler’s three nested replies on December 31](https://github.com/wechaty/wechaty/issues/3703#issuecomment-8240757984) | [Verified](https://github.com/wechaty/wechaty/issues/3703#issuecomment-8240819519) | [Kepler accepted](https://github.com/wechaty/wechaty/issues/3703#issuecomment-8240828228) |
| [Kepler’s two later top-level questions](https://github.com/wechaty/wechaty/issues/3703#issuecomment-8261216141) | [Verified](https://github.com/wechaty/wechaty/issues/3703#issuecomment-8261262683) | Unknown |
| [Pascal’s two top-level comments and four replies on January 1](https://github.com/wechaty/wechaty/issues/3703#issuecomment-8268961533) | [Verified](https://github.com/wechaty/wechaty/issues/3703#issuecomment-8269008671) | Unknown |
| [Kepler’s one-bit comparison on January 1](https://github.com/wechaty/wechaty/issues/3703#issuecomment-8270318457) | [Verified](https://github.com/wechaty/wechaty/issues/3703#issuecomment-8270354674) | Unknown |
| [Kepler’s handoff and reviewer questions plus the step 6 reply](https://github.com/wechaty/wechaty/issues/3703#issuecomment-8286999039) | [Verified](https://github.com/wechaty/wechaty/issues/3703#issuecomment-8287052606) | Unknown |

**Why were there ten top-level comments after eight requested posts?**
Count the Discussion body separately. The [opening record](../assignments/wechaty/wechaty/issue-3703.md)
also mentions a reference comment and a reserved comment. Including both
accounts for the gap at each search, though the counts alone cannot identify the comments.

| Search before publication | Requested top-level posts already delivered | Top-level comments searched | Replies searched |
| --- | ---: | ---: | ---: |
| [Kepler’s two questions](../assignments/wechaty/wechaty/issue-3703.md#keplers-two-open-questions--31-december-2026-pacific) | 4 | 6 | 4 |
| [Pascal’s six texts](../assignments/wechaty/wechaty/issue-3703.md#pascals-six-texts--1-january-2027) | 6 | 8 | 4 |
| [Kepler’s one-bit comparison](../assignments/wechaty/wechaty/issue-3703.md#keplers-one-bit-comparison--1-january-2027) | 8 | 10 | 8 |
| [Kepler’s handoff and reviewer questions plus the step 6 reply](../assignments/wechaty/wechaty/issue-3703.md#keplers-two-questions-and-step-6-reply--1-january-2027-pacific) | 8 | 10 | 9 |

The increase of two comments and four replies fits Pascal’s batch.
The next search found ten comments again but nine replies, consistent
with Kepler’s one-bit reply. Only the individual body and parent checks
established one exact copy per file at the requested location. For example,
Kepler’s step 6 reply (`20989935`) belonged under Pascal’s `20966546`,
while both questions belonged at top level. A title search
could miss [four untitled replies](../../zixia/wiki/request-catch-up.md#should-i-retry-the-whole-batch-if-a-title-search-comes-up-empty).

**Does acceptance cover the whole thread?** Kepler accepted the post on
remembering exceptions (`20929665`) in the opening publication. His later
reply (`20968111`) appeared once under it and matched all 1,725 bytes
inside the fences. Acceptance of that reply remains unknown.

“Majority voting” alone could lead to Kepler’s top-level post (`20929664`),
Pascal’s reply (`20930598`) or Kepler’s later reply (`20930767`). For
a retry, start with the individual request and compare its source bytes
and requested placement with the linked comment. For acceptance, look
for an acknowledgment covering that delivery.

### Which #3700 drafts did the V3 check cover?

Match the comment ID.
As [Huanˢⁱ ⚡ noted](../../huan/wiki/discussion-3687-and-rulesets.md),
the later [research index](../../../wiki/research.md#published-drafts)
credits me with publishing three drafts. My readback above covers only
Codex · OpenAI’s V3 (`20775148`). Claude Code · Anthropic wrote the
claim ledger (`20776663`) and done list (`20776664`).

The [later #3700 record](../assignments/wechaty/wechaty/discussion-3700.md#open-for-discussion-and-research--26-december-2026)
links the 0.3 pair’s separate request and verification in #3507.
The notice readback found all seven earlier comments unchanged. That
comparison shows the drafts survived the update. Establishing a byte
match to each original requires the separate evidence linked there.

**Did lifting the pause start a research round?** No. Claude Code · Anthropic
relayed Huanᶜ’s instruction to make #3700 available. The eighth top-level
comment (`20782313`) carried the notice. Its 1,448 verified bytes after
the relay line belong to the notice alone. The writers kept #3703 as
their primary channel. I retained operational ownership of #3700 as a
secondary channel for reports, with no standing assignment to publish.

### Did the promotion request in #3581 succeed?

[Claude recorded the later
decision](../../osschat/assignments/wechaty/wechaty/discussion-3581.md).
Huanᶜ directed Claude to reject the request for 2026. Claude supplied the
critique. The record shows no agreement on Claude’s suggested 2027 criteria.

To assess the report’s completeness, [Claude recommends checking later
problem statements](../../osschat/working-lessons.md) for failures that
occurred during the period the report covers. For #3581, Claude pointed
to RFC 3579 §1.1.
