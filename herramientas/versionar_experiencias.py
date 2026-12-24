# Pone la huella (?v=) a los archivos de las experiencias (Mapa de sensaciones, Calendario de la ficción, El cielo de tu cine,
# Cine a tu alrededor y La cartelera del día que naciste)
# y a los pocos archivos de la app que tocan, y solo a ellos. Uso, desde la raíz: python herramientas/versionar_experiencias.py
import hashlib, re
def huella(f): return hashlib.sha1(open(f, 'rb').read()).hexdigest()[:8]
for js, dato in [('js/ficcion.js', 'datos/ficcion.json'), ('js/cielo.js', 'datos/cielo.json'), ('js/rodajes.js', 'datos/rodajes.json'), ('js/cartelera.js', 'datos/cartelera.json')]:
    t = open(js, encoding='utf-8', newline='').read()
    t = re.sub(re.escape(dato) + r'\?v=[0-9a-f]+', dato + '?v=' + huella(dato), t)
    open(js, 'w', encoding='utf-8', newline='').write(t)
    print(dato, huella(dato))
ARCHIVOS = ['css/experiencias.css', 'js/experiencias.js', 'js/ficcion.js', 'js/sensaciones.js', 'js/cielo.js', 'js/rodajes.js', 'js/cartelera.js', 'js/viaje.js', 'js/ficha.js', 'js/animo.js']
html = open('index.html', encoding='utf-8', newline='').read()
for f in ARCHIVOS:
    antes = html
    html = re.sub(re.escape(f) + r'\?v=[0-9a-f]+', f + '?v=' + huella(f), html)
    print(f, huella(f), '' if html != antes or (f + '?v=' + huella(f)) in html else '¡no está en index.html!')
open('index.html', 'w', encoding='utf-8', newline='').write(html)
