# Segundo filtro de series: fuera las que por tipo (P31) o género (P136) no son ficción
# (documentales, programas de entrevistas, telerrealidad, concursos, motor, lucha libre, divulgación…).
# Lee y reescribe r_series_ok.json; después hay que volver a pasar construir.py.
import json, re
from run import run
ok = json.load(open('r_series_ok.json'))
NO = re.compile(r'document|talk show|entrevistas|late[- ]night|telerrealidad|reality|concurso|game show|variedades|variety|noticias|news|'
                r'informativ|magac|deport|sport|lucha libre|wrestling|motor|automo|divulga|popular science|ciencia|science|naturaleza|nature|'
                r'tertulia|stand-up|entretenimiento|entertainment|aftershow|music|músic|talent|cocina|cooking|viaje|travel|educativ|infantil preescolar', re.I)
fuera = {}
for i in range(0, len(ok), 250):
    v = ' '.join('wd:' + q for q in ok[i:i + 250])
    r = run(f'''SELECT ?f (GROUP_CONCAT(DISTINCT ?l; separator="|") AS ?ls) WHERE {{ VALUES ?f {{ {v} }}
      {{ ?f wdt:P31 ?x }} UNION {{ ?f wdt:P136 ?x }}
      ?x rdfs:label ?l . FILTER(LANG(?l) IN ("es","en")) }} GROUP BY ?f''', 'tmp.json')
    for x in r:
        q = x['f']['value'].split('/')[-1]; ls = x['ls']['value']
        # «ficción» explícita gana: una serie de drama con un capítulo documental sigue siendo ficción
        if NO.search(ls) and not re.search(r'drama|comedia de situación|sitcom|telenovela|thriller|crime fiction|ficción|fiction|fantas|horror|terror|mockumentary|documental paródico|musical play|romance film|cine romántico', ls, re.I):
            fuera[q] = ls[:120]
json.dump(sorted(set(ok) - set(fuera)), open('r_series_ok.json', 'w'), indent=0)
for q, ls in sorted(fuera.items()): print(q, ls)
print('quitadas', len(fuera), 'quedan', len(ok) - len(fuera))
