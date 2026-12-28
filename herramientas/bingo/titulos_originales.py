#!/usr/bin/env python3
"""Añade a bingo/peliculas.json y bingo/series.json los otros títulos con los que se conoce cada título («al»),
para que en el Bingo valga también «The Godfather» por «El padrino».

De dónde salen: Wikidata (consultado en QLever, una copia pública de Wikidata de la Universidad de Friburgo;
con --wikidata, en el servicio oficial, que cuando va cargado solo admite una consulta por minuto), por el id de TMDB de cada título (P4947 películas, P4983 series). Se toman el título
original (P1476) y el nombre en inglés, solo si se escriben con letras latinas y son distintos del título en español.
No necesita clave. Uso, desde la raíz:  python herramientas/bingo/titulos_originales.py
Después: python herramientas/versionar.py
"""
import json, re, sys, time, unicodedata, urllib.parse, urllib.request

PROP = {'bingo/peliculas.json': 'P4947', 'bingo/series.json': 'P4983'}
OFICIAL = '--wikidata' in sys.argv
ENDPOINT = 'https://query.wikidata.org/sparql' if OFICIAL else 'https://qlever.dev/api/wikidata'
LOTE = 700                      # títulos por consulta
PAUSA = 65 if OFICIAL else 3    # segundos entre consultas
PREFIJOS = 'PREFIX wdt: <http://www.wikidata.org/prop/direct/>\nPREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>\n'
UA = 'CineMoodHerramientas/1.0 (uso privado)'


def base(s):
    s = unicodedata.normalize('NFD', s.lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    s = re.sub(r'[^a-z0-9]+', ' ', s).strip()
    return re.sub(r'^(el|la|los|las|lo|the|a|an|un|una|il|le|les) ', '', s)   # igual que base() en js/bingo.js


def latino(s):
    letras = [c for c in s if c.isalpha()]
    return bool(letras) and all('LATIN' in unicodedata.name(c, '') for c in letras)


def consulta(prop, ids):
    q = PREFIJOS + f'''SELECT ?tmdb ?orig ?en WHERE {{
      VALUES ?tmdb {{ {' '.join(f'"{i}"' for i in ids)} }}
      ?item wdt:{prop} ?tmdb .
      OPTIONAL {{ ?item wdt:P1476 ?orig . }}
      OPTIONAL {{ ?item rdfs:label ?en . FILTER(LANG(?en) = "en") }}
    }}'''
    cuerpo = urllib.parse.urlencode({'query': q}).encode()
    for intento in range(4):
        try:
            req = urllib.request.Request(ENDPOINT, data=cuerpo, headers={'User-Agent': UA, 'Accept': 'application/sparql-results+json',
                                                                       'Content-Type': 'application/x-www-form-urlencoded'})
            with urllib.request.urlopen(req, timeout=90) as r:
                return json.load(r)['results']['bindings']
        except Exception as e:
            print('  reintento', intento + 1, e, file=sys.stderr); time.sleep(PAUSA + 10 * intento)
    raise SystemExit('No responde ' + ENDPOINT)


for archivo, prop in PROP.items():
    datos = json.load(open(archivo, encoding='utf-8'))
    otros = {}
    ids = sorted({str(x['i']) for x in datos if x.get('i')})
    for n in range(0, len(ids), LOTE):
        for b in consulta(prop, ids[n:n + LOTE]):
            t = b['tmdb']['value']
            for k in ('orig', 'en'):
                if k in b: otros.setdefault(t, []).append(b[k]['value'])
        print(archivo, min(n + LOTE, len(ids)), '/', len(ids))
        time.sleep(PAUSA)
    candidatos = {}
    for x in datos:
        vistos, al = {base(x['t'])}, []
        for s in otros.get(str(x.get('i')), []):
            s = s.strip()
            if not s or not latino(s) or base(s) in vistos or len(s) > 80: continue
            vistos.add(base(s)); al.append(s)
        candidatos[id(x)] = al
    # Un alias que es el título (o el alias) de OTRA obra del mismo archivo daría por buena una respuesta
    # equivocada (p. ej. «Spider-Man» para «Spider-Man: Un nuevo universo»): se descarta.
    de_quien = {}
    for x in datos:
        for s in [x['t']] + candidatos[id(x)]: de_quien.setdefault(base(s), set()).add(id(x))
    con = descartados = 0
    for x in datos:
        al = [s for s in candidatos[id(x)] if de_quien[base(s)] == {id(x)}]
        descartados += len(candidatos[id(x)]) - len(al)
        if al: x['al'] = al[:3]; con += 1
        else: x.pop('al', None)
    print(archivo, ':', descartados, 'alias descartados por coincidir con otra obra')
    with open(archivo, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(datos, f, ensure_ascii=False, separators=(',', ':'))
    print(archivo, ':', con, 'de', len(datos), 'con otros títulos')
