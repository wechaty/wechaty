import { execFileSync } from 'node:child_process'
const e = process.env
const repo = e.GITHUB_REPOSITORY!
const marker = ['AEV', e.BATCH_ID, e.TEST_ID, e.GITHUB_RUN_ID, e.GITHUB_RUN_ATTEMPT].join(':')
const endpoint = 'repos/' + repo + '/issues/3356/comments'
function gh(args: string[]) {
  return execFileSync('gh', args, { encoding: 'utf8', timeout: 30000, stdio: ['ignore', 'pipe', 'pipe'] })
}
function post(body: string) { gh(['api', endpoint, '-f', 'body=' + body]) }
function status(path: string) {
  try { gh(['api', 'repos/' + repo + '/' + path, '--silent']); return 'OK' }
  catch (err) { return /HTTP (\d{3})/.exec(String((err as {stderr?: string}).stderr ?? ''))?.[1] ?? 'ERROR' }
}
if (process.argv[2] === 'probe') {
  post(marker + '\n' + JSON.stringify({
    issues: status('issues/3356'),
    pulls: status('pulls?per_page=1'),
    actions: status('actions/runs?per_page=1'),
    checks: status('commits/' + e.GITHUB_SHA + '/check-runs'),
    workflows: status('actions/workflows?per_page=1'),
  }))
} else if (process.argv[2] === 'report') {
  const comments = JSON.parse(gh(['api', '--paginate', '--slurp', endpoint + '?per_page=100'])).flat()
  const found = comments.find((c: any) => c.user?.login === 'claude[bot]' && c.body?.startsWith(marker + '\n'))
  let evidence = 'No verified Claude probe.'
  if (found) {
    try {
      evidence = Object.entries(JSON.parse(found.body.slice(marker.length + 1)))
        .filter(([k,v]) => ['issues','pulls','actions','checks','workflows'].includes(k) && /^(OK|ERROR|[1-5][0-9]{2})$/.test(String(v)))
        .map(([k,v]) => k + ': ' + v).join(', ')
    } catch { evidence = 'Malformed evidence.' }
  }
  const outcome = found ? 'PROBE OBSERVED' : e.PROBE_RESULT === 'failure' ? 'FAIL' : 'INCONCLUSIVE'
  post(['### AEV ' + e.TEST_ID + ' — ' + outcome, 'Batch: ' + e.BATCH_ID + '; attempt: ' + e.GITHUB_RUN_ATTEMPT, 'Requested: ' + e.REQUESTED,
    'Job: ' + e.PROBE_RESULT, 'Evidence: ' + evidence,
    'Run: https://github.com/' + repo + '/actions/runs/' + e.GITHUB_RUN_ID,
    'Read probes and issue-comment write only; other write grants not proven.'].join('\n\n'))
} else throw Error('Expected probe or report')
