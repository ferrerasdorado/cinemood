# Años de estreno (P577) de las películas cuya época sale del tema. Uso: python pub_tema.py
import json, sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'v2'))
from run import run
t = json.load(open('tema.json', encoding='utf-8'))
qs = [o['q'] for o in t]; out = {}
for i in range(0, len(qs), 150):
    vals = ' '.join('wd:' + q for q in qs[i:i+150])
    for x in run(f'SELECT ?f (MIN(YEAR(?p)) AS ?y) WHERE {{ VALUES ?f {{ {vals} }} ?f wdt:P577 ?p }} GROUP BY ?f', 'tmp_pub.json'):
        out[x['f']['value'].split('/')[-1]] = int(x['y']['value'])
json.dump(out, open('pub_tema.json', 'w'), ensure_ascii=False); print(len(out))
