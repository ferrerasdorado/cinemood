// VideoMood · el control de reproducción (js/videomood-control.js) con un reproductor falso y reloj controlado:
// cada tipo de fallo de YouTube, la espera de arranque, pausa, segundo plano, red, gesto, eventos duplicados o
// atrasados, cierre a mitad de un reintento… y la migración de «vrotos», las penalizaciones y las alternativas.
const test = require('node:test'), A = require('node:assert');
const C = require('../js/videomood-control.js');

function banco({ alts = [], visible = true, online = true, cfg } = {}) {
  let ahora = 0, nT = 0; const T = new Map();
  const io = {
    log: [], cargas: [], avances: 0, pen: [], limpios: [], reportes: [], avisos: [], met: [], destruir_: 0, play: 0,
    _vis: visible, _red: online,
    cargar(vid, id, o) { this.cargas.push({ vid, id, start: o && o.start || 0 }); },
    destruir() { this.destruir_++; }, reproducir() { this.play++; },
    avanzar() { this.avances++; }, alternativas: () => alts,
    penalizar(id, m) { this.pen.push([id, m]); }, limpiar(id) { this.limpios.push(id); }, reportar(id, c) { this.reportes.push([id, c]); },
    aviso(o) { this.avisos.push(o); }, metrica(t, d) { this.met.push([t, d]); },
    ahora: () => ahora, poner: (f, ms) => { const id = ++nT; T.set(id, { f, t: ahora + ms }); return id; }, quitar: id => T.delete(id),
    visible() { return this._vis; }, online() { return this._red; },
  };
  const c = C.vmCrearControl(io, cfg);
  const pasar = ms => { const fin = ahora + ms; for (;;) { let s = null, k = 0; for (const [id, x] of T) if (x.t <= fin && (!s || x.t < s.t)) { s = x; k = id; } if (!s) break; T.delete(k); ahora = s.t; s.f(); } ahora = fin; };
  const ult = () => io.cargas[io.cargas.length - 1];
  const ev = (tipo, dato, id = ult().id) => c.evento(id, tipo, dato);
  const aviso = () => io.avisos[io.avisos.length - 1];
  return { c, io, pasar, ult, ev, aviso, get ahora() { return ahora; }, temporizadores: () => T.size };
}
const X = { id: 'AAAAAAAAAAA', t: 'Canción', a: 'Artista' };
const ALT = [{ id: 'BBBBBBBBBBB', t: 'Canción (Official Video)' }, { id: 'CCCCCCCCCCC', t: 'Canción' }, { id: 'DDDDDDDDDDD', t: 'Canción', dudosa: true }];

test('5 seguido de éxito: recrea el reproductor una vez tras una espera breve y no penaliza', () => {
  const b = banco({ alts: ALT });
  b.c.seleccionar(X, 'manual'); b.ev('listo'); b.ev('error', 5);
  A.equal(b.io.cargas.length, 1, 'espera antes de recrear'); A.equal(b.io.destruir_, 1);
  b.pasar(1500);
  A.equal(b.io.cargas.length, 2); A.equal(b.ult().vid, X.id); A.ok(b.ult().id > b.io.cargas[0].id, 'intento nuevo');
  b.ev('estado', 1);
  A.deepEqual([b.io.pen, b.io.reportes, b.io.avances], [[], [], 0]);
  A.deepEqual(b.io.limpios, [X.id], 'la reproducción confirmada limpia la penalización técnica');
  A.equal(b.c.estado().res, 'original');
});

test('5 dos veces: pasa a otra publicación; nunca penaliza ni reporta por 5', () => {
  const b = banco({ alts: ALT });
  b.c.seleccionar(X, 'manual'); b.ev('error', 5); b.pasar(1500); b.ev('error', 5);
  A.equal(b.ult().vid, 'BBBBBBBBBBB'); A.deepEqual([b.io.pen, b.io.reportes], [[], []]);
});

test('153 repetido: se para sin saltar ni penalizar, con acciones claras', () => {
  const b = banco({ alts: ALT });
  b.c.seleccionar(X, 'auto'); b.ev('error', 153); b.ev('error', 153); b.pasar(60000);
  A.equal(b.io.avances, 0); A.deepEqual(b.io.pen, []); A.equal(b.io.cargas.length, 1);
  A.equal(b.aviso().tipo, 'config'); A.deepEqual(b.aviso().acciones, ['reintentar', 'youtube', 'siguiente']);
});

test('100 con alternativa: penaliza 24 h ese ID, reporta y suena otra publicación de la misma canción', () => {
  const b = banco({ alts: ALT });
  b.c.seleccionar(X, 'auto'); b.ev('error', 100);
  A.deepEqual(b.io.pen, [[X.id, '100']]); A.deepEqual(b.io.reportes, [[X.id, 100]]);
  A.equal(b.ult().vid, 'BBBBBBBBBBB'); b.ev('estado', 1);
  A.equal(b.io.avances, 0); A.equal(b.aviso().tipo, 'alternativa', 'se dice que es otra publicación');
  A.equal(b.c.estado().res, 'alternativa');
});

test('101/150 sin alternativa, selección manual: ofrece Reintentar, Abrir en YouTube y Siguiente, y no avanza', () => {
  for (const cod of [101, 150]) {
    const b = banco();
    b.c.seleccionar(X, 'manual'); b.ev('error', cod);
    A.equal(b.io.avances, 0); A.equal(b.aviso().tipo, 'agotado'); A.deepEqual(b.aviso().acciones, ['reintentar', 'youtube', 'siguiente']);
    A.deepEqual(b.io.pen, [[X.id, String(cod)]]);
    b.c.reintentar(); A.equal(b.ult().vid, X.id, 'reintentar vuelve a la misma canción');
  }
});

test('alternativa dudosa: no se pone sola; se ofrece para elegir', () => {
  const b = banco({ alts: [ALT[2]] });
  b.c.seleccionar(X, 'manual'); b.ev('error', 150);
  A.equal(b.io.cargas.length, 1); A.deepEqual(b.aviso().dudosas.map(z => z.id), ['DDDDDDDDDDD']);
  b.c.elegir('DDDDDDDDDDD'); A.equal(b.ult().vid, 'DDDDDDDDDDD'); b.ev('estado', 1); A.equal(b.c.estado().estado, 'sonando');
});

test('hasta dos alternativas como mucho', () => {
  const b = banco({ alts: [...ALT.slice(0, 2), { id: 'EEEEEEEEEEE', t: 'Canción' }] });
  b.c.seleccionar(X, 'manual'); b.ev('error', 100); b.ev('error', 100); b.ev('error', 100);
  A.deepEqual(b.io.cargas.map(z => z.vid), [X.id, 'BBBBBBBBBBB', 'CCCCCCCCCCC']); A.equal(b.aviso().tipo, 'agotado');
});

test('autoplay bloqueado: mantiene el vídeo, «Toca para reproducir», playVideo desde el toque y sin reloj mientras espera', () => {
  const b = banco({ alts: ALT });
  b.c.seleccionar(X, 'auto'); b.ev('listo'); b.ev('autoplay');
  A.equal(b.aviso().tipo, 'gesto'); A.equal(b.temporizadores(), 0, 'reloj suspendido');
  b.pasar(120000); A.deepEqual([b.io.cargas.length, b.io.avances], [1, 0]);
  b.c.tocar(); A.equal(b.io.play, 1); b.ev('estado', 1); A.equal(b.c.estado().estado, 'sonando');
});

test('listo pero sin arrancar tras 8 s (iPhone): se trata como autoplay bloqueado, no como vídeo roto', () => {
  const b = banco({ alts: ALT });
  b.c.seleccionar(X, 'auto'); b.ev('listo'); b.ev('estado', -1);
  b.pasar(7999); A.equal(b.io.avisos.filter(Boolean).length, 0);
  b.pasar(1); A.equal(b.aviso().tipo, 'gesto'); A.deepEqual([b.io.pen, b.io.cargas.length], [[], 1]);
});

test('sin respuesta (ni siquiera listo): otra publicación; con 20 s de espera activa se agota', () => {
  const b = banco({ alts: ALT });
  b.c.seleccionar(X, 'manual');
  b.pasar(8000); A.equal(b.ult().vid, 'BBBBBBBBBBB');
  b.pasar(8000); A.equal(b.ult().vid, 'CCCCCCCCCCC');
  b.pasar(3999); A.equal(b.aviso(), null);
  b.pasar(1); A.equal(b.aviso().tipo, 'agotado'); A.equal(b.aviso().motivo, 'tiempo');
  A.deepEqual(b.io.pen, [], 'no responder no penaliza a nadie');
});

test('pausa y segundo plano no consumen la espera; vuelve a contar al volver', () => {
  const b = banco();
  b.c.seleccionar(X, 'manual'); b.pasar(5000);
  b.io._vis = false; b.c.visibilidad(); b.pasar(600000); A.equal(b.io.cargas.length, 1); A.equal(b.c.estado().espera, 5000);
  b.io._vis = true; b.c.visibilidad(); b.pasar(2999); A.equal(b.c.estado().estado, 'cargando');
  b.ev('estado', 2); b.pasar(600000); A.equal(b.c.estado().espera, 7999, 'en pausa no corre');
});

test('sin conexión: conserva la selección, no penaliza y, al volver la red, permite reintentar', () => {
  const b = banco({ alts: ALT });
  b.c.seleccionar(X, 'auto'); b.io._red = false; b.c.red(false);
  A.equal(b.aviso().tipo, 'sinred'); b.ev('error', 150); A.deepEqual(b.io.pen, [], 'un error sin red no cuenta');
  b.pasar(600000); A.deepEqual([b.io.cargas.length, b.io.avances], [1, 0]);
  b.io._red = true; b.c.red(true); A.equal(b.aviso().tipo, 'conred'); A.ok(b.aviso().acciones.includes('reintentar'));
  b.c.reintentar(); A.equal(b.ult().vid, X.id);
});

test('doble final (onStateChange + infoDelivery) y finales tardíos: un solo avance', () => {
  const b = banco();
  b.c.seleccionar(X, 'auto'); b.ev('estado', 1); b.ev('estado', 0); b.ev('estado', 0); b.pasar(5000); b.ev('estado', 0);
  A.equal(b.io.avances, 1);
});

test('final sin reproducción previa: no cuenta', () => {
  const b = banco(); b.c.seleccionar(X, 'auto'); b.ev('estado', 0); A.equal(b.io.avances, 0);
});

test('error tardío del vídeo anterior: no afecta al activo', () => {
  const b = banco({ alts: ALT });
  b.c.seleccionar(X, 'auto'); const viejo = b.ult().id; b.ev('estado', 1);
  b.c.seleccionar({ id: 'ZZZZZZZZZZZ', t: 'Otra' }, 'manual');
  A.equal(b.c.evento(viejo, 'error', 150), false); A.equal(b.c.evento(viejo, 'estado', 0), false);
  A.deepEqual([b.io.pen, b.io.avances], [[], 0]); A.equal(b.c.estado().vid, 'ZZZZZZZZZZZ');
});

test('cerrar durante un reintento: cancela el temporizador y no vuelve a cargar nada', () => {
  const b = banco();
  b.c.seleccionar(X, 'manual'); b.ev('error', 5); b.c.cancelar(); b.pasar(60000);
  A.equal(b.io.cargas.length, 1); A.equal(b.c.estado(), null); A.equal(b.temporizadores(), 0);
  A.deepEqual(b.io.met.filter(m => m[0] === 'resultado'), [['resultado', 'cancelada']]);
});

test('Siguiente manual durante la carga: responde al momento y cancela la espera anterior', () => {
  const b = banco({ alts: ALT });
  b.c.seleccionar(X, 'auto'); b.pasar(3000);
  b.c.seleccionar({ id: 'ZZZZZZZZZZZ', t: 'Otra' }, 'manual');
  A.equal(b.ult().vid, 'ZZZZZZZZZZZ'); b.pasar(7999); A.equal(b.ult().vid, 'ZZZZZZZZZZZ', 'la espera vieja no salta');
});

test('reproducción continua: avisa, avanza una sola vez, y a la segunda canción seguida fallida se para', () => {
  const b = banco();
  b.c.seleccionar(X, 'auto'); b.ev('error', 100);
  A.equal(b.io.avances, 1); A.equal(b.io.avisos.filter(Boolean).pop().tipo, 'salto');
  b.c.seleccionar({ id: 'YYYYYYYYYYY', t: 'B' }, 'auto'); b.ev('error', 100);
  A.equal(b.io.avances, 1, 'no encadena'); A.equal(b.aviso().tipo, 'detenido');
  b.c.seleccionar({ id: 'WWWWWWWWWWW', t: 'C' }, 'auto'); b.ev('estado', 1); A.equal(b.c.estado().fallosSeguidos, 0, 'se reinicia tras sonar');
});

test('corte a mitad: se recrea por donde iba, sin contar como carga inicial', () => {
  const b = banco();
  b.c.seleccionar(X, 'auto'); b.ev('estado', 1); b.ev('pos', 95.4); b.ev('error', 5); b.pasar(1500);
  A.equal(b.ult().start, 95); A.equal(b.io.avances, 0);
});

test('error 2: con un ID mal formado busca otra publicación; con el ID bien, para la cadena', () => {
  const b = banco({ alts: ALT });
  b.c.seleccionar({ id: 'corto', t: 'Canción' }, 'auto'); b.ev('error', 2); A.equal(b.ult().vid, 'BBBBBBBBBBB');
  const b2 = banco({ alts: ALT });
  b2.c.seleccionar(X, 'auto'); b2.ev('error', 2); A.equal(b2.aviso().tipo, 'config'); A.equal(b2.io.avances, 0);
});

test('error desconocido: reintenta, no penaliza', () => {
  const b = banco(); b.c.seleccionar(X, 'manual'); b.ev('error', 999); b.pasar(1500);
  A.equal(b.ult().vid, X.id); A.deepEqual(b.io.pen, []);
});

test('métricas: una selección se cuenta una vez aunque tenga varios intentos; cancelaciones aparte', () => {
  const b = banco({ alts: ALT });
  b.c.seleccionar(X, 'manual'); b.ev('error', 5); b.pasar(1500); b.ev('error', 5); b.pasar(700); b.ev('estado', 1);
  b.c.seleccionar({ id: 'ZZZZZZZZZZZ', t: 'Otra' }, 'manual'); b.c.cancelar();
  let M = null; for (const [t, d] of b.io.met) M = C.vmMetricaSumar(M, t, d);
  const R = C.vmMetricaResumen(M);
  A.deepEqual([R.selecciones, R.original, R.alternativa, R.canceladas, R.errores['5']], [2, 0, 1, 1, 2]);
  A.equal(R.hastaPlayingMediana, 2200);
  A.ok(!JSON.stringify(M).includes('AAAAAAAAAAA'), 'sin IDs ni historial');
});

// ── penalizaciones ──
test('penalizaciones: 100 caduca a las 24 h, 150 a las 6 h, se doblan si se repiten y se limpian al sonar', () => {
  const h = 36e5;
  let P = C.vmPenPoner(null, 'a', '100', 0); P = C.vmPenPoner(P, 'b', '150', 0);
  A.deepEqual([...C.vmPenActivos(P, 6 * h - 1)].sort(), ['a', 'b']);
  A.deepEqual([...C.vmPenActivos(P, 6 * h)], ['a']); A.deepEqual([...C.vmPenActivos(P, 24 * h)], []);
  P = C.vmPenPoner(P, 'a', '100', 24 * h); A.equal(P.ids.a.c, 72 * h);
  C.vmPenQuitar(P, 'a'); A.ok(!P.ids.a);
});

// ── migración ──
function lsDe(m) { return { get length() { return m.size; }, key: i => [...m.keys()][i], getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; }
test('migración de vrotos: 3.000 registros, dos perfiles, dos veces, favoritos y exclusiones intactos, y se puede restaurar', () => {
  const m = new Map(), ls = lsDe(m), ids = Array.from({ length: 3000 }, (_, i) => ('r' + i).padEnd(11, 'x'));
  const p1 = 'cm:p:u1:p1:au:', p2 = 'cm:p:u1:p2:au:';
  m.set(p1 + 'vrotos', JSON.stringify(ids)); m.set(p2 + 'vrotos', JSON.stringify(ids.slice(0, 10)));
  m.set(p1 + 'vfav', '[{"id":"fav00000000","t":1}]'); m.set(p1 + 'vno', '["no000000000"]'); m.set(p2 + 'vno', '["no2"]');
  const antes = { fav: m.get(p1 + 'vfav'), no1: m.get(p1 + 'vno'), no2: m.get(p2 + 'vno'), r1: m.get(p1 + 'vrotos') };
  const r = C.vmMigrarRotos(ls, 1000);
  A.deepEqual(r.map(x => x.vídeos).sort((a, b) => a - b), [10, 3000]);
  const P = JSON.parse(m.get(p1 + 'vpen'));
  A.equal(Object.keys(P.ids).length, 3000); A.ok(Object.values(P.ids).every(x => x.m === 'pendiente'));
  const vuelven = d => [...C.vmPenActivos(P, 1000 + d * 864e5)].length;
  A.ok(vuelven(0) < 3000 && vuelven(0) > 2000, 'vuelven poco a poco, no todos a la vez'); A.equal(vuelven(7), 0);
  A.equal(m.get(p1 + 'vrotos_copia1'), antes.r1, 'copia intacta por perfil'); A.ok(!m.has(p1 + 'vrotos'));
  const foto = JSON.stringify([...m]);
  A.deepEqual(C.vmMigrarRotos(ls, 5000), []); A.equal(JSON.stringify([...m]), foto, 'idempotente');
  A.deepEqual([m.get(p1 + 'vfav'), m.get(p1 + 'vno'), m.get(p2 + 'vno')], [antes.fav, antes.no1, antes.no2]);
  // una penalización real posterior no la borra la restauración
  const P1 = JSON.parse(m.get(p1 + 'vpen')); C.vmPenPoner(P1, 'nuevo000000', '100', 2000); m.set(p1 + 'vpen', JSON.stringify(P1));
  A.equal(C.vmRestaurarRotos(ls).length, 2);
  A.equal(m.get(p1 + 'vrotos'), antes.r1); A.deepEqual(Object.keys(JSON.parse(m.get(p1 + 'vpen')).ids), ['nuevo000000']);
  A.deepEqual(C.vmMigrarRotos(ls, 9000), [], 'restaurada, no se vuelve a migrar sola');
});

// ── alternativas ──
test('alternativas: misma canción y artista; fuera directos, covers, remixes, karaoke, velocidad y exclusiones manuales', () => {
  const x = { id: 'AAAAAAAAAAA', t: 'Song', a: 'X', ai: 1, s: 200 };
  const L = [x,
    { id: 'B0000000000', t: 'Song (Official Video)', a: 'X', ai: 1, s: 205, p: 8 },
    { id: 'C0000000000', t: 'Song', a: 'X', ai: 1, s: 0, p: 5 },
    { id: 'D0000000000', t: 'Song (Live at Wembley)', a: 'X', ai: 1, s: 260 },
    { id: 'E0000000000', t: 'Song - Remix', a: 'X', ai: 1 }, { id: 'F0000000000', t: 'Song (Karaoke)', a: 'X', ai: 1 },
    { id: 'G0000000000', t: 'Song (Sped Up)', a: 'X', ai: 1 }, { id: 'H0000000000', t: 'Song', a: 'Otro', ai: 2 },
    { id: 'I0000000000', t: 'Song', a: 'X', ai: 1, s: 330 }, { id: 'J0000000000', t: 'Song', a: 'X', ai: 1, s: 210 },
    { id: 'K0000000000', t: 'Song #shorts', a: 'X', ai: 1 }, { id: 'L0000000000', t: 'Song (Cover)', a: 'X', ai: 1 }];
  const r = C.vmAlternativas(x, L, new Set(['J0000000000']));
  A.deepEqual(r.map(z => [z.id, z.dudosa]), [['B0000000000', false], ['C0000000000', false], ['I0000000000', true]]);
  // un directo solo encuentra el mismo directo
  A.deepEqual(C.vmAlternativas({ id: 'AAAAAAAAAAA', t: 'Live', a: 'X', f: 'Fest', y: 2019, set: 1 }, [{ id: 'B0000000000', t: 'Live', a: 'X', f: 'Fest', y: 2018, set: 1 }]), []);
});

test('alternativas en el catálogo real: unas cuantas canciones tienen otra publicación segura', () => {
  const J = require('../datos/videomood.json');
  const L = J.clips.map(c => ({ id: c[0], t: c[1], a: J.artistas[c[2]], ai: c[2], s: c[9] || 0, p: c[7] }));
  let seguras = 0, dudosas = 0;
  const porArt = new Map(); L.forEach(x => { if (!porArt.has(x.ai)) porArt.set(x.ai, []); porArt.get(x.ai).push(x); });
  for (const x of L) { const r = C.vmAlternativas(x, porArt.get(x.ai)); if (r.some(z => !z.dudosa)) seguras++; else if (r.length) dudosas++; }
  A.ok(seguras > 500, 'seguras: ' + seguras);
  console.log(`catálogo: ${L.length} canciones · con otra publicación segura ${seguras} · solo dudosas ${dudosas}`);
});

test('Siguiente pulsado tras una parada: la cola sigue y puede saltar un fallo antes de volver a pararse', () => {
  const b = banco();
  b.c.seleccionar(X, 'auto'); b.ev('error', 100); b.c.seleccionar({ id: 'YYYYYYYYYYY', t: 'B' }, 'auto'); b.ev('error', 100);
  A.equal(b.aviso().tipo, 'detenido');
  b.c.reanudar(); b.c.seleccionar({ id: 'WWWWWWWWWWW', t: 'C' }, 'auto'); b.ev('error', 100);
  A.equal(b.io.avances, 2, 'salta una vez'); A.equal(b.io.avisos.filter(Boolean).pop().tipo, 'salto');
});
