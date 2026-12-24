import json, sys
sys.path.insert(0,'.')
from run import run
T=json.load(open(sys.argv[1],encoding='utf-8'))
res={}
for i in range(0,len(T),40):
    lote=T[i:i+40]
    vals=' '.join(f'{json.dumps(t)}@en {json.dumps(t)}@mul {json.dumps(t)}@es' for t,y in lote)
    b=run(f'''SELECT ?l ?tmdb ?links (YEAR(MIN(?pub)) AS ?y) WHERE {{ VALUES ?l {{ {vals} }} ?f rdfs:label ?l ; wdt:P4947 ?tmdb ; wikibase:sitelinks ?links ; wdt:P577 ?pub . }} GROUP BY ?l ?tmdb ?links''','tmp.json')
    for x in b: res.setdefault(x['l']['value'],[]).append((int(x['tmdb']['value']),int(x['y']['value']),int(x['links']['value'])))
out={}
for t,y in T:
    c=sorted([r for r in res.get(t,[]) if abs(r[1]-y)<=1],key=lambda r:-r[2])
    out[t]=c[0][0] if c else None
    if not c: print('NO',t,y,res.get(t))
json.dump(out,open(sys.argv[2],'w',encoding='utf-8'),ensure_ascii=False)
print(sum(1 for v in out.values() if v),'de',len(T))
