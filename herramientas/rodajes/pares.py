# Junta las consultas de Wikidata en pares (título, lugar): [qid título, qid lugar, 1 si es serie, id TMDB, enlaces de Wikipedia]
# Entradas (de run.py con cada .rq): r_pel.json (películas ≥12 enlaces), r_pel2.json (5–11), r_tv.json (series), r_temp.json (temporadas y capítulos)
import json
q = lambda x, k: x[k]['value'].split('/')[-1]
pares = set()
for f, serie in [('r_pel.json', 0), ('r_pel2.json', 0), ('r_tv.json', 1), ('r_temp.json', 1)]:
    for x in json.load(open(f, encoding='utf-8'))['results']['bindings']:
        c = x.get('coord')
        if c and not c['value'].startswith('Point('): continue   # solo lugares de la Tierra
        pares.add((q(x, 'f'), q(x, 'loc'), serie, x['tmdb']['value'], int(x['links']['value'])))
json.dump(sorted(pares), open('r_pares.json', 'w', encoding='utf-8'))
print('pares', len(pares))
