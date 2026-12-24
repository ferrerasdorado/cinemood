# Títulos es (etiqueta es, título de eswiki, etiqueta en/mul) para una lista de Q
import json, sys
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from run import run
qs=json.load(open(sys.argv[1],encoding='utf-8')); out={}
for i in range(0,len(qs),200):
    vals=' '.join('wd:'+q for q in qs[i:i+200])
    b=run(f'''SELECT ?f ?es ?en ?mul ?wes WHERE {{ VALUES ?f {{ {vals} }}
      OPTIONAL {{ ?f rdfs:label ?es FILTER(lang(?es)="es") }} OPTIONAL {{ ?f rdfs:label ?en FILTER(lang(?en)="en") }}
      OPTIONAL {{ ?f rdfs:label ?mul FILTER(lang(?mul)="mul") }}
      OPTIONAL {{ ?a schema:about ?f ; schema:isPartOf <https://es.wikipedia.org/> ; schema:name ?wes }} }}''', 'tmp_t.json')
    for x in b:
        q=x['f']['value'].split('/')[-1]; g=lambda k: x.get(k,{}).get('value')
        w=g('wes'); 
        if w and '(' in w: w=w[:w.index('(')].strip()
        out[q]={'es':g('es'),'wes':w,'en':g('en') or g('mul')}
json.dump(out,open(sys.argv[2],'w',encoding='utf-8'),ensure_ascii=False); print(len(out))
