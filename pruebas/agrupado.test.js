// Comprueba la reorganización de Inicio, Descubre y Tú (css/agrupado.css, js/agrupado.js): que cada bloque está en su sitio,
// que no queda ninguna caja antigua, que cada función sigue teniendo su botón y que las huellas (?v=) coinciden
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const raiz = path.join(__dirname, '..');
const leer = f => fs.readFileSync(path.join(raiz, f));
const huella = f => crypto.createHash('sha1').update(leer(f).toString('latin1').replace(/\r\n/g, '\n'), 'latin1').digest('hex').slice(0, 8);
const html = leer('index.html').toString();
const trozo = (desde, hasta) => { const i = html.indexOf(desde); assert.ok(i >= 0, `no está ${desde}`); const j = html.indexOf(hasta, i); assert.ok(j > i, `no está ${hasta}`); return html.slice(i, j); };
const pos = s => { const i = html.indexOf(s); assert.ok(i >= 0, `no está ${s}`); return i; };

test('Inicio: el orden nuevo (portada, sensaciones, Seguir viendo, Hoy en CineMood, Tu semana, Para ti)', () => {
  const orden = ['id="inicio-noche"', 'id="inicio-animo-fila"', 'id="seguir-viendo-wrap"', 'id="hoy-cm"', 'id="tu-semana"', 'id="para-ti-wrap"', 'id="inicio-animo"', 'id="inicio-ci-abajo"'];
  orden.reduce((ant, s) => { const p = pos(s); assert.ok(p > ant, `${s} está fuera de orden`); return p; }, -1);
});

test('Inicio: las tarjetas del día van dentro del carrusel, y las cajas antiguas ya no existen', () => {
  const pista = trozo('id="hoy-cm-pista"', 'id="hoy-cm-puntos"');
  for(const id of ['inicio-ficcion', 'inicio-homenaje', 'inicio-viaje', 'hoy-cine', 'inicio-temporada', 'inicio-oscar', 'logro-destacado'])
    assert.ok(pista.includes(`id="${id}"`), `${id} no está en el carrusel`);
  for(const id of ['continuar-viendo-wrap', 'continuar-viendo-scroll', 'inicio-maraton'])
    assert.ok(!html.includes(`id="${id}"`), `queda la caja antigua ${id}`);
  // los ids de la reorganización no se repiten
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  for(const id of ['seguir-viendo-wrap', 'seguir-viendo-scroll', 'hoy-cm', 'hoy-cm-pista', 'hoy-cm-puntos', 'desc-tools-cab', 'desc-especiales-cab', 'desc-especiales-fila',
    'desc-especiales-chips', 'tu-mejorar', 'tu-tele', 'tu-videos', 'tu-ajustes', 'tu-perfiles', 'tu-colecciones', 'avisos-caja', 'ap-colores'])
    assert.strictEqual(ids.filter(x => x === id).length, 1, `id ${id} repetido o ausente`);
});

test('Inicio: nadie pinta ya en las cajas antiguas', () => {
  for(const f of fs.readdirSync(path.join(raiz, 'js')).filter(f => f.endsWith('.js'))){
    const t = leer('js/' + f).toString();
    for(const id of ['continuar-viendo-wrap', 'continuar-viendo-scroll', "'inicio-maraton'"])
      assert.ok(!t.includes(id), `js/${f} todavía usa ${id}`);
  }
});

test('Descubre: tres grupos y cada herramienta con su botón', () => {
  const orden = ['id="desc-tools-cab"', 'id="desc-tools"', 'id="desc-xp"', 'id="desc-especiales-cab"', 'id="desc-especiales-fila"', 'id="desc-especiales-chips"', 'id="desc-dir"'];
  orden.reduce((ant, s) => { const p = pos(s); assert.ok(p > ant, `${s} está fuera de orden`); return p; }, -1);
  const herr = trozo('id="desc-tools"', 'id="desc-xp"');
  for(const fn of ['abrirExplorador(true)', 'descSorprendeme()', 'abrirQueVemos()', 'abrirSeisGrados()', "irA('p-comparador')", 'abrirFeedTrailers()']) assert.ok(herr.includes(fn), `falta ${fn}`);
  const xp = trozo('id="desc-xp"', 'id="desc-especiales-cab"');
  for(const fn of ['abrirViaje()', 'abrirSensaciones()', 'abrirFiccion(', 'abrirCielo()', 'abrirRodajes()', 'abrirCartelera()']) assert.ok(xp.includes(fn), `falta ${fn}`);
  const esp = trozo('id="desc-especiales-chips"', 'id="desc-dir"');
  for(const fn of ['abrirImprescindibles()', "abrirPremios('oscar')", 'abrirCalendario()', 'abrirMisColecciones()']) assert.ok(esp.includes(fn), `falta ${fn}`);
});

test('Tú: todas las funciones siguen teniendo su botón, en su grupo', () => {
  const tu = trozo('id="cuenta-logged-in"', 'class="tu-pie"');
  const grupos = {
    'tu-mejorar': ['abrirPuntuar()', 'abrirLaHasVisto()', 'abrirImportar()', 'abrirPrimerosPasos()'],
    'tu-tele': ['abrirAddons()', 'abrirDirecto()', 'mtActivar(true)', 'abrirListasTv()', 'abrirVincularTv()', "irA('p-guia-tv')"],
    'tu-videos': ['abrirVideos()', 'abrirMisDescargas()', 'instalarApp()'],
    'tu-ajustes': ['abrirPerfiles()', 'id="avisos-caja"', 'id="ml-gusto"', 'id="ap-colores"', 'id="ap-oled"', 'abrirOcultas()', 'id="cuenta-email"', 'id="admin-caja"', 'descargarCopiaMiLista(this)', 'logout()'],
  };
  for(const [id, fns] of Object.entries(grupos)){
    const i = tu.indexOf(`id="${id}"`); assert.ok(i >= 0, `falta el desplegable ${id}`);
    const bloque = tu.slice(i, tu.indexOf('</details>', i));
    for(const fn of fns) assert.ok(bloque.includes(fn), `${fn} no está en ${id}`);
  }
  for(const fn of ['abrirMisSeries()', "abrirCalendario('mis')", 'abrirMisColecciones()', 'abrirADN()', 'abrirEstadisticas()', 'abrirWrapped()', 'abrirActividad()', 'abrirMapaCine()', 'abrirCielo()', 'abrirLogros()'])
    assert.ok(tu.includes(fn), `falta ${fn} en Tú`);
});

test('Tú: RadioMood, PodcastMood, LibroMood y TVMood, con su encabezado', () => {
  const audio = trozo('<div class="tu-sec">Para escuchar, leer y ver</div>', '<div class="tu-sec">Tu cine en datos</div>');
  for(const fn of ['abrirRadioMood()', 'abrirPodcastMood()', 'abrirLibroMood()', 'abrirTVMood()']) assert.ok(audio.includes(fn), `falta ${fn}`);
  assert.ok(audio.includes('<div class="tu-audio">'));
});

test('agrupado: las huellas (?v=) de los archivos que cambian coinciden', () => {
  for(const f of ['css/agrupado.css', 'js/agrupado.js', 'css/app.css', 'js/app.js', 'js/progreso.js', 'js/juegos.js', 'js/extras-ficha.js', 'js/mi-actividad.js', 'js/descubre.js', 'js/modo-tv.js']){
    const m = html.match(new RegExp(f.replace(/[.\/]/g, '\\$&') + '\\?v=([0-9a-f]+)'));
    assert.ok(m, `${f} no está en index.html`);
    assert.strictEqual(m[1], huella(f), `huella vieja en ${f}`);
  }
  // css/agrupado.css va el último, para mandar sobre los demás estilos
  const css = [...html.matchAll(/<link rel="stylesheet" href="(css\/[^"?]+)/g)].map(m => m[1]);
  assert.strictEqual(css[css.length - 1], 'css/agrupado.css');
});
