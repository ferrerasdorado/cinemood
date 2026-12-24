# Para cada lugar de rodaje: nombre (es/en/mul), país, coordenadas, tipo y nivel:
#   'pais'  = país o continente (no se pinta)
#   'poblacion' = ciudad, pueblo o barrio con población
#   'zona'  = región, provincia, isla, barrio o zona natural
#   'sitio' = un sitio concreto (calle, edificio, estación, playa…)
import json, sys
from run import run
pares=json.load(open('r_pares.json',encoding='utf-8'))
qs=sorted({p[1] for p in pares})
try: out=json.load(open('r_lugares2.json',encoding='utf-8'))   # solo se piden los que faltan
except Exception: out={}
falta=[q for q in qs if q not in out]
print('lugares',len(qs),'por pedir',len(falta),file=sys.stderr)
for i in range(0,len(falta),250):
    v=' '.join('wd:'+q for q in falta[i:i+250])
    q=f'''SELECT ?l ?es ?en ?mul ?paisEs ?paisEn ?tipo ?coord ?links ?esPais ?pob ?zona WHERE {{
      VALUES ?l {{ {v} }}
      ?l wikibase:sitelinks ?links .
      OPTIONAL {{ ?l wdt:P625 ?coord }}
      OPTIONAL {{ ?l rdfs:label ?es FILTER(LANG(?es)='es') }}
      OPTIONAL {{ ?l rdfs:label ?en FILTER(LANG(?en)='en') }}
      OPTIONAL {{ ?l rdfs:label ?mul FILTER(LANG(?mul)='mul') }}
      OPTIONAL {{ ?l wdt:P17 ?pais . OPTIONAL {{ ?pais rdfs:label ?paisEs FILTER(LANG(?paisEs)='es') }} OPTIONAL {{ ?pais rdfs:label ?paisEn FILTER(LANG(?paisEn)='en') }} }}
      OPTIONAL {{ ?l wdt:P31 ?t . ?t rdfs:label ?tipo FILTER(LANG(?tipo)='es') }}
      BIND(EXISTS {{ ?l wdt:P31/wdt:P279* ?z . VALUES ?z {{ wd:Q6256 wd:Q3624078 wd:Q5107 }} }} AS ?esPais)
      BIND(EXISTS {{ ?l wdt:P31/wdt:P279* wd:Q486972 }} AS ?pob)
      BIND(EXISTS {{ ?l wdt:P31/wdt:P279* ?z . VALUES ?z {{ wd:Q486972 wd:Q56061 wd:Q82794 wd:Q15642541 wd:Q1620908 wd:Q35657 wd:Q23442 wd:Q107425 wd:Q34763 wd:Q46831 wd:Q8502 wd:Q4022 wd:Q23397 wd:Q473972 wd:Q8514 wd:Q7275 wd:Q123705 }} }} AS ?zona)
    }}'''
    for x in run(q,'tmp.json'):
        k=x['l']['value'].split('/')[-1]; g=lambda n: x.get(n,{}).get('value')
        o=out.setdefault(k,{'tipos':[]})
        o['n']=o.get('n') or g('es') or g('en') or g('mul'); o['en']=o.get('en') or g('en'); o['links']=int(g('links'))
        o['pais']=o.get('pais') or g('paisEs') or g('paisEn')
        cc=g('coord') or ''
        if cc.startswith('Point(') and not o.get('c'):   # solo coordenadas de la Tierra
            lon,lat=cc[6:-1].split()[:2]; o['c']=[round(float(lat),5),round(float(lon),5)]
        if g('tipo') and g('tipo') not in o['tipos']: o['tipos'].append(g('tipo'))
        o['nivel']='pais' if g('esPais')=='true' else ('poblacion' if g('pob')=='true' else ('zona' if g('zona')=='true' else 'sitio'))
    json.dump(out,open('r_lugares2.json','w',encoding='utf-8'),ensure_ascii=False)
    print(i,len(out),file=sys.stderr)
from collections import Counter
print(Counter(o['nivel'] for o in out.values()))
