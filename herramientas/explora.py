"""Genera datos/explora.json (portadas y color de cada tema en Explorar de RadioMood y PodcastMood) y datos/banderas/.
Solo guarda direcciones de imágenes que cargan, son cuadradas y tienen buen tamaño.  Uso: python herramientas/explora.py"""
import colorsys, io, json, re, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

R = Path(__file__).resolve().parent.parent
def pedir(u, t=15, ua='CineMood/1.0'):
    return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': ua}), timeout=t).read()
def js(u): return json.loads(pedir(u, 25))

def mirar(u):
    """(dirección, color dominante vivo) o None"""
    try:
        im = Image.open(io.BytesIO(pedir(u, 7, 'Mozilla/5.0')))
        w, h = im.size
        if w < 170 or not .85 < w/h < 1.18: return None
        im = im.convert('RGBA'); f = Image.new('RGBA', im.size, 'white'); f.alpha_composite(im)
        q = f.convert('RGB').resize((64, 64)).quantize(8); pal = q.getpalette()
        mejor = None
        for n, i in q.getcolors():
            r, g, b = pal[i*3:i*3+3]; hh, l, s = colorsys.rgb_to_hls(r/255, g/255, b/255)
            p = n*s*(1-abs(l-.45)*1.4)
            if s > .25 and .12 < l < .85 and (not mejor or p > mejor[0]): mejor = (p, round(hh*360), round(s*100))
        return u, (mejor[1:] if mejor else None)
    except Exception: return None

def elegir(listas, n=3):
    """De cada lista, n imágenes buenas sin repetir entre temas"""
    todas = {u for l in listas.values() for u in l}
    with ThreadPoolExecutor(24) as ex: ok = {x[0]: x[1] for x in ex.map(mirar, todas) if x}
    usadas, sale = set(), {}
    for k, l in listas.items():
        b = [u for u in l if u in ok]; e = ([u for u in b if u not in usadas] + [u for u in b if u in usadas])[:n]
        usadas |= set(e); sale[k] = {'l': e, 'c': next((ok[u] for u in e if ok[u]), None)}
    return sale

src = (R/'js/radiomood.js').read_text(encoding='utf8'); pod = (R/'js/podcastmood.js').read_text(encoding='utf8')
gen = re.findall(r"\['[^']+','([^']+)'\]", re.search(r'RADIO_GENEROS = (.*)', src)[1])
dec = ['60s', '70s', '80s', '90s', '00s']
temas = re.findall(r"\['[^']+','(\d+)'\]", re.search(r'POD_TEMAS = (.*)', pod)[1])
subs = re.findall(r"',(\d{4})\]", pod[pod.index('POD_SUB'):pod.index('POD_SUB')+4000])

def radio(t):
    q = urllib.parse.urlencode({'tag': t, 'hidebroken': 'true', 'is_https': 'true', 'order': 'clickcount', 'reverse': 'true', 'limit': 60})
    v, l = set(), []
    for e in js('https://de1.api.radio-browser.info/json/stations/search?'+q):
        u = e.get('favicon') or ''; h = '.'.join(urllib.parse.urlparse(e.get('homepage') or u).netloc.split('.')[-2:])
        if u.startswith('https:') and h not in v: v.add(h); l.append(u)
    return t, l[:16]
def podcast(g):
    try: e = js(f'https://itunes.apple.com/es/rss/toppodcasts/limit=8/genre={g}/json')['feed'].get('entry', [])
    except Exception: e = []
    e = e if isinstance(e, list) else [e]
    return g, [re.sub(r'/\d+x\d+bb', '/300x300bb', x['im:image'][-1]['label']) for x in e]

with ThreadPoolExecutor(6) as ex:
    rad = dict(ex.map(radio, dict.fromkeys(gen+dec))); po = dict(ex.map(podcast, temas)); su = dict(ex.map(podcast, dict.fromkeys(subs)))
com = {}
for e in json.loads((R/'datos/radios-es.json').read_text(encoding='utf8'))['emisoras']:
    if (e.get('l') or '').startswith('https:'): com.setdefault(e['g'], []).append(e['l'])
com = {k: l[:12] for k, l in com.items()}
sale = {'radio': elegir(rad), 'com': elegir(com), 'pod': elegir(po), 'sub': elegir(su, 1)}
(R/'datos/explora.json').write_text(json.dumps(sale, ensure_ascii=False, separators=(',', ':')), encoding='utf8')
for p in 'es mx ar co us gb fr it de pt br jp'.split():
    (R/f'datos/banderas/{p}.png').write_bytes(pedir(f'https://flagcdn.com/w320/{p}.png'))
for k, d in sale.items(): print(k, len(d), 'completos', sum(len(x['l']) >= (1 if k == 'sub' else 3) for x in d.values()), 'flojos', [a for a, x in d.items() if len(x['l']) < (1 if k == 'sub' else 2)])
