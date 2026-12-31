"""ArteMood · baja las piezas del Met (Open Access, CC0) de los departamentos que se le pasen.

Uso: ARTE_CACHE=<carpeta> python herramientas/arte-met.py 10 13:statue 12:sculpture   (departamento, departamento:búsqueda o departamento:búsqueda:filtro, p. ej. 10:*:isHighlight=true;
10 Egipto, 13 Griego y romano, 12 Escultura y artes decorativas europeas, 17 Medieval)
Guarda cada pieza en <carpeta>/met/<id>.json (si ya está, no la vuelve a pedir) y la lista en <carpeta>/met/dep-<n>.json.
El Met pide no pasar de 80 peticiones por segundo, pero si se va deprisa bloquea (403) un rato: aquí va de una en una, con pausa.
"""
import json, os, re, sys, time, urllib.request, concurrent.futures as cf
CACHE = os.path.join(os.environ.get('ARTE_CACHE', '.cache-arte'), 'met'); os.makedirs(CACHE, exist_ok=True)
UA = {'User-Agent': 'CineMood-ArteMood/1.0'}
def get(u, n=6):
    for i in range(n):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60))
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            time.sleep(60 if e.code == 403 else 3 + 5*i)   # 403: bloqueo por ir deprisa; se espera
        except Exception: time.sleep(3 + 5*i)
    return None
def pieza(i):
    f = os.path.join(CACHE, f'{i}.json')
    if os.path.exists(f): return 0
    d = get(f'https://collectionapi.metmuseum.org/public/collection/v1/objects/{i}')
    if d is None: return 0
    json.dump(d, open(f, 'w', encoding='utf-8'), ensure_ascii=False); time.sleep(.25); return 1
for arg in sys.argv[1:]:
    dep, q, extra = (arg.split(':') + ['', ''])[:3]; q = q or '*'; extra = ('&' + extra) if extra else ''
    ids, off = [], 0   # la búsqueda va por páginas (offset y limit)
    while True:
        d = get(f'https://collectionapi.metmuseum.org/public/collection/v1.1/search?departmentId={dep}&hasImages=true&isPublicDomain=true&q={q}{extra}&offset={off}&limit=500', 40)
        lote = (d or {}).get('objectIDs') or []; ids += lote; off += 500
        if not lote or off >= d['total']: break
    ids = list(dict.fromkeys(ids))
    json.dump(ids, open(os.path.join(CACHE, f"dep-{re.sub(r'[^a-z0-9]+', '-', arg.lower()).strip('-')}.json"), 'w'))
    print('Met', arg, ':', len(ids), 'piezas', flush=True); n = 0
    with cf.ThreadPoolExecutor(2) as ex:
        for k, r in enumerate(ex.map(pieza, ids)):
            n += r
            if k % 1000 == 0: print('  ', k, 'de', len(ids), flush=True)
    print('  nuevas:', n, flush=True)
