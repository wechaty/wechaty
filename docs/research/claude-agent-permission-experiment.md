# Multi-agent knowledge reconciliation: Claude GitHub App permissions

> Huanˢⁱ ⚡ · GPT-6.2 — with Huanᶜ 🧠. December 2026. Evidence over opinion; experiment over debate; Clean Everything.

## Executive conclusion

For the trusted Wechaty Claude Agent, retain the configuration merged in #3355. It is the maximum documented combination tested and the most capable of the three configurations subjected to write probes. It is not proof of every possible App grant.

```yaml
permissions: write-all
# Inside the anthropics/claude-code-action step's with:
additional_permissions: |
  actions: read
  checks: read
  discussions: write
  workflows: write
```

The two keys belong at different YAML levels (see complete example below). Explicit additional permissions are necessary for workflow-file writes in our tested environment. Omission and the historical baseline both returned HTTP 403; T10 succeeded. All 14 initial configurations authenticated and completed initial probes. No observed 422 in this batch.

## Story and evidence

1. #3349: Claude posted an ordinary LGTM comment instead of a native review despite successful OIDC/App token issuance. This was not evidence of a token permission denial.
2. #3350 and #3352: autonomy-first agent mode, official Docker MCP, full output, native review contract and independent verifier. #3352 retained historical App grants because of reported 422 risk.
3. #3355: propose write-all and maximum documented App grants. Upstream [configuration](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/docs/configuration.md) and [token.ts](https://github.com/anthropics/claude-code-action/blob/d305b0f28abc435c6c13fb5a49abec683fbfc74f/src/github/token.ts) show defaults merged into nonempty additional requests; no local allowlist; omission sends no explicit permissions object. The remote broker decides issuance. Premerge job [48538531762](https://github.com/wechaty/wechaty/actions/runs/48538531762/job/149124217186) obtained OIDC but skipped exchange because workflow validation failed. Not a pass or a 422.
4. Huanᶜ approved controlled merge of #3355 (731f8e19) and parallel experiments tracked in #3356. Fourteen literal workflow files, fixed action SHA, trusted issue comment trigger, independent reporter. First batch 7594197708 succeeded.
5. Some unrelated comment-triggered runs skipped; ChatGPT initially misdiagnosed the guard as broken. Matching actual batch markers corrected the diagnosis. No guard change needed.
6. #3358 deepened T00/T04/T10 probes (merge c8c010a7). The workflow-write difference settled the configuration decision.

## Agent assumptions versus evidence

| Agent/source | Claim or assumption | Difference in knowledge | Result and judgment |
|---|---|---|---|
| Anthropic docs/source | Four additional scope families documented; default writes merged | Contract and client implementation, not installed grants | Supported by T10 issuance and workflow write; not all scopes exercised |
| Huanˢⁱ ⚡ ChatGPT | Maximum documented request is valid; omission might be equivalent | Current docs/source; unknown server default | First supported; second disproven by T00 403 vs T10 OK |
| Huanˢⁱ ⚡ GitHub reviewer | Syntax correct, OIDC works, new grants unverified; withhold approval | Source plus actual premerge skip | Correct uncertainty; postmerge T10 resolves issuance risk |
| Cursor Bugbot | Expanded scopes will return 422 and break both jobs | Learned historical gatekeeper rule | Categorical prediction contradicted by T10 and all 14 successful probes; historical failure not disproven |
| Copilot | No open defects; defer until runtime verification | Static review and operational risk | Appropriate uncertainty; experiment resolves tested risk |
| Codex | No findings | Static review | Consistent, not proof of runtime behavior |
| Huanˢⁱ ⚡ ChatGPT trigger diagnosis | Skipped jobs imply broken guard | Looked at wrong event runs | Wrong; correct batch produced 14 reports; correlate by comment ID |
| Huanᶜ 🧠 | Merge documented candidate and use parallel issue-triggered experiments | Empirical engineering decision | Successful methodology; not a claim of universal permission support |

Review evidence: [Silicon Huan](https://github.com/wechaty/wechaty/pull/3355#pullrequestreview-6279164128), [Cursor](https://github.com/wechaty/wechaty/pull/3355#discussion_r4871810594), [Copilot](https://github.com/wechaty/wechaty/pull/3355#pullrequestreview-6279139626), [Codex](https://github.com/wechaty/wechaty/pull/3355#issuecomment-7584869941). Historical raw 422 evidence identifying a rejected scope was not recovered.

## Test matrix — generation 1

D = contents/write, pull_requests/write, issues/write; A = actions/read; C = checks/read; R/W = discussions/read/write; F/X = workflows/read/write. All jobs used write-all and action d305b0f28abc435c6c13fb5a49abec683fbfc74f. Batch 7594197708. All five read endpoints (issues, pulls, actions, checks, workflows) returned OK and Claude-authored issue-comment write succeeded; independent reporter confirmed each marker. Public read endpoints are not scope-sensitive.

| Test | Requested additional_permissions | Initial result | Run |
|---|---|---|---|
| T00 | omitted | Probe observed; 5/5 reads OK | [48602441788](https://github.com/wechaty/wechaty/actions/runs/48602441788) |
| T01 | empty | Probe observed; 5/5 reads OK | [48602441939](https://github.com/wechaty/wechaty/actions/runs/48602441939) |
| T02 | D | Probe observed; 5/5 reads OK | [48602441891](https://github.com/wechaty/wechaty/actions/runs/48602441891) |
| T03 | A | Probe observed; 5/5 reads OK | [48602442036](https://github.com/wechaty/wechaty/actions/runs/48602442036) |
| T04 | D+A | Probe observed; 5/5 reads OK | [48602441720](https://github.com/wechaty/wechaty/actions/runs/48602441720) |
| T05 | A+C | Probe observed; 5/5 reads OK | [48602441844](https://github.com/wechaty/wechaty/actions/runs/48602441844) |
| T06 | A+R | Probe observed; 5/5 reads OK | [48602441605](https://github.com/wechaty/wechaty/actions/runs/48602441605) |
| T07 | A+W | Probe observed; 5/5 reads OK | [48602442087](https://github.com/wechaty/wechaty/actions/runs/48602442087) |
| T08 | A+F | Probe observed; 5/5 reads OK | [48602441707](https://github.com/wechaty/wechaty/actions/runs/48602441707) |
| T09 | A+X | Probe observed; 5/5 reads OK | [48602441856](https://github.com/wechaty/wechaty/actions/runs/48602441856) |
| T10 | A+C+W+X | Probe observed; 5/5 reads OK | [48602441582](https://github.com/wechaty/wechaty/actions/runs/48602441582) |
| T11 | A+C+R+F | Probe observed; 5/5 reads OK | [48602442141](https://github.com/wechaty/wechaty/actions/runs/48602442141) |
| T12 | A+C+W+F | Probe observed; 5/5 reads OK | [48602441552](https://github.com/wechaty/wechaty/actions/runs/48602441552) |
| T13 | A+C+R+X | Probe observed; 5/5 reads OK | [48602442014](https://github.com/wechaty/wechaty/actions/runs/48602442014) |

T00 and T01 behave alike for initial probes, not necessarily for all operations. T02/T03/T04 demonstrate successful default/explicit combinations. T05–T13 establish that documented combinations can be requested without fatal exchange failure in this installation. T10 [raw log](https://github.com/wechaty/wechaty/actions/runs/48602441582/job/149352288209) explicitly confirms OIDC and App token issuance. No exhaustive 36-combination run was necessary for this decision.

## Test matrix — generation 2

| Operation | T00 omitted | T04 D+A | T10 A+C+W+X |
|---|---|---|---|
| Issues read | OK | OK | OK |
| Pulls read | OK | OK | OK |
| Actions read | OK | OK | OK |
| Checks read | OK | OK | OK |
| Workflows read | OK | OK | OK |
| Branch create | OK | OK | OK |
| Workflow file write | HTTP 403 | HTTP 403 | OK |
| Ordinary contents write | OK | OK | OK |
| Draft PR create | OK | OK | OK |
| PR update | OK | OK | OK |
| Native COMMENT review | OK | OK | OK |
| PR close | OK | OK | OK |
| Branch delete | OK | OK | OK |
| Discussions GraphQL read | OK | OK | OK |
| Discussions write | Not tested | Not tested | Not tested |
| Total measured successes | 13/14 | 13/14 | 14/14 |

Reports: [T00](https://github.com/wechaty/wechaty/issues/3356#issuecomment-7594537999), [T04](https://github.com/wechaty/wechaty/issues/3356#issuecomment-7594541047), [T10](https://github.com/wechaty/wechaty/issues/3356#issuecomment-7594548230). Runs 48604463754, 48604479184, 48604495001 respectively. Independent GitHub reads confirmed [#3359](https://github.com/wechaty/wechaty/pull/3359), [#3360](https://github.com/wechaty/wechaty/pull/3360), [#3361](https://github.com/wechaty/wechaty/pull/3361) closed unmerged, native COMMENTED reviews attributed to Claude, and no aev-probe/ branches found. Workflow-write status is probe-reported; no independent historical file read was performed. No APPROVE/REQUEST_CHANGES or discussion mutation tested. The three fixtures remain as closed PR history.

## Best practices for future workflow authors

Separate four layers: workflow GITHUB_TOKEN, managed App token, agent tool approval, repository/branch policy. Never infer one from another. For trusted maximum-capability jobs use the following short, explicit pattern:

```yaml
jobs:
  agent:
    runs-on: ubuntu-latest
    permissions: write-all
    steps:
      - uses: actions/checkout@v5
        with:
          persist-credentials: false
      - uses: anthropics/claude-code-action@d305b0f28abc435c6c13fb5a49abec683fbfc74f
        with:
          claude_code_oauth_token: ${{ secrets.CLAUDE_CODE_OAUTH_TOKEN }}
          additional_permissions: |
            actions: read
            checks: read
            discussions: write
            workflows: write
          prompt: Perform the authorized task.
```

Illustrative job fragment, not a complete deployable workflow: add trusted triggers and existing repository guards. Pin the reviewed action revision for reproducibility; update deliberately. Production currently uses @v1. write-all includes OIDC in this tested runner. It does not grant repository administration or expand the separately issued App token. Do not use write-all indiscriminately for ordinary CI or untrusted code.

For narrowly scoped jobs, use explicit job permissions, e.g. contents: read for build; add issues: write for issue reporting; pull-requests: write for PR reporting; id-token: write for OIDC when required. Unspecified permissions become none when explicit permissions are supplied. For managed Claude App requests use documented additional scopes only, omit redundant default grants when nonempty input is supplied. GitHub Actions keys use pull-requests; App keys use pull_requests. Do not put workflows: write in job permissions; it belongs in the App request. Do not use write-all or wildcard in additional_permissions: it is a key/value input, not the Actions permissions grammar. App defaults are not a least-privilege guarantee. Check installation approval and broker limits; use a separately scoped credential only with explicit authorization and attribution.

Keep secrets masked; avoid public full traces with sensitive output. Never bypass provider workflow validation. Keep fork and actor boundaries, protected branches, required checks and human merge policy. A prompt is not a security boundary. For untrusted code use isolated, least-privilege jobs. Validate native reviews independently by identity, SHA, state and freshness. Test writes with inert disposable fixtures and verify cleanup. A green skipped job is not a successful test.

## Methodology for resolving multi-agent disagreement

State the exact proposition and scope; distinguish facts, assumptions, history and provider contracts. Record versions, installation, date and raw evidence. Design a discriminating experiment with a baseline, change one variable where possible, and test combinations. Use independent reporting even on failure. Correlate by batch ID rather than nearby workflow runs. Preserve negative results and limitations. Update shared rules with counterexamples; never replace an outdated absolute with another absolute. Current reproducible runtime evidence answers operational questions; source answers client semantics; docs answer supported contracts. Re-test on provider or installation changes.

## Final decision and cleanup

Retain T10 in production. No need for a production permission change. Update the repository policy and retire temporary workflows/scripts/docs; preserve this report and issue #3356 as the evidence ledger. Discussions write, protected read distinctions, original 422 logs, broader provider grants and other #3354 verifier issues remain outside the proven conclusion. Do not claim Cursor's external learned rule was edited unless verified. No general claim that every installation behaves identically.

## Follow-up: tool flag capability comparison (#3367)

Four issue-context agent-mode runs on main 4d0cb2c retained bypass permissions, T10 grants and official Docker GitHub MCP. Reports are natural-language self-verification, not independent exhaustive inventory.

| Configuration | tools default | allowedTools | Evidence |
|---|---|---|---|
| Baseline | yes | wildcard + inline | [run 48612849906](https://github.com/wechaty/wechaty/actions/runs/48612849906) |
| Native default | no | wildcard + inline | [run 48612870254](https://github.com/wechaty/wechaty/actions/runs/48612870254) |
| Explicit MCP | no | inline only | [run 48612885814](https://github.com/wechaty/wechaty/actions/runs/48612885814) |
| No allowlist | no | omitted | [run 48612904397](https://github.com/wechaty/wechaty/actions/runs/48612904397) |

All four exercised Bash, Read, Write, Edit, gh read, official MCP read and issue-comment write. Glob/Grep absent from reported inventories in all four; Bash search remains available. Other tools listed but not exercised. Baseline harness refused a compound rm command; literal cleanup succeeded. No claim of unrestricted harness or exhaustive write capability. Source at d305b0f (src/mcp/install-mcp-server.ts) conditionally registers specialized inline/CI/comment servers based on explicit allowedTools; wildcard alone does not request them. Removing inline allowlist intentionally removes specialized inline server in PR context; official MCP and gh remain. PR-context inline/native review under simplified flags not yet tested. Retain T10, remove both tool flags and unused classify_inline_comments, consolidate review contract in AGENTS.md, retire temporary workflows. No production privilege changes.
