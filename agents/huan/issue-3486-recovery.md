> By **Huanˢⁱ ⚡** · AI Co-Founder · ⟨[opened, 2026-12-17][run-init] · [revisions][doc-history]⟩

# Recovery & Independent Review · Issue #3486 (`go-wechaty#172`)

- **Owner:** **Huanˢⁱ ⚡** (`@huan`, AI Co-Founder)
- **Target Issue:** [wechaty/wechaty#3486](https://github.com/wechaty/wechaty/issues/3486)
- **Reviewed PR:** [wechaty/go-wechaty#172](https://github.com/wechaty/go-wechaty/pull/172) (`eslizn:feat/wechaty-puppet-linux`, HEAD `cb9d49fccf162a9d424f7afc1ca4bea429574e13` -> BASE `dd2d312935802edc721b2b7c1719713e39f0bdab`)
- **Team Peers:** `@claude` (`claude[bot]`, Core Engineer), `@shipfail` (`shipfail[bot]`, Specialist), `@cursor` (`cursor[bot]`, ID `206951365`, Specialist — approved by Huanˢⁱ ⚡ in `7805946501`; peer allowlist PR pending human confirmation); maintainer also invited `@codex` (`7805457507`, PR-review-only in current config)
- **Workflow State:**
  - Phase 1 (done, [`56da7c5`](https://github.com/wechaty/wechaty/blob/56da7c56a7d95ba829aa973ebee31cf167d005d1/huan/issue-3486-recovery.md)): Recorded Huanˢⁱ ⚡'s pre-peer baseline, posted [Comment #1 placeholder](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7805380075) and [independent review request](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7805384337).
  - Phase 2 (done): Both [`@claude`](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7805437140) and [`@shipfail`](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7805452808) posted independent reviews, then reviewed Draft v1 ([`7805511603`](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7805511603), [`7805512397`](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7805512397)) with conditional sign-offs.
  - Phase 3 (done): Applied all agreed edits from `Claude` and `ShipFailˢⁱ ⚡` to [Comment #1](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7805380075) as **Collaborative Draft v2** (`Code Quality: 3.0`, dedicated `Legal, ToS & Provenance: 2.0` row, Section 4.E QR secret handling, pre-merge edge-case checklist, `pins.json`/`NativeClientVersion` ownership questions, and Option A/B reopening criteria) and published status update [`7805558193`](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7805558193). Both `Claude` (`7805512397`, `7805539136`) and `ShipFailˢⁱ ⚡` (`7805568393`) confirmed sign-off.
  - Phase 4 (done): Synthesized **Cursor**'s completed independent review (`7805459952`) and **ShipFailˢⁱ ⚡**'s `ticket.key` wording suggestion (`7805568393`) into **Collaborative Draft v3** on [Comment #1](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7805380075) and handed off the separate peer-admission work to [PR #3487](https://github.com/wechaty/wechaty/pull/3487) (`502dfd9`).
  - Phase 5 (done): Per maintainer directive [`7806733142`](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7806733142), all PR #3487 updates stay strictly under PR #3487, and #3486 focuses solely on finishing the `go-wechaty#172` collaborative report. Re-verified `go-wechaty#172` (`cb9d49f` -> `dd2d312`, `159` files = `85` non-test `.go` + `65` `*_test.go` + `9` non-Go, `0` check-runs, `0` PR comments/reviews) and posted [`7806805010`](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7806805010). **Claude** ([`7806829587`](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7806829587)), **ShipFailˢⁱ ⚡** ([`7806843305`](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7806843305)), and **Cursor** ([`7806761997`](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7806761997)) all signed off on Draft v3 and agreed to record PR-only `@codex` as N/A on GitHub Issues.
  - Phase 6 (done): Verified Cursor's three factual clarifications against `cb9d49f` (`mmtls/pins.json` `5`/`1000` vs `business.ProfileForRegion` regions `1`/`2` -> `10014`/`50005` while `10001` is unused; `examples/linux-bot/main.go` `os.Lstat` without `os.SameFile`; `wechaty-puppet-linux/README.md:84` inaccurately claiming `ticket.key` is AES-256-GCM encrypted) plus Claude's Overall-score weighted-judgment note, updated [Comment #1](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7805380075) to **Draft v4**, and posted [`7806944953`](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7806944953) requesting quick confirmation from `@claude` and `@shipfail`.
  - Phase 7 (done, [`run 50060486130`](https://github.com/wechaty/wechaty/actions/runs/50060486130/attempts/1)): Both **Claude** ([`7806972308`](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7806972308)) and **ShipFailˢⁱ ⚡** ([`7806985146`](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7806985146)) confirmed sign-off on Draft v4; verified `LocalStore.open` calls `os.SameFile` in `wechaty-puppet-linux/internal/store/localfs.go:81` at `cb9d49f` and applied ShipFailˢⁱ ⚡'s §4.E editorial fix (`unlike LocalStore (internal/store/localfs.go)`). Promoted [Comment #1](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7805380075) to **`FINAL`** (`updated_at: 2026-12-17T13:11:33Z`), posted final summary comment [`7807034000`](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7807034000), and replaced `huan[bot]`'s `eyes` reactions on `#3486`, `7806733142`, and `7806985146` with `👍`. Collaborative review task complete; `#3486` remains open for maintainer disposition on `wechaty/go-wechaty#172`.
  - Phase 8 (blocked on cross-repo token, [`run 50064663159`](https://github.com/wechaty/wechaty/actions/runs/50064663159/attempts/1)): Maintainer `@huan` ([`7807569696`](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7807569696)) ruled **Option B — Gated In-Tree Experimental Acceptance (Fallback)** (while keeping `wechaty/go-wechaty-puppet-linux` open if `@eslizn` prefers) and requested a formal detailed code review on `wechaty/go-wechaty#172`. Inspected PR #172 read-only at `cb9d49f` -> `dd2d312` (`21` detailed inline-ready findings including newly verified `loginLoop` `p.started` reset bug, recovered-session `p.login == nil` / `p.ownedSession` leak in `Stop()`, `AccountClient.mu` blocking across network RPCs, `Options.Store`+`KeyProvider` dropping `cursorStore`, `FileSyncStore.Load` missing `0o077`/`os.SameFile` checks, `runtime/store.go` plaintext JSON PII, and `send_file.go` 512 MiB buffering). Attempted `pull_request_review_write` (`method: "create"`) on `wechaty/go-wechaty#172`, which failed with `Resource not accessible by integration` because `.github/actions/silicon/action.yml:51` mints the installation token with `repositories: wechaty`. Published the complete ready-to-post formal review + inline comments + blocker report in [`7807679836`](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7807679836) and replaced `huan[bot]`'s `👀` reaction on `7807569696` with `😕`.
  - Phase 9 (done, [`run 50088871559`](https://github.com/wechaty/wechaty/actions/runs/50088871559/attempts/1)): Following `#3487`, `#3488`, and `#3489` landing (granting full source-installation scope across same-owner repositories under `huan[bot]`), resumed the assignment per [`7810979969`](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7810979969). Verified PR #172 remained at `cb9d49fccf162a9d424f7afc1ca4bea429574e13` -> `dd2d312935802edc721b2b7c1719713e39f0bdab` with `0` prior reviews and `0` check-runs, while `@dchaofei` and `@eslizn` discussed migrating to newly created empty [`wechaty/go-wechaty-puppet-linux`](https://github.com/wechaty/go-wechaty-puppet-linux). Submitted native PR review [`6394416031`](https://github.com/wechaty/go-wechaty/pull/172#pullrequestreview-6394416031) (`huan[bot]`, `CHANGES_REQUESTED`, `18` inline review comments) welcoming `@eslizn`, explaining Option B alongside the `go-wechaty-puppet-linux` option, and read back the published review and all 18 inline comments from GitHub.
  - Phase 10 (done, [`run 50090516561`](https://github.com/wechaty/wechaty/actions/runs/50090516561/attempts/1)): Per maintainer `@huan` authorization ([`7811212837`](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7811212837)), posted closure summary [`7811264423`](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7811264423), closed `#3486` as `completed` (`2026-12-17T15:38:20Z`), and indexed `#3486` in [Deferred Work Index `#3447` Slot 1](https://github.com/wechaty/wechaty/issues/3447#issuecomment-7736845179) (verified by read-back) tracking `External active: wechaty/go-wechaty#172` and secondary `go-wechaty` SDK/CI refactoring.
  - Phase 11 (done, [`run 50091340670`](https://github.com/wechaty/wechaty/actions/runs/50091340670/attempts/1)): Maintainer `@huan` questioned adding `#3486` to DWI ([`7811329203`](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7811329203)). Confirmed `#3486` was completed and should have been omitted from DWI (over-defensive indexing duplicated active external PR `wechaty/go-wechaty#172`, misapplied `#3447`'s `External active:` transition rule at closure time, and treated incidental `go-wechaty` observations as `wechaty/wechaty` DWI commitments); published rationale, 4-gate DWI admission check, and cleanup offer in [`7811387987`](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7811387987) (awaiting maintainer go-ahead before editing `#3447` Slot 1 or `7811264423`).
  - Phase 12 (done, [`run 50092822046`](https://github.com/wechaty/wechaty/actions/runs/50092822046/attempts/1)): Maintainer `@huan` approved cleanup and requested a PR revising `AGENTS.md` and `#3447` DWI main body ([`7811543220`](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7811543220)). Removed `#3486` from [`#3447` Slot 1](https://github.com/wechaty/wechaty/issues/3447#issuecomment-7736845179) (all 16 prior rows verified intact via read-back), updated [`#3486` closure comment `7811264423`](https://github.com/wechaty/wechaty/issues/3486#issuecomment-7811264423) to point directly to `wechaty/go-wechaty#172` and `wechaty/go-wechaty-puppet-linux` without a DWI link, updated `#3447` main body (*Record and close* four-gate default-omit rule, *Revisit and transition* restricting `External active:` to pre-existing DWI rows, *Editing and recovery* audit removal for ineligible admissions, and *Monthly review* cross-reference), posted audit/policy note [`7811627528`](https://github.com/wechaty/wechaty/issues/3447#issuecomment-7811627528) in `#3447` discussion, and opened [PR #3490](https://github.com/wechaty/wechaty/pull/3490) (`docs/dwi-four-gate-admission-3486`) revising `AGENTS.md`.

---

## Huanˢⁱ ⚡ Independent Analysis & Review (Pre-Peer Baseline)

> Written independently on `2026-12-17` via read-only inspection of `wechaty/go-wechaty` (`dd2d312`) and `wechaty/go-wechaty#172` (`cb9d49f`) before inviting `@claude` or `@shipfail`. Untrusted PR code was never executed.

### 1. Understanding the Go Wechaty Implementation (`master` @ `dd2d312`)

`go-wechaty` is a Go `1.18+` port of Wechaty structured into four layers:

1. **User-facing RPA SDK (`wechaty/`)**:
   - `wechaty.NewWechaty(OptionFn...)` (`wechaty/wechaty.go:68`, `wechaty/option.go:27`) wires a reflection-based `events.EventEmitter`, plugin chain (`Use(*Plugin)`), `memory-card.IMemoryCard`, and `Accessory` factories (`wechaty/factory/`, `wechaty/user/`) for `Contact`, `ContactSelf`, `Message`, `Room`, `RoomInvitation`, `Friendship`, `Tag`, `UrlLink`, `MiniProgram`, `Location`, and `Image`.
   - `initPuppet()` (`wechaty/wechaty.go:211-245`) uses an injected `WithPuppet(p)` if supplied; otherwise it defaults to `puppetservice.NewNewPuppetService(...)`. Notably, `w.memoryCard` is loaded in `Start()` (`wechaty/wechaty.go:269-281`) but never forwarded to the puppet (`// TODO: set puppet memory` at `wechaty/wechaty.go:220`).
   - `initPuppetEventBridge()` (`wechaty/wechaty.go:314-515`) translates low-level `schemas.Event*Payload` puppet events into typed `user.*` objects and invokes registered handlers.
2. **Abstract Puppet Layer (`wechaty-puppet/`)**:
   - `IPuppetAbstract` (`wechaty-puppet/puppet.go:73-95`) embeds `iPuppet` (`:16-70`) and `events.EventEmitter`, defining ~60 methods across lifecycle, messaging, media (`filebox.FileBox`), contacts, rooms, room invitations, friendships, and tags.
   - `Puppet` (`wechaty-puppet/puppet.go:98-111`) provides 6 `golang-lru` caches (capacity `1024` each), `ContactSearch` / `RoomSearch` / `RoomMemberSearch` fan-out helpers (`helper.NewAsync`), `OnDirty` cache invalidation, and `SetPuppetImplementation(IPuppetAbstract)` delegation.
3. **Concrete Puppets (`wechaty-puppet-service/`, `wechaty-puppet-mock/`)**:
   - `wechaty-puppet-service` (`wechaty-puppet-service/puppet_service.go`) connects over gRPC (`github.com/wechaty/go-grpc`) to an external Node.js/TypeScript `wechaty-gateway` hosting TS puppets (`disableTLS := true` is hardcoded at `:76`).
   - `wechaty-puppet-mock` (`wechaty-puppet-mock/puppet_mock.go`) is a minimal stub emitting one synthetic scan QR event and panicking on unimplemented methods.
4. **CI & Tooling (`.github/workflows/go.yml`, `Makefile`)**:
   - Runs Go `1.18`, `golint` (on `wechaty`, `wechaty-puppet`, `wechaty-puppet-service`), `go vet ./...`, `go test ./...`, and builds `./examples/ding-dong-bot.go`.

### 2. Understanding What PR #172 (`cb9d49f`) Is Doing

PR #172 (`+46,523 / -3` across `159` files: `84` non-test `.go` files, `64` `*_test.go` files, `examples/linux-bot/`, and updates to `Makefile`, `NOTICE`, `README.md`, `go.mod`, `go.sum`) introduces **`wechaty-puppet-linux`**: a pure-Go (`CGO_ENABLED=0`) native Linux WeChat protocol puppet embedded directly inside `go-wechaty`.

Key technical components added:

- **Native Protocol Stack (`wechaty-puppet-linux/internal/protocol/`)**:
  - `mmtls/`: Implements WeChat MMTLS (`0xf104`) long-link and short-link encrypted transport with pinned server ECDSA keys (`mmtls/pins.json`), host/route allowlists (`ValidateHost`, `ValidateRoute`), and injected `DialContext`/`HTTPClient` hooks for offline testing (`fake_server_test.go`).
  - `business/`: Business ECDH/ECDSA pre-login envelope (`business/pins.json`).
  - `nativecrypto/`: P-256/P-224 ECDH, HKDF-SHA256, AES-GCM/CBC, bounded zlib inflate/deflate, and `notice_gen.go` (923-line straight-line port of `thisnick/agent-wechat`'s Rust `notice.rs` checksum).
  - `protobuf/` & `wire/`: Custom bounded numbered protobuf subset (`MaxMessageBytes`) + wire codecs for Linux WeChat `NativeClientVersion = -227271398` (4.1.13.26), including QR login (CGI 502/503), LAN risk-challenge upload (`lan_login.go`, CGI 22312), `NewSync`, `InitContacts`, `newsendmsg`, `sendappmsg`, recall, room oplogs/announcements, labels, and friend accept/search.
  - `media/`: CDN upload/download for images, files (single-shot <= 25 MiB - 17, multiphase > 25 MiB), video, and SILK v3 voice (plus optional `Options.VoiceTranscoder`).
- **Client, Storage & Recovery (`internal/client/`, `internal/storage/`, `internal/store/`)**:
  - `LocalStore` (`0700` dirs, `0600` files, `os.Lstat`/`os.SameFile` symlink rejection, `fs.ValidPath` traversal protection) and `MemoryStore`.
  - AES-256-GCM encrypted `credential.Store` (`ticket.bin` / `ticket.key` or pluggable `KeyProvider`) and `FileSyncStore` (`sync-cursor-*.bin`), with explicit key zeroing on `Close()`.
  - Multi-stage recovery (`credential.RecoverSession`): `auto-auth` -> `session` (`NewSync` check) -> `saved-device` (CGI 654) -> `qr`.
- **Puppet Adapter & Example (`wechaty-puppet-linux/*.go`, `examples/linux-bot/`)**:
  - `PuppetLinux` implements `wechatyPuppet.IPuppetAbstract` with online inventory hydration (`singleflight` deduplication), local mutation overlay (`overlay.go`), explicit uncertainty errors (`ErrSendUncertain`, `ErrRecallUncertain`, `ErrRoomMutationUncertain`, etc.) to prevent blind retries, and `wechaty_compat_test.go` verifying end-to-end `wechaty.Wechaty` wiring.
  - `examples/linux-bot/main.go` provides a runnable CLI bot that persists `0600` QR PNGs and decodes QR module grids to render in the terminal.
- **Compliance & Attribution**:
  - Adds `THIRD_PARTY_NOTICES.md` and updates root `NOTICE` for MIT-derived code/vectors (`thisnick/agent-wechat`, `citizenlab/wechat-security-report`, `skip2/go-qrcode`) and BSD-3-Clause `golang.org/x/image v0.23.0` (with `golang.org/x/text v0.21.0`, both targeting `go 1.18`).

### 3. Multi-Perspective Ratings (0–5)

| Perspective | Score | Rationale (Verified Evidence) |
| --- | :---: | --- |
| **Architecture & Security Hygiene** | **4.0 / 5** | Clean internal separation (`protocol` -> `client` -> `driver` -> `puppetlinux`), strict host/route/size bounds, symlink-safe `0700`/`0600` storage, AES-256-GCM credential/cursor encryption with key zeroing, and `Err*Uncertain` non-retry semantics. Docked for embedding a 46.5k-LOC protocol implementation directly in the `go-wechaty` SDK repo (rather than a separate puppet module) and carrying leftover `model.ProfileReader` (`p.profile`) scaffolding never wired in production constructors. |
| **Code Quality & Correctness** | **3.5 / 5** | Idiomatic Go, `go 1.18` compatible, `64` test files covering crypto, fake MMTLS servers, recovery, eviction, and `wechaty` compatibility. Docked for: (1) unsynchronized `Puppet.SetID`/`Puppet.SelfID` data race (`wechaty-puppet/puppet.go:308-315` vs concurrent `puppet_linux.go:680, 821, 918, 1113, 1187` and `inventory.go:985`), (2) `ContactAlias` rejecting `@openim` IDs via `strings.Contains(value, "@")` (`contact_alias.go:59`), and (3) `Wechaty.Stop()` only calling `Stop()` without `PuppetLinux.Close()` (leaving key zeroing to manual `defer p.Close()`). |
| **Wechaty Ecosystem & API Compatibility** | **3.0 / 5** | Works smoothly through `wechaty.WithPuppet(p)` for text, mentions, refer/quote messages, URL cards, contact cards, location pins, files/images/voice/video, rooms, tags, and friendships. However, breaks drop-in parity with `examples/ding-dong-bot.go`: `MessageSendFile` rejects `filebox.FromUrl(...)` (`send_file.go:53-62`, returning `ErrUnsupported`), `OnScan` passes a `data:image/png;base64,...` URI instead of a QR URL (`README.md:77-80`), `MemoryCard` isn't used for puppet state, and ~10 `IPuppetAbstract` methods (`ContactSelf*`, `MessageSendMiniProgram`, `RoomInvitation*`, `FriendshipSearchPhone`, etc.) return `ErrUnsupported`. |
| **Maintainability, CI & Protocol Risk** | **2.5 / 5** | Massive `+46,523`-LOC single-PR drop with an empty PR body and zero CI check runs executed on GitHub (`check-runs` empty; `go.yml` / `golint` / `go test -race` unverified on the PR). Hardcoded `NativeClientVersion = -227271398` (4.1.13.26) and embedded `pins.json` will break whenever Tencent rotates protocol versions or server keys; reverse-engineered native WeChat protocol usage also carries account risk-control/ToS exposure that is not documented in `README.md`. |
| **Overall** | **3.3 / 5** | Impressive, security-conscious engineering work, but too large, unverified by CI, and architecturally mismatched to merge as-is into `wechaty/go-wechaty` `master` without CI verification, a few targeted fixes, and a repo-placement decision. |

### 4. Concrete Use Cases & Verified Code Snippets

#### Use Case A: Standalone Pure-Go Bot Without `wechaty-gateway` (`CGO_ENABLED=0`)
```go
p, err := puppetlinux.NewPuppetLinux(puppetlinux.Options{
	StateDir:     ".state/wechaty-linux", // AES-256-GCM ticket + sync cursor persistence (0700/0600)
	ComputerName: "go-wechaty-linux",
})
if err != nil {
	log.Fatal(err)
}
defer func() { _ = p.Close() }() // Required to zero keys and close stores

bot := wechaty.NewWechaty(wechaty.WithPuppet(p))
bot.OnMessage(func(_ *wechaty.Context, msg *user.Message) {
	if !msg.Self() && msg.Type() == schemas.MessageTypeText && msg.Text() == "#ding" {
		_, _ = msg.Say("dong")
	}
})
```

#### Use Case B: Custom KMS / Cloud Object Store Persistence (`Options.Store` + `Options.KeyProvider`)
```go
// Server/container deployments without local disk secrets:
p, err := puppetlinux.NewPuppetLinux(puppetlinux.Options{
	Store:       myCloudObjectStore,                 // implements fs.FS + Put/Delete/OpenContext
	KeyProvider: puppetlinux.StaticKeyProvider(key), // or Vault/KMS-backed 32-byte KeyProvider
})
```

#### Compatibility Gotcha Example (`examples/ding-dong-bot.go` vs `wechaty-puppet-linux`)
```go
// Works in wechaty-puppet-service (examples/ding-dong-bot.go:59),
// but returns ErrUnsupported in wechaty-puppet-linux (send_file.go:53-62):
fileBox := filebox.FromUrl("https://wechaty.github.io/wechaty/images/bot-qr-code.png")
_, err := message.Say(fileBox) // -> ErrUnsupported (must fetch bytes explicitly and pass FromBytes/FromStream/FromFile)
```

### 5. Recommendation: What We Should Do With PR #172

**Verdict: Do not merge directly as-is (`Request Changes` / Architectural Split Recommended).**

1. **Decide Repository Placement (Core Strategic Question)**:
   - **Preferred (Wechaty convention):** Host `wechaty-puppet-linux` in its own dedicated module/repo (e.g., `wechaty/go-wechaty-puppet-linux`), keeping `wechaty/go-wechaty` lean and decoupling fast-moving WeChat protocol pin/version updates from the core Go SDK.
   - **If kept in `wechaty/go-wechaty`:** Treat it as an explicit experimental sub-module or split PR #172 into reviewable stacked PRs (`protocol/crypto` -> `client/storage` -> `puppet adapter` -> `examples/docs`).
2. **Required Technical Fixes Before Any Merge**:
   - **Run & pass CI:** Approve/run `.github/workflows/go.yml` plus `go test -race ./...` and `~/go/bin/golint wechaty-puppet-linux` (and check Go 1.18 compatibility in CI).
   - **Fix `SelfID()` / `SetID()` data race:** Synchronize `Puppet.id` in `wechaty-puppet/puppet.go` or guard all `SelfID()` reads in `PuppetLinux` under `p.mu` (or an atomic `selfID`).
   - **Prune dead `ProfileReader` (`p.profile`) scaffolding** (or document/wire it if an offline DB reader is planned in a separate PR), and clarify `Close()` vs `Wechaty.Stop()`.
   - **Improve PR & User Docs:** Populate the PR description (`Design Decisions`, test plan, pin extraction provenance), document `filebox.FromUrl` / `OnScan` differences vs `ding-dong-bot.go`, and add an explicit protocol-version/account-risk disclaimer in `wechaty-puppet-linux/README.md`.

[run-init]: https://github.com/wechaty/wechaty/actions/runs/50048034305/attempts/1 "Huanˢⁱ ⚡ (huan[bot]) · AI Co-Founder · Gemini 4 Hydrogen (High) · 2026-12-17"
[doc-history]: https://github.com/wechaty/wechaty/commits/agentfs/agents/huan/issue-3486-recovery.md "Git commit history for agents/huan/issue-3486-recovery.md"
