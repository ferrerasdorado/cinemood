#!/usr/bin/env python3
"""Genera datos/radios-es.json con las emisoras españolas de TDTChannels que responden.

    python3 herramientas/radios-es.py

Fuente: https://github.com/LaQuay/TDTChannels (Apache-2.0). Solo se guardan nombre, logo, web y dirección
del audio (siempre https). Se prueba cada dirección y se descartan las que no contestan.
Conviene ejecutarlo desde España: algunas emisoras solo emiten aquí.
"""
import concurrent.futures as cf, datetime, json, pathlib, re, ssl, unicodedata, urllib.request

raiz = pathlib.Path(__file__).resolve().parent.parent
UA = {'User-Agent': 'Mozilla/5.0'}
# Algunas emisoras (COPE) usan cifrados que Python rechaza de serie y los navegadores aceptan
TLS = ssl.create_default_context(); TLS.set_ciphers('ALL:@SECLEVEL=1')

def pedir(url, segundos=12):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=segundos, context=TLS)

def clave(t):
    t = unicodedata.normalize('NFD', t).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')

def suena(url):
    try:
        with pedir(url, 9) as r:
            tipo = (r.headers.get('content-type') or '').lower()
            trozo = r.read(512)
            return bool(trozo) and 'text/html' not in tipo and r.url.startswith('https')
    except Exception:
        return False

def elegir(tarea):
    grupo, c = tarea
    # mp3 y aac suenan en todas partes; las listas m3u8 van después
    ops = sorted((o for o in c['options'] if o['url'].startswith('https')), key=lambda o: o['format'] == 'm3u8')
    for o in ops[:4]:
        if suena(o['url']):
            e = {'i': clave(c['name'] + ' ' + grupo), 'n': c['name'], 'g': grupo, 'u': o['url']}
            if o['format'] == 'm3u8': e['h'] = 1
            if c.get('logo', '').startswith('https'): e['l'] = c['logo']
            if c.get('web'): e['w'] = c['web']
            if c.get('epg_id'): e['p'] = c['epg_id']
            return e
    return None

def main():
    lista = json.load(pedir('https://www.tdtchannels.com/lists/radio.json', 30))
    tareas = [(m['name'], c) for p in lista['countries'] for m in p['ambits'] for c in m['channels']]
    with cf.ThreadPoolExecutor(60) as ex:
        buenas = [e for e in ex.map(elegir, tareas) if e]
    vistos, salida = set(), []
    for e in buenas:
        base, n = e['i'], 2
        while e['i'] in vistos: e['i'] = f'{base}-{n}'; n += 1
        vistos.add(e['i']); salida.append(e)
    destino = raiz / 'datos' / 'radios-es.json'
    destino.write_text(json.dumps({'fuente': 'https://github.com/LaQuay/TDTChannels', 'fecha': datetime.date.today().isoformat(), 'emisoras': salida}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8', newline='\n')
    print(f'{len(salida)} de {len(tareas)} emisoras responden · {destino.stat().st_size // 1024} KB')

if __name__ == '__main__': main()
