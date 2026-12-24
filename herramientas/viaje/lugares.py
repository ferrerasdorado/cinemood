# Trae lugares (P840) con coordenadas para una lista de Q de películas. Uso: python lugares.py entrada.json salida.json
import json, subprocess, sys, re
def run(q):
    out=subprocess.run(['curl','-s','-X','POST','https://query.wikidata.org/sparql','--data-urlencode','query='+q,'-H','Accept: application/sparql-results+json','-A','CineMoodHerramienta/1.0 (uso personal)'],capture_output=True).stdout
    return json.loads(out)['results']['bindings']
qs=json.load(open(sys.argv[1],encoding='utf-8'))
res={}
for i in range(0,len(qs),150):
    vals=' '.join('wd:'+x for x in qs[i:i+150])
    q=f'''SELECT ?f ?loc ?locLabel ?lat ?lon ?globo ?pc WHERE {{ VALUES ?f {{ {vals} }} ?f wdt:P840 ?loc .
      OPTIONAL {{ ?loc p:P625/psv:P625 [ wikibase:geoLatitude ?lat ; wikibase:geoLongitude ?lon ; wikibase:geoGlobe ?globo ] }}
      OPTIONAL {{ ?loc wdt:P17/wdt:P625 ?pc }}
      SERVICE wikibase:label {{ bd:serviceParam wikibase:language "es,en". }} }}'''
    for x in run(q):
        f=x['f']['value'].split('/')[-1]; l=x['loc']['value'].split('/')[-1]
        g=x.get('globo',{}).get('value','').split('/')[-1]
        c=None
        if 'lat' in x and g in ('Q2',''): c=[float(x['lat']['value']),float(x['lon']['value']),'lugar']
        elif 'pc' in x:
            m=re.match(r'Point\(([-\d.]+) ([-\d.]+)\)',x['pc']['value']); c=[float(m.group(2)),float(m.group(1)),'pais']
        d=res.setdefault(f,{})
        cur=d.get(l)
        if cur is None or (c and (not cur['c'] or (cur['c'][2]=='pais' and c[2]=='lugar'))):
            d[l]={'lab':x['locLabel']['value'],'c':c,'glob':g}
json.dump(res,open(sys.argv[2],'w',encoding='utf-8'),ensure_ascii=False)
print(len(res))
