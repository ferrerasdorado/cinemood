"""ArteMood · las piezas que no son cuadros: Antiguo Egipto, esculturas y vikingos y mundo nórdico.

De dónde sale cada cosa:
- Met de Nueva York (Open Access, CC0): `python herramientas/arte-met.py 10 13 12` las baja antes (10 Egipto, 13 Griego y
  romano, 12 Escultura europea).
- Museo de Arte de Cleveland (Open Access, CC0): `python herramientas/arte-cleveland.py` antes.
- Wikidata (CC0) por QLever, con fotos de Wikimedia Commons (cada foto con su autor y licencia, que se piden al abrir la ficha):
  piezas egipcias de Turín, el Louvre, El Cairo, Berlín, el British Museum…; esculturas conocidas o de los museos de ArteMood;
  piedras rúnicas y piezas vikingas.

Uso: ARTE_CACHE=<carpeta> python herramientas/arte-objetos.py
Salida: datos/arte/objetos.json y datos/arte/objetos-fichas-<n>.json (16 trozos). Después, python herramientas/versionar.py
Solo entran obras libres: autor muerto hace más de 80 años, o anónimas y antiguas.
"""
import hashlib, json, os, re, sys, time, unicodedata, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(__file__))
import importlib
arte = importlib.import_module('arte')
from arte import ql, val, qid, norm, MUSEOS, LAB

CACHE = os.environ.get('ARTE_CACHE', '.cache-arte')
SALIDA = os.path.join(os.path.dirname(__file__), '..', 'datos', 'arte')
TOPE = 2026 - 81          # derechos de autor en España: 80 años desde la muerte del autor
TROZOS = 16
COLS = ['Antiguo Egipto', 'Esculturas', 'Vikingos y mundo nórdico']
EGIPTO, ESCULTURA, VIKINGO = 0, 1, 2

# Tipos de pieza (en español) a partir del nombre que le da el museo, en inglés, italiano o español. El orden importa.
TIPOS = [
    ('Sarcófagos y ataúdes', r'sarcophag|coffin|sarcofag|ataud|mummy board|cartonnage'),
    ('Máscaras', r'\bmask|maschera|mascara'),
    ('Momias', r'\bmumm'),
    ('Ushebtis', r'shabti|shawabti|ushabti|ushebti'),
    ('Escarabeos', r'scarab|scarabe|escarabe'),
    ('Amuletos', r'amulet|amuleto|wedjat|udjat|\bdjed\b'),
    ('Estelas', r'\bstela|\bstele|stele\b'),
    ('Relieves', r'relief|rilievo|relieve|\bplaque\b'),
    ('Papiros', r'papyrus|papiro|book of the dead'),
    ('Joyas', r'necklace|bracelet|\bring\b|earring|pendant|collar|\bbead|diadem|jewel|pectoral|anello|collana|brooch|fibula|torque|torc'),
    ('Vasijas y cerámica', r'\bvase|\bjar\b|vessel|\bbowl|\bcup\b|amphora|krater|kylix|lekythos|hydria|oinochoe|\bpot\b|canopic|vaso|ciotola|ceramic'),
    ('Armas', r'sword|\baxe\b|dagger|spear|helmet|shield|espada|hacha|casco|escudo'),
    ('Barcos', r'\bship\b|\bboat\b|barco|nave\b'),
    ('Piedras rúnicas', r'runestone|rune stone|runsten|picture stone|bildsten|piedra runica'),
    ('Bustos y cabezas', r'\bbust\b|\bhead\b|busto|testa\b|cabeza'),
    ('Estatuillas', r'statuette|figurine|figure\b|figura|statuetta|estatuilla'),
    ('Estatuas', r'statue|sculpture|statua|scultura|estatua|escultura|torso|group\b|equestrian|ecuestre'),
]
TIPO_DE = lambda *s: next((i for i, (_, r) in enumerate(TIPOS) if re.search(r, norm(' '.join(x or '' for x in s)))), -1)

# Épocas del Antiguo Egipto (cronología habitual) y del resto, por la fecha de inicio
EPOCAS_EG = [(-5500, 'Predinástico'), (-3100, 'Época Tinita'), (-2686, 'Imperio Antiguo'), (-2181, 'Primer Periodo Intermedio'),
             (-2055, 'Imperio Medio'), (-1650, 'Segundo Periodo Intermedio'), (-1550, 'Imperio Nuevo'), (-1069, 'Tercer Periodo Intermedio'),
             (-664, 'Época Baja'), (-332, 'Época Ptolemaica'), (-30, 'Egipto romano'), (395, 'Egipto bizantino y copto'), (641, 'Egipto islámico')]
EPOCAS_GEN = [(-4000, 'Antigüedad'), (-800, 'Grecia y Roma'), (500, 'Edad Media'), (1400, 'Renacimiento'), (1600, 'Barroco'),
              (1750, 'Neoclasicismo y Romanticismo'), (1850, 'Siglo XIX'), (1900, 'Siglo XX')]
EPOCAS = [n for _, n in EPOCAS_EG] + [n for _, n in EPOCAS_GEN] + ['Época vikinga']
def epoca(col, y):
    if col == VIKINGO: return EPOCAS.index('Época vikinga')
    if y is None: return -1
    L = EPOCAS_EG if col == EGIPTO else EPOCAS_GEN
    k = -1
    for i, (a, _) in enumerate(L):
        if y >= a: k = i
    return -1 if k < 0 else EPOCAS.index(L[k][1])

# Estados de ánimo de las piezas (títulos en inglés, italiano o español, sin acentos)
ANIMOS_OB = {
    'mitos': r'\bgod|goddess|osiris|isis\b|horus|anubis|amun|amon\b|\bra\b|hathor|bastet|sekhmet|thoth|ptah|bes\b|taweret|maat|nephthys|\bseth\b|apis|thor\b|odin|freyr|freya|loki|valkyr|zeus|venus|apollo|apolo|athena|minerva|hercules|heracles|dionysus|bacchus|baco|aphrodite|afrodita|eros|cupid|mercury|hermes|diana|artemis|mars\b|marte|neptune|poseidon|satyr|nymph|ninfa|medusa|sphinx|esfinge|griffin|dios|diosa|dio\b|dea\b',
    'oscuro': r'\bmumm|coffin|sarcophag|funerar|tomb|tumba|death|muerte|book of the dead|canopic|grave|burial|skull|ataud|sepul',
    'animales': r'\bcat\b|\bcats\b|falcon|hawk|ibis|baboon|crocodile|cobra|snake|serpent|\bbull|\bcow|lion|lioness|jackal|\bdog\b|horse|\bbird|scarab|beetle|fish|hippo|frog|ram\b|\bgoose|duck|\bowl\b|monkey|gato|halcon|leon|caballo|perro|toro|pajaro|animal|wolf|lobo|bear|oso|dragon|eagle|aguila',
    'retratos': r'\bportrait|\bbust\b|\bhead of|retrato|busto|ritratto|king|queen|pharaoh|faraon|\brey\b|reina|emperor|empress|official|scribe|escriba',
    'amor': r'\bcouple|\bwife|husband|pareja|esposa|lovers|kiss|beso|amore|amor\b|venus|cupid|eros|psyche|psique|embrace',
    'batallas': r'warrior|guerrero|soldier|battle|batalla|sword|espada|helmet|casco|shield|escudo|axe\b|hacha|viking ship|raid',
    'fe': r'christ|cristo|virgin|virgen|madonna|saint|santo|santa\b|angel|apostle|crucifix|altar|reliquar|church|iglesia|cross\b|cruz\b',
    'mar': r'\bship|\bboat|barco|nave\b|sea\b|\bmar\b|fish|pez|nile|nilo',
    'calma': r'garden|jardin|lotus|loto|papyrus plant|flower|flor',
}
BITS_OB = {k: arte.BITS[k] for k in ANIMOS_OB if k in arte.BITS}
def bits(*s):
    t = norm(' '.join(x or '' for x in s)); b = 0
    for k, r in ANIMOS_OB.items():
        if re.search(r, t): b |= BITS_OB[k]
    return b

PERIODOS_MET = {'predynastic': 'Predinástico', 'early dynastic': 'Época Tinita', 'old kingdom': 'Imperio Antiguo',
                'first intermediate': 'Primer Periodo Intermedio', 'middle kingdom': 'Imperio Medio', 'second intermediate': 'Segundo Periodo Intermedio',
                'new kingdom': 'Imperio Nuevo', 'third intermediate': 'Tercer Periodo Intermedio', 'late period': 'Época Baja',
                'macedonian': 'Época Ptolemaica', 'ptolemaic': 'Época Ptolemaica', 'roman': 'Egipto romano', 'byzantine': 'Egipto bizantino y copto',
                'coptic': 'Egipto bizantino y copto', 'islamic': 'Egipto islámico'}
def _rom(n):
    out = ''
    for v, r in [(10, 'X'), (9, 'IX'), (5, 'V'), (4, 'IV'), (1, 'I')]:
        while n >= v: out += r; n -= v
    return out
def dinastia(s):
    m = re.search(r'dynast(?:y|ies)\s+(\d+)(?:\s*[–-]\s*(\d+))?', s or '', re.I)
    if not m: return ''
    a, b = int(m.group(1)), m.group(2)
    return 'Dinastía ' + _rom(a) + (('–' + _rom(int(b))) if b else '')
def periodo_met(p):
    n = norm(p)
    for k, v in PERIODOS_MET.items():
        if n.startswith(k): return v
    return ''


def commons(f):
    f = urllib.parse.unquote(f.rsplit('/', 1)[-1]).replace(' ', '_')
    return f, hashlib.md5(f.encode()).hexdigest()[:2]


def situar_api(qs, museos, mi):
    """Coordenadas, ciudad y país de los museos nuevos con wbgetentities (de 50 en 50)."""
    def ents(ids, props):
        out = {}
        for k in range(0, len(ids), 50):
            u = 'https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&languages=es|en&props=' + props + '&ids=' + '|'.join(ids[k:k + 50])
            for i in range(4):
                try:
                    out.update(json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'CineMood-ArteMood/1.0 (generador de datos)'}), timeout=60)).get('entities', {})); break
                except Exception as e: print('   reintento API', e, flush=True); time.sleep(20 * (i + 1))
        return out
    E = ents(qs, 'claims')
    sitio = lambda e, p: [c['mainsnak'].get('datavalue', {}).get('value') for c in e.get('claims', {}).get(p, [])]
    otros = {}
    for q, e in E.items():
        m = museos[mi[q]]; c = sitio(e, 'P625')
        if c and c[0]: m['la'], m['lo'] = round(c[0]['latitude'], 4), round(c[0]['longitude'], 4)
        for p, k in (('P131', 'ciudad'), ('P17', 'pais')):
            v = sitio(e, p)
            if v and v[0] and not m[k]: otros.setdefault(v[0]['id'], []).append((m, k))
    for q, e in ents(list(otros), 'labels').items():
        lab = (e.get('labels', {}).get('es') or e.get('labels', {}).get('en') or {}).get('value', '')
        for m, k in otros.get(q, []): m[k] = m[k] or lab


def trozo(i):
    # El mismo cálculo que _arTrozo en js/artemood.js
    h = 0
    for ch in i: h = (h * 31 + ord(ch)) & 0xffffffff
    return h % TROZOS


def libre(autor_mu):
    return not autor_mu or autor_mu <= TOPE


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    O, F = [], {}          # filas y fichas
    museos, mi = [], {}    # museos propios de las piezas
    def museo(clave, n, ciudad='', pais='', r='am', la=0, lo=0):
        if clave not in mi: mi[clave] = len(museos); museos.append({'q': clave, 'n': n, 'ciudad': ciudad, 'pais': pais, 'r': r, 'la': la, 'lo': lo})
        return mi[clave]
    autores, ai = [], {}
    def autor(q, n, na=0, mu=0):
        if not q: return -1
        if q not in ai: ai[q] = len(autores); autores.append([q, n, na, mu])
        return ai[q]

    # ── Met ────────────────────────────────────────────────────────────
    met = os.path.join(CACHE, 'met')
    m_met = museo('Q160236', 'Museo Metropolitano de Arte (Met)', 'Nueva York', 'Estados Unidos', 'am', 40.7794, -73.9632)
    vistos = set()
    for dep, col in [('10-ishighlight-true', EGIPTO), ('13-ishighlight-true', ESCULTURA), ('12-sculpture-ishighlight-true', ESCULTURA), ('10', EGIPTO), ('13-statue', ESCULTURA), ('12-sculpture', ESCULTURA)]:
        f = os.path.join(met, f'dep-{dep}.json')
        if not os.path.exists(f): print('   falta el Met', dep); continue
        n0 = len(O)
        for i in json.load(open(f)):
            p = os.path.join(met, f'{i}.json')
            if not os.path.exists(p) or i in vistos: continue
            d = json.load(open(p, encoding='utf-8')); vistos.add(i)
            img = d.get('primaryImage') or ''
            if not d.get('isPublicDomain') or '/CRDImages/' not in img: continue
            nombre = d.get('objectName') or ''; tit = d.get('title') or nombre
            if col == ESCULTURA and not re.search(r'sculpt|statue|bust|relief|head|torso|figure|group|statuette', norm(nombre + ' ' + (d.get('classification') or ''))): continue
            if col == ESCULTURA and d.get('artistEndDate') and str(d['artistEndDate'])[:4].isdigit() and int(str(d['artistEndDate'])[:4]) > TOPE: continue
            tipo = TIPO_DE(nombre, tit)
            # Egipto: fuera lo que no luce (fragmentos sueltos, cuentas, herramientas…) salvo que sea destacado o tenga varias fotos
            extra = len(d.get('additionalImages') or [])
            if col == EGIPTO and not d.get('isHighlight') and (tipo < 0 or re.search(r'fragment|\bsherd|\bbead\b|beads|tool|weight|model of', norm(nombre + ' ' + tit))) and extra < 2: continue
            y = d.get('objectBeginDate'); y = y if isinstance(y, int) and -6000 < y < 2000 else None
            alto = next((m['elementMeasurements'].get('Height') for m in (d.get('measurements') or []) if m.get('elementMeasurements', {}).get('Height')), None)
            ruta = img.split('/CRDImages/', 1)[1].replace('/original/', '/')
            aut = autor('met:' + d['artistDisplayName'], d['artistDisplayName']) if d.get('artistDisplayName') and col == ESCULTURA else -1
            sl = (40 if d.get('isHighlight') else 0) + extra * 3 + (6 if d.get('GalleryNumber') else 0)
            O.append({'id': f'm{i}', 'n': tit, 'a': aut, 'y': y, 'm': m_met, 'u': 'm:' + ruta, 'sl': sl, 'col': col, 'tipo': tipo, 'b': bits(tit, nombre, d.get('medium'))})
            F[f'm{i}'] = {'fecha': d.get('objectDate') or '', 'per': periodo_met(d.get('period') or '') if col == EGIPTO else (d.get('period') or ''),
                          'din': dinastia(d.get('dynasty')), 'mat': d.get('medium') or '', 'med': d.get('dimensions') or '', 'al': alto,
                          'lugar': ', '.join(x for x in [d.get('excavation') or d.get('locale') or '', d.get('city') or '', d.get('region') or '', d.get('country') or ''] if x)[:120],
                          'fotos': [x.split('/CRDImages/', 1)[1].replace('/original/', '/') for x in (d.get('additionalImages') or []) if '/CRDImages/' in x][:5],
                          'sala': d.get('GalleryNumber') or '', 'nom': nombre, 'cult': d.get('culture') or '',
                          'wd': (d.get('objectWikidata_URL') or '').rsplit('/', 1)[-1]}
        print(f'   Met {dep}: {len(O) - n0} piezas')

    # ── Cleveland ──────────────────────────────────────────────────────
    f = os.path.join(CACHE, 'cleveland.json')
    if os.path.exists(f):
        C = json.load(open(f, encoding='utf-8')); m_cl = museo('Q657415', 'Museo de Arte de Cleveland', 'Cleveland', 'Estados Unidos', 'am', 41.5089, -81.6119)
        n0 = len(O)
        for grupo, col0 in [('egipto', EGIPTO), ('escultura', ESCULTURA)]:
            for d in C[grupo]:
                web = ((d.get('images') or {}).get('web') or {}).get('url') or ''
                if not web or f"c{d['id']}" in F: continue
                cult = ' '.join(d.get('culture') or [])
                col = col0
                if grupo == 'egipto' and not re.search(r'egypt', cult, re.I): continue   # el departamento también tiene Mesopotamia
                if grupo == 'escultura' and re.search(r'egypt', cult, re.I): col = EGIPTO
                cre = (d.get('creators') or [{}])[0] if d.get('creators') else {}
                mu = cre.get('death_year'); mu = int(mu) if str(mu or '').lstrip('-').isdigit() else 0
                if not libre(mu): continue
                y = d.get('creation_date_earliest'); y = y if isinstance(y, int) else None
                if y is not None and y < -6000: continue   # útiles de piedra del Paleolítico: no son arte del Antiguo Egipto
                alto = (((d.get('dimensions') or {}).get('overall') or {}).get('height') or 0) * 100 or None
                tit = d.get('title') or ''
                ruta = web.split('openaccess-cdn.clevelandart.org/', 1)[1]
                aut = autor('cl:' + (cre.get('description') or ''), (cre.get('description') or '').split('(')[0].strip()) if cre.get('description') and col == ESCULTURA else -1
                O.append({'id': f"c{d['id']}", 'n': tit, 'a': aut, 'y': y, 'm': m_cl, 'u': 'v:' + ruta, 'sl': 8 + (10 if d.get('description') else 0), 'col': col,
                          'tipo': TIPO_DE(d.get('type'), tit), 'b': bits(tit, d.get('type'), d.get('technique'))})
                F[f"c{d['id']}"] = {'fecha': d.get('creation_date') or '', 'mat': d.get('technique') or '', 'med': d.get('measurements') or '', 'al': alto,
                                    'cult': cult[:140], 'texto': d.get('description') or '', 'nom': d.get('type') or '',
                                    'per': '', 'din': dinastia(cult), 'lugar': ''}
        print(f'   Cleveland: {len(O) - n0} piezas')

    # ── Wikidata ───────────────────────────────────────────────────────
    PROP = '''OPTIONAL { ?x rdfs:label ?les FILTER(lang(?les)="es") } OPTIONAL { ?x rdfs:label ?len FILTER(lang(?len)="en") } OPTIONAL { ?x rdfs:label ?lit FILTER(lang(?lit)="it") }
      OPTIONAL { ?x wdt:P571 ?f } OPTIONAL { ?ew schema:about ?x; schema:isPartOf <https://es.wikipedia.org/> } OPTIONAL { ?ee schema:about ?x; schema:isPartOf <https://en.wikipedia.org/> }
      OPTIONAL { ?x wdt:P31 ?t. ?t rdfs:label ?tl FILTER(lang(?tl)="en") }'''
    SEL = 'SELECT ?x ?img ?sl ?les ?len ?lit ?f ?ew ?ee ?tl ?m ?ml ?mle ?c ?a ?al ?amu ?lug ?ll WHERE'
    MUS = '''OPTIONAL { ?x wdt:P195 ?m. OPTIONAL { ?m rdfs:label ?ml FILTER(lang(?ml)="es") } OPTIONAL { ?m rdfs:label ?mle FILTER(lang(?mle)="en") } }'''
    AUT = '''OPTIONAL { ?x wdt:P170 ?a. OPTIONAL { ?a rdfs:label ?al FILTER(lang(?al)="es") } OPTIONAL { ?a wdt:P570 ?amu } }'''
    LUG = '''OPTIONAL { ?x wdt:P625 ?c } OPTIONAL { ?x wdt:P131 ?lug. ?lug rdfs:label ?ll FILTER(lang(?ll)="es") }'''
    ESC = 'wd:Q860861 wd:Q179700 wd:Q241045 wd:Q245117 wd:Q1066288'
    consultas = [
        ('ob-egipto', EGIPTO, f'''{SEL} {{ {{ ?x wdt:P2596 wd:Q11768 }} UNION {{ ?x wdt:P189 ?h. ?h wdt:P17 wd:Q79 }} UNION {{ VALUES ?tt {{ wd:Q726826 wd:Q2442735 }} ?x wdt:P31 ?tt }}
            ?x wdt:P18 ?img; wdt:P195 ?m0; wikibase:sitelinks ?sl. FILTER(?m0 != wd:Q657415) FILTER NOT EXISTS {{ ?x wdt:P31 wd:Q3305213 }} {PROP} {MUS} }}'''),
        ('ob-escultura-famosa', ESCULTURA, f'''{SEL} {{ VALUES ?tt {{ {ESC} }} ?x wdt:P31 ?tt; wdt:P18 ?img; wikibase:sitelinks ?sl. FILTER(?sl >= 4) {PROP} {MUS} {AUT} {LUG} }}'''),
        ('ob-escultura-museos', ESCULTURA, f'''{SEL} {{ VALUES ?m0 {{ {' '.join('wd:' + q for q in MUSEOS if q != 'Q657415')} }} VALUES ?tt {{ {ESC} }} ?x wdt:P31 ?tt; wdt:P18 ?img; wdt:P195 ?m0; wikibase:sitelinks ?sl. {PROP} {MUS} {AUT} }}'''),
        ('ob-vikingos', VIKINGO, f'''{SEL} {{ {{ VALUES ?tt {{ wd:Q815241 wd:Q602202 }} ?x wdt:P31 ?tt }} UNION {{ ?x wdt:P1261 ?rund }} UNION {{ VALUES ?cu {{ wd:Q12567 wd:Q222466 }} ?x wdt:P2596 ?cu }}
            UNION {{ ?x wdt:P2348 wd:Q213649 }} UNION {{ ?x wdt:P135 wd:Q222466 }} ?x wdt:P18 ?img; wikibase:sitelinks ?sl. {PROP} {MUS} {LUG} }}'''),
    ]
    usados = {f.get('wd') for f in F.values() if f.get('wd')}   # piezas del Met que ya vienen de su API
    orden = {'ob-egipto': 0, 'ob-vikingos': 1, 'ob-escultura-museos': 2, 'ob-escultura-famosa': 3}   # de la más ligera a la más pesada
    consultas.sort(key=lambda c: orden.get(c[0], 9))
    saltar = set(filter(None, os.environ.get('ARTE_SALTAR', '').split(',')))   # p. ej. ARTE_SALTAR=ob-escultura-famosa si QLever no da para más
    consultas = [c for c in consultas if c[0] not in saltar]
    for nombre, col, q in ([] if os.environ.get('ARTE_SIN_WIKIDATA') else consultas):   # ARTE_SIN_WIKIDATA=1: solo Met y Cleveland (para probar)
        filas = ql(q, nombre); G = {}
        for x in filas:
            k = qid(val(x, 'x'))
            if not re.match(r'^Q\d+$', k): continue
            g = G.setdefault(k, {'x': x, 't': set(), 'm': None, 'a': None})
            if val(x, 'tl'): g['t'].add(val(x, 'tl'))
            if val(x, 'm') and not g['m']: g['m'] = (qid(val(x, 'm')), val(x, 'ml') or val(x, 'mle'))
            if val(x, 'a') and not g['a']: g['a'] = (qid(val(x, 'a')), val(x, 'al'), val(x, 'amu')[:5])
        n0 = len(O)
        for k, g in G.items():
            x = g['x']; idw = 'w' + k[1:]
            if idw in F or k in usados: continue
            tit = val(x, 'les') or val(x, 'len') or val(x, 'lit')
            fich, h = commons(val(x, 'img'))
            if not tit or not re.search(r'\.(jpe?g|png|webp)$', fich, re.I): continue
            mu = 0
            if g['a']:   # año de muerte del autor: «1957-03-16T00:00:00Z» llega cortado a «1957-»
                mm = re.match(r'^([+-]?)(\d{1,4})', g['a'][2].strip())
                if mm: mu = int(mm.group(2)) * (-1 if mm.group(1) == '-' else 1)
            if not libre(mu): continue
            f = val(x, 'f'); y = None
            m = re.match(r'^(-?)(\d{1,4})-', f.replace('+', ''))
            if m: y = int(m.group(2)) * (-1 if m.group(1) else 1)
            if y is not None and y > TOPE: continue                        # obras de después de 1945: pueden tener derechos
            if g['a'] and not mu and (y is None or y > 1870): continue    # autor con fecha de muerte desconocida: solo si la obra es antigua
            if col == ESCULTURA and (y is not None and y > TOPE + 40) and not g['a']: continue
            mk = -1
            if g['m'] and g['m'][1]:
                base = MUSEOS.get(g['m'][0])
                mk = museo(g['m'][0], g['m'][1], *(['', '', 'ot', 0, 0]))
            elif val(x, 'c'):
                pt = re.findall(r'-?\d+\.?\d*', val(x, 'c'))
                lugar = val(x, 'll') or 'Al aire libre'
                mk = museo('lugar:' + lugar, lugar, '', '', 'ot', float(pt[1]), float(pt[0])) if len(pt) == 2 else -1
            if mk < 0: continue
            aut = autor(g['a'][0], g['a'][1], 0, mu) if g['a'] and g['a'][1] else -1
            tipos = ' '.join(g['t'])
            O.append({'id': idw, 'n': tit, 'a': aut, 'y': y, 'm': mk, 'u': f'c:{h}/{fich}', 'sl': int(val(x, 'sl') or 0) * 3, 'col': col,
                      'tipo': TIPO_DE(tipos, tit), 'b': bits(tit, tipos)})
            F[idw] = {'nom': tipos[:80], 'wd': k, 'foto': fich}
            if val(x, 'ew'): F[idw]['wiki'] = urllib.parse.unquote(val(x, 'ew').rsplit('/wiki/', 1)[1])
            elif val(x, 'ee'): F[idw]['wen'] = urllib.parse.unquote(val(x, 'ee').rsplit('/wiki/', 1)[1])
            if val(x, 'c'):
                pt = re.findall(r'-?\d+\.?\d*', val(x, 'c'))
                if len(pt) == 2: F[idw]['geo'] = [round(float(pt[1]), 4), round(float(pt[0]), 4)]
            if val(x, 'll'): F[idw]['lugar'] = val(x, 'll')
            if y is not None: F[idw]['fecha'] = (str(-y) + ' a. C.') if y < 0 else str(y)
        print(f'   {nombre}: {len(O) - n0} piezas')

    # Museos: los que ya están en ArteMood llevan sus datos de allí (la app los junta por número de Wikidata)
    ya = {m['q']: m for m in json.load(open(os.path.join(SALIDA, 'obras.json'), encoding='utf-8'))['museos']}
    for m in museos:
        if m['q'] in ya: m.update({k: ya[m['q']][k] for k in ('n', 'ciudad', 'pais', 'r', 'la', 'lo')})
    # Coordenadas de los museos nuevos que no las tienen: de Wikidata
    falta = [m['q'] for m in museos if re.match(r'^Q\d+$', m['q']) and not (m['la'] or m['lo'])]
    if falta and not os.environ.get('ARTE_SIN_WIKIDATA'):
        situar_api(falta, museos, mi)   # API de Wikidata (no gasta el tope de QLever)
        falta = [q for q in falta if not (museos[mi[q]]['la'] or museos[mi[q]]['lo'])]
    if falta and not os.environ.get('ARTE_SIN_WIKIDATA'):
        for x in ql(f'''SELECT ?m ?c ?cl ?pl WHERE {{ VALUES ?m {{ {' '.join('wd:' + q for q in falta)} }} ?m wdt:P625 ?c.
              OPTIONAL {{ ?m wdt:P131 ?ci. ?ci rdfs:label ?cl FILTER(lang(?cl)="es") }} OPTIONAL {{ ?m wdt:P17 ?p. ?p rdfs:label ?pl FILTER(lang(?pl)="es") }} }}''', 'ob-museos-' + hashlib.md5(' '.join(falta).encode()).hexdigest()[:8]):
            m = museos[mi[qid(val(x, 'm'))]]
            if m['la'] or m['lo']: continue
            pt = re.findall(r'-?\d+\.?\d*', val(x, 'c'))
            if len(pt) == 2: m['la'], m['lo'] = round(float(pt[1]), 4), round(float(pt[0]), 4)
            m['ciudad'] = m['ciudad'] or val(x, 'cl'); m['pais'] = m['pais'] or val(x, 'pl')
    for m in museos:
        if not m['r'] or m['r'] == 'ot': m['r'] = 'es' if m['pais'] == 'España' else ('eu' if m['la'] > 34 and -25 < m['lo'] < 45 else ('am' if m['lo'] < -30 else 'as'))

    # Fichas sin años imposibles; orden: lo más conocido primero dentro de cada colección
    O.sort(key=lambda o: (-o['sl'], o['n']))
    filas = [[o['id'], o['n'], o['a'], o['y'] if o['y'] is not None else 'x', o['m'], o['u'], o['sl'], o['col'], o['tipo'], epoca(o['col'], o['y']), o['b'], round(F[o['id']].get('al') or 0)] for o in O]
    salida = {'fuente': 'Met (CC0) · Museo de Arte de Cleveland (CC0) · Wikidata (CC0) y Wikimedia Commons', 'cols': COLS, 'tipos': [t for t, _ in TIPOS], 'epocas': EPOCAS,
              'museos': museos, 'autores': autores, 'o': filas}
    json.dump(salida, open(os.path.join(SALIDA, 'objetos.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    trozos = [{} for _ in range(TROZOS)]
    for o in O:
        fi = {k: v for k, v in F[o['id']].items() if v not in ('', None, [], 0)}
        trozos[trozo(o['id'])][o['id']] = fi
    for k, t in enumerate(trozos):
        json.dump(t, open(os.path.join(SALIDA, f'objetos-fichas-{k}.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    from collections import Counter
    c = Counter(o['col'] for o in O)
    print('objetos.json:', len(O), 'piezas ·', ' · '.join(f'{COLS[k]} {v}' for k, v in sorted(c.items())), '·', len(museos), 'museos y lugares ·',
          os.path.getsize(os.path.join(SALIDA, 'objetos.json')) // 1024, 'KB')


if __name__ == '__main__':
    main()
