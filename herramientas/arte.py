"""CineMood · ArteMood: los cuadros de los grandes museos del mundo (datos/arte/).

Todo sale de Wikidata (CC0), consultado en QLever (https://qlever.dev), una copia de Wikidata que responde
en segundos y sin el límite de una consulta por minuto del servicio oficial. Las imágenes son las de Wikimedia Commons
(dominio público o licencias libres): la app las pide a upload.wikimedia.org al tamaño que necesita.

Entran los cuadros con imagen y título (en español o en inglés) de los museos de MUSEOS que salen en alguna Wikipedia o
son de un pintor conocido (en 30 Wikipedias o más): así no se llena de retratos anónimos.

Cada cuadro de obras.json: [q, título, pintor, año, museo, archivo de Commons, carpeta (md5), Wikipedias, movimientos, géneros,
  ánimos (bits), temas, 1001] · pintores: [q, nombre, nace, muere, artículo es, retrato, país, películas sobre él]

Salida:
  datos/arte/obras.json        museos, pintores, movimientos, géneros, temas y todos los cuadros (lo que pintan las listas)
  datos/arte/fichas-<n>.json   lo de la ficha de cada cuadro (qué aparece, medidas, técnica, artículo…), en 32 trozos

Uso: python herramientas/arte.py      (ARTE_CACHE=<carpeta> guarda las respuestas para repetirlo sin consultar)
"""
import hashlib, json, os, re, sys, time, unicodedata, urllib.parse, urllib.request

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALIDA = os.path.join(RAIZ, 'datos', 'arte')
CACHE = os.environ.get('ARTE_CACHE', '')
TROZOS = 32
UMBRAL_PINTOR = 30

# Museo → [región, nombre para enseñar (si el de Wikidata no vale), ciudad (si la de Wikidata es un barrio), lat, lon (si falta)]
MUSEOS = {
    'Q160112': ['es'], 'Q176251': ['es', 'Museo Thyssen-Bornemisza'], 'Q861252': ['es', 'Museo Nacional de Arte de Cataluña', 'Barcelona'],
    'Q1322403': ['es'], 'Q1748404': ['es'], 'Q5043601': ['es', 'Museo Carmen Thyssen Málaga'], 'Q127064': ['es'], 'Q2163496': ['es'],
    'Q386570': ['es'], 'Q460889': ['es', 'Museo Reina Sofía'], 'Q1592523': ['es'], 'Q6974501': ['es'], 'Q976019': ['es'], 'Q3773707': ['es'],
    'Q3044768': ['eu', 'Museo del Louvre', 'París'], 'Q23402': ['eu', 'Museo de Orsay', 'París'], 'Q180788': ['eu', 'National Gallery', 'Londres'],
    'Q430682': ['eu', 'Tate', 'Londres'], 'Q190804': ['eu'], 'Q221092': ['eu'], 'Q224124': ['eu', 'Museo Van Gogh'], 'Q679527': ['eu', 'Museo Boijmans Van Beuningen'],
    'Q132783': ['eu'], 'Q211043': ['eu'], 'Q183334': ['eu', 'Galería Tretiakov', 'Moscú'], 'Q4872': ['eu', 'Museo Pushkin', 'Moscú'],
    'Q95569': ['eu', 'Museo de Historia del Arte de Viena', 'Viena'], 'Q303139': ['eu', 'Belvedere', 'Viena'], 'Q165631': ['eu', 'Gemäldegalerie', 'Berlín'],
    'Q812285': ['eu', 'Pinacotecas de Múnich'], 'Q163804': ['eu'], 'Q700959': ['eu', 'Museo Wallraf-Richartz', 'Colonia'], 'Q658725': ['eu', 'Kunsthalle de Karlsruhe'],
    'Q51252': ['eu'], 'Q150066': ['eu'], 'Q841506': ['eu', 'Galería Borghese', 'Roma'], 'Q842858': ['eu', 'Museo Nacional de Estocolmo', 'Estocolmo'],
    'Q671384': ['eu'], 'Q2983474': ['eu', 'Ateneum · Galería Nacional de Finlandia'], 'Q1132918': ['eu', 'Museo Nacional de Noruega', 'Oslo'],
    'Q844926': ['eu'], 'Q153306': ['eu', 'Museo Nacional de Varsovia', 'Varsovia'], 'Q195311': ['eu'], 'Q1419555': ['eu', '', '', 50.0875, 14.4213],
    'Q840886': ['eu', 'Museo de Bellas Artes de Budapest', 'Budapest'], 'Q1471477': ['eu'], 'Q2365880': ['eu'], 'Q377500': ['eu', '', 'Bruselas'],
    'Q685038': ['eu'], 'Q2018379': ['eu', '', 'Dublín'], 'Q2051997': ['eu', 'Galerías Nacionales de Escocia', 'Edimburgo'],
    'Q212459': ['eu', 'Museo Nacional de Arte Antiguo', 'Lisboa'], 'Q1421440': ['eu', 'Museo Fitzwilliam', 'Cambridge'], 'Q636400': ['eu', 'Museo Ashmolean'],
    'Q160236': ['am', 'Museo Metropolitano de Arte (Met)', 'Nueva York'], 'Q214867': ['am', 'Galería Nacional de Arte', 'Washington'], 'Q49133': ['am'],
    'Q239303': ['am'], 'Q657415': ['am'], 'Q1201549': ['am'], 'Q510324': ['am'], 'Q1641836': ['am', 'LACMA · Museo de Arte del Condado de Los Ángeles'],
    'Q731126': ['am', 'Museo Getty'], 'Q6352575': ['am'], 'Q1700481': ['am'], 'Q1192305': ['am', '', 'Washington'], 'Q632682': ['am', 'Museo de Brooklyn', 'Nueva York'],
    'Q3783572': ['am', 'Museos de Arte de Harvard'], 'Q1848918': ['am', 'Museo Nacional de Bellas Artes (Buenos Aires)'],
    'Q2047427': ['as', 'Museo del Palacio (Pekín)', 'Pekín'], 'Q540668': ['as', 'Museo Nacional del Palacio (Taipéi)', 'Taipéi'],
}

# Cuadros que salen en películas, comprobados a mano (además de lo que dice Wikidata): museo, título (expresión) y películas.
# Se buscan por título en ese museo y el generador dice cuál ha encontrado, para revisarlo.
PELIS_A_MANO = [
    ('Q180788', r'temeraire|temerario', [['Skyfall', 2012]]),
    ('Q23402', r'whistler|grey and black|gris y negro', [['Bean', 1997]]),
    ('Q95569', r'cazadores en la nieve|hunters in the snow', [['Solaris', 1972], ['Melancolía', 2011]]),
    ('Q239303', r'grande jatte', [['Todo en un día', 1986]]),
    ('Q3044768', r'gioconda|mona lisa', [['El código Da Vinci', 2006]]),
    ('Q3044768', r'virgen de las rocas|virgin of the rocks', [['El código Da Vinci', 2006]]),
]

PRE = '''PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX schema: <http://schema.org/> PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX p: <http://www.wikidata.org/prop/> PREFIX psv: <http://www.wikidata.org/prop/statement/value/>
'''


def ql(q, nombre):
    if CACHE and os.path.exists(os.path.join(CACHE, nombre + '.json')):
        return json.load(open(os.path.join(CACHE, nombre + '.json'), encoding='utf-8'))
    for intento in range(12):   # QLever limita a ratos (429): se espera cada vez más, hasta unos 13 minutos en total
        try:
            u = 'https://qlever.dev/api/wikidata?query=' + urllib.parse.quote(PRE + q)
            r = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'CineMood-ArteMood/1.0 (generador de datos)', 'Accept': 'application/sparql-results+json'}), timeout=900))['results']['bindings']
            break
        except Exception as e:
            # QLever da a cada cliente unos 600 s de consulta por hora; al pasarse responde «Please retry in N s»
            espera = min(120, 15 * (intento + 1))
            try:
                m = re.search(r'retry in (\d+)\s*s', e.read().decode('utf-8', 'replace')) if hasattr(e, 'read') else None
                if m: espera = int(m.group(1)) + 10
            except Exception: pass
            print('   reintento', intento + 1, '·', e, '· espero', espera, 's', flush=True); time.sleep(espera)
    else:
        raise SystemExit('QLever no responde: ' + nombre)
    print(f'   {nombre}: {len(r)} filas')
    if CACHE:
        os.makedirs(CACHE, exist_ok=True); json.dump(r, open(os.path.join(CACHE, nombre + '.json'), 'w', encoding='utf-8'), ensure_ascii=False)
    return r


qid = lambda x: x.rsplit('/', 1)[1]
val = lambda x, k: x[k]['value'] if k in x else ''
VALORES = ' '.join('wd:' + m for m in MUSEOS)
LAB = lambda v, n: f'OPTIONAL {{ {v} rdfs:label {n}es FILTER(lang({n}es)="es") }} OPTIONAL {{ {v} rdfs:label {n}en FILTER(lang({n}en)="en") }}'


def norm(s):
    s = unicodedata.normalize('NFKD', str(s or '')).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()


# Estados de ánimo: lo que aparece en el cuadro, su género y su tema (en español, sin acentos)
ANIMOS = [
    ('calma', r'\bpaisaje|\blago\b|\brio\b|jardin|\bcampo\b|prado\b|bosque|arbol|montana|\bvalle|amanecer|atardecer|puesta de sol'),
    ('mar', r'\bmar\b|marina|barco|velero|navio|naufragio|\bola\b|olas|puerto|playa|costa|tormenta|tempestad|pesca'),
    ('noche', r'\bnoche|nocturno|\bluna\b|estrella|\bvela\b|candil|oscuridad|claro de luna'),
    ('amor', r'\bamor\b|\bbeso\b|besando|pareja|enamorad|cupido|\beros\b|abrazo|matrimonio|boda|cortejo|amante'),
    ('mitos', r'mitolog|\bvenus\b|apolo|jupiter|\bzeus|hercules|baco|dionis|diana|minerva|marte|neptuno|ninfa|satiro|perseo|leda|europa\b|psique|orfeo|narciso|medusa'),
    ('retratos', r'\bretrato'),
    ('bodegones', r'naturaleza muerta|bodegon|\bflor|florero|ramo|fruta|\buva|manzana|jarron'),
    ('cotidiano', r'pintura de genero|escena de genero|vida cotidiana|mercado|cocina|taberna|\bnino|nina|familia|lectura|leyendo|carta\b|musica|musico|baile'),
    ('ciudades', r'paisaje urbano|ciudad|\bcalle|\bplaza\b|canal\b|puente|edificio|iglesia\b|catedral|vista de'),
    ('batallas', r'batalla|guerra|soldado|caballero|ejercito|combate|asedio|pintura de historia|cuadro de historia'),
    ('oscuro', r'muerte|calavera|craneo|esqueleto|diablo|demonio|infierno|bruja|aquelarre|vanitas|martirio|decapita|cadaver'),
    ('animales', r'\bperro|caballo|\bgato|pajaro|\bave\b|vaca|oveja|leon\b|ciervo|\bcaza\b|cacer'),
    ('fe', r'arte religioso|pintura religiosa|cristo|jesus|virgen|maria\b|santo|santa|angel|crucifix|anunciacion|natividad|madonna|apostol|biblia'),
]
BITS = {k: 1 << i for i, (k, _) in enumerate(ANIMOS)}


def main():
    global VALORES
    sys.stdout.reconfigure(encoding="utf-8")
    os.makedirs(SALIDA, exist_ok=True)
    # Los «1001 pinturas que debes ver antes de morir» entran todos (los que tengan imagen libre), estén en el museo que estén
    print('Las 1001')
    r = ql('''SELECT ?p ?m WHERE { ?p wdt:P31 wd:Q3305213; wdt:P1343 ?libro; wdt:P18 ?i. ?libro rdfs:label ?l FILTER(lang(?l)="en" && CONTAINS(?l, "1001 Paintings")) OPTIONAL { ?p wdt:P195 ?m } }''', 'mil-todos')
    MIL = {qid(val(x, 'p')) for x in r}
    for x in r:
        m = qid(val(x, 'm')) if val(x, 'm') else ''
        if re.match(r'^Q\d+$', m) and m not in MUSEOS: MUSEOS[m] = ['ot']
    VALORES = ' '.join('wd:' + m for m in MUSEOS)
    print('   las 1001 con imagen:', len(MIL), '· museos y colecciones nuevos por ellas:', sum(1 for c in MUSEOS.values() if c[0] == 'ot'))
    print('Museos')
    rm = ql(f'''SELECT ?m ?les ?len ?cl ?pl ?coord ?pcoord WHERE {{ VALUES ?m {{ {VALORES} }} {LAB('?m', '?l')}
      OPTIONAL {{ ?m wdt:P131 ?c. ?c rdfs:label ?cl FILTER(lang(?cl)="es") }} OPTIONAL {{ ?m wdt:P17 ?pa. ?pa rdfs:label ?pl FILTER(lang(?pl)="es") }}
      OPTIONAL {{ ?m wdt:P625 ?coord }} OPTIONAL {{ ?m wdt:P361 ?parte. ?parte wdt:P625 ?pcoord }} }}''', 'museos')
    M = {}
    for x in rm:
        o = M.setdefault(qid(val(x, 'm')), {})
        for k in x: o.setdefault(k, val(x, k))
    museos = []
    for q, conf in MUSEOS.items():
        if conf[0] == 'ot' and q not in M: continue
        o = M.get(q, {}); nombre = (conf[1] if len(conf) > 1 and conf[1] else '') or o.get('les') or o.get('len') or q
        ciudad = (conf[2] if len(conf) > 2 and conf[2] else '') or o.get('cl', '')
        pt = re.findall(r'-?\d+\.?\d*', o.get('coord') or o.get('pcoord') or '')
        lo, la = (float(pt[0]), float(pt[1])) if len(pt) == 2 else (conf[4], conf[3]) if len(conf) > 4 else (0, 0)
        museos.append({'q': q, 'n': nombre[:1].upper() + nombre[1:], 'ciudad': ciudad, 'pais': o.get('pl', ''), 'r': conf[0], 'la': round(la, 4), 'lo': round(lo, 4)})
    mi = {m['q']: i for i, m in enumerate(museos)}

    print('Cuadros')
    rb = ql(f'''SELECT ?p ?m ?img ?sl ?les ?len ?a ?asl ?eswiki ?f WHERE {{ VALUES ?m {{ {VALORES} }} ?p wdt:P31 wd:Q3305213; wdt:P195 ?m; wdt:P18 ?img.
      OPTIONAL {{ ?p wikibase:sitelinks ?sl }} OPTIONAL {{ ?p wdt:P170 ?a. OPTIONAL {{ ?a wikibase:sitelinks ?asl }} }} {LAB('?p', '?l')}
      OPTIONAL {{ ?eswiki schema:about ?p; schema:isPartOf <https://es.wikipedia.org/> }} OPTIONAL {{ ?enwiki schema:about ?p; schema:isPartOf <https://en.wikipedia.org/> }}
      OPTIONAL {{ ?p wdt:P571 ?f }} }}''', 'cuadros2')
    C = {}
    for x in rb:
        q = qid(val(x, 'p'))
        o = C.setdefault(q, {'q': int(q[1:]), 'm': [], 'img': '', 'sl': 0, 'es': '', 'en': '', 'a': [], 'asl': 0, 'wiki': '', 'wen': '', 'y': 0})
        m = qid(val(x, 'm'))
        if m not in o['m']: o['m'].append(m)
        if not o['img']: o['img'] = urllib.parse.unquote(val(x, 'img').rsplit('/', 1)[1]).replace(' ', '_')
        o['sl'] = max(o['sl'], int(val(x, 'sl') or 0)); o['es'] = o['es'] or val(x, 'les'); o['en'] = o['en'] or val(x, 'len')
        if re.match(r'^Q\d+$', qid(val(x, 'a')) if val(x, 'a') else '') and qid(val(x, 'a')) not in o['a']: o['a'].append(qid(val(x, 'a')))
        o['asl'] = max(o['asl'], int(val(x, 'asl') or 0))
        if val(x, 'eswiki'): o['wiki'] = urllib.parse.unquote(val(x, 'eswiki').rsplit('/wiki/', 1)[1])
        y = re.match(r'^(-?\d{1,4})', val(x, 'f').lstrip('+'))
        if y and int(y.group(1)) > 0: o['y'] = min(o['y'] or 9999, int(y.group(1)))
    # El artículo de la Wikipedia en inglés, para los que no lo tienen en español (consulta aparte: junta pesa demasiado)
    for x in ql(f'''SELECT ?p ?enwiki WHERE {{ VALUES ?m {{ {VALORES} }} ?p wdt:P31 wd:Q3305213; wdt:P195 ?m; wdt:P18 ?img.
      ?enwiki schema:about ?p; schema:isPartOf <https://en.wikipedia.org/> }}''', 'enwiki'):
        q = qid(val(x, 'p'))
        if q in C: C[q]['wen'] = urllib.parse.unquote(val(x, 'enwiki').rsplit('/wiki/', 1)[1])
    for q, o in C.items():
        if q in MIL: o['mil'] = 1
        o['m'] = [m for m in o['m'] if MUSEOS[m][0] != 'ot' or q in MIL] or o['m']
    C = {q: o for q, o in C.items() if (o['es'] or o['en']) and re.search(r'\.(jpe?g|png|webp)$', o['img'], re.I)
         and (q in MIL or (any(MUSEOS[m][0] != 'ot' for m in o['m']) and (o['sl'] >= 1 or o['asl'] >= UMBRAL_PINTOR)))}
    print('   cuadros que entran:', len(C))
    # El museo de cada cuadro: el primero de la lista (si está en dos, el de más peso)
    for o in C.values(): o['m'] = sorted(o['m'], key=lambda m: list(MUSEOS).index(m))

    print('Detalles')
    det = {}
    for prop, k in (('P180', 'd'), ('P135', 'mov'), ('P136', 'gen'), ('P186', 'mat'), ('P921', 'tema')):
        r = ql(f'''SELECT ?p ?v ?les ?len WHERE {{ VALUES ?m {{ {VALORES} }} ?p wdt:P31 wd:Q3305213; wdt:P195 ?m; wdt:P18 ?img; wdt:{prop} ?v. {LAB('?v', '?l')} }}''', 'det-' + k)
        for x in r:
            q = qid(val(x, 'p'))
            if q not in C: continue
            v = qid(val(x, 'v')); det.setdefault(v, val(x, 'les') or val(x, 'len'))
            l = C[q].setdefault(k, [])
            if v not in l: l.append(v)
    # Medidas en centímetros
    r = ql(f'''SELECT ?p ?h ?hu ?w ?wu WHERE {{ VALUES ?m {{ {VALORES} }} ?p wdt:P31 wd:Q3305213; wdt:P195 ?m; wdt:P18 ?img.
      OPTIONAL {{ ?p p:P2048/psv:P2048 ?hv. ?hv wikibase:quantityAmount ?h; wikibase:quantityUnit ?hu }}
      OPTIONAL {{ ?p p:P2049/psv:P2049 ?wv. ?wv wikibase:quantityAmount ?w; wikibase:quantityUnit ?wu }} }}''', 'medidas')
    UNIDAD = {'Q174728': 1, 'Q11573': 100, 'Q174789': .1, 'Q218593': 2.54}
    for x in r:
        q = qid(val(x, 'p'))
        if q not in C or 'al' in C[q]: continue
        try:
            h = float(val(x, 'h')) * UNIDAD[qid(val(x, 'hu'))]; w = float(val(x, 'w')) * UNIDAD[qid(val(x, 'wu'))]
            if 1 < h < 3000 and 1 < w < 3000: C[q]['al'], C[q]['an'] = round(h, 1), round(w, 1)
        except (KeyError, ValueError):
            pass
    # «1001 pinturas que debes ver antes de morir»
    r = ql(f'''SELECT ?p WHERE {{ VALUES ?m {{ {VALORES} }} ?p wdt:P31 wd:Q3305213; wdt:P195 ?m; wdt:P1343 ?libro. ?libro rdfs:label ?l FILTER(lang(?l)="en" && CONTAINS(?l, "1001 Paintings")) }}''', 'mil')
    for x in r:
        q = qid(val(x, 'p'))
        if q in C: C[q]['mil'] = 1
    # Películas (Wikidata) y las comprobadas a mano
    r = ql(f'''SELECT DISTINCT ?p ?fes ?y WHERE {{ VALUES ?m {{ {VALORES} }} ?p wdt:P31 wd:Q3305213; wdt:P195 ?m. ?f wdt:P31 wd:Q11424.
      {{ ?f wdt:P180 ?p }} UNION {{ ?p wdt:P1441 ?f }} UNION {{ ?f wdt:P144 ?p }} UNION {{ ?f wdt:P921 ?p }}
      ?f rdfs:label ?fes FILTER(lang(?fes)="es") OPTIONAL {{ ?f wdt:P577 ?d BIND(YEAR(?d) AS ?y) }} }}''', 'pelis')
    for x in r:
        q = qid(val(x, 'p'))
        if q in C:
            l = C[q].setdefault('pelis', [])
            if not any(p[0] == val(x, 'fes') for p in l): l.append([val(x, 'fes'), int(val(x, 'y') or 0)])
    for museo, titulo, l in PELIS_A_MANO:
        hay = [o for o in C.values() if o['m'][0] == museo and re.search(titulo, norm(o['es'] + ' ' + o['en']))]
        hay = sorted(hay, key=lambda o: -o['sl'])[:1]
        for o in hay:
            print('   a mano:', o['es'] or o['en'], '→', ', '.join(p[0] for p in l))
            for p in l:
                if not any(norm(z[0]) == norm(p[0]) for z in o.setdefault('pelis', [])): o['pelis'].append(p)
        if not hay: print('   a mano: sin encontrar', museo, titulo)

    print('Pintores')
    autores = sorted({a for o in C.values() for a in o['a']}, key=lambda a: int(a[1:]))
    rp = ql(f'''SELECT ?a ?les ?len ?n ?mu ?eswiki ?img ?sl ?nac WHERE {{ VALUES ?m {{ {VALORES} }} ?p wdt:P31 wd:Q3305213; wdt:P195 ?m; wdt:P18 ?i; wdt:P170 ?a. {LAB('?a', '?l')}
      OPTIONAL {{ ?a wdt:P569 ?n }} OPTIONAL {{ ?a wdt:P570 ?mu }} OPTIONAL {{ ?a wdt:P18 ?img }} OPTIONAL {{ ?a wikibase:sitelinks ?sl }}
      OPTIONAL {{ ?eswiki schema:about ?a; schema:isPartOf <https://es.wikipedia.org/> }} OPTIONAL {{ ?a wdt:P27 ?pa. ?pa rdfs:label ?nac FILTER(lang(?nac)="es") }} }}''', 'pintores')
    A = {}
    yr = lambda s: int(m.group(1)) if (m := re.match(r'^(-?\d{1,4})', s.lstrip('+'))) else 0
    for x in rp:
        a = qid(val(x, 'a'))
        if a not in autores: continue
        o = A.setdefault(a, {'n': '', 'na': 0, 'mu': 0, 'wiki': '', 'img': '', 'sl': 0, 'pais': ''})
        o['n'] = o['n'] or val(x, 'les') or val(x, 'len'); o['na'] = o['na'] or yr(val(x, 'n')); o['mu'] = o['mu'] or yr(val(x, 'mu'))
        o['wiki'] = o['wiki'] or (urllib.parse.unquote(val(x, 'eswiki').rsplit('/wiki/', 1)[1]) if val(x, 'eswiki') else '')
        o['img'] = o['img'] or (urllib.parse.unquote(val(x, 'img').rsplit('/', 1)[1]).replace(' ', '_') if val(x, 'img') else '')
        o['sl'] = max(o['sl'], int(val(x, 'sl') or 0)); o['pais'] = o['pais'] or val(x, 'nac')
    # «anónimo» y parecidos no son pintores: el cuadro se queda sin autor
    for a in list(A):
        if not A[a]['n'] or re.search(r'an[oó]nim|unknown|desconocid|maestro de|master of', A[a]['n'], re.I) and not A[a]['wiki']: A[a]['anon'] = 1
    rf = ql(f'''SELECT DISTINCT ?a ?fes ?y WHERE {{ VALUES ?m {{ {VALORES} }} ?p wdt:P31 wd:Q3305213; wdt:P195 ?m; wdt:P170 ?a. ?f wdt:P31 wd:Q11424; wdt:P921 ?a.
      ?f rdfs:label ?fes FILTER(lang(?fes)="es") OPTIONAL {{ ?f wdt:P577 ?d BIND(YEAR(?d) AS ?y) }} }}''', 'pelis-pintor')
    for x in rf:
        a = qid(val(x, 'a'))
        if a in A:
            l = A[a].setdefault('pelis', [])
            if not any(p[0] == val(x, 'fes') for p in l): l.append([val(x, 'fes'), int(val(x, 'y') or 0)])

    # Solo obras libres en España: el pintor murió hace más de 80 años (Picasso, Dalí, Matisse… fuera, aunque Wikidata les ponga imagen)
    TOPE = time.localtime().tm_year - 81
    def libre(o):
        aut = [A[a] for a in o['a'] if a in A and not A[a].get('anon')]
        if not aut: return not o['y'] or o['y'] <= 1900
        for x in aut:
            if x['mu'] and x['mu'] > TOPE: return False
            if not x['mu'] and ((x['na'] and x['na'] > TOPE - 80) or (not x['na'] and (not o['y'] or o['y'] > 1870))): return False
        return True
    antes = len(C); C = {q: o for q, o in C.items() if libre(o)}
    # Años imposibles (antes de que naciera el pintor o después de morir): mejor sin año que con uno falso
    malos = 0
    for o in C.values():
        aut = [A[a] for a in o['a'] if a in A and not A[a].get('anon')]
        if o['y'] and aut and any((x['na'] and o['y'] < x['na'] + 8) or (x['mu'] and o['y'] > x['mu'] + 2) for x in aut[:1]): o['y'] = 0; malos += 1
    print('   años imposibles quitados:', malos)
    print(f'   quitados por derechos de autor: {antes - len(C)} (pintores muertos después de {TOPE})')

    # Índices compactos
    usados = {o['m'][0] for o in C.values()} | {m for o in C.values() for m in o['m']}
    museos = [m for m in museos if m['q'] in usados and (m['la'] or m['lo'] or m['r'] != 'ot')]
    mi = {m['q']: i for i, m in enumerate(museos)}
    for o in C.values():
        o['m'] = [m for m in o['m'] if m in mi] or o['m']
    C = {q: o for q, o in C.items() if o['m'][0] in mi}
    pint = sorted((a for a in A if not A[a].get('anon') and any(a in o['a'] for o in C.values())), key=lambda a: -A[a]['sl'])
    pi = {a: i for i, a in enumerate(pint)}
    cuenta = {}
    for o in C.values():
        for k in ('mov', 'gen'):
            for v in o.get(k, []): cuenta[(k, v)] = cuenta.get((k, v), 0) + 1
        for v in o.get('d', []): cuenta[('d', v)] = cuenta.get(('d', v), 0) + 1
    movs = sorted({v for (k, v), n in cuenta.items() if k == 'mov' and n >= 5 and det.get(v)}, key=lambda v: -cuenta[('mov', v)])
    gens = sorted({v for (k, v), n in cuenta.items() if k == 'gen' and n >= 5 and det.get(v)}, key=lambda v: -cuenta[('gen', v)])
    temas = sorted({v for (k, v), n in cuenta.items() if k == 'd' and n >= 25 and det.get(v)}, key=lambda v: -cuenta[('d', v)])
    movi = {v: i for i, v in enumerate(movs)}; geni = {v: i for i, v in enumerate(gens)}; temi = {v: i for i, v in enumerate(temas)}

    obras, fichas = [], [dict() for _ in range(TROZOS)]
    for q, o in sorted(C.items(), key=lambda t: (-t[1]['sl'], t[1]['q'])):
        txt = norm(' | '.join(det.get(v, '') for k in ('d', 'gen', 'mov', 'tema') for v in o.get(k, [])) + ' | ' + (o['es'] or o['en']))
        bits = sum(b for (k, re_), b in zip(ANIMOS, BITS.values()) if re.search(re_, txt))
        a = next((pi[x] for x in o['a'] if x in pi), -1)
        img = o['img']
        # La carpeta de Commons sale de las dos primeras letras del md5 del nombre del archivo
        obras.append([o['q'], o['es'] or o['en'], a, o['y'], mi[o['m'][0]], img, hashlib.md5(img.encode()).hexdigest()[:2], o['sl'],
                      [movi[v] for v in o.get('mov', []) if v in movi][:2], [geni[v] for v in o.get('gen', []) if v in geni][:2], bits,
                      [temi[v] for v in o.get('d', []) if v in temi][:6], 1 if o.get('mil') else 0])
        f = {}
        if o.get('d'): f['d'] = [det[v] for v in o['d'] if det.get(v)][:30]
        if o.get('mat'): f['mat'] = [det[v] for v in o['mat'] if det.get(v)][:4]
        if o.get('tema'): f['tema'] = [det[v] for v in o['tema'] if det.get(v)][:4]
        if 'al' in o: f['al'], f['an'] = o['al'], o['an']
        if o['wiki']: f['wiki'] = o['wiki']
        elif o.get('wen'): f['wen'] = o['wen']
        if o.get('pelis'): f['pelis'] = sorted(o['pelis'], key=lambda p: p[1] or 9999)[:8]
        if o['es'] and o['en'] and norm(o['es']) != norm(o['en']): f['en'] = o['en']
        if len(o['m']) > 1: f['m'] = [mi[m] for m in o['m'][1:]]
        if f: fichas[o['q'] % TROZOS][o['q']] = f

    retrato = lambda f: (hashlib.md5(f.encode()).hexdigest()[:2] + '/' + f) if re.search(r'\.(jpe?g|png|webp)$', f, re.I) else ''
    pintores = [[int(a[1:]), A[a]['n'], A[a]['na'], A[a]['mu'], A[a]['wiki'], retrato(A[a]['img']), A[a]['pais'], A[a].get('pelis', [])[:8]] for a in pint]
    salida = {'fuente': 'Wikidata (CC0) vía QLever · imágenes de Wikimedia Commons', 'animos': [k for k, _ in ANIMOS],
              'museos': museos, 'pintores': pintores, 'movs': [det[v] for v in movs], 'gens': [det[v] for v in gens], 'temas': [det[v] for v in temas],
              'cine': [o['q'] for q, o in sorted(C.items(), key=lambda t: -t[1]['sl']) if o.get('pelis')], 'o': obras}
    p = os.path.join(SALIDA, 'obras.json')
    json.dump(salida, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'obras.json: {len(obras)} cuadros · {len(pintores)} pintores · {len(museos)} museos · {os.path.getsize(p) // 1024} KB')
    for i, f in enumerate(fichas):
        json.dump(f, open(os.path.join(SALIDA, f'fichas-{i}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('fichas:', sum(os.path.getsize(os.path.join(SALIDA, f'fichas-{i}.json')) for i in range(TROZOS)) // 1024, 'KB en', TROZOS, 'trozos')
    print('con artículo en español:', sum(1 for f in fichas for x in f.values() if x.get('wiki')), '· solo en inglés:', sum(1 for f in fichas for x in f.values() if x.get('wen')), '· con películas:', sum(1 for f in fichas for x in f.values() if x.get('pelis')),
          '· de las 1001:', sum(1 for o in obras if o[12]))


if __name__ == '__main__':
    main()
