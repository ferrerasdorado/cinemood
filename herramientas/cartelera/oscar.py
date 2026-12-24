# Óscar a mejor película: ganadora por año (la ceremonia premia las del año anterior), con id de TMDB
import json, datetime
from run import run
q='''SELECT ?f ?tmdb (MIN(YEAR(?pub)) AS ?y) (MIN(?d) AS ?cer) (MAX(?es) AS ?tes) (MAX(?en) AS ?ten) (MAX(?mul) AS ?tmul) WHERE {
  ?f p:P166 ?st . ?st ps:P166 wd:Q102427 . OPTIONAL { ?st pq:P585 ?d }
  ?f wdt:P4947 ?tmdb .
  OPTIONAL { ?f wdt:P577 ?pub }
  OPTIONAL { ?f rdfs:label ?es FILTER(LANG(?es)='es') } OPTIONAL { ?f rdfs:label ?en FILTER(LANG(?en)='en') } OPTIONAL { ?f rdfs:label ?mul FILTER(LANG(?mul)='mul') }
} GROUP BY ?f ?tmdb'''
out={}
for x in run(q,'r_oscar.json'):
    g=lambda n: x.get(n,{}).get('value')
    cer=int(g('cer')[:4]) if g('cer') else None
    y=cer-1 if cer else (int(g('y')) if g('y') else None)   # premia las películas del año anterior a la ceremonia
    if not y: continue
    out.setdefault(str(y),[]).append([int(g('tmdb')), g('tes') or g('ten') or g('tmul'), cer])
for y in out: out[y].sort(key=lambda v:v[2] or 0)
json.dump({'v':1,'fuente':'Wikidata (Óscar a la mejor película), consultado en '+datetime.date.today().isoformat(),
           'oscar':{y:v[0][:2] for y,v in sorted(out.items())}},open('../../datos/cartelera.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
dobles={y:v for y,v in out.items() if len(v)>1}
print(len(out),'años; con dos:',dobles)
