import subprocess,hashlib,os,re
repo='/home/runner/work/wechaty/wechaty'
src=subprocess.check_output(['git','-C',repo,'show','00bda920:AGENTS.md']).decode()
L=src.split('\n')[:-1]
S=" When checking GitHub credit, compare the resulting commit’s author entries by linked account where available, including the primary author."
P="Before choosing or judging an approach, read [design.md](.agents/rules/design.md). Before planning, performing or reviewing engineering work, including releases and code comment or documentation updates, read [engineering.md](.agents/rules/engineering.md). Before participating in PRs, changing guidance, handling identity or deciding disposition, read [collaboration.md](.agents/rules/collaboration.md). If required guidance is missing, recover it from the trusted revision or report the affected work blocked."
def rng(s):
    out=[]
    for t in s.split():
        a,_,b=t.partition('-'); out+=range(int(a),int(b or a)+1)
    return out
M=L[:]; M[117]+=S
def j(x): return ''.join(l+'\n' for l in x)
def take(s,T=M,fix=()):
    return j([re.sub(r'\]\((?!https?:|#)',']'+'(../../',T[i-1]) if i in fix else T[i-1] for i in rng(s)])
D={0:{'AGENTS.md':j(L)},1:{'AGENTS.md':j(M)},
 2:{'AGENTS.md':take('1-2 58-60 97-98 61-96 99 3-57 100-132')},
 3:{'AGENTS.md':take('1-2')+P+'\n\n'+take('3-4 17 20 25-27 39 57-69 80 85-93 95-132'),
    '.agents/rules/design.md':take('3-16 18-19 21-24'),
    '.agents/rules/engineering.md':take('26-38 40-56',fix=(33,43)),
    '.agents/rules/collaboration.md':take('58-59 70-79 81-84 94')}}
for k,v in D.items():
    for f,t in v.items():
        print(k,f,len(t.encode()),hashlib.sha256(t.encode()).hexdigest()[:16])
