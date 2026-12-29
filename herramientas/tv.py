#!/usr/bin/env python3
"""Genera los canales de TVMood: datos/tv-es.json (España, de TDTChannels) y datos/tv-mundo.json (el mundo, de iptv-org).

    python herramientas/tv.py            # los dos
    python herramientas/tv.py es         # solo España (un par de minutos)
    python herramientas/tv.py mundo      # solo el mundo (de 15 a 30 minutos: prueba miles de canales)
    python herramientas/tv.py gratis     # solo Pluto TV y Plex de España (unos segundos; también lo hace «es»)

Fuentes:
  · https://github.com/LaQuay/TDTChannels (Apache-2.0): canales españoles en abierto, con su identificador de guía (EPG).
  · https://github.com/iptv-org/iptv (CC0 / Unlicense): canales públicos de todo el mundo, con país y temática.
  · https://github.com/mledoze/countries (ODbL): el centro de cada país, para el globo.
  · https://i.mjh.nz (Matt Huisman): los canales de Pluto TV y Plex de España, sacados de sus guías XMLTV. El directo
    va por jmp2.uk, su redirección pública a la emisión de cada canal. La guía de esos canales la lee tv-guia.
Solo se guardan nombre, logo, temática y la dirección del directo (siempre https). Se prueba cada dirección y se
descartan las que no contestan con una lista HLS. Nada de canales para adultos.
Conviene ejecutarlo desde España: varias cadenas solo emiten aquí. Repetirlo cada mes o así: los canales cambian.
"""
import concurrent.futures as cf, datetime, gzip, html, json, pathlib, re, ssl, sys, unicodedata, urllib.parse, urllib.request

raiz = pathlib.Path(__file__).resolve().parent.parent
UA = {'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
      'Origin': 'https://cinemood.es'}
TLS = ssl.create_default_context(); TLS.set_ciphers('ALL:@SECLEVEL=1')

# El mismo orden que TV_TEMAS en js/tvmood.js: cada temática es un bit
TEMAS = ['general', 'news', 'movies', 'series', 'sports', 'kids', 'animation', 'music', 'documentary', 'science', 'education',
         'culture', 'comedy', 'entertainment', 'family', 'lifestyle', 'cooking', 'travel', 'outdoor', 'relax', 'auto', 'business',
         'classic', 'weather', 'religious', 'legislative', 'shop', 'public']
# Ámbitos de TDTChannels que no se guardan (radios metidas en la lista de tele, canales de pago, etc.)
FUERA_ES = {'Eventuales'}


def pedir(url, segundos=12):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=segundos, context=TLS)


def json_de(url):
    with pedir(url, 60) as r:
        return json.load(r)


def clave(t):
    t = unicodedata.normalize('NFD', t).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')


def hls_vivo(url):
    """(vive, deja leerse desde otra web): pide la lista y mira que sea HLS de verdad."""
    try:
        with pedir(url, 8) as r:
            trozo = r.read(2048).decode('utf-8', 'ignore')
            return ('#EXTM3U' in trozo and r.url.startswith('https'), bool(r.headers.get('access-control-allow-origin')))
    except Exception:
        return (False, False)


# ── España ────────────────────────────────────────────────────────────────
def _youtube(u):
    m = re.search(r'youtube\.com/channel/(UC[\w-]{22})', u)
    if m: return 'yc:' + m.group(1)
    m = re.search(r'(?:youtube\.com/(?:live/|watch\?v=|embed/)|youtu\.be/)([\w-]{11})', u)
    return 'yv:' + m.group(1) if m else ''


def _incrustado(u):
    """Reproductores que se pueden poner dentro de la app: Twitch y Dailymotion."""
    m = re.search(r'player\.twitch\.tv/\?channel=([\w]+)', u)
    if m: return 'tw:' + m.group(1)
    m = re.search(r'dailymotion\.com/(?:player/[\w]+\.html\?video=|embed/video/|video/)([\w]+)', u)
    return 'dm:' + m.group(1) if m else ''


def elegir_es(tarea):
    grupo, c = tarea
    extra = set(c.get('extra_info') or [])
    if extra & {'UAG', 'REFI1', 'REFI2', 'NONAV'}: return None   # piden cabeceras que un navegador no puede poner
    e = {'n': c['name'].strip(), 'g': grupo}
    if c.get('logo', '').startswith('https'): e['l'] = c['logo']
    if c.get('web', '').startswith('http'): e['w'] = c['web']
    if c.get('epg_id'): e['p'] = c['epg_id']
    if 'GEO' in extra: e['geo'] = 1
    for o in c['options']:
        if o['format'] == 'm3u8' and o['url'].startswith('https') and '[' not in o['url']:
            vive, cors = hls_vivo(o['url'])
            if vive:
                e['u'] = o['url']
                if not cors: e['nc'] = 1
                return e
    for o in c['options']:
        x = _youtube(o['url']) if o['format'] == 'youtube' else _incrustado(o['url']) if o['format'] == 'stream' else ''
        if x:
            e['x'] = x
            return e
    # Sin directo abierto (Mediaset, DMAX…) pero con guía: sale en la guía y se ve en su web o con tus listas
    if e.get('p') and e.get('w'):
        e['ext'] = 1
        return e
    return None


def espana():
    lista = json_de('https://www.tdtchannels.com/lists/tv.json')
    tareas = [(a['name'], c) for p in lista['countries'] if p['name'] == 'Spain' for a in p['ambits'] if a['name'] not in FUERA_ES for c in a['channels']]
    with cf.ThreadPoolExecutor(48) as ex:
        buenas = [e for e in ex.map(elegir_es, tareas) if e]
    vistos, salida = set(), []
    for e in buenas:
        base = clave(e['n'] + ' ' + e['g']); i, n = base, 2
        while i in vistos: i = f'{base}-{n}'; n += 1
        vistos.add(i); salida.append({'i': i, **e})
    destino = raiz / 'datos' / 'tv-es.json'
    destino.write_text(json.dumps({'fuente': 'https://github.com/LaQuay/TDTChannels', 'fecha': datetime.date.today().isoformat(), 'canales': salida},
                                  ensure_ascii=False, separators=(',', ':')), encoding='utf-8', newline='\n')
    print(f'España: {len(salida)} de {len(tareas)} canales se pueden ver · {destino.stat().st_size // 1024} KB')
    gratis()


# ── Pluto TV y Plex de España: canales temáticos gratis, con su guía ────────
# (grupo, guía XMLTV de i.mjh.nz, directo, prefijo del id de guía, forma del id, deja leerse desde otra web)
GRATIS_ES = [
    ('Pluto TV', 'https://i.mjh.nz/PlutoTV/es.xml.gz', 'https://jmp2.uk/plu-{}.m3u8', 'plu:', r'[0-9a-f]{24}', False),
    ('Plex', 'https://i.mjh.nz/Plex/es.xml.gz', 'https://jmp2.uk/plex-{}.m3u8', 'plex:', r'[0-9a-f]{24}-[0-9a-f]{24}', True),
]


def gratis():
    destino = raiz / 'datos' / 'tv-es.json'
    d = json.loads(destino.read_text(encoding='utf-8'))
    grupos = {g[0] for g in GRATIS_ES}
    canales = [c for c in d['canales'] if c['g'] not in grupos]
    for grupo, guia, directo, prefijo, forma, cors in GRATIS_ES:
        with pedir(guia, 60) as r:
            crudo = r.read()
        xml = (gzip.decompress(crudo) if crudo[:2] == b'\x1f\x8b' else crudo).decode('utf-8')
        con_programas = set(re.findall(r'<programme\b[^>]*channel="([^"]+)"', xml))
        n = 0
        for m in re.finditer(r'<channel id="([^"]+)">(.*?)</channel>', xml, re.S):
            cid, cuerpo = html.unescape(m.group(1)), m.group(2)
            if not re.fullmatch(forma, cid) or cid not in con_programas: continue
            nombre = html.unescape((re.search(r'<display-name[^>]*>(.*?)</display-name>', cuerpo, re.S) or [0, ''])[1]).strip()
            if not nombre: continue
            e = {'i': clave(grupo) + '-' + cid, 'n': nombre[:80], 'g': grupo, 'p': prefijo + cid, 'u': directo.format(cid)}
            logo = html.unescape((re.search(r'<icon src="([^"]+)"', cuerpo) or [0, ''])[1])
            if logo.startswith('https://'): e['l'] = logo
            if not cors: e['nc'] = 1
            canales.append(e); n += 1
        print(f'{grupo}: {n} canales')
    d['canales'] = canales
    destino.write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':')), encoding='utf-8', newline='\n')
    print(f'España con Pluto TV y Plex: {len(canales)} canales · {destino.stat().st_size // 1024} KB')


# ── El mundo ──────────────────────────────────────────────────────────────
CALIDAD = re.compile(r'(\d{3,4})p')


def mundo():
    api = 'https://iptv-org.github.io/api/'
    canales = {c['id']: c for c in json_de(api + 'channels.json')}
    logos, idiomas = {}, {}
    for l in json_de(api + 'logos.json'):
        if l.get('feed') or not str(l.get('url', '')).startswith('https'): continue
        ant = logos.get(l['channel'])
        # el logo más ancho, y mejor PNG o SVG que JPEG
        nota = (l.get('in_use', True), l.get('format') in ('PNG', 'SVG', 'WebP'), min(l.get('width') or 0, 600))
        if not ant or nota > ant[0]: logos[l['channel']] = (nota, l['url'])
    for f in json_de(api + 'feeds.json'):
        if f.get('is_main') and f.get('languages'): idiomas[f['channel']] = f['languages'][0]
    streams = json_de(api + 'streams.json')
    cand = {}
    for s in streams:
        c = canales.get(s.get('channel') or '')
        if not c or c.get('is_nsfw') or c.get('closed') or 'xxx' in (c.get('categories') or []): continue
        if s.get('referrer') or s.get('user_agent') or not s['url'].startswith('https://'): continue
        q = int((CALIDAD.search(s.get('quality') or '') or [0, 0])[1] or 0)
        cand.setdefault(c['id'], []).append((-(q if q <= 1080 else 1), s))   # 1080 antes que 720; 4K al final (pesa en el móvil)
    print(f'Mundo: probando {sum(len(v) for v in cand.values())} directos de {len(cand)} canales…', flush=True)

    def probar(cid):
        for _, s in sorted(cand[cid], key=lambda x: x[0])[:3]:
            vive, cors = hls_vivo(s['url'])
            if vive: return cid, s, cors
        return cid, None, False

    salida, hechos = [], 0
    with cf.ThreadPoolExecutor(96) as ex:
        for cid, s, cors in ex.map(probar, list(cand)):
            hechos += 1
            if hechos % 1000 == 0: print(f'  {hechos} de {len(cand)}', flush=True)
            if not s: continue
            c = canales[cid]
            bits = 0
            for t in c.get('categories') or []:
                if t in TEMAS: bits |= 1 << TEMAS.index(t)
            marcas = (1 if 'Geo-blocked' in s.get('labels', []) else 0) | (2 if 'Not 24/7' in s.get('labels', []) else 0) | (0 if cors else 4)
            q = int((CALIDAD.search(s.get('quality') or '') or [0, 0])[1] or 0)
            pais = {'UK': 'GB'}.get(c.get('country') or '', c.get('country') or '')
            salida.append([cid, c['name'], pais, bits, logos.get(cid, (0, ''))[1], s['url'], marcas, idiomas.get(cid, ''), q])
    salida.sort(key=lambda x: (x[2], x[1].lower()))
    # El centro de cada país, para el globo
    paises = {}
    try:
        for p in json_de('https://raw.githubusercontent.com/mledoze/countries/master/countries.json'):
            if p.get('cca2') and len(p.get('latlng') or []) == 2: paises[p['cca2']] = [round(p['latlng'][0], 2), round(p['latlng'][1], 2)]
    except Exception as e:
        print('Sin centros de países:', e)
    usados = {x[2] for x in salida}
    destino = raiz / 'datos' / 'tv-mundo.json'
    destino.write_text(json.dumps({'fuente': 'https://github.com/iptv-org/iptv', 'fecha': datetime.date.today().isoformat(), 'temas': TEMAS,
                                   'campos': ['id', 'nombre', 'pais', 'temas', 'logo', 'url', 'marcas', 'idioma', 'calidad'],
                                   'paises': {k: v for k, v in paises.items() if k in usados}, 'canales': salida},
                                  ensure_ascii=False, separators=(',', ':')), encoding='utf-8', newline='\n')
    print(f'Mundo: {len(salida)} de {len(cand)} canales se pueden ver, en {len(usados)} países · {destino.stat().st_size // 1024} KB')


if __name__ == '__main__':
    que = sys.argv[1] if len(sys.argv) > 1 else 'todo'
    if que in ('es', 'todo'): espana()
    if que == 'gratis': gratis()
    if que in ('mundo', 'todo'): mundo()
