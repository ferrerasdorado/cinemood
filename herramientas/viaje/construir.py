# Genera datos/viaje.json para «Máquina del tiempo» a partir de los cruces de Wikidata y de manual.py
import json, sys, math
sys.path.insert(0, '.')
from manual import CORR, ADD, ADD_FUT, MUNDOS, TITULOS

u = json.load(open('unido.json', encoding='utf-8'))
lab = json.load(open('titulos.json', encoding='utf-8'))
lab.update(json.load(open('titulos_eswiki.json', encoding='utf-8')))
salida = sys.argv[1]
MIN_LINKS = 14

def limpiar_lugares(lug):
    precisos = [l for l in lug if l.get('c') and l['c'][2] == 'lugar']
    paises = [l for l in lug if l.get('c') and l['c'][2] == 'pais']
    usar = precisos if precisos else paises
    vistos, out = set(), []
    for l in usar:
        la, lo = round(l['c'][0], 2), round(l['c'][1], 2)
        k = (round(la), round(lo))
        if k in vistos: continue
        vistos.add(k); out.append([l['lab'], la, lo])
    return out[:3]

def extra(lug):
    # lugares fuera de la Tierra o en el espacio (para el futuro)
    out = []
    for l in lug:
        if l.get('c'): continue
        n = l['lab']
        if n.startswith('Q') and n[1:].isdigit(): continue
        out.append(n)
    return out[:3]

pel = {}
for o in u:
    t = o['tmdb']
    if not t or o['links'] < (12 if o['ini'] < 1500 else MIN_LINKS): continue
    ini, fin, per = o['ini'], o['fin'], o['per']
    # Wikidata (WDQS) da los años a. C. en notación astronómica, con año 0: -479 es el 480 a. C.
    if ini <= 0: ini -= 1
    if fin <= 0: fin -= 1
    if per.startswith('Q') and per[1:].isdigit(): per = str(ini) if ini == fin else ''
    lug = limpiar_lugares(o['lug']); fuera = extra(o['lug'])
    if t in CORR:
        c = CORR[t]
        if c is None: continue
        ini, fin, per = c[0], c[1], c[2]
        if c[3] is not None: lug = [[n, la, lo] for n, la, lo in c[3]]
    pub = o['pub']
    if fin <= pub - 8: clase = 'p'           # pasado
    elif ini >= pub + 3: clase = 'f'         # futuro imaginado
    else: continue                           # transcurre en su propio presente
    if clase == 'p' and not lug: continue
    if clase == 'f' and not lug and not fuera and ini <= 2026: continue
    titulo = TITULOS.get(t) or lab.get(o['q']) or ''
    if not titulo or (titulo.startswith('Q') and titulo[1:].isdigit()): continue
    pel[t] = {'id': t, 't': titulo, 'y': pub, 'a': ini, 'b': fin, 'e': per, 'k': o['links'], 'c': clase, 'l': lug, 'x': fuera}

LM = {int(a): b for a, b in json.load(open('links_manual.json')).items()}
for t, (ini, fin, per, lugs, tit, y) in ADD.items():
    pel[t] = {'id': t, 't': tit, 'y': y, 'a': ini, 'b': fin, 'e': per, 'k': LM.get(t, 20), 'c': 'p', 'l': [[n, la, lo] for n, la, lo in lugs], 'x': [], 'm': 1}
for t, (ini, fin, per, lugs, tit, y) in ADD_FUT.items():
    pel[t] = {'id': t, 't': tit, 'y': y, 'a': ini, 'b': fin, 'e': per, 'k': LM.get(t, 20), 'c': 'f', 'l': [], 'x': [n for n, la, lo in lugs], 'm': 1}

# Importancia: enlaces de Wikipedia en otros idiomas (cuántas Wikipedias hablan de la película)
lista = sorted(pel.values(), key=lambda p: (p['a'], -p['k']))
for p in lista:
    if not p['x']: del p['x']
    if p['e'] == str(p['a']) and p['a'] == p['b']: p['e'] = ''

mundos = [{'id': i, 'n': n, 's': s, 'col': col, 'pel': [{'id': t, 't': TITULOS.get(t, '')} for t in ids]} for i, n, s, col, ids in MUNDOS]
# títulos de los mundos desde Wikidata si no hay manual
r7 = json.load(open('r7.json', encoding='utf-8'))['results']['bindings']
tw = {int(x['tmdb']['value']): (x.get('es', {}).get('value') or x.get('en', {}).get('value')) for x in r7}
for m in mundos:
    for p in m['pel']:
        if not p['t']: p['t'] = tw.get(p['id'], '')

datos = {'v': 1, 'fuente': 'Wikidata (CC0), Natural Earth (dominio público) y revisión a mano', 'pel': lista, 'mundos': mundos, 'tierra': json.load(open('tierra.json'))}
json.dump(datos, open(salida, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
from collections import Counter
print('películas', len(lista), Counter(p['c'] for p in lista), 'futuro>hoy', sum(1 for p in lista if p['c'] == 'f' and p['a'] > 2026),
      'futuro ya pasado', sum(1 for p in lista if p['c'] == 'f' and p['a'] <= 2026))
import os; print('tamaño', os.path.getsize(salida))
