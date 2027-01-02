// Fase 3 del encargo de addons: duplicados y aportación real. Respuestas sintéticas, sin red real.
//   node --test pruebas/addons-agrupar.test.js
// La batería de pruebas/casos/agrupar.json es la misma que pasa la app de la TV.
const test = require('node:test');
const assert = require('node:assert');
const AN = require('../js/addons-nucleo.js');
const {H, fila, entorno, ok, colgado, addon, CTX, esperar} = require('./arnes-fuentes.js');
const CASOS = require('./casos/agrupar.json').casos;

const filas = proveedores => proveedores.map(l => l.map(f => ({clave:AN.claveGrupo(f.s), parecida:AN.claveParecida(f.nombre, f.tamano), puntos:1})));

for(const c of CASOS) test('batería compartida · '+c.nombre, () => {
  const {stats} = AN.agrupar(filas(c.proveedores), c.estados);
  for(const [k, v] of Object.entries(c.espera)){
    if(k === 'exclusivosPor') assert.deepStrictEqual(stats.porProveedor.map(p => p.exclusivos), v, k);
    else assert.strictEqual(stats[k], v, k);
  }
});

test('claves: nada de firmas ni hashes de más; el orden de los parámetros no importa', () => {
  assert.strictEqual(AN.claveUrl('https://A.test/x.mkv?b=2&token=1&a=1'), 'a.test/x.mkv?a=1&b=2');
  assert.strictEqual(AN.claveUrl('magnet:?xt=1'), null);
  assert.strictEqual(AN.claveGrupo({name:'x'}), '');
  assert.strictEqual(AN.hashNorm('no'), null);
  assert.strictEqual(AN.claveGrupo({infoHash:H(1).toUpperCase(), fileIdx:2}), 'h:'+H(1)+':i:2');
});

test('el representante es el más jugable y, si cambia, conserva todos los orígenes', () => {
  const {grupos} = AN.agrupar([[{clave:'X', puntos:1}], [{clave:'X', puntos:3}], [{clave:'X', puntos:3}]], ['ok','ok','ok']);
  assert.strictEqual(grupos.length, 1);
  assert.deepStrictEqual({p:grupos[0].rep.p}, {p:1}, 'empate: el primero en el orden de proveedores');
  assert.deepStrictEqual([...grupos[0].ids], [0, 1, 2]);
  assert.strictEqual(AN.solapamiento(grupos, 0, 1), 1);
  assert.strictEqual(AN.solapamiento([], 0, 1), null, 'sin datos');
});

// De punta a punta con fuentes.js: el orden de llegada no cambia nada, el filtro por addon encuentra grupos que no representa
const A_ID = '11111111-1111-4111-8111-111111111111', B_ID = '22222222-2222-4222-8222-222222222222', C_ID = '33333333-3333-4333-8333-333333333333';
const X = fila(1, {title:'Pelicula.X.1922.1080p\n👤 10 💾 1.2 GB'}), Y = fila(2, {title:'Pelicula.Y.1922.720p\n👤 5 💾 900 MB'}), Z = fila(3, {title:'Pelicula.Z.1922.2160p\n👤 1 💾 8 GB'});
const tarde = (ms, r) => () => new Promise(ok => setTimeout(() => ok(r), ms));
async function buscar(respuestas){
  const {api} = entorno(respuestas);
  const cands = [addon(A_ID, 'a.test'), addon(B_ID, 'b.test'), addon(C_ID, 'c.test')];
  const b = api._fteBuscarEn(CTX, 'tt0013442', cands, 'movie', null, null);
  await esperar(b);
  return {b, api};
}
const foto = b => JSON.parse(JSON.stringify({claves:b.resultados.map(r => r.clave), provs:b.resultados.map(r => r.provs), stats:b.stats}));

test('de punta a punta: mismo resultado llegue antes A o B; C caído deja la comparación parcial', async () => {
  const uno = await buscar({'a.test': tarde(5, ok([X, X, Y])), 'b.test': tarde(40, ok([Y, Z])), 'c.test': () => Promise.reject(new TypeError('Failed to fetch'))});
  const dos = await buscar({'a.test': tarde(40, ok([X, X, Y])), 'b.test': tarde(5, ok([Y, Z])), 'c.test': () => Promise.reject(new TypeError('Failed to fetch'))});
  assert.deepStrictEqual(foto(uno.b), foto(dos.b));
  const st = uno.b.stats;
  assert.strictEqual(st.brutos, 5); assert.strictEqual(st.repInternos, 1); assert.strictEqual(st.grupos, 3);
  assert.strictEqual(st.compartidos, 1); assert.strictEqual(st.exclusivos, 2); assert.strictEqual(st.parcial, true);
  assert.match(uno.api._fteRecuento(st), /5 recibidas · 5 válidas · 1 repetida en su addon · 3 grupos · 1 en varios addons · 2 exclusivos · parcial/);
  const yy = uno.b.resultados.find(r => r.provs.length === 2);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(yy.otros)), ['b.test'], '«También disponible en…» con el nombre del otro addon');
});

test('de punta a punta: al reintentar C y devolver X, A se queda sin exclusivos y X pasa a dos orígenes', async () => {
  let cVez = 0;
  const {b} = await buscar({'a.test': ok([X, X, Y]), 'b.test': ok([Y, Z]),
    'c.test': () => ++cVez === 1 ? Promise.reject(new TypeError('Failed to fetch')) : Promise.resolve(ok([X]))});
  assert.strictEqual(b.stats.porProveedor[0].exclusivos, 1);
  assert.ok(b.reintentar(2)); await esperar(b);
  assert.strictEqual(b.stats.parcial, false);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(b.stats.porProveedor.map(p => p.exclusivos))), [0, 1, 0]);
  const x = b.resultados.find(r => r.clave === AN.claveGrupo(X));
  assert.deepStrictEqual(JSON.parse(JSON.stringify(x.provs)), [0, 2]);
  assert.strictEqual(b.resultados.length, 3, 'reagrupar no duplica');
});

test('de punta a punta: filas que no valen cuentan como descartadas, no como grupos', async () => {
  const {b} = await buscar({'a.test': ok([X, {name:'sin nada'}, null]), 'b.test': ok([X]), 'c.test': ok([])});
  assert.strictEqual(b.stats.descartados, 2); assert.strictEqual(b.stats.validos, 2); assert.strictEqual(b.stats.grupos, 1);
  assert.strictEqual(b.stats.exclusivos, 0, 'C respondió vacío: cuenta para comparar');
});

test('index.html carga el núcleo antes que addons.js y fuentes.js', () => {
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '../index.html'), 'utf8');
  const i = s => html.indexOf('src="js/' + s);
  assert.ok(i('addons-nucleo.js') > 0, 'falta addons-nucleo.js');
  assert.ok(i('addons-nucleo.js') < i('addons.js') && i('addons.js') < i('fuentes.js'));
});
