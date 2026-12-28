// Comprueba la limpieza de la auditoría de diciembre de 2026: que no vuelve el Mundial (se quitó a propósito),
// que no quedan imágenes con la dirección vacía (dan un aviso de error en cada carga), que las emisoras caídas
// no vuelven a la lista y que las huellas (?v=) de los archivos tocados coinciden.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const raiz = path.join(__dirname, '..');
const leer = f => fs.readFileSync(path.join(raiz, f));
const texto = f => leer(f).toString();
const html = texto('index.html');

test('El Mundial no vuelve: ni pantalla, ni código, ni estilos', () => {
  assert.ok(!html.includes('id="p-mundial"'), 'sigue la pantalla p-mundial');
  assert.ok(!html.includes('mun-cont'), 'sigue la caja del Mundial');
  for (const f of fs.readdirSync(path.join(raiz, 'js')).filter(f => f.endsWith('.js'))) {
    const s = texto('js/' + f);
    assert.ok(!/abrirMundial|empezarMundial|_munPintar|btn-mundial|'p-mundial'/.test(s), `queda código del Mundial en js/${f}`);
  }
  for (const f of ['css/app.css', 'css/noir.css']) assert.ok(!/\.mun-/.test(texto(f)), `quedan estilos del Mundial en ${f}`);
});

test('Sin imágenes con la dirección vacía en index.html ni en las listas de los especiales', () => {
  assert.ok(!/<img[^>]*\ssrc=""/.test(html), 'hay un <img src=""> en index.html');
  assert.ok(!/esp-poster-\$\{i\}" src=""/.test(texto('js/colecciones.js')), 'los pósters de los especiales vuelven a nacer con src=""');
  assert.ok(!/getElementById\('d-logo'\)\.src\s*=\s*''/.test(texto('js/ficha.js')), 'el logo de la ficha se vacía con src=""');
  // Reparto de la ficha: una persona sin foto en TMDB lleva silueta, no un <img> vacío (se veía el icono de imagen rota)
  const sim = texto('js/similares.js');
  assert.ok(!/class="(actor-foto|persona-avatar)" src="\$\{[a-z]\.profile_path\?/.test(sim), 'el reparto vuelve a pintar <img src=""> si falta la foto');
  assert.strictEqual((sim.match(/foto-vacia/g) || []).length, 2, 'falta la silueta de persona sin foto en el reparto');
});

test('Las emisoras caídas no vuelven a RadioMood', () => {
  const caidas = ['esRadio Granada', 'esRadio Málaga', 'esRadio Tudela', 'Nostalgia FM', 'Elixir FM', 'Gozadera FM',
    'Radio Guiniguada', 'Radio Carnaval Tenerife', 'RTVCE', 'Sol Radio', 'Radio 90FM'];
  const nombres = new Set(JSON.parse(texto('datos/radios-es.json')).emisoras.map(e => e.n));
  for (const n of caidas) assert.ok(!nombres.has(n), `vuelve ${n}`);
});

test('Huellas (?v=) al día en los archivos de la limpieza', () => {
  const huella = f => crypto.createHash('sha1').update(leer(f).toString('latin1').replace(/\r\n/g, '\n'), 'latin1').digest('hex').slice(0, 8);
  for (const f of ['css/app.css', 'css/noir.css', 'js/animo.js', 'js/herramientas.js', 'js/mi-lista.js', 'js/navegacion.js',
    'js/colecciones.js', 'js/ficha.js', 'js/prediccion.js', 'js/similares.js']) {
    const m = html.match(new RegExp(f.replace(/[.]/g, '\\.') + '\\?v=([0-9a-f]+)'));
    assert.ok(m, `${f} no está en index.html`);
    assert.strictEqual(m[1], huella(f), `huella vieja en ${f}`);
  }
});
