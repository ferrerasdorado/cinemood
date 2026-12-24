# El cielo de tu cine: genera datos/cielo.json con las constelaciones de directores (y Pixar).
# Entrada: r_dirs.json (de consultar.py, Wikidata) e ids_pixar.json (ids comprobados con ../ficcion/ids.py).
# Cada director: sus películas más conocidas (más artículos en Wikipedia), como mucho 12, ordenadas por año.
# Uso, desde la raíz del repositorio: python herramientas/cielo/construir.py
import json, os, re, datetime

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.dirname(os.path.dirname(AQUI))
MAX, MIN_LINKS, MIN_PELIS = 12, 20, 3
ANIO = datetime.date.today().year
HOY = datetime.date.today().isoformat()
FUERA = {24982}   # «Misterios del Titanic» es un documental
CORTO = {"Joel Coen": "Hermanos Coen", "Luis García Berlanga": "Berlanga", "Alejandro González Iñárritu": "Iñárritu", "Guillermo del Toro": "Del Toro",
  "Fernando León de Aranoa": "León de Aranoa", "Álex de la Iglesia": "De la Iglesia", "Paul Thomas Anderson": "P. T. Anderson", "Wes Anderson": "Wes Anderson",
  "Spike Lee": "Spike Lee", "Ang Lee": "Ang Lee", "Sofia Coppola": "Sofia Coppola", "Francis Ford Coppola": "Coppola", "Bong Joon-ho": "Bong Joon-ho",
  "Park Chan-wook": "Park Chan-wook", "J. J. Abrams": "Abrams", "M. Night Shyamalan": "Shyamalan", "Jean-Pierre Jeunet": "Jeunet", "Juan Antonio Bayona": "Bayona", "Brian De Palma": "De Palma"}
NOMBRE_ES = {"Joel Coen": "Joel y Ethan Coen"}

def corto(n): return CORTO.get(n) or n.split()[-1]

def main():
    d = json.load(open(os.path.join(AQUI, 'r_dirs.json'), encoding='utf-8'))
    inv = {q: n for n, q in d['qid'].items()}
    por = {}
    for x in d['filas']:
        q = x['d']['value'].rsplit('/', 1)[1]
        if q not in inv: continue
        y = int(x['y']['value']) if x.get('y') else None
        if not y or y > ANIO: continue
        if x.get('fp') and x['fp']['value'][:10] > HOY: continue   # aún sin estrenar
        if int(x['tmdb']['value']) in FUERA: continue
        if x.get('nd') and int(x['nd']['value']) > 2: continue   # películas de episodios con muchos directores
        t = (x.get('tes') or x.get('tmu') or x.get('ten') or {}).get('value')
        if not t: continue
        t = re.sub(r'\s*\((?:película|film)[^)]*\)$', '', t)
        por.setdefault(q, {})[int(x['tmdb']['value'])] = (int(x['links']['value']), y, t)
    cons = []
    for q, pel in por.items():
        n = inv[q]
        top = sorted(((l, y, t, i) for i, (l, y, t) in pel.items() if l >= MIN_LINKS), reverse=True)[:MAX]
        if len(top) < MIN_PELIS: continue
        top.sort(key=lambda r: r[1])
        cons.append({'id': q, 'n': corto(n), 'nl': NOMBRE_ES.get(n, n), 'fama': sum(r[0] for r in top), 'p': [[i, y, t] for (l, y, t, i) in top]})
    pix = json.load(open(os.path.join(AQUI, 'ids_pixar.json'), encoding='utf-8'))
    anios = dict(json.load(open(os.path.join(AQUI, 'pixar.json'), encoding='utf-8')))
    ES = {"Toy Story": "Toy Story", "Toy Story 2": "Toy Story 2", "Toy Story 3": "Toy Story 3", "Monsters, Inc.": "Monstruos, S.A.", "Finding Nemo": "Buscando a Nemo",
          "The Incredibles": "Los Increíbles", "Cars": "Cars", "Ratatouille": "Ratatouille", "WALL-E": "WALL·E", "Up": "Up", "Inside Out": "Del revés",
          "Coco": "Coco", "Soul": "Soul", "Inside Out 2": "Del revés 2"}
    cons.append({'id': 'pixar', 'n': 'Pixar', 'nl': 'Pixar', 'fama': 999999, 'p': sorted([[i, anios[t], ES[t]] for t, i in pix.items()], key=lambda r: r[1])})
    cons.sort(key=lambda c: -c['fama'])
    for c in cons: del c['fama']
    nombres = [c['n'] for c in cons]
    assert len(nombres) == len(set(nombres)), 'nombres repetidos: ' + str([n for n in nombres if nombres.count(n) > 1])
    dest = os.path.join(RAIZ, 'datos', 'cielo.json')
    json.dump({'v': 1, 'fuente': 'Películas y directores: Wikidata (CC0). Las más conocidas de cada uno, por artículos en Wikipedia.', 'c': cons},
              open(dest, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(len(cons), 'constelaciones,', sum(len(c['p']) for c in cons), 'estrellas ->', dest)

if __name__ == '__main__':
    main()
