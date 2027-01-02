// Fase 2 del encargo de addons: diagnóstico fiable y reintentos. Respuestas sintéticas, sin red real.
//   node --test pruebas/addons-diagnostico.test.js
const test = require('node:test');
const assert = require('node:assert');
const vm = require('node:vm');
const AN = require('../js/addons-nucleo.js');

const {H, fila, entorno, ok, http, colgado, addon, CTX, esperar} = require('./arnes-fuentes.js');

test('_fetchAddon: cada fallo con su tipo (sin culpar a CORS) y el plazo se pasa al fetch real', async () => {
  const {api} = entorno({
    'lento.test': colgado, 'caido.test': http(503, {'Retry-After':'30'}), 'raro.test': {ok:true, status:200, headers:{get:() => null}, text:async () => '<html>'},
    'red.test': () => Promise.reject(new TypeError('Failed to fetch')), 'bien.test': ok([]),
  });
  const t0 = Date.now();
  await assert.rejects(api._fetchAddon('https://lento.test/x', {ms:1000}), e => e.tipo === 'timeout' && /1 s/.test(e.message));
  assert.ok(Date.now() - t0 >= 950 && Date.now() - t0 < 3000, 'vence en su plazo, no antes');
  await assert.rejects(api._fetchAddon('https://caido.test/x'), e => e.tipo === 'http' && e.status === 503 && e.espera === 30000);
  await assert.rejects(api._fetchAddon('https://raro.test/x'), e => e.tipo === 'formato');
  await assert.rejects(api._fetchAddon('https://red.test/x'), e => e.tipo === 'red' && !/cors/i.test(e.message));
  const c = new AbortController(); setTimeout(() => c.abort(), 20);
  await assert.rejects(api._fetchAddon('https://lento.test/x', {ms:8000, signal:c.signal}), e => e.tipo === 'cancelada');
  assert.strictEqual(api.ADDON_MS, 8000); assert.strictEqual(api.ADDON_MS_REINTENTO, 15000);
  // el reintento no pasa de 15 s
  await assert.rejects(api._fetchAddon('https://lento.test/x', {ms:1000, signal:AbortSignal.timeout(10)}), e => e.tipo === 'cancelada');
});

test('una consulta real se apunta una vez; reutilizarla (precarga + ficha, repintados) es caché', async () => {
  const {api, llamadas} = entorno({'a.test': ok([fila(1), fila(2)]), 'b.test': ok([])});
  const cands = [addon('11111111-1111-4111-8111-111111111111', 'a.test'), addon('22222222-2222-4222-8222-222222222222', 'b.test')];
  const b = api._fteBuscarEn(CTX, 'tt0013442', cands, 'movie', null, null);
  await esperar(b);
  api._fteBuscarEn(CTX, 'tt0013442', cands, 'movie', null, null);
  api._fteBuscarEn(CTX, 'tt0013442', cands, 'movie', null, null);
  assert.strictEqual(llamadas.length, 2);
  const d = api.addonsDiagLeer();
  assert.strictEqual(d.porId[cands[0].id].length, 1);
  assert.strictEqual(d.porId[cands[0].id][0].r, 'datos'); assert.strictEqual(d.porId[cands[0].id][0].n, 2);
  assert.strictEqual(d.porId[cands[1].id][0].r, 'vacio', 'respuesta válida vacía, aparte');
  assert.strictEqual(d.cache[cands[0].id], 1, 'la reutilización cuenta como lectura de caché');
  assert.ok(!b.puedeReintentar(1), 'una respuesta vacía válida no es un fallo');
  const txt = JSON.stringify(d);
  assert.ok(!/https?:|tt0013442|Pelicula|[0-9a-f]{40}/i.test(txt.replace(/"[0-9a-f-]{36}"/g, '')), 'sin URL, título, id del título ni hashes');
});

test('parciales visibles, reintento individual que sustituye lo suyo y no repite a los sanos', async () => {
  let intentoB = 0;
  const {api, llamadas, modos} = entorno({
    'a.test': ok([fila(1), fila(2)]),
    'b.test': () => ++intentoB === 1 ? Promise.resolve(http(500)) : Promise.resolve(ok([fila(2), fila(3)])),
  });
  const cands = [addon('11111111-1111-4111-8111-111111111111', 'a.test'), addon('22222222-2222-4222-8222-222222222222', 'b.test')];
  const b = api._fteBuscarEn({...CTX, tmdbId:2}, 'tt0000002', cands, 'movie', null, null);
  await esperar(b);
  assert.strictEqual(b.resultados.length, 2, 'lo de A se ve aunque B falle');
  assert.strictEqual(b.estados[1].tipo, 'http');
  assert.ok(!b.puedeReintentar(0), 'al sano no se le reintenta');
  assert.ok(b.reintentar(1));
  assert.ok(!b.reintentar(1), 'doble pulsación: nada');
  await esperar(b);
  assert.strictEqual(llamadas.filter(u => u.includes('a.test')).length, 1);
  assert.strictEqual(modos[modos.length - 1], 'no-store', 'el reintento no sale de la caché HTTP');
  assert.strictEqual(b.resultados.length, 3, 'X, Y (compartida) y Z');
  const y = b.resultados.find(r => r.s.infoHash === H(2));
  assert.deepStrictEqual([...y.otros], ['b.test'], 'la compartida conserva quién más la tiene');
  const diag = api.addonsDiagDe(cands[1].id);
  assert.deepStrictEqual(diag.map(e => [e.r, e.int]), [['http', 'inicial'], ['datos', 'reintento']]);
});

test('respetar Retry-After: no se deja reintentar antes', async () => {
  const {api} = entorno({'a.test': http(429, {'Retry-After':'120'})});
  const cands = [addon('11111111-1111-4111-8111-111111111111', 'a.test')];
  const b = api._fteBuscarEn({...CTX, tmdbId:3}, 'tt0000003', cands, 'movie', null, null);
  await esperar(b);
  assert.ok(b.estados[0].espera > Date.now() + 100e3);
  assert.ok(!b.puedeReintentar(0)); assert.strictEqual(b.reintentarFallidos(), 0);
});

test('el orden de llegada no cambia los grupos', async () => {
  const lento = ms => v => new Promise(ok2 => setTimeout(() => ok2(v), ms));
  const caso = async (ra, rb) => {
    const {api} = entorno({'a.test': lento(ra)(ok([fila(1), fila(1), fila(2)])), 'b.test': lento(rb)(ok([fila(2), fila(3)]))});
    const b = api._fteBuscarEn(CTX, 'tt0000004', [addon('11111111-1111-4111-8111-111111111111', 'a.test'), addon('22222222-2222-4222-8222-222222222222', 'b.test')], 'movie', null, null);
    await esperar(b);
    return JSON.parse(JSON.stringify(b.resultados.map(r => [r.s.infoHash.slice(-1), r.proveedor, [...r.otros].join()])));
  };
  assert.deepStrictEqual(await caso(5, 40), await caso(40, 5));
});

test('racha: tres fallos técnicos seguidos → «Revisar»; una respuesta vacía la rompe; cancelar no suma', () => {
  let d;
  const poner = r => { d = AN.diagRegistrar(d, 'x', {r, t:Date.now()}); };
  ['timeout', 'red'].forEach(poner);
  assert.ok(!AN.revisar(d.porId.x));
  poner('cancelada'); assert.strictEqual(AN.racha(d.porId.x), 2);
  poner('http'); assert.ok(AN.revisar(d.porId.x));
  poner('vacio'); assert.strictEqual(AN.racha(d.porId.x), 0);
});

test('tres búsquedas con espera agotada marcan «Revisar» y nunca pausan ni quitan', async () => {
  const {api, ctx} = entorno({'lento.test': colgado});
  const a = addon('33333333-3333-4333-8333-333333333333', 'lento.test');
  vm.runInContext(`addonsGuardar(${JSON.stringify([{...a, activo:true, creado:1}])})`, ctx);
  // plazo corto solo para la prueba: la búsqueda real usa 8 s
  vm.runInContext('const _orig = _fetchAddon; _fetchAddon = (u, o) => _orig(u, {...o, ms:1000});', ctx);
  for(let i = 0; i < 3; i++){ const b = api._fteBuscarEn({...CTX, tmdbId:10 + i}, 'tt000001' + i, [a], 'movie', null, null); await esperar(b); if(i === 2) assert.ok(b.estados[0].revisar); }
  assert.ok(AN.revisar(api.addonsDiagDe(a.id)));
  const guardada = vm.runInContext('addonsLeer()', ctx);
  assert.strictEqual(guardada.length, 1); assert.strictEqual(guardada[0].activo, true);
});

test('más de 500: se informa de recibidos y procesados, y «+500» procesa lo ya recibido sin repetir la consulta', async () => {
  const muchos = Array.from({length:1234}, (_, i) => fila(i + 1));
  const {api, llamadas} = entorno({'a.test': ok(muchos)});
  const b = api._fteBuscarEn({...CTX, tmdbId:20}, 'tt0000020', [addon('11111111-1111-4111-8111-111111111111', 'a.test')], 'movie', null, null);
  await esperar(b);
  assert.strictEqual(b.resultados.length, 500);
  assert.strictEqual(b.estados[0].txt, '500 de 1234 resultados');
  assert.ok(api.addonsDiagDe('11111111-1111-4111-8111-111111111111')[0].tope);
  assert.ok(b.procesarMas(0)); assert.ok(b.procesarMas(0));
  assert.strictEqual(b.resultados.length, 1234); assert.ok(!b.estados[0].mas); assert.ok(!b.procesarMas(0));
  assert.strictEqual(llamadas.length, 1);
});

test('pausar a mitad: la respuesta tardía no aparece y se apunta como cancelada', async () => {
  const {api} = entorno({'a.test': colgado});
  const a = addon('11111111-1111-4111-8111-111111111111', 'a.test');
  const b = api._fteBuscarEn({...CTX, tmdbId:30}, 'tt0000030', [a], 'movie', null, null);
  api._fteOlvidarBusquedas();
  await esperar(b);
  assert.strictEqual(b.resultados.length, 0);
  assert.strictEqual(api.addonsDiagDe(a.id)[0].r, 'cancelada');
  assert.strictEqual(AN.racha(api.addonsDiagDe(a.id)), 0);
});

test('indicadores: disponibilidad, cobertura, mediana y p95 con las definiciones del encargo', () => {
  let d; const t = Date.now();
  [['datos', 100], ['vacio', 300], ['timeout', 8000], ['cancelada', 5], ['datos', 200]].forEach(([r, ms]) => { d = AN.diagRegistrar(d, 'x', {r, ms, t}); });
  const s = AN.resumenDiag(d.porId.x);
  assert.strictEqual(s.muestras, 4, 'sin la cancelada');
  assert.strictEqual(s.disponibilidad, 3 / 4);
  assert.strictEqual(s.cobertura, 2 / 3);
  assert.strictEqual(s.mediana, 200); assert.strictEqual(s.p95, 300); assert.strictEqual(s.timeouts, 1);
  assert.strictEqual(AN.resumenDiag([]).disponibilidad, null, 'sin datos');
});

test('almacén acotado: 500 intentos por instalación y 30 días', () => {
  let d; const ahora = Date.now();
  d = AN.diagRegistrar(d, 'x', {r:'datos', t:ahora - 40 * 864e5}, ahora);
  for(let i = 0; i < 520; i++) d = AN.diagRegistrar(d, 'x', {r:'datos', t:ahora}, ahora);
  assert.strictEqual(d.porId.x.length, 500);
  assert.ok(d.porId.x.every(e => e.t === ahora));
});
