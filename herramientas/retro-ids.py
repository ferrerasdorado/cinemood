"""CineMood · RetroMood: para reconocer las copias que cargas (datos/retro-ids/<consola>.json).

Cada juego se reconoce por la huella (CRC32) de su archivo, comparada con las listas de juegos conocidos de
libretro-database (https://github.com/libretro/libretro-database), que recogen No-Intro y otros archivos de
preservación. De cada juego se guarda: nombre, año, compañía y género. La carátula no se guarda: RetroMood la pide a
libretro-thumbnails con el nombre exacto del juego.

Uso: python herramientas/retro-ids.py
"""
import json, os, re, sys, urllib.parse, urllib.request

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALIDA = os.path.join(RAIZ, 'datos', 'retro-ids')
BASE = 'https://raw.githubusercontent.com/libretro/libretro-database/master/metadat/{}/{}.dat'
SISTEMAS = {
    'gb': 'Nintendo - Game Boy', 'gbc': 'Nintendo - Game Boy Color', 'gba': 'Nintendo - Game Boy Advance',
    'nes': 'Nintendo - Nintendo Entertainment System', 'snes': 'Nintendo - Super Nintendo Entertainment System',
    'md': 'Sega - Mega Drive - Genesis', 'sms': 'Sega - Master System - Mark III', 'gg': 'Sega - Game Gear',
}
# Los géneros de libretro, en español (los que no están aquí no se muestran)
GENEROS = {'action': 'Acción', 'adventure': 'Aventura', 'platform': 'Plataformas', 'puzzle': 'Puzles', 'role-playing (rpg)': 'Rol', 'rpg': 'Rol',
           'shooter': 'Disparos', "shoot'em up": 'Disparos', 'racing': 'Carreras', 'driving': 'Carreras', 'sports': 'Deportes', 'fighting': 'Lucha',
           'strategy': 'Estrategia', 'simulation': 'Simulación', 'beat\'em up': 'Beat\'em up', 'music': 'Música', 'pinball': 'Pinball',
           'board game': 'Juego de mesa', 'card game': 'Cartas', 'quiz': 'Preguntas', 'educational': 'Educativo', 'compilation': 'Recopilatorio'}


def bajar(tipo, sistema):
    u = BASE.format(tipo, urllib.parse.quote(sistema))
    try:
        return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'CineMood-RetroMood/1.0'}), timeout=60).read().decode('utf-8', 'replace')
    except Exception as e:
        print('  sin', tipo, '·', e)
        return ''


def bloques(txt):
    """Cada «game ( … )» con su texto y los crc de sus rom."""
    for m in re.finditer(r'\ngame \((.*?)\n\)', txt, re.S):
        b = m.group(1)
        yield b, [c.upper() for c in re.findall(r'crc ([0-9A-Fa-f]{8})', b)]


def campo(b, k):
    m = re.search(r'\n\s*' + k + r' "((?:[^"\\]|\\.)*)"', b)
    return m.group(1).replace('\\"', '"') if m else ''


def main():
    os.makedirs(SALIDA, exist_ok=True)
    for c, sistema in SISTEMAS.items():
        print(sistema)
        J = {}
        for b, crcs in bloques(bajar('no-intro', sistema)):
            n = campo(b, 'name') or campo(b, 'comment')
            for k in crcs: J[k] = [n, 0, '', '']
        for tipo, i, f in (('releaseyear', 1, lambda v: int(v) if v.isdigit() else 0), ('developer', 2, str), ('genre', 3, lambda v: GENEROS.get(v.lower(), ''))):
            for b, crcs in bloques(bajar(tipo, sistema)):
                v = campo(b, tipo)
                for k in crcs:
                    if k in J and v: J[k][i] = f(v)
        # sin los campos vacíos del final
        J = {k: [x for x in v] for k, v in J.items()}
        for v in J.values():
            while len(v) > 1 and not v[-1]: v.pop()
        p = os.path.join(SALIDA, c + '.json')
        json.dump({'sistema': sistema, 'j': J}, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        print('  ', len(J), 'juegos ·', os.path.getsize(p) // 1024, 'KB')


if __name__ == '__main__':
    main()
