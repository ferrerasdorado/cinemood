import json, re, sys
from collections import defaultdict
r1=json.load(open(sys.argv[1],encoding='utf-8'))['results']['bindings']
r2=json.load(open(sys.argv[2],encoding='utf-8'))['results']['bindings']
def ano(v):
    m=re.match(r'^(-?)(\d+)-',v)
    if not m: return None
    y=int(m.group(2)); return -y if m.group(1) else y
pel={}
for x in r1:
    q=x['f']['value'].split('/')[-1]
    p=pel.setdefault(q,{'q':q,'tmdb':int(x['tmdb']['value']) if x['tmdb']['value'].isdigit() else None,'links':int(x['links']['value']),'per':{},'pub':None})
    if 'pub' in x:
        a=ano(x['pub']['value']); 
        if a and (p['pub'] is None or a<p['pub']): p['pub']=a
    perq=x['per']['value'].split('/')[-1]; lab=x['perLabel']['value']
    d=p['per'].setdefault(perq,{'lab':lab,'ini':None,'fin':None,'pt':None})
    for k in ('ini','fin','pt','ini2','fin2'):
        if k in x:
            a=ano(x[k]['value'])
            if a is None: continue
            if k=='ini': d['ini']=a if d['ini'] is None else min(d['ini'],a)
            elif k=='fin': d['fin']=a if d['fin'] is None else max(d['fin'],a)
            elif k=='pt': d['pt']=a if d['pt'] is None else min(d['pt'],a)
            elif k=='ini2': d['ini2']=a if d.get('ini2') is None else min(d['ini2'],a)
            else: d['fin2']=a if d.get('fin2') is None else max(d['fin2'],a)
lug=defaultdict(dict)
for x in r2:
    q=x['f']['value'].split('/')[-1]; lq=x['loc']['value'].split('/')[-1]
    glob=x.get('globo',{}).get('value','').split('/')[-1]
    c=None
    if 'coord' in x and glob in ('Q2',''):
        la,lo=map(float,x['coord']['value'].split(',')); c=(la,lo,'lugar')
    elif 'paisCoord' in x:
        m=re.match(r'Point\(([-\d.]+) ([-\d.]+)\)',x['paisCoord']['value'])
        if m: c=(float(m.group(2)),float(m.group(1)),'pais')
    cur=lug[q].get(lq)
    if lq not in lug[q] or (cur and cur['c'] and cur['c'][2]=='pais' and c and c[2]=='lugar') or (cur and not cur['c'] and c):
        lug[q][lq]={'lab':x['locLabel']['value'],'c':c,'glob':glob}
out=[]
for q,p in pel.items():
    # periodo más estrecho con fechas; «presente» = año de estreno
    cands=[]
    for perq,d in p['per'].items():
        ini,fin=d['ini'],d['fin']
        if ini is None and d.get('ini2') is not None: ini=d['ini2']
        if fin is None and d.get('fin2') is not None: fin=d['fin2']
        if d['pt'] is not None and ini is None: ini=fin=d['pt']
        if ini is None and fin is not None: ini=fin
        if fin is None and ini is not None: fin=ini
        if perq=='Q2' or d['lab'] in ('presente',): 
            if p['pub']: ini=fin=p['pub']; d['lab']='presente'
        if ini is None: continue
        cands.append((fin-ini, ini, fin, d['lab'], perq))
    if not cands: continue
    cands.sort()
    span,ini,fin,lab,perq=cands[0]
    lugares=[v for v in lug.get(q,{}).values()]
    out.append({'q':q,'tmdb':p['tmdb'],'links':p['links'],'pub':p['pub'],'ini':ini,'fin':fin,'per':lab,'perq':perq,'lug':lugares,'todas':[[c[1],c[2],c[3]] for c in cands]})
json.dump(out,open(sys.argv[3],'w',encoding='utf-8'),ensure_ascii=False)
print('total',len(out),'con lugar tierra',sum(1 for o in out if any(l['c'] for l in o['lug'])))
import collections
spans=collections.Counter('<=1' if o['fin']-o['ini']<=1 else '<=10' if o['fin']-o['ini']<=10 else '<=50' if o['fin']-o['ini']<=50 else '<=150' if o['fin']-o['ini']<=150 else '>150' for o in out); print(spans)
print('presente',sum(1 for o in out if o['per']=='presente'), 'antes de 0', sum(1 for o in out if o['ini']<0), 'futuro', sum(1 for o in out if o['ini']>2026))
