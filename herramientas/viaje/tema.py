import json, re
from collections import defaultdict
b=json.load(open('r4.json',encoding='utf-8'))['results']['bindings']
e=json.load(open('r4extra.json',encoding='utf-8'))
OK={'Q369747','Q645928','Q17013749','Q652256','Q7168625'}
def ano(v):
    m=re.match(r'^(-?)(\d+)-',v); 
    if not m: return None
    y=int(m.group(2)); return -y if m.group(1) else y
pel=defaultdict(lambda:{'subs':{}})
for x in b:
    q=x['f']['value'].split('/')[-1]
    g={gq for gq,_ in e['gen'].get(q,[])}
    if not (g & OK): continue
    p=pel[q]; p['tmdb']=int(x['tmdb']['value']) if x['tmdb']['value'].isdigit() else None; p['links']=int(x['links']['value'])
    s=x['sub']['value'].split('/')[-1]
    d=p['subs'].setdefault(s,{})
    for k in ('sIni','sFin','sPt','nac','mue'):
        if k in x:
            a=ano(x[k]['value'])
            if a is not None: d[k]=a if k not in d else (min(d[k],a) if k in ('sIni','nac','sPt') else max(d[k],a))
out=[]
for q,p in pel.items():
    c=[]
    for s,d in p['subs'].items():
        lab=e['slab'].get(s)
        if not lab: continue
        if 'sIni' in d or 'sPt' in d:
            ini=d.get('sIni',d.get('sPt')); fin=d.get('sFin',ini); tipo='suceso'
        elif 'nac' in d:
            ini=d['nac']+15; fin=d.get('mue', ini+50); tipo='persona'
        else: continue
        if fin<ini: fin=ini
        c.append((0 if tipo=='suceso' else 1, fin-ini, ini, fin, lab, tipo))
    if not c: continue
    c.sort(); _,span,ini,fin,lab,tipo=c[0]
    out.append({'q':q,'tmdb':p['tmdb'],'links':p['links'],'ini':ini,'fin':fin,'per':lab,'fuente':'tema','tipoTema':tipo})
json.dump(out,open('tema.json','w',encoding='utf-8'),ensure_ascii=False)
print(len(out))
