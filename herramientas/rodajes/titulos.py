# Título (es/en/mul), año de estreno y si es corto/documental/telefilme, para cada película o serie con rodajes
import json, sys
from run import run
pares=json.load(open('r_pares.json',encoding='utf-8'))
qs=sorted({p[0] for p in pares})
try: out=json.load(open('r_titulos.json',encoding='utf-8'))   # solo se piden los que faltan
except Exception: out={}
qs=[q for q in qs if q not in out]
for i in range(0,len(qs),350):
    v=' '.join('wd:'+q for q in qs[i:i+350])
    q=f'''SELECT ?f ?es ?en ?mul (MIN(YEAR(?pub)) AS ?y) (MAX(?fuera) AS ?x) WHERE {{
      VALUES ?f {{ {v} }}
      OPTIONAL {{ ?f wdt:P577 ?pub }} OPTIONAL {{ ?f wdt:P580 ?pub }}
      OPTIONAL {{ ?f rdfs:label ?es FILTER(LANG(?es)='es') }}
      OPTIONAL {{ ?f rdfs:label ?en FILTER(LANG(?en)='en') }}
      OPTIONAL {{ ?f rdfs:label ?mul FILTER(LANG(?mul)='mul') }}
      OPTIONAL {{ ?f wdt:P31 ?t . VALUES ?t {{ wd:Q24862 wd:Q93204 wd:Q506240 wd:Q21191270 wd:Q336144 wd:Q1261214 wd:Q226730 }} BIND(1 AS ?fuera) }}
    }} GROUP BY ?f ?es ?en ?mul'''
    for x in run(q,'tmp.json'):
        k=x['f']['value'].split('/')[-1]; g=lambda n: x.get(n,{}).get('value')
        o=out.setdefault(k,{})
        o['t']=o.get('t') or g('es') or g('en') or g('mul')
        if g('y'): o['y']=min(int(g('y')), o.get('y',9999))
        if g('x'): o['fuera']=1
    print(i,len(out),file=sys.stderr)
json.dump(out,open('r_titulos.json','w',encoding='utf-8'),ensure_ascii=False)
print('titulos',len(out),'sin año',sum(1 for o in out.values() if 'y' not in o),'fuera',sum(1 for o in out.values() if o.get('fuera')),'sin titulo',sum(1 for o in out.values() if not o.get('t')))
