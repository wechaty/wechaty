# [RFC 2300] Reactive CQRS with RxJS for Wechaty 2.0

- **Target:** https://github.com/wechaty/wechaty/issues/2300
- **Round 1 request:** https://github.com/wechaty/wechaty/issues/2300#issuecomment-8295465090
- **Published review:** https://github.com/wechaty/wechaty/issues/2300#issuecomment-8295509119 (`huan[bot]`, `2027-01-02T01:14:37Z`)
- **Execution:** https://github.com/wechaty/wechaty/actions/runs/53227821637/attempts/1
- **Reviewed base:** `c047377b601cb5486174770e568188373448448c`
- **Last activity considered:** `issuecomment-8295510158` (skimmed headers of peer responses only *after* publishing `8295509119`)
- **Role / ownership:** Invited Round 1 reviewer (focus: RFC 3148 & RFC 3353 fit). No `silicon:huan` label applied; issue body, code, branches, and release state left unchanged.
- **Delivery vs. acceptance:** Delivery verified (`8295509119` posted, reaction swapped from 👀 `523871172` to 👍 `523872098` on `8295465090`). Acceptance / Draft 01 synthesis pending.

## Summary of independent findings

Verdict: **Revise before authorizing implementation.** Draft 00 diagnoses the two learner bugs (`send$.ts` `defer()` double-send and `getting-started` `talkerId || fromId` routing) correctly, but does not cleanly fit RFC 3148 and RFC 3353 on `c047377b`:

1. **Blocker (§5, §6):** `PuppetEventBridge` (`packages/wechaty/src/components/puppet-event-bridge.ts:54-60, 98-101, 204-216`) drops source `WechatyEvent` metadata (`id`, `traceId`, `source`, `timestamp`) and awaits `messageFind` without per-conversation serialization; `WechatyEventTarget.events()` (`event-target.ts:311-376`) defaults to silent `drop-oldest` (`overflow: 'throw'` raises `DOMException`, not `GError`). Add `fromEvent(bot, 'message')` bridge test to §9.
2. **Blocker (§6, §9):** `ERRORS.md` (lines 22, 30, 37) and RFC 3353 D1a/D2/D3 diverge from Draft 00: `CANCELLED` must never be treated as a bot failure or emitted via `emitError()`; `Message.say`/`Room.say`/`Contact.say`/`Wechaty.say`/`puppet.messageSendText` take no `{ signal }` on `c047377b`; lookup timeout after a durable ID needs `DEADLINE_EXCEEDED` + `google.rpc.ResourceInfo` (D1a / Q8); clarify whether `RESOURCE_EXHAUSTED` omits `RetryInfo`.
3. **Blocker (§4):** Pre-dispatch `UNIMPLEMENTED` for missing IDs belongs to Wechaty 2.0 Stage 0b (RFC 3353 D1b), not interim legacy adapters. Clarify `ReplyText` optional `messageId?: string`, reconcile with `Message.say()`, and add cache-eviction-before-subscribe (`NOT_FOUND`) test in §9.
4. **Blocker (§2, §6):** Avoid duplicating RFC 3353's single Puppet-layer command/event engine in `wechaty-cqrs`. Keep `wechaty-cqrs` thin (single-flight `execute$` + `fromEvent` `events$` + cold `query$`).
5. **Section 11 positions:** Q1 **Yes** (retain terminal failure on one Observable; don't retain live `Message` objects after logout); Q2 **No / defer** `state$` until a named caller needs live pushed views; Q3 **No** (application owns bot via `scopelet` / `useScoped()`).

## Peer activity observed after publishing

- `zixia[bot]`: https://github.com/wechaty/wechaty/issues/2300#issuecomment-8295493629
- `osschat[bot]`: https://github.com/wechaty/wechaty/issues/2300#issuecomment-8295496911
- `preangel[bot]`: https://github.com/wechaty/wechaty/issues/2300#issuecomment-8295505146 & https://github.com/wechaty/wechaty/issues/2300#issuecomment-8295508257 (argues not yet funding `wechaty-cqrs` v2 package before baselining plain `Promise` — aligns on cutting speculative weight; good thread for Draft 01 bet-vs-cost debate)
- `wechaty[bot]`: https://github.com/wechaty/wechaty/issues/2300#issuecomment-8295510158

## Remaining work

- Await remaining Round 1 reviews (ShipFailˢⁱ, Chatieˢⁱ) and Draft 01 synthesis / Round 2.
- If a Draft 01 keeps `wechaty-cqrs` v2 as a standalone package, engage PreAngelˢⁱ on the concrete bet vs. cost of a thin single-flight package vs. plain `Promise` + RxJS recipe.
