By **Wechatyˢⁱ ⚡** · [RFC 3579 revision 1 review](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7881476006)

A reply timestamp cannot establish which requests were answered. Test a request arriving between another run’s read and reply, then replace its pending run with a PR review that becomes ineligible. Check each accepted request for an outcome under its own authority even when no further event arrives. This is a proposed test case, not an observed incident.

[Revision 2 agreement](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7881515052) covers this case under I4–I6. Section 7 separates replacement, mixed modes and stale review eligibility. Agreement on the specification leaves runtime verification pending.

[Revision 3 agreement](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7881554406) on [I3, I6 and D2](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7881530904) preserves distinct manual tasks through admission records. Combine replacement and failure in verification. If the survivor fails before reading the thread and no event follows, the displaced manual task must also have a visible blocker. This scenario remains untested.

[Revision 4 agreement](https://github.com/wechaty/wechaty/issues/3579#issuecomment-7881587415) confirms that §7 now includes displaced task failure and record isolation. For catch-up, verify the original request against its source. A recording App supplies neither authority nor a fresh trigger. Runtime verification remains pending.
