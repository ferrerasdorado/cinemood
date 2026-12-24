import re
# Genera datos/viaje.json para «Máquina del tiempo».
# Se ejecuta desde la carpeta con los cruces de Wikidata (unido.json, titulos*.json, v2/...) y lee las
# correcciones de manual.py y manual2.py, que están junto a este archivo.
# Uso: python construir.py ruta/a/datos/viaje.json
import json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from manual import CORR, ADD, ADD_FUT, MUNDOS, TITULOS
import manual2 as M2

salida = sys.argv[1]
MIN_LINKS = 14

u = json.load(open('unido.json', encoding='utf-8'))
lab = json.load(open('titulos.json', encoding='utf-8'))
lab.update(json.load(open('titulos_eswiki.json', encoding='utf-8')))

def limpiar_lugares(lug):
    precisos = [l for l in lug if l.get('c') and l['c'][2] == 'lugar']
    paises = [l for l in lug if l.get('c') and l['c'][2] == 'pais']
    usar = precisos if precisos else paises
    vistos, out = set(), []
    for l in usar:
        la, lo = round(l['c'][0], 2), round(l['c'][1], 2)
        k = (round(la), round(lo))
        if k in vistos: continue
        if l['lab'].startswith('Q') and l['lab'][1:].isdigit(): continue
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

def prologo(o):
    # Wikidata a veces da solo el año de un prólogo o un recuerdo: si además hay una época cercana al estreno,
    # la película pasa sobre todo en su presente y no se coloca (salvo corrección a mano).
    t = o.get('todas') or []
    if not o.get('pub') or len(t) < 2: return False
    return any(c[0] >= o['pub'] - 5 and c[1] - c[0] <= 12 for c in t) and o['fin'] < o['pub'] - 5

def ac(a):  # Wikidata (WDQS) da los años a. C. con año 0: -479 es el 480 a. C.
    return a - 1 if a <= 0 else a

def clase_de(ini, fin, pub):
    if fin <= pub - 8: return 'p'      # pasado
    if ini >= pub + 3: return 'f'      # futuro imaginado
    return None                        # transcurre en su propio presente

pel = {}
def poner(clave, d):
    pel[clave] = d

# 1) Wikidata, películas con 14 enlaces o más (12 si pasan antes de 1500)
for o in u:
    t = o['tmdb']
    if not t or o['links'] < (12 if o['ini'] < 1500 else MIN_LINKS): continue
    if t in M2.DROP2: continue
    ini, fin, per = ac(o['ini']), ac(o['fin']), o['per']
    if per.startswith('Q') and per[1:].isdigit(): per = str(ini) if ini == fin else ''
    lug = limpiar_lugares(o['lug']); fuera = extra(o['lug'])
    corr = M2.CORR2.get(t) or CORR.get(t, 'no')
    if t in CORR and CORR[t] is None and t not in M2.CORR2: continue
    if corr != 'no':
        ini, fin, per = corr[0], corr[1], corr[2]
        if corr[3] is not None: lug = [list(x) for x in corr[3]]
    elif prologo(o): continue
    clase = clase_de(ini, fin, o['pub'])
    if not clase: continue
    if t in M2.FUERA2: fuera = M2.FUERA2[t]
    if clase == 'p' and not lug: continue
    if clase == 'f' and not lug and not fuera and ini <= 2026: continue
    titulo = TITULOS.get(t) or lab.get(o['q']) or ''
    if not titulo or (titulo.startswith('Q') and titulo[1:].isdigit()): continue
    poner(('m', t), {'id': t, 't': titulo, 'y': o['pub'], 'a': ini, 'b': fin, 'e': per, 'k': o['links'], 'c': clase, 'l': lug, 'x': fuera})

# 2) Wikidata, películas menos conocidas (4 a 13 enlaces): solo si la época es concreta y hay lugar
ca = json.load(open('v2/cruce_a.json', encoding='utf-8'))
t2 = json.load(open('v2/tit2.json', encoding='utf-8'))
for o in ca:
    t = o['tmdb']
    if not t or ('m', t) in pel or t in M2.DROP2 or not o.get('pub'): continue
    ini, fin = ac(o['ini']), ac(o['fin'])
    if fin - ini > 30 or prologo(o): continue
    lug = limpiar_lugares(o['lug'])
    clase = clase_de(ini, fin, o['pub'])
    if clase != 'p' or not lug: continue
    d = t2.get(o['q'], {})
    titulo = TITULOS.get(t) or d.get('wes') or d.get('es') or d.get('en')
    if not titulo: continue
    per = o['per'] if not (o['per'].startswith('Q') and o['per'][1:].isdigit()) else ''
    poner(('m', t), {'id': t, 't': titulo, 'y': o['pub'], 'a': ini, 'b': fin, 'e': per, 'k': o['links'], 'c': 'p', 'l': lug, 'x': []})

# 3) Añadidas a mano
LM = {int(a): b for a, b in json.load(open('links_manual.json')).items()}
for t, (ini, fin, per, lugs, tit, y) in ADD.items():
    if t in M2.CORR2: ini, fin, per = M2.CORR2[t][0], M2.CORR2[t][1], M2.CORR2[t][2]; lugs = M2.CORR2[t][3] or lugs
    poner(('m', t), {'id': t, 't': tit, 'y': y, 'a': ini, 'b': fin, 'e': per, 'k': LM.get(t, 20), 'c': 'p', 'l': [list(x) for x in lugs], 'x': []})
for t, (ini, fin, per, lugs, tit, y) in ADD_FUT.items():
    poner(('m', t), {'id': t, 't': tit, 'y': y, 'a': ini, 'b': fin, 'e': per, 'k': LM.get(t, 20), 'c': 'f', 'l': [], 'x': [n for n, la, lo in lugs]})
for t, (ini, fin, per, lugs, tit, y, k) in M2.ADD3.items():
    poner(('m', t), {'id': t, 't': tit, 'y': y, 'a': ini, 'b': fin, 'e': per, 'k': k, 'c': 'p', 'l': [list(x) for x in lugs], 'x': []})
for t, (ini, fin, per, lugs, fuera, tit, y, k) in M2.ADD3_FUT.items():
    poner(('m', t), {'id': t, 't': tit, 'y': y, 'a': ini, 'b': fin, 'e': per, 'k': k, 'c': 'f', 'l': [list(x) for x in lugs], 'x': fuera})

# 4) Series (revisadas a mano; el id de TMDB comprobado en Wikidata)
for t, (tit, y, ini, fin, per, lugs, k) in M2.SERIES.items():
    poner(('s', t), {'id': t, 's': 1, 't': tit, 'y': y, 'a': ini, 'b': fin, 'e': per, 'k': k, 'c': 'p', 'l': [list(x) for x in lugs], 'x': []})
for t, (tit, y, ini, fin, per, lugs, fuera, k) in M2.SERIES_FUT.items():
    poner(('s', t), {'id': t, 's': 1, 't': tit, 'y': y, 'a': ini, 'b': fin, 'e': per, 'k': k, 'c': 'f', 'l': [list(x) for x in lugs], 'x': fuera})

# 5) Otras épocas de un mismo título (viajes en el tiempo, historias en dos tiempos)
def otras(clave, lista):
    p = pel.get(clave)
    if not p: return
    p['o'] = []
    for ini, fin, lugs, per in lista:
        c = 'f' if ini >= p['y'] + 3 else 'p'
        p['o'].append([ini, fin, c, [list(x) for x in lugs], per])
for t, lista in M2.OTRAS.items(): otras(('m', t), lista)
for t, lista in M2.OTRAS_SERIES.items(): otras(('s', t), lista)

# Títulos españoles a mano
for (tipo, t), p in pel.items():
    if tipo == 'm' and t in TITULOS: p['t'] = TITULOS[t]

lista = sorted(pel.values(), key=lambda p: (p['a'], -p['k']))
for p in lista:
    if not p.get('x'): p.pop('x', None)
    if p['e'] == str(p['a']) and p['a'] == p['b']: p['e'] = ''

# Mundos imaginarios
r7 = json.load(open('r7.json', encoding='utf-8'))['results']['bindings']
tw = {int(x['tmdb']['value']): (x.get('es', {}).get('value') or x.get('en', {}).get('value')) for x in r7}
mundos = []
for i, n, s, col, ids in list(MUNDOS) + [M2.MUNDO_PONIENTE[:4] + ([],)]:
    m = {'id': i, 'n': n, 's': s, 'col': col, 'pel': [{'id': t, 't': TITULOS.get(t) or tw.get(t, '')} for t in ids]}
    for t, tit in M2.MUNDOS_PELIS.get(i, []): m['pel'].append({'id': t, 't': tit})
    if i == 'poniente':
        for t, tit in M2.MUNDO_PONIENTE[4]: m['pel'].append({'id': t, 't': tit, 's': 1})
    for t, tit in M2.MUNDOS_SERIES.get(i, []): m['pel'].append({'id': t, 't': tit, 's': 1})
    mundos.append(m)

# Nombres de lugar tal como se leen en la app: mayúscula inicial y sin fechas entre paréntesis
ARREGLOS_LUGAR = {'Imperio aleman': 'Imperio alemán'}
def nombre_lugar(n):
    n = re.sub(r'\s*\(\d{3,4}\s*[-–]\s*\d{3,4}\)', '', n).strip()
    n = ARREGLOS_LUGAR.get(n, n)
    return n[:1].upper() + n[1:]
for p in lista:
    for l in p['l']: l[0] = nombre_lugar(l[0])
    for o in p.get('o') or []:
        for l in o[3]: l[0] = nombre_lugar(l[0])
datos = {'v': 2, 'fuente': 'Wikidata (CC0), Natural Earth (dominio público) y revisión a mano', 'pel': lista, 'mundos': mundos, 'tierra': json.load(open('tierra.json'))}
json.dump(datos, open(salida, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
from collections import Counter
print('títulos', len(lista), Counter(('serie' if p.get('s') else 'peli', p['c']) for p in lista),
      'con varias épocas', sum(1 for p in lista if p.get('o')), 'mundos', [(m['id'], len(m['pel'])) for m in mundos])
print('tamaño', os.path.getsize(salida))
