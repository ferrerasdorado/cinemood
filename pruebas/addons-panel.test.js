// Fase 4: aportación por búsqueda, solapamiento, categorías, informe anonimizado y que reabrir no duplique
const test = require('node:test'), assert = require('node:assert/strict');
const N = require('../js/addons-nucleo.js');
const {fila, entorno, ok, addon, CTX, esperar} = require('./arnes-fuentes.js');
const J = x => JSON.parse(JSON.stringify(x));
const DIA = 864e5, AHORA = Date.UTC(2027, 0, 2, 12);

// A da X, X, Y · B da Y, Z (el caso del encargo)
const ag = N.agrupar([[{clave:'h:x'},{clave:'h:x'},{clave:'h:y'}], [{clave:'h:y'},{clave:'h:z'}]], ['ok','ok']);
const e1 = N.entradaBusqueda(['A','B'], ['ok','ok'], ag, 'movie', AHORA);

test('entrada de búsqueda: grupos, exclusivos y comunes por pareja, sin claves de descarga', () => {
  assert.deepEqual(J(e1.g), [2, 2]); assert.deepEqual(J(e1.ex), [1, 1]); assert.deepEqual(J(e1.pares), {'0|1': 1});
  assert.deepEqual(J(e1.resp), [0, 1]); assert.equal(e1.parcial, false);
  assert.ok(!JSON.stringify(e1).includes('h:'), 'no guarda claves de grupo ni hashes');
});

test('aportación: completas y parciales por separado; con un solo addon no cuenta', () => {
  const agP = N.agrupar([[{clave:'h:x'}], [{clave:'h:y'}], []], ['ok','ok','fallo']);
  const eP = N.entradaBusqueda(['A','B','C'], ['ok','ok','fallo'], agP, 'movie', AHORA);
  const agU = N.agrupar([[{clave:'h:x'}]], ['ok']);
  const eU = N.entradaBusqueda(['A'], ['ok'], agU, 'movie', AHORA);
  const r = N.aportacion([e1, eP, eU], 'A', {dias:30, ahora:AHORA});
  assert.deepEqual(J(r), {busquedas:3, grupos:4, completas:{busquedas:1, exclusivos:1}, parciales:{busquedas:1, exclusivos:1}});
  assert.equal(N.aportacion([eP], 'C', {ahora:AHORA}).busquedas, 0, 'el que falló no aporta');
});

test('solapamiento A/B: comunes / unión solo en búsquedas completas; sin unión, Sin datos', () => {
  assert.deepEqual(J(N.solapamientoHist([e1], 'A', 'B', {ahora:AHORA})), {valor:1/3, busquedas:1});
  assert.deepEqual(J(N.solapamientoHist([e1], 'B', 'A', {ahora:AHORA})), {valor:1/3, busquedas:1});
  const agP = N.agrupar([[{clave:'h:x'}], [{clave:'h:x'}]], ['ok','truncado']);
  assert.equal(N.solapamientoHist([N.entradaBusqueda(['A','B'], ['ok','truncado'], agP, 'movie', AHORA)], 'A', 'B', {ahora:AHORA}), null);
  assert.equal(N.solapamientoHist([], 'A', 'B'), null);
});

test('ventana de 30 días y tope de búsquedas', () => {
  let a = {v:1, porId:{}, cache:{}};
  a = N.diagBusqueda(a, 'k-vieja', {...e1, t: AHORA - 31*DIA}, AHORA);
  a = N.diagBusqueda(a, 'k-nueva', e1, AHORA);
  assert.equal(a.busquedas.length, 1);
  for(let i = 0; i < N.BUSQ_MAX + 20; i++) a = N.diagBusqueda(a, 'k'+i, e1, AHORA);
  assert.equal(a.busquedas.length, N.BUSQ_MAX);
});

test('la misma búsqueda (reintento, +500, reabrir) sustituye su entrada', () => {
  let a = {v:1, porId:{}, cache:{}};
  a = N.diagBusqueda(a, 'k1', e1, AHORA);
  a = N.diagBusqueda(a, 'k1', {...e1, ex:[0, 1]}, AHORA);
  assert.equal(a.busquedas.length, 1); assert.deepEqual(J(a.busquedas[0].ex), [0, 1]);
});

test('categorías: integrados, vídeo, subtítulos, catálogo, directo', () => {
  assert.equal(N.categoria({id:'int:knaben'}), 'integrados');
  assert.equal(N.categoria({id:'u', resources:[{name:'stream', types:['movie','series']}]}), 'video');
  assert.equal(N.categoria({id:'u', resources:['stream'], types:['tv']}), 'directo');
  assert.equal(N.categoria({id:'u', resources:[{name:'subtitles'}]}), 'subtitulos');
  assert.equal(N.categoria({id:'u', resources:['catalog','meta']}), 'catalogo');
});

test('orden: errores, rapidez y exclusivos; empate por etiqueta', () => {
  const f = [{etiqueta:'B', disponibilidad:1, racha:0, mediana:900, exclusivos:2},
             {etiqueta:'A', disponibilidad:0.5, racha:3, mediana:300, exclusivos:0},
             {etiqueta:'C', disponibilidad:null, racha:0, mediana:null, exclusivos:9}];
  assert.deepEqual(N.ordenarPanel(f, 'errores').map(x=>x.etiqueta), ['A','B','C']);
  assert.deepEqual(N.ordenarPanel(f, 'rapidez').map(x=>x.etiqueta), ['A','B','C']);
  assert.deepEqual(N.ordenarPanel(f, 'exclusivos').map(x=>x.etiqueta), ['C','B','A']);
});

test('informe: ids de informe, sin alias, URL, nombres ni claves', () => {
  let d = {v:1, porId:{}, cache:{}};
  const ids = ['11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222'];
  d = N.diagRegistrar(d, ids[0], {r:'datos', ms:400, n:3}, AHORA);
  d = N.diagRegistrar(d, ids[1], {r:'http', http:503, ms:100}, AHORA);
  d = N.diagBusqueda(d, 'k', N.entradaBusqueda(ids, ['ok','ok'], ag, 'movie', AHORA), AHORA);
  const inst = [{id:ids[0], nombre:'PeLis', alias:'Mi privado', url:'https://x.example/CLAVE123/manifest.json', resources:['stream'], types:['movie']},
                {id:ids[1], nombre:'Otro', url:'https://y.example/tok/manifest.json', resources:['stream'], types:['movie']}];
  const inf = N.informe(d, inst, AHORA), txt = JSON.stringify(inf);
  for(const secreto of ['Mi privado','PeLis','Otro','CLAVE123','example','tok/', ids[0], ids[1]]) assert.ok(!txt.includes(secreto), 'filtra '+secreto);
  assert.deepEqual(inf.addons.map(x=>x.id), ['A1','A2']);
  assert.equal(inf.addons[0].d30.muestras, 1); assert.equal(inf.addons[1].d30.ultimoError, 'http');
  assert.deepEqual(J(inf.addons[0].solapamiento30), [{con:'A2', valor:0.333, busquedas:1}]);
});

test('de punta a punta: cerrar la ficha y volver no duplica; borrar estadísticas no toca los addons', async () => {
  const A_ID = '11111111-1111-4111-8111-111111111111', B_ID = '22222222-2222-4222-8222-222222222222';
  const {api, ls} = entorno({'a.test': () => ok([fila(1), fila(1), fila(2)]), 'b.test': () => ok([fila(2), fila(3)])});
  ls.setItem('cm:addons', '[]');
  const cands = [addon(A_ID, 'a.test'), addon(B_ID, 'b.test')];
  const b1 = api._fteBuscarEn(CTX, 'tt0013442', cands, 'movie', null, null); await esperar(b1);
  const antes = api.addonsDiagLeer();
  assert.equal(antes.busquedas.length, 1);
  assert.deepEqual(J(antes.busquedas[0].ex), [1, 1]);
  const b2 = api._fteBuscarEn(CTX, 'tt0013442', cands, 'movie', null, null); await esperar(b2);
  assert.equal(b1, b2, 'reabrir reutiliza la búsqueda');
  const despues = api.addonsDiagLeer();
  assert.equal(despues.busquedas.length, 1, 'reabrir no suma otra búsqueda');
  assert.equal(despues.cache[A_ID], 1, 'cuenta como lectura de caché');
  assert.ok(!JSON.stringify(despues).match(/\.test|tt0013442|Prueba|[0-9a-f]{40}/), 'sin títulos, URL ni hashes');
  api.addonsDiagBorrar();
  assert.equal(ls.getItem('cm:addons-diag'), null);
  assert.equal(ls.getItem('cm:addons'), '[]', 'los addons no se tocan');
});
