# Pone la huella (?v=) a los archivos que toca la limpieza de la auditoría, y solo a ellos:
# no usar versionar.py, que sube también radio, podcast y libros.
# Uso, desde la raíz: python herramientas/versionar_limpieza.py
import hashlib, re
def huella(f): return hashlib.sha1(open(f, 'rb').read()).hexdigest()[:8]
ARCHIVOS = ['css/app.css', 'css/noir.css', 'js/animo.js', 'js/herramientas.js', 'js/mi-lista.js', 'js/navegacion.js',
            'js/colecciones.js', 'js/ficha.js', 'js/prediccion.js', 'js/similares.js']
html = open('index.html', encoding='utf-8', newline='').read()
for f in ARCHIVOS:
    html, n = re.subn(re.escape(f) + r'\?v=[0-9a-f]+', f + '?v=' + huella(f), html)
    print(f, huella(f), '' if n else '¡no está en index.html!')
open('index.html', 'w', encoding='utf-8', newline='').write(html)
