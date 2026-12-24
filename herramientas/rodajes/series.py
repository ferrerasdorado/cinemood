# Qué series son ficción (serie, miniserie, animación): fuera concursos, telediarios, magacines y realities
import json
from run import run
P=json.load(open('r_pares.json',encoding='utf-8'))
qs=sorted({p[0] for p in P if p[2]==1}); ok=set()
for i in range(0,len(qs),300):
    v=' '.join('wd:'+q for q in qs[i:i+300])
    r=run(f'''SELECT DISTINCT ?f WHERE {{ VALUES ?f {{ {v} }} ?f wdt:P31/wdt:P279* ?c . VALUES ?c {{ wd:Q5398426 wd:Q1259759 wd:Q581714 wd:Q526877 }}
      FILTER NOT EXISTS {{ ?f wdt:P31/wdt:P279* ?no . VALUES ?no {{ wd:Q1358344 wd:Q622812 wd:Q186089 wd:Q170238 wd:Q1366112 wd:Q859369 wd:Q93204 }} }} }}''','tmp.json')
    ok|={x['f']['value'].split('/')[-1] for x in r}
json.dump(sorted(ok),open('r_series_ok.json','w'),indent=0); print('series',len(qs),'ficción',len(ok))
