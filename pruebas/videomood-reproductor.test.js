// VideoMood de punta a punta: los scripts de verdad (js/videomood*.js) con un iframe de YouTube simulado y reloj
// controlado. Reproducen los fallos que se veían en la app (saltos en cadena, vídeos descartados por errores
// pasajeros, eventos del vídeo anterior) y comprueban que ya no pasan.
const test = require('node:test'), A = require('node:assert');
const { crear, idDe, YT } = require('./arnes-videomood.js');

async function abrir(opc, n = 10, i = 0) {
  const H = crear(opc);
  const D = await H.run('vmDatos()');
  H.D = D;
  H.ctx.vmPoner(D.C.slice(0, n), i, 'Prueba');
  return H;
}
const I = H => H.run('VM.i');
const idActual = H => { const f = H.fr(); const m = f && /embed\/([\w-]{11})/.exec(f.src); return m && m[1]; };
const excluidos = H => {
  const viejos = H.leer('vrotos') || [];
  const pen = (H.leer('vpen') || { ids: {} }).ids || {};
  return { viejos, activos: Object.keys(pen).filter(id => pen[id].c > H.ahora) };
};

test('error 5 y después suena: la misma canción, el mismo índice y nada descartado', async () => {
  const H = await abrir();
  H.cargar(); H.yt('onError', 5);
  A.equal(I(H), 0, 'no debe pasar a la siguiente canción');
  H.avanzar(3000);
  A.equal(idActual(H), idDe(0), 'vuelve a intentar el mismo vídeo');
  H.cargar(); H.estado(1);
  A.equal(I(H), 0);
  const x = excluidos(H); A.deepEqual(x.viejos, []); A.deepEqual(x.activos, []);
});

test('153 repetido: se para, avisa y no penaliza el vídeo', async () => {
  const H = await abrir();
  H.cargar(); H.yt('onError', 153);
  A.equal(I(H), 0);
  H.avanzar(30000);
  A.equal(I(H), 0, 'sin saltos');
  H.yt('onError', 153);
  A.equal(I(H), 0);
  A.deepEqual(excluidos(H), { viejos: [], activos: [] });
  A.ok(H.ctx.document.getElementById('vmv-aviso'), 'hay un aviso en pantalla');
});

test('final duplicado (onStateChange e infoDelivery): un solo avance', async () => {
  const H = await abrir();
  H.cargar(); H.estado(1);
  H.estado(0);                  // llega por los dos caminos
  H.avanzar(2000);
  H.yt('infoDelivery', { playerState: 0 });   // y otra vez, tarde, desde el mismo reproductor
  A.equal(I(H), 1);
});

test('un final sin haber sonado no cuenta', async () => {
  const H = await abrir();
  H.cargar(); H.estado(0);
  A.equal(I(H), 0);
});

test('un error tardío del vídeo anterior no toca al que suena ahora', async () => {
  const H = await abrir();
  H.cargar(); H.estado(1);
  const viejo = H.fr();
  H.ctx.vmSiguiente();
  A.equal(I(H), 1);
  H.yt('onError', 150, viejo);
  H.yt('infoDelivery', { playerState: 0 }, viejo);
  A.equal(I(H), 1, 'el índice no se mueve');
  A.deepEqual(excluidos(H).activos, []);
});

test('cola automática: tras dos canciones seguidas sin poder verse, se para', async () => {
  const H = await abrir();
  H.cargar(); H.estado(1); H.estado(0);          // la 0 suena y acaba: pasa sola a la 1
  A.equal(I(H), 1);
  H.cargar(); H.yt('onError', 100);               // la 1 está retirada
  A.equal(I(H), 2, 'avanza una sola vez');
  H.cargar(); H.yt('onError', 100);               // la 2 también
  H.avanzar(10000);
  A.equal(I(H), 2, 'se para en vez de encadenar saltos');
  A.deepEqual(excluidos(H).viejos, [], 'nada va a la lista permanente');
});

test('los mensajes que no vienen de YouTube se ignoran', async () => {
  const H = await abrir();
  H.cargar(); H.estado(1);
  H.yt('onStateChange', 0, H.fr(), 'https://malo.example');
  H.yt('onError', 100, H.fr(), 'https://malo.example');
  A.equal(I(H), 0);
});

test('YouTube no deja insertarlo (150): prueba otra publicación de la misma canción sin cambiar de canción', async () => {
  const H = await abrir();
  H.cargar(); H.yt('onError', 150);
  A.equal(I(H), 0, 'la canción elegida sigue siendo la misma');
  A.equal(idActual(H), idDe(100), 'la publicación oficial equivalente');
  H.cargar(); H.estado(1);
  A.equal(I(H), 0);
});

test('autoplay bloqueado en el iPhone: «Toca para reproducir» manda playVideo al reproductor del intento', async () => {
  const H = await abrir();
  H.cargar(); H.yt('onAutoplayBlocked');
  const a = H.ctx.document.getElementById('vmv-aviso');
  A.match(a.innerHTML, /Toca para reproducir/);
  H.ctx.vmAccion('tocar');
  A.ok(H.fr().recibidos.some(m => m.func === 'playVideo'));
  A.ok(H.fr().recibidos.some(m => m.func === 'addEventListener' && m.args[0] === 'onAutoplayBlocked'), 'se suscribe a onAutoplayBlocked');
  H.estado(1); A.equal(H.ctx.document.getElementById('vmv-aviso'), null);
});

test('cola agotada: vuelve a aplicar los filtros antes de mezclar; si no queda nada, estado vacío', async () => {
  const H = await abrir(undefined, 2, 1);
  H.ctx.auGuardar('vno', [idDe(0)]);
  H.cargar(); H.estado(1); H.estado(0);
  A.equal(H.run('VM.cola.length'), 1, 'la excluida a mano no vuelve');
  A.equal(H.run('VM.cola[0].id'), idDe(1));
  H.ctx.auGuardar('vno', [idDe(0), idDe(1)]);
  H.cargar(); H.estado(1); H.estado(0);
  A.match(H.ctx.document.getElementById('vmv-aviso').innerHTML, /No queda nada/);
});

test('una alternativa nunca se salta una exclusión manual', async () => {
  const H = await abrir();
  H.ctx.auGuardar('vno', [idDe(100)]);
  H.cargar(); H.yt('onError', 150);
  A.equal(idActual(H), idDe(101));
});

test('canal: empieza por donde va la emisión y Siguiente sigue la parrilla', async () => {
  const H = await abrir();
  H.run("VM.desde = 95; VM._modo = 'manual'; _vmTocar();");
  A.match(H.fr().src, /&start=95&/);
  H.cargar(); H.estado(1);
  H.ctx.vmSiguienteManual();
  A.doesNotMatch(H.fr().src, /start=/);
});

test('modo fiesta: lo pedido entra detrás del que suena y el final lo pone una sola vez', async () => {
  const H = await abrir();
  H.cargar(); H.estado(1);
  H.run(`_vmFiesta.pedidas.push({x:VM.cola[5], quien:'Ana', votos:0, orden:0}); _vmReordenar();`);
  H.estado(0); H.estado(0);
  A.equal(H.run('VM.cola[VM.i].id'), idDe(5));
  A.equal(I(H), 1);
});

test('al arrancar se migra la lista antigua; los vídeos vuelven poco a poco', async () => {
  const ls = new Map([['cm:p:u1:p1:au:vrotos', JSON.stringify([idDe(0), idDe(1), idDe(2), idDe(3), idDe(4), idDe(5), idDe(6), idDe(7)])]]);
  const H = crear({ ls });
  A.ok(!ls.has('cm:p:u1:p1:au:vrotos')); A.ok(ls.has('cm:p:u1:p1:au:vrotos_copia1'));
  const quedan = H.run('[...vmRotos()]').length;
  A.ok(quedan < 8, 'alguno ya vuelve hoy: ' + quedan);
  H.avanzar(7 * 864e5); A.equal(H.run('[...vmRotos()]').length, 0);
});

test('reportes al servidor: solo 100/101/150, con su código y uno por vídeo y día; nunca por 5 ni 153', async () => {
  const H = await abrir();
  H.cargar(); H.yt('onError', 5); H.avanzar(2000);
  H.cargar(); H.yt('onError', 5);                         // pasa a otra publicación, sin reportar
  H.cargar(); H.yt('onError', 100);
  await new Promise(r => setImmediate(r));
  A.deepEqual(H.subidas.map(s => [s.clave.split(':').slice(0, 2).join(':'), s.valor.c]), [['vroto:' + idDe(100), 100]]);
});
