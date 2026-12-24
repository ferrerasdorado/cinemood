# Costas para el mapa de rodajes: los contornos de tierra de Natural Earth 110m (dominio público), en décimas de grado.
# Uso: python costas.py ruta/a/ne_110m_land.geojson   →   costa.json (lo mete construir.py en datos/rodajes.json)
import json, sys
g = json.load(open(sys.argv[1], encoding='utf-8'))
anillos = []
for f in g['features']:
    geo = f['geometry']
    polis = geo['coordinates'] if geo['type'] == 'MultiPolygon' else [geo['coordinates']]
    for poli in polis:
        r = poli[0]   # solo el contorno exterior
        plano, ant = [], None
        for lon, lat in r:
            p = (round(lat * 10), round(lon * 10))
            if p != ant: plano += p; ant = p
        if len(plano) >= 8: anillos.append(plano)
json.dump(anillos, open('costa.json', 'w', encoding='utf-8'), separators=(',', ':'))
print(len(anillos), 'contornos,', sum(len(a) for a in anillos) // 2, 'puntos')
