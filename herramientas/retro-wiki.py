"""CineMood · RetroMood: la ficha completa de los juegos conocidos (datos/retro-wiki.json).

De Wikidata (datos abiertos, CC0) saca, para cada juego de estas consolas: su artículo en la Wikipedia en español (la
descripción se pide al abrir la ficha), año, compañía, géneros, saga y lo conocido que es (en cuántas Wikipedias sale).
Con eso RetroMood enseña la descripción y calcula «De la misma saga» y «Si te gustó…».

Cada juego de Wikidata se junta con su nombre en las listas de libretro (datos/retro-ids, de herramientas/retro-ids.py):
así salen su carátula, su pantalla de título y una captura (libretro-thumbnails), y tu copia se reconoce por su huella.
Solo entran los juegos que se han podido juntar: sin nombre de libretro no habría imágenes.

Además escribe en datos/retro-ids/<consola>.json, en cada huella reconocida, el número de Wikidata del juego (5.º campo).
Uso: python herramientas/retro-ids.py   y después   python herramientas/retro-wiki.py
"""
import json, math, os, re, sys, time, unicodedata, urllib.parse, urllib.request

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IDS = os.path.join(RAIZ, 'datos', 'retro-ids')
SALIDA = os.path.join(RAIZ, 'datos', 'retro-wiki.json')
CACHE = os.environ.get('RETRO_WIKI_CACHE', '')   # carpeta para no repetir las consultas mientras se prueba
CONSOLAS = {'nes': 'Q172742', 'snes': 'Q183259', 'gb': 'Q186437', 'gbc': 'Q203992', 'gba': 'Q188642', 'md': 'Q10676', 'sms': 'Q209868', 'gg': 'Q751719'}
UA = {'User-Agent': 'CineMood-RetroMood/1.0 (generador de datos)', 'Accept': 'application/sparql-results+json'}


def sparql(q, nombre):
    if CACHE:
        p = os.path.join(CACHE, nombre + '.json')
        if os.path.exists(p): return json.load(open(p, encoding='utf-8'))
    for intento in range(6):
        time.sleep(62)   # Wikidata limita a una consulta por minuto a los programas como este
        try:
            u = 'https://query.wikidata.org/sparql?format=json&query=' + urllib.parse.quote(q)
            r = json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=180))['results']['bindings']
            break
        except Exception as e:
            print('   reintento', intento + 1, '·', e)
    else:
        raise SystemExit('Wikidata no responde: ' + nombre)
    if CACHE:
        os.makedirs(CACHE, exist_ok=True); json.dump(r, open(os.path.join(CACHE, nombre + '.json'), 'w', encoding='utf-8'))
    return r


def juegos(c, qid):
    """Los juegos (instancia directa de «videojuego») que salieron para esa consola."""
    q = f'''SELECT ?g ?en ?es ?eswiki ?sl (MIN(YEAR(?d)) AS ?y)
      (GROUP_CONCAT(DISTINCT STRAFTER(STR(?ge),"entity/Q");separator=" ") AS ?gen)
      (GROUP_CONCAT(DISTINCT STRAFTER(STR(?se),"entity/Q");separator=" ") AS ?ser)
      (GROUP_CONCAT(DISTINCT STRAFTER(STR(?fr),"entity/Q");separator=" ") AS ?fra)
      (GROUP_CONCAT(DISTINCT STRAFTER(STR(?dv),"entity/Q");separator=" ") AS ?dev)
      (GROUP_CONCAT(DISTINCT ?alt;separator="|") AS ?alts) WHERE {{
      ?g wdt:P31 wd:Q7889; wdt:P400 wd:{qid}; wikibase:sitelinks ?sl.
      OPTIONAL {{ ?g rdfs:label ?en FILTER(lang(?en)="en") }}
      OPTIONAL {{ ?g rdfs:label ?es FILTER(lang(?es)="es") }}
      OPTIONAL {{ ?eswiki schema:about ?g; schema:isPartOf <https://es.wikipedia.org/> }}
      OPTIONAL {{ ?g wdt:P577 ?d }}
      OPTIONAL {{ ?g wdt:P136 ?ge }}
      OPTIONAL {{ ?g wdt:P179 ?se }}
      OPTIONAL {{ ?g wdt:P8345 ?fr }}
      OPTIONAL {{ ?g wdt:P178 ?dv }}
      OPTIONAL {{ ?g skos:altLabel ?alt FILTER(lang(?alt)="en") }}
    }} GROUP BY ?g ?en ?es ?eswiki ?sl'''
    return sparql(q, 'juegos-' + c)


# Plataformas que delatan un juego hecho sobre todo para otras (PC, PlayStation, móviles…). Solo cuentan en los juegos de 1997
# en adelante: antes, las versiones de PC o de móvil de Sonic, Pac-Man o Street Fighter II son reediciones de un clásico de consola.
EPOCA = re.compile(r'windows|\bdos\b|playstation|^xbox|gamecube|dreamcast|saturn|nintendo 64|nintendo ds$|amiga|commodore|zx spectrum|amstrad|msx|atari st|macintosh|mac ?os|android|\bios\b|n-gage', re.I)


def plataformas():
    """Cuántas versiones de su época tiene cada juego fuera de estas consolas: uno famoso por su versión de PC
    (Los Sims 2, GTA 2…) no debe salir como gran clásico de Game Boy."""
    valores = ' '.join('wd:' + q for q in CONSOLAS.values())
    r = sparql(f'''SELECT ?g (GROUP_CONCAT(DISTINCT ?pl;separator="|") AS ?ps) WHERE {{ VALUES ?c {{ {valores} }}
      ?g wdt:P31 wd:Q7889; wdt:P400 ?c; wdt:P400 ?p. ?p rdfs:label ?pl FILTER(lang(?pl)="en") }} GROUP BY ?g''', 'plataformas2')
    return {x['g']['value'].rsplit('Q', 1)[1]: sum(1 for p in x['ps']['value'].split('|') if EPOCA.search(p.strip())) for x in r}


def etiquetas(qs, nombre):
    """Nombre en español (o en inglés) de sagas y compañías, con la API de Wikidata (de 50 en 50)."""
    out = {}
    if CACHE and os.path.exists(os.path.join(CACHE, nombre + '.json')):
        out = json.load(open(os.path.join(CACHE, nombre + '.json'), encoding='utf-8'))
    falta = sorted((q for q in qs if q not in out), key=int)
    for i in range(0, len(falta), 50):
        u = 'https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels&languages=es|en|mul&ids=' + '|'.join('Q' + q for q in falta[i:i + 50])
        for intento in range(5):
            try:
                d = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': UA['User-Agent']}), timeout=60)); break
            except Exception as e:
                print('   reintento', intento + 1, '·', e); time.sleep(10 * (intento + 1))
        else:
            raise SystemExit('Wikidata no responde: ' + nombre)
        for k, e in d.get('entities', {}).items():
            l = e.get('labels', {})
            out[k[1:]] = (l.get('es') or l.get('en') or l.get('mul') or {}).get('value', '')
        time.sleep(1)
    if CACHE:
        json.dump(out, open(os.path.join(CACHE, nombre + '.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    return out


def norm(s):
    """Nombre comparable: sin región, sin «, The», sin acentos ni signos."""
    s = re.sub(r'\s*[\(\[].*?[\)\]]', '', s)
    s = re.sub(r'^(.*?), (The|A|An)\b', r'\2 \1', s)            # «Legend of Zelda, The - …» → «The Legend of Zelda - …»
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    s = s.replace('&', ' and ').replace("'", '')
    s = re.sub(r'[^a-z0-9]+', ' ', s).strip()
    return re.sub(r'^the ', '', s)


MALOS = re.compile(r'\((?:[^)]*\b(?:Beta|Proto|Demo|Sample|Pirate|Unl|Hack|Kiosk|Virtual Console|Aftermarket|Program|Test)\b[^)]*)\)', re.I)


def preferencia(n):
    """Qué versión del juego usar para sus imágenes: la de EE. UU., luego Europa, Mundo, Japón; sin revisiones raras."""
    if MALOS.search(n): return 99
    for i, r in enumerate(('(USA)', '(USA, Europe)', '(World)', '(Europe)', '(Japan, USA)', '(USA,', '(Europe,', '(Japan)')):
        if r in n: return i + (3 if 'Rev' in n else 0)
    return 20


def main():
    sistemas, nombres, generos = {}, {}, {}
    for c in CONSOLAS:
        d = json.load(open(os.path.join(IDS, c + '.json'), encoding='utf-8'))
        sistemas[c] = d
        m = {}
        for crc, v in d['j'].items():
            m.setdefault(norm(v[0]), set()).add(v[0])
        nombres[c] = m
        generos[c] = {v[0]: v[3] for v in d['j'].values() if len(v) > 3 and v[3]}

    G = {}   # número de Wikidata → juego
    for c, qid in CONSOLAS.items():
        r = juegos(c, qid)
        print(c, len(r), 'juegos en Wikidata')
        for x in r:
            q = x['g']['value'].rsplit('Q', 1)[1]
            v = lambda k: x.get(k, {}).get('value', '')
            g = G.setdefault(q, {'q': int(q), 'en': v('en'), 'es': v('es'), 'wiki': '', 'y': 0, 'sl': int(v('sl') or 0), 'gen': set(), 'ser': set(), 'fra': set(), 'dev': set(), 'alts': set(), 'c': {}})
            if v('eswiki'): g['wiki'] = urllib.parse.unquote(v('eswiki').rsplit('/wiki/', 1)[1])
            if v('y'): g['y'] = min(g['y'] or 9999, int(v('y')))
            for k in ('gen', 'ser', 'fra', 'dev'): g[k] |= set(v(k).split())
            g['alts'] |= set(a for a in v('alts').split('|') if a)
            g['c'].setdefault(c, None)

    # Juntar cada juego con su nombre en libretro, consola a consola (Game Boy y Color se miran juntas)
    juntos = 0
    for g in G.values():
        claves = {norm(n) for n in [g['en'], *g['alts']] if n}
        claves.discard('')
        for c in list(g['c']):
            donde = [c, 'gbc'] if c == 'gb' else [c, 'gb'] if c == 'gbc' else [c]
            cand = set()
            for cc in donde:
                for k in claves: cand |= {(cc, n) for n in nombres[cc].get(k, ())}
            if cand:
                cc, n = min(cand, key=lambda t: (preferencia(t[1]), t[0] != c, len(t[1]), t[1]))
                g['c'][c] = (cc, n, claves)
            else:
                del g['c'][c]
        if g['c']: juntos += 1
    G = {q: g for q, g in G.items() if g['c']}
    print('juegos juntados con libretro:', juntos)

    # Compañías, sagas y franquicias, con su nombre
    sagas = set().union(*(g['ser'] | g['fra'] for g in G.values()))
    devs = set().union(*(g['dev'] for g in G.values()))
    gens = sorted(set().union(*(g['gen'] for g in G.values())), key=int)
    nom = etiquetas(sagas | devs | set(gens), 'etiquetas')
    # Fuera los juegos para adultos (así los clasifica Wikidata)
    adultos = {q for q in gens if re.search(r'hentai|er[oó]tic|eroge|pornogr', nom.get(q, ''), re.I)}
    G = {q: g for q, g in G.items() if not (g['gen'] & adultos)}
    # Si una misma clave lleva a dos juegos distintos (remakes con el mismo nombre…), no se apunta la huella a ninguno
    por_clave = {}
    for q, g in G.items():
        for c, (cc, n, claves) in g['c'].items():
            for k in claves: por_clave.setdefault((cc, k), set()).add(q)

    # El número de Wikidata en cada huella de retro-ids
    for c, d in sistemas.items():
        puestos = 0
        for crc, v in d['j'].items():
            del v[4:]
            qs = por_clave.get((c, norm(v[0])), set())
            if len(qs) == 1:
                while len(v) < 4: v.append(0 if len(v) == 1 else '')
                v.append(int(next(iter(qs)))); puestos += 1
            else:
                while len(v) > 1 and not v[-1]: v.pop()
        json.dump(d, open(os.path.join(IDS, c + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        print('  ', c, puestos, 'huellas con su juego de Wikidata')

    gi = {q: i for i, q in enumerate(gens)}
    sl = sorted(sagas, key=int); si = {q: i for i, q in enumerate(sl)}
    dl = sorted(devs, key=int); di = {q: i for i, q in enumerate(dl)}

    # Lo conocido que es en estas consolas: sus Wikipedias, rebajadas si salió sobre todo para otras plataformas
    npl = plataformas()
    for q, g in G.items():
        otras = npl.get(q, 0) if (g['y'] or 0) >= 1997 else 0
        g['p'] = round(g['sl'] / (1 + 2 * otras), 1)
    salida = []
    for q, g in sorted(G.items(), key=lambda t: -t[1]['p']):
        salida.append([g['q'], g['es'] or g['en'], g['wiki'], g['y'] or 0, g['p'],
                       {cc: n for c, (cc, n, k) in g['c'].items()},
                       [gi[x] for x in sorted(g['gen'], key=int)], [si[x] for x in sorted(g['ser'], key=int)],
                       [si[x] for x in sorted(g['fra'], key=int)], [di[x] for x in sorted(g['dev'], key=int)],
                       next((generos[cc].get(n, '') for c, (cc, n, k) in g['c'].items() if generos[cc].get(n)), '')])
    json.dump({'fuente': 'Wikidata (CC0) · juntado con libretro-database', 'gen': [nom.get(q, '') for q in gens],
               'sagas': [nom.get(q, '') for q in sl], 'devs': [nom.get(q, '') for q in dl], 'j': salida},
              open(SALIDA, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('retro-wiki.json:', len(salida), 'juegos ·', sum(1 for g in salida if g[2]), 'con artículo en español ·', os.path.getsize(SALIDA) // 1024, 'KB')


if __name__ == '__main__':
    main()
