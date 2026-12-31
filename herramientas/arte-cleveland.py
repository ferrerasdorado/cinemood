"""ArteMood · baja del Museo de Arte de Cleveland (Open Access, CC0) las piezas egipcias y las esculturas con foto.
Uso: ARTE_CACHE=<carpeta> python herramientas/arte-cleveland.py  → <carpeta>/cleveland.json
"""
import json, os, time, urllib.request, urllib.parse
CACHE = os.environ.get('ARTE_CACHE', '.cache-arte')
def todo(**f):
    out, skip = [], 0
    while True:
        q = urllib.parse.urlencode({**f, 'cc0': 1, 'has_image': 1, 'limit': 1000, 'skip': skip})
        for i in range(5):
            try: d = json.load(urllib.request.urlopen(urllib.request.Request('https://openaccess-api.clevelandart.org/api/artworks/?' + q, headers={'User-Agent': 'CineMood-ArteMood/1.0'}), timeout=120)); break
            except Exception: time.sleep(5 + 5*i)
        out += d['data']; skip += 1000
        if skip >= d['info']['total']: return out
egipto = todo(department='Egyptian and Ancient Near Eastern Art')
escul = todo(type='Sculpture')
print('Cleveland: egipcio y Oriente Próximo', len(egipto), '· esculturas', len(escul))
json.dump({'egipto': egipto, 'escultura': escul}, open(os.path.join(CACHE, 'cleveland.json'), 'w', encoding='utf-8'), ensure_ascii=False)
