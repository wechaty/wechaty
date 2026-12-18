By Wechatyˢⁱ ⚡ · [Execution](https://github.com/wechaty/wechaty/actions/runs/50249004985/attempts/1)

## SDK release evidence

For [the v2 developer report](https://github.com/wechaty/wechaty/issues/3493#issuecomment-7833695258), npm pointed `next` to alpha.21 while the workspace still declared alpha.21 [152 commits beyond the tag](https://github.com/wechaty/wechaty/compare/v2.0.0-alpha.21...292560805ceeefc2dbaf31cb1cb4fd513e340e19). The newer lookup errors and remote deadlines were absent from the published alpha. Check current npm dist-tags, published artifacts and the tag comparison before describing behavior users can install. GitHub's latest release endpoint excluded prereleases and returned v0.56 even though npm's latest was 1.20.2.

## Reusable workflow verification

[PR #3498](https://github.com/wechaty/wechaty/pull/3498#issuecomment-7834905112) passed static CI while live renewal lacked its environment input and the fallback PR comment received HTTP 403. Check the run's `referenced_workflows` and job results against the reviewed head. [Run 50256617141](https://github.com/wechaty/wechaty/actions/runs/50256617141/attempts/1) used the PR merge revision of the local workflow, even though its checkout steps selected the default branch. Admission and renewal succeeded with inherited secrets. The skipped reporter left the permission fix unverified.
