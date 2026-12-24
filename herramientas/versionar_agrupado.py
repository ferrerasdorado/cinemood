# Pone la huella (?v=) a los archivos que toca la reorganización de Inicio, Descubre y Tú (css/agrupado.css, js/agrupado.js
# y los archivos de la app que cambian con ella), y solo a ellos: no usar versionar.py, que sube también radio, podcast y libros.
# Uso, desde la raíz: python herramientas/versionar_agrupado.py
import hashlib, re
def huella(f): return hashlib.sha1(open(f, 'rb').read()).hexdigest()[:8]
ARCHIVOS = ['css/agrupado.css', 'js/agrupado.js', 'css/app.css', 'js/app.js', 'js/progreso.js', 'js/juegos.js', 'js/extras-ficha.js',
            'js/mi-actividad.js', 'js/descubre.js', 'js/modo-tv.js']
html = open('index.html', encoding='utf-8', newline='').read()
for f in ARCHIVOS:
    nuevo = f + '?v=' + huella(f)
    html, n = re.subn(re.escape(f) + r'\?v=[0-9a-f]+', nuevo, html)
    print(f, huella(f), '' if n else '¡no está en index.html!')
open('index.html', 'w', encoding='utf-8', newline='').write(html)
