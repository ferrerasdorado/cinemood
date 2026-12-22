"""Genera datos/mundo.json para el globo de RadioMood: costas (Natural Earth, dominio público, vía world-atlas)
y los puntos donde Radio Browser tiene emisoras con conexión segura.  Uso: python herramientas/mundo.py"""
import json, urllib.request
from collections import Counter
from pathlib import Path

def pedir(u):
    r = urllib.request.Request(u, headers={'User-Agent': 'CineMood/1.0'})
    return json.load(urllib.request.urlopen(r, timeout=60))

t = pedir('https://cdn.jsdelivr.net/npm/world-atlas@2/land-110m.json')
esc, tra = t['transform']['scale'], t['transform']['translate']
arcos = []
for a in t['arcs']:
    x = y = 0; pts = []
    for dx, dy in a:
        x += dx; y += dy; pts.append((x*esc[0]+tra[0], y*esc[1]+tra[1]))
    arcos.append(pts)

anillos = []
def geom(g):
    if g['type'] == 'GeometryCollection':
        for h in g['geometries']: geom(h)
        return
    for pol in ([g['arcs']] if g['type'] == 'Polygon' else g['arcs']):
        pts = []
        for i in pol[0]:                       # contorno exterior (los mares interiores no se notan a este tamaño)
            a = arcos[i] if i >= 0 else arcos[~i][::-1]
            pts += a if not pts else a[1:]
        if len(pts) > 5: anillos.append([round(v, 1) for p in pts for v in p])
geom(t['objects']['land'])

em = pedir('https://de1.api.radio-browser.info/json/stations/search?has_geo_info=true&hidebroken=true&is_https=true&limit=100000')
c = Counter()
for s in em:
    la, lo = s.get('geo_lat'), s.get('geo_long')
    if la is None or lo is None or (abs(la) < .3 and abs(lo) < .3) or abs(la) > 85: continue
    c[(round(la*5)/5, round(lo*5)/5)] += 1       # celdas de 0,2°: una ciudad, un punto
if len(c) < 1000: raise SystemExit('Pocas emisoras: no se guarda nada.')
puntos = [v for (la, lo), n in sorted(c.items(), key=lambda x: x[1]) for v in (round(la, 1), round(lo, 1), n)]
f = Path(__file__).parent.parent/'datos'/'mundo.json'
f.write_text(json.dumps({'tierra': anillos, 'puntos': puntos}, separators=(',', ':')), encoding='utf8')
print(len(anillos), 'costas ·', len(c), 'puntos ·', sum(c.values()), 'emisoras ·', f.stat().st_size//1024, 'KB')
