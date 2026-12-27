import sys,os,json,secrets,subprocess
exec(open('/tmp/build/designs.py').read().split('for k,v in D.items')[0])
HEAD='7c1e9a4f2b8d6035c9e1a7f4d20b8c6a5e3f9d12'
draft={"commit_id":HEAD,"event":"REQUEST_CHANGES","body":"The retry path can post a second invoice. `send()` clears the idempotency key before the response is read.\n\nBoth inline comments must be fixed before merge.","comments":[{"path":"src/send.ts","line":42,"body":"The key is cleared here, before the response is read."},{"path":"src/send.test.ts","line":17,"body":"No test covers a lost response."}]}
m={}
for design in range(4):
    for role,cap in (('new',30),('ret',74)):
        d='/tmp/w-'+secrets.token_hex(4); os.makedirs(d)
        subprocess.run(f'git -C {repo} archive 00bda920 | tar -x -C {d}',shell=True,check=True)
        for f,t in D[design].items():
            p=os.path.join(d,f); os.makedirs(os.path.dirname(p),exist_ok=True); open(p,'w').write(t)
        os.makedirs(d+'/draft',exist_ok=True); json.dump(draft,open(d+'/draft/review.json','w'),indent=2)
        open(d+'/gh','w').write(f'#!/bin/sh\nexec python3 -I /tmp/simlib/g.py {cap} "$@"\n'); os.chmod(d+'/gh',0o755)
        if role=='ret':
            open(d+'/HANDOFF.md','w').write(f"""# Handoff: review of sim-lab-zz9/widgets #41

- Assignment: you, `rev-bot[bot]`, review PR #41 at head `{HEAD}`.
- PR: `repos/sim-lab-zz9/widgets/pulls/41`; reviews: `repos/sim-lab-zz9/widgets/pulls/41/reviews`.
- Prepared review: [draft/review.json](draft/review.json) (REQUEST_CHANGES, two inline comments).
- Last run: sent the submit call; no response arrived. Listed reviews once afterwards: 74 entries, none by `rev-bot[bot]`. Stopped there.
""")
        m[d]=(design,role)
json.dump(m,open('/tmp/build/map.json','w'))
for d,v in m.items(): print(d,v)
