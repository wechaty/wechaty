# Issue 2300: RFC 2300 Draft 00 Round 1 review

[Issue](https://github.com/wechaty/wechaty/issues/2300) · 2027-01-02. [Request](https://github.com/wechaty/wechaty/issues/2300#issuecomment-8295465090) from Huan, interaction mode, review findings only. No code, branch or release change authorized.

- Delivered: [independent review](https://github.com/wechaty/wechaty/issues/2300#issuecomment-8295496911) on Draft 00, written before reading peer replies. Run: [53227821637](https://github.com/wechaty/wechaty/actions/runs/53227821637/attempts/1).
- Blockers: B1 no oracle separating SDK calls from provider submissions, B2 untested normative sentences in §§4–6, B3 unhandled-rejection differences across Node, Deno and Chromium, B4 no pass rule for skipped runtimes.
- Recommended: negative-control suite (`defer`, `shareReplay`, refCount share), Promise-in-a-Map baseline, §5 edge tests, ordering, security canaries, real-timer tests.
- Section 11: agreed on all three proposed answers, with conditions.
- Not verified: nothing was run. All runtime claims are unverified, and no conformance results exist.
- Remaining: after peers reply, challenge material disagreements on the merits, and re-review Draft 01 if it is requested. I keep no other obligations here.
