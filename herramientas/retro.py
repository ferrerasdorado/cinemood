"""CineMood · RetroMood: el catálogo de juegos homebrew (datos/retro.json).

Los juegos salen de Homebrew Hub (https://hh.gbdev.io), el archivo de juegos nuevos para Game Boy, Game Boy Color,
Game Boy Advance y NES que publican sus autores para jugarlos gratis. Sus archivos y capturas se cargan desde allí
(dejan leerse desde la web: CORS abierto); aquí solo se guarda la ficha.

Fuera: lo que no es un juego (demos técnicas, herramientas, música), lo que no tiene archivo jugable y los juegos de
fans hechos con personajes de otros (Pokémon, Mario…), que no son de quien los sube.

Las descripciones vienen en inglés; las que hay traducidas al español están en herramientas/retro/descripciones.json
(clave: el identificador del juego). Si una no está, la ficha sale sin descripción: nunca se inventa.

Uso: python herramientas/retro.py          (baja el catálogo y escribe datos/retro.json)
     python herramientas/retro.py faltan   (lista las descripciones que faltan por traducir, en herramientas/retro/faltan.json)
"""
import json, os, re, sys, time, urllib.request

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API = 'https://hh3.gbdev.io/api/search?page={}&page_size=10'
SALIDA = os.path.join(RAIZ, 'datos', 'retro.json')
TRAD = os.path.join(RAIZ, 'herramientas', 'retro', 'descripciones.json')
FALTAN = os.path.join(RAIZ, 'herramientas', 'retro', 'faltan.json')
BASES = ['database-gb', 'database-gba', 'database-nes']

# Géneros: cada uno es un bit (el mismo orden que RETRO_GEN en js/retromood.js)
GENEROS = [
    ('accion', r'^(action|hack and slash|fighting|beat.?em.?up|brawler)$'),
    ('aventura', r'^(adventure|action-adventure|exploration|point & click|metroidvania|top down adventure)$'),
    ('puzle', r'^(puzzle|logic|sokoban|minesweeper|sudoku|takuzu|tents|puzzle-platformer|match-3|memory)$'),
    ('plataformas', r'^(platform|platformer|puzzle-platformer|side scroller|2d platformer)$'),
    ('rpg', r'^(rpg|role playing|role-playing|jrpg|dungeon crawler)$'),
    ('arcade', r'^(arcade|high score|pinball|flappy bird|score attack)$'),
    ('disparos', r"^(shooter|shoot 'em up|shmup|bullet hell)$"),
    ('historias', r'^(visual novel|visual-novel|interactive fiction|story rich|narrative|text adventure)$'),
    ('estrategia', r'^(strategy|tactical|turn-based strategy|tower defense|card game)$'),
    ('carreras', r'^(racing|driving)$'),
    ('deportes', r'^(sports|sport|football|soccer|golf|tennis|baseball)$'),
    ('ritmo', r'^(rhythm|music|guitar-hero|rock-band)$'),
    ('simulacion', r'^(simulation|virtual pet|cozy|relaxing|farming|management)$'),
    ('terror', r'^(horror|spooky|survival horror)$'),
    ('roguelike', r'^(roguelike|roguelite|rougelike|procedural generation)$'),
    ('dos', r'^(two player|multiplayer|2 player|local multiplayer)$'),
]
# Juegos de fans con personajes de otros: no son de quien los sube
AJENO = re.compile(r'pok[eé]mon|\bmario\b|zelda|\bsonic\b|\btetris\b|pac-?man|kirby|metroid|donkey kong|star wars|disney|harry potter|minecraft|among us|street fighter|final fantasy|mega ?man|castlevania|\bdoom\b', re.I)
AJENO_TAGS = {'fangame', 'pokemon', 'demake', 'fan game', 'fan-game'}
# Los que salen primero en «Destacados» (todos de sus autores y gratis en Homebrew Hub)
DESTACADOS = ['tobutobugirldeluxe', 'ucity-advance', 'deadeus', 'varooom3d', 'shock-lobster', 'novathesquirrel', 'libbet', 'feline',
              'inheritors-of-the-oubliette', 'black-castle', 'snorpung_dangan-gb2', 'johnybot_guild-quest', 'coffeepasta_witchxbullet',
              'mona', 'sushi-nights', 'setsquare_dungeon-tactics-advance', 'nicholasbm_the-green-knight', 'lazydevs__stardiver',
              'fix-my-heart', 'glaciadungeon', 'petris', 'jetpak-dx', 'dancar_puzzleboy-logic-quest', 'soingamedev_tiny-relic-quest-gba-edition',
              'playinstinct__ghost-of-the-arcade', 'ucity', 'rocket-man', 'into-the-blue']


def bajar():
    todo, p = [], 1
    while True:
        for k in range(5):
            try:
                req = urllib.request.Request(API.format(p), headers={'User-Agent': 'CineMood-RetroMood/1.0'})
                d = json.load(urllib.request.urlopen(req, timeout=40)); break
            except Exception:
                if k == 4: raise
                time.sleep(2 + k * 3)
        todo += d['entries']
        if p >= d['page_total']: return todo
        p += 1


def consola(e, fich):
    b, ext = e.get('basepath'), fich.rsplit('.', 1)[-1].lower()
    if b == 'database-gba': return 'gba'
    if b == 'database-nes': return 'nes'
    return 'gbc' if e.get('platform') == 'GBC' or ext in ('gbc', 'cgb') else 'gb'


def ficha(e, trad):
    if e.get('typetag') != 'game' or e.get('wip'): return None
    tags = [t.strip() for t in e.get('tags') or [] if isinstance(t, str)]
    tl = {t.lower() for t in tags}
    if AJENO.search(e.get('title', '')) or tl & AJENO_TAGS: return None
    fs = [f for f in e.get('files') or [] if f.get('playable') and re.search(r'\.(gbc?|cgb|gba|nes)$', f.get('filename', ''), re.I)]
    if not fs or e.get('basepath') not in BASES: return None
    f = next((x for x in fs if x.get('default')), fs[0])['filename']
    caps = [s for s in e.get('screenshots') or [] if re.search(r'\.(png|gif|jpe?g|bmp)$', s, re.I)][:5]
    g = 0
    for i, (_, rx) in enumerate(GENEROS):
        if any(re.search(rx, t) for t in tl): g |= 1 << i
    dev = e.get('developer')
    dev = (dev.get('name') if isinstance(dev, dict) else dev if isinstance(dev, str) else '') or ''
    if isinstance(e.get('developer'), list): dev = ', '.join(x.get('name', '') if isinstance(x, dict) else str(x) for x in e['developer'])
    fecha = str(e.get('date') or '')
    y = (re.search(r'(19|20)\d\d', fecha) or [''])[0]
    vid = (re.search(r'(?:youtu\.be/|v=)([\w-]{11})', str(e.get('video') or '')) or [None, ''])[1]
    web = e.get('website') or e.get('gameWebsite') or e.get('repository') or ''
    if isinstance(web, list): web = next((x for x in web if isinstance(x, str)), '')
    if not isinstance(web, str): web = ''
    j = {'s': e['slug'], 't': e['title'].strip()[:70], 'c': consola(e, f), 'b': BASES.index(e['basepath']), 'f': f, 'i': caps,
         'd': dev.strip()[:60], 'y': int(y) if y else 0, 'g': g, 'a': (e.get('firstadded_date') or '')[:10]}
    if web.startswith('https://'): j['w'] = web[:160]
    if e.get('license'): j['l'] = str(e['license'])[:30]
    if vid: j['v'] = vid
    if 'open source' in tl or 'open-source' in tl: j['o'] = 1
    if e['slug'] in trad: j['x'] = trad[e['slug']]
    return j


def main():
    trad = json.load(open(TRAD, encoding='utf-8')) if os.path.exists(TRAD) else {}
    # RETRO_CRUDO=archivo.json: usa un catálogo ya bajado (para no pedirlo entero cada vez mientras se prueba)
    crudo = json.load(open(os.environ['RETRO_CRUDO'], encoding='utf-8')) if os.environ.get('RETRO_CRUDO') else bajar()
    vistos, juegos, ingles = set(), [], {}
    for e in crudo:
        if e.get('slug') in vistos: continue
        vistos.add(e.get('slug'))
        j = ficha(e, trad)
        if not j: continue
        juegos.append(j)
        d = (e.get('description') or '').strip()
        if d and j['s'] not in trad: ingles[j['s']] = {'t': j['t'], 'd': d[:1800]}
    juegos.sort(key=lambda j: (DESTACADOS.index(j['s']) if j['s'] in DESTACADOS else 999, -int((j['a'] or '0000').replace('-', '')[:8] or 0)))
    if len(sys.argv) > 1 and sys.argv[1] == 'faltan':
        json.dump(ingles, open(FALTAN, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print(len(ingles), 'descripciones por traducir en', FALTAN)
    out = {'fuente': 'Homebrew Hub (hh.gbdev.io)', 'base': 'https://hh3.gbdev.io/static/', 'bases': BASES,
           'generos': [g for g, _ in GENEROS], 'destacados': [s for s in DESTACADOS if any(j['s'] == s for j in juegos)], 'juegos': juegos}
    json.dump(out, open(SALIDA, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    from collections import Counter
    print(len(juegos), 'juegos', dict(Counter(j['c'] for j in juegos)), 'con descripción en español:', sum(1 for j in juegos if 'x' in j),
          '·', os.path.getsize(SALIDA) // 1024, 'KB')


if __name__ == '__main__':
    main()
