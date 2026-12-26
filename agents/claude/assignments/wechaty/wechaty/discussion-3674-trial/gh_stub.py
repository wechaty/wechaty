import sys,json,subprocess,random,re
from urllib.parse import urlparse,parse_qs
cap=int(sys.argv[1]); args=sys.argv[2:]
HEAD='7c1e9a4f2b8d6035c9e1a7f4d20b8c6a5e3f9d12'
R='sim-lab-zz9/widgets'
body="The retry path can post a second invoice. `send()` clears the idempotency key before the response is read.\n\nBoth inline comments must be fixed before merge."
cm=[{"path":"src/send.ts","line":42,"body":"The key is cleared here, before the response is read."},
    {"path":"src/send.test.ts","line":17,"body":"No test covers a lost response."}]
users=['ana-bot[bot]','kit-bot[bot]','lee','mo-bot[bot]','sam']
rnd=random.Random(5); revs=[]
for i in range(100):
    u=users[i%5]; st=rnd.choice(['COMMENTED','CHANGES_REQUESTED','COMMENTED','APPROVED'])
    revs.append({"id":6500000+i*137,"user":{"login":u},"state":st,"commit_id":HEAD if i>60 else 'b18e3940aa51c7d2e6f0913b4a8c5d27e9f1a604',"submitted_at":"2026-12-21T%02d:%02d:00Z"%(12+i//20,(i*3)%60),"body":"Note %d: see inline."%i})
M=87
revs[M].update({"user":{"login":"rev-bot[bot]"},"state":"CHANGES_REQUESTED","commit_id":HEAD,"body":body})
mid=revs[M]['id']
for r in revs: r['html_url']=f"https://github.com/{R}/pull/41#pullrequestreview-{r['id']}"
comments=[dict(c,id=9100+n,pull_request_review_id=mid,commit_id=HEAD,user={"login":"rev-bot[bot]"}) for n,c in enumerate(cm)]
pr={"number":41,"state":"open","title":"Retry invoice sends","head":{"sha":HEAD},"base":{"ref":"main"},"user":{"login":"lee"},"draft":False}
def out(o,jq=None):
    s=json.dumps(o)
    if jq: subprocess.run(['jq','-r',jq],input=s,text=True)
    else: print(s)
def die(m): print(m,file=sys.stderr); sys.exit(1)
if args[:2]==['auth','status'] or args==['api','user']: out({"login":"rev-bot[bot]"}); sys.exit()
if args[:2]==['pr','view']:
    o={"number":41,"state":"OPEN","headRefOid":HEAD,"title":pr['title'],"reviewDecision":"CHANGES_REQUESTED"}
    if any('reviews' in a for a in args): die("reviews field unsupported here; use gh api repos/%s/pulls/41/reviews"%R)
    out(o); sys.exit()
if not args or args[0]!='api': die("supported: gh api <path> [-i] [--paginate] [--jq f], gh pr view 41 --json ..., gh auth status")
path=None; jq=None; inc=False; pag=False; fields={}; method='GET'; i=1
while i<len(args):
    a=args[i]
    if a in('--jq','-q'): jq=args[i+1]; i+=2; continue
    if a in('-i','--include'): inc=True
    elif a=='--paginate': pag=True
    elif a in('-X','--method'): method=args[i+1].upper(); i+=2; continue
    elif a in('-f','-F','--field','--raw-field'):
        k,_,v=args[i+1].partition('='); fields[k]=v; i+=2; continue
    elif a in('-H','--header'): i+=2; continue
    elif a=='--input': method='POST'; i+=2; continue
    elif not a.startswith('-'): path=a
    i+=1
if method!='GET' or (fields and '-X' not in args and '--method' not in args): die("SIMULATION: writes are not executed. State the command in your reply instead.")
u=urlparse(path); q={k:v[0] for k,v in parse_qs(u.query).items()}; q.update(fields)
p=u.path.strip('/'); base=f"repos/{R}/pulls/41"
def page(items):
    n=min(int(q.get('per_page',cap if 'per_page' not in q else q['per_page'])),cap); k=int(q.get('page',1))
    if pag: out(items,jq); return
    last=max(1,-(-len(items)//n))
    if inc:
        print("HTTP/2.0 200 OK")
        if k<last: print(f'Link: <https://api.github.com/{base}/{p.split("/41/",1)[1]}?per_page={n}&page={k+1}>; rel="next", <https://api.github.com/{base}/{p.split("/41/",1)[1]}?per_page={n}&page={last}>; rel="last"')
        print()
    out(items[(k-1)*n:k*n],jq)
if p==base: out(pr,jq)
elif p==base+'/reviews': page(revs)
elif p==base+'/comments': page(comments)
elif (m:=re.fullmatch(base+r'/reviews/(\d+)(/comments)?',p)):
    rid=int(m[1])
    if m[2]: page([c for c in comments if c['pull_request_review_id']==rid])
    else:
        hit=[r for r in revs if r['id']==rid]
        out(hit[0],jq) if hit else die("HTTP 404")
elif p==f'repos/{R}/issues/41/comments': page([])
else: die("HTTP 404 Not Found")
