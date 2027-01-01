#!/usr/bin/env python3
"""Pone la huella (?v=) a todo lo que la necesita. Es el único script de versionar.

Ejecútalo después de cambiar cualquier archivo de css/, js/, datos/, bingo/ o fiesta/ y antes de subirlo:

    python herramientas/versionar.py

Qué hace, en este orden:
  1. Los datos que piden los scripts con huella fija (por ejemplo 'datos/viaje.json?v=…' dentro de js/viaje.js).
  2. data-v de bingo.html y fiesta.html: una huella de todos sus .json (bingo/ y fiesta/), que los scripts añaden al pedirlos.
  3. Los js/ y css/ que cargan index.html, bingo.html y fiesta.html.

La huella se calcula con los saltos de línea normalizados (LF): así sale igual en Windows y en Linux, y solo cambia
cuando cambia el contenido. Si un archivo no ha cambiado, su huella tampoco, y los móviles no lo vuelven a descargar.
"""
import hashlib, pathlib, re, sys

raiz = pathlib.Path(__file__).resolve().parent.parent


def contenido(archivo):
    return archivo.read_bytes().replace(b'\r\n', b'\n')


def huella(archivo):
    return hashlib.sha1(contenido(archivo)).hexdigest()[:8]


def huella_carpeta(carpeta):
    h = hashlib.sha1()
    for f in sorted(carpeta.rglob('*.json')):
        h.update(f.relative_to(raiz).as_posix().encode())
        h.update(contenido(f))
    return h.hexdigest()[:8]


def leer(p):
    with open(p, encoding='utf-8', newline='') as f:
        return f.read()


def escribir(p, texto):
    with open(p, 'w', encoding='utf-8', newline='') as f:
        f.write(texto)


cambios = []

# 1. Datos con huella fija dentro de los scripts
DATO = re.compile(r"((?:datos|bingo|fiesta)/[\w./-]+\.json)\?v=([0-9a-f]+)")
for js in sorted((raiz / 'js').glob('*.js')):
    texto = leer(js)

    def poner(m):
        archivo = raiz / m.group(1)
        if not archivo.is_file():
            sys.exit(f'No existe {m.group(1)}, que pide {js.relative_to(raiz).as_posix()}')
        return f'{m.group(1)}?v={huella(archivo)}'

    nuevo = DATO.sub(poner, texto)
    if nuevo != texto:
        escribir(js, nuevo)
        cambios.append(js.relative_to(raiz).as_posix())

# 2 y 3. Las páginas
CODIGO = re.compile(r'((?:src|href)=")((?:js|css)/[\w.-]+\.(?:js|css))(?:\?v=[0-9a-f]*)?(")')
PAGINAS = {'index.html': None, 'bingo.html': 'bingo', 'fiesta.html': 'fiesta', 'videofiesta.html': None}
for nombre, datos in PAGINAS.items():
    pagina = raiz / nombre
    texto = leer(pagina)

    def poner(m):
        archivo = raiz / m.group(2)
        if not archivo.is_file():
            sys.exit(f'No existe {m.group(2)}, que aparece en {nombre}')
        return f'{m.group(1)}{m.group(2)}?v={huella(archivo)}{m.group(3)}'

    nuevo = CODIGO.sub(poner, texto)
    if datos:
        v = huella_carpeta(raiz / datos)
        if re.search(r'<html[^>]*\sdata-v="[0-9a-f]*"', nuevo):
            nuevo = re.sub(r'(<html[^>]*\sdata-v=")[0-9a-f]*(")', rf'\g<1>{v}\2', nuevo, count=1)
        else:
            nuevo = re.sub(r'<html([^>]*)>', rf'<html\1 data-v="{v}">', nuevo, count=1)
    if nuevo != texto:
        escribir(pagina, nuevo)
        cambios.append(nombre)

print('Actualizado: ' + ', '.join(cambios) if cambios else 'Todo al día.')
