# Puntos de tierra para el globo: esfera de Fibonacci y prueba de punto en polígono con Natural Earth 110m
import json, math, sys
g = json.load(open(sys.argv[1], encoding='utf-8'))
N = int(sys.argv[3])
polys = []
for f in g['features']:
    geo = f['geometry']
    cs = geo['coordinates'] if geo['type'] == 'MultiPolygon' else [geo['coordinates']]
    for p in cs:
        ring = p[0]
        xs = [c[0] for c in ring]; ys = [c[1] for c in ring]
        polys.append((ring, min(xs), max(xs), min(ys), max(ys)))
def dentro(lon, lat):
    for ring, x0, x1, y0, y1 in polys:
        if lon < x0 or lon > x1 or lat < y0 or lat > y1: continue
        c = False; n = len(ring); j = n - 1
        for i in range(n):
            xi, yi = ring[i]; xj, yj = ring[j]
            if (yi > lat) != (yj > lat) and lon < (xj - xi) * (lat - yi) / (yj - yi) + xi: c = not c
            j = i
        if c: return True
    return False
out = []
ga = math.pi * (3 - math.sqrt(5))
for i in range(N):
    y = 1 - (i + .5) / N * 2
    lat = math.degrees(math.asin(y)); lon = math.degrees((i * ga) % (2 * math.pi)) - 180
    if lat < -60: continue   # sin la Antártida, que no tiene películas y ensucia el polo
    if dentro(lon, lat): out += [round(lat * 10), round(lon * 10)]
json.dump(out, open(sys.argv[2], 'w'), separators=(',', ':'))
print(len(out) // 2, 'puntos')
