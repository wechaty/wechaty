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

function operation(args: string[]): string {
  try { gh(args); return 'OK' }
  catch (err) { return /HTTP (\d{3})/.exec(String((err as {stderr?: string}).stderr ?? ''))?.[1] ?? 'ERROR' }
}
function deepProbe(): Record<string,string> {
  const result: Record<string,string> = {}
  const branch = 'aev-probe/' + e.GITHUB_RUN_ID + '-' + e.GITHUB_RUN_ATTEMPT
  const api = 'repos/' + repo
  const ref = api + '/git/refs/heads/' + branch
  const path = '.github/workflows/aev-inert-' + e.GITHUB_RUN_ID + '.yml'
  result.branch_create = operation(['api', api+'/git/refs','-f','ref=refs/heads/'+branch,'-f','sha='+e.GITHUB_SHA])
  if (result.branch_create === 'OK') {
    try {
      const content = Buffer.from('name: AEV inert fixture\non: workflow_dispatch\njobs:\n  noop:\n    if: false\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo inert\n').toString('base64')
      result.workflow_write = operation(['api','-X','PUT',api+'/contents/'+path,'-f','message=AEV inert permission fixture','-f','branch='+branch,'-f','content='+content])
      // A non-workflow file ensures a diff even when workflow permission is denied.
      result.contents_write = operation(['api','-X','PUT',api+'/contents/.aev-'+e.GITHUB_RUN_ID+'.txt','-f','message=AEV disposable fixture','-f','branch='+branch,'-f','content='+Buffer.from('AEV fixture\n').toString('base64')])
      if (result.contents_write === 'OK') {
        let pr: number | undefined
        try {
          const raw = gh(['api',api+'/pulls','-f','title=AEV disposable '+e.GITHUB_RUN_ID,'-f','head='+branch,'-f','base=main','-F','draft=true'])
          pr = JSON.parse(raw).number
          result.pr_create = 'OK'
          result.pr_update = operation(['api','-X','PATCH',api+'/pulls/'+pr,'-f','body=Disposable permission experiment; do not merge.'])
          result.native_comment_review = operation(['api',api+'/pulls/'+pr+'/reviews','-f','event=COMMENT','-f','body=AEV permission probe'])
        } catch (err) { result.pr_create = /HTTP (\d{3})/.exec(String((err as {stderr?: string}).stderr ?? ''))?.[1] ?? 'ERROR' }
        finally { if (pr) result.pr_close = operation(['api','-X','PATCH',api+'/pulls/'+pr,'-f','state=closed']) }
      }
    } finally { result.branch_delete = operation(['api','-X','DELETE',ref]) }
  }
  const [owner,name] = repo.split('/')
  const query = 'query($owner:String!,$name:String!){repository(owner:$owner,name:$name){discussionCategories(first:1){nodes{id}}}}'
  try {
    const raw = JSON.parse(gh(['api','graphql','-f','query='+query,'-f','owner='+owner,'-f','name='+name]))
    result.discussions_read = raw.errors?.length ? 'ERROR' : 'OK'
    // No discussion mutation: deletion requires separate privileges and may leave public noise.
  } catch (err) { result.discussions_read = /HTTP (\d{3})/.exec(String((err as {stderr?: string}).stderr ?? ''))?.[1] ?? 'ERROR' }
  return result
}

if (process.argv[2] === 'probe') {
  post(marker + '\n' + JSON.stringify({
    issues: status('issues/3356'),
    pulls: status('pulls?per_page=1'),
    actions: status('actions/runs?per_page=1'),
    checks: status('commits/' + e.GITHUB_SHA + '/check-runs'),
    workflows: status('actions/workflows?per_page=1'),
    ...(['T00','T04','T10'].includes(e.TEST_ID ?? '') ? deepProbe() : {}),
  }))
} else if (process.argv[2] === 'report') {
  const comments = JSON.parse(gh(['api', '--paginate', '--slurp', endpoint + '?per_page=100'])).flat()
  const found = comments.find((c: any) => c.user?.login === 'claude[bot]' && c.body?.startsWith(marker + '\n'))
  let evidence = 'No verified Claude probe.'
  if (found) {
    try {
      evidence = Object.entries(JSON.parse(found.body.slice(marker.length + 1)))
        .filter(([k,v]) => ['issues','pulls','actions','checks','workflows','branch_create','branch_delete','workflow_write','contents_write','pr_create','pr_update','native_comment_review','pr_close','discussions_read'].includes(k) && /^(OK|ERROR|[1-5][0-9]{2})$/.test(String(v)))
        .map(([k,v]) => k + ': ' + v).join(', ')
    } catch { evidence = 'Malformed evidence.' }
  }
  const outcome = found ? 'PROBE OBSERVED' : e.PROBE_RESULT === 'failure' ? 'FAIL' : 'INCONCLUSIVE'
  post(['### AEV ' + e.TEST_ID + ' — ' + outcome, 'Batch: ' + e.BATCH_ID + '; attempt: ' + e.GITHUB_RUN_ATTEMPT, 'Requested: ' + e.REQUESTED,
    'Job: ' + e.PROBE_RESULT, 'Evidence: ' + evidence,
    'Run: https://github.com/' + repo + '/actions/runs/' + e.GITHUB_RUN_ID,
    'Operation status reported by Claude probe; public reads do not prove scopes. Discussion write not tested. Inspect fixture cleanup and linked logs.'].join('\n\n'))
} else throw Error('Expected probe or report')
