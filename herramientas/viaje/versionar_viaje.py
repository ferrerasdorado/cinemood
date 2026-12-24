# Pone la huella (?v=) a los archivos de la Máquina del tiempo, y solo a ellos:
# datos/viaje.json dentro de js/viaje.js, y js/viaje.js y css/viaje.css dentro de index.html.
# Uso, desde la raíz del repositorio: python herramientas/viaje/versionar_viaje.py
import hashlib, re
def huella(f): return hashlib.sha1(open(f, 'rb').read()).hexdigest()[:8]
js = open('js/viaje.js', encoding='utf-8').read()
js = re.sub(r"datos/viaje\.json\?v=[0-9a-f]+", 'datos/viaje.json?v=' + huella('datos/viaje.json'), js)
open('js/viaje.js', 'w', encoding='utf-8').write(js)
html = open('index.html', encoding='utf-8', newline='').read()
for f in ['js/viaje.js', 'css/viaje.css']:
    html = re.sub(re.escape(f) + r'\?v=[0-9a-f]+', f + '?v=' + huella(f), html)
    print(f, huella(f))
open('index.html', 'w', encoding='utf-8', newline='').write(html)
print('datos/viaje.json', huella('datos/viaje.json'))
