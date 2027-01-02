// Comprobación de disponibilidad de AllDebrid (js/debrid.js) contra un AllDebrid simulado, sin red ni navegador.
// node --test pruebas/adb-disponibilidad.test.js   (ADB_INFORME=1 imprime la tabla de 30/100/300/500 resultados)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), vm = require('vm'), path = require('path');

const CLAVE = 'CLAVEPRUEBA1234567890';

// ── AllDebrid simulado: la cuenta del usuario, la caché global y los límites de la API ──
function servidor(opc){
  opc = opc || {};
  const reloj = {t: 1_800_000_000_000};
  const s = {reloj, magnets:new Map(), porHash:new Map(), cache:new Set(opc.cache||[]), sig:1000, log:[], max1s:0,
    fallar429:opc.fallar429||0, siempre429:false, colgar:false, latencia:opc.latencia ?? 60, maxActivas:0, recibio429:0};
  const activas = () => [...s.magnets.values()].filter(m=>m.statusCode<4).length;
  s.crear = (hash, statusCode, hace) => { const id = s.sig++; const m = {id, hash, statusCode, uploadDate: Math.floor((reloj.t - (hace||0))/1000), filename:'t-'+hash.slice(0,6)}; s.magnets.set(id, m); s.porHash.set(hash, m); return m; };
  s.borrar = id => { const m = s.magnets.get(id); if(m){ s.magnets.delete(id); s.porHash.delete(m.hash); } };
  s.fetch = async (url, init) => {
    const u = new URL(String(url)), ruta = u.pathname.replace(/^\/v4(\.1)?/, ''), p = new URLSearchParams(init.body);
    const auth = (init.headers||{}).Authorization;
    s.log.push({t: reloj.t, ruta, url: String(url), n: p.getAll('magnets[]').length});
    const ult = s.log.filter(x=>reloj.t - x.t < 1000).length; s.max1s = Math.max(s.max1s, ult);
    if(s.colgar) return new Promise((_, mal)=>init.signal.addEventListener('abort', ()=>mal(new Error('abort'))));
    const json = (status, cuerpo) => ({status, headers:{get:()=>null}, json: async()=>cuerpo});
    if(auth !== 'Bearer '+CLAVE) return json(401, {status:'error', error:{code:'AUTH_BAD_APIKEY', message:'bad'}});
    if(s.siempre429 || s.fallar429 > 0 || ult > 12){ if(s.fallar429>0) s.fallar429--; s.recibio429++; return json(429, {status:'error', error:{code:'TOO_MANY_REQUESTS'}}); }
    await s.esperar(s.latencia);
    const ok = data => json(200, {status:'success', data});
    if(ruta === '/magnet/upload'){
      const magnets = p.getAll('magnets[]').map(h=>{
        h = h.toLowerCase();
        const ya = s.porHash.get(h);
        if(ya) return {magnet:h, hash:h, id:ya.id, ready: ya.statusCode===4, name:ya.filename};
        if(s.cache.has(h)) return {magnet:h, hash:h, id:s.crear(h, 4).id, ready:true};
        if(activas() >= 30) return {magnet:h, error:{code:'MAGNET_TOO_MANY_ACTIVE', message:'30'}};
        const m = s.crear(h, 1); s.maxActivas = Math.max(s.maxActivas, activas());
        return {magnet:h, hash:h, id:m.id, ready:false};
      });
      return ok({magnets});
    }
    if(ruta === '/magnet/status'){
      const lista = [...s.magnets.values()].filter(m=>!p.get('id') || String(m.id)===p.get('id')).filter(m=>p.get('status')!=='active' || m.statusCode<4);
      return ok({magnets: lista.map(m=>({id:m.id, filename:m.filename, statusCode:m.statusCode, status:m.statusCode===4?'Ready':'Downloading', uploadDate:m.uploadDate}))});
    }
    if(ruta === '/magnet/delete'){
      const id = +p.get('id'); if(!s.magnets.has(id)) return json(200, {status:'error', error:{code:'MAGNET_INVALID_ID'}});
      s.borrar(id); return ok({message:'Magnet was successfully deleted'});
    }
    if(ruta === '/magnet/files') return ok({magnets:[{id:+p.get('id[]'), files:[{n:'Peli.2024.1080p.mkv', s:5e9, l:'https://alldebrid.com/f/x'}]}]});
    if(ruta === '/link/unlock') return ok({link:'https://cdn.alldebrid.com/dl/peli.mkv'});
    return json(404, {status:'error', error:{code:'NOT_FOUND'}});
  };
  // Reloj virtual de verdad: cada espera es un temporizador; el tiempo salta al siguiente cuando todo lo demás ha terminado
  s.timers = []; s.girando = false;
  s.esperar = ms => new Promise(r=>{ s.timers.push({t: reloj.t + Math.max(0, ms), r}); s.arrancar(); });
  s.arrancar = () => { if(!s.girando){ s.girando = true; setImmediate(s.paso); } };
  s.paso = () => {
    if(!s.timers.length){ s.girando = false; return; }
    s.timers.sort((a,b)=>a.t-b.t); const x = s.timers.shift();
    reloj.t = Math.max(reloj.t, x.t); x.r(); setImmediate(s.paso);
  };
  s.cuenta = () => [...s.magnets.values()].map(m=>`${m.id}:${m.hash}:${m.statusCode}`).sort();
  s.n = ruta => s.log.filter(x=>x.ruta===ruta).length;
  return s;
}

function cargar(srv, archivo){
  const ss = new Map();
  const ctx = {console, Math, JSON, Date, Number, String, Object, Array, Set, Map, Promise, Error, RegExp, URL, URLSearchParams, AbortController, setTimeout, clearTimeout, setImmediate,
    fetch: srv.fetch, ADB_BASE:'https://api.alldebrid.com/v4', adbKey:()=>CLAVE, addonsLeer:()=>[], _adbMsg:(c,m)=>'AllDebrid: '+(m||c),
    sessionStorage:{getItem:k=>ss.get(k)||null, setItem:(k,v)=>ss.set(k,v)}, _aviso(){}};
  ctx.window = ctx; vm.createContext(ctx);
  const codigo = fs.readFileSync(path.join(__dirname, '../js/', archivo || 'debrid.js'), 'utf8');
  const exportar = archivo ? '_adbEnCache, adbResolverTorrent' : '_adbComprobar, _adbEnCache, adbResolverTorrent, _adbReloj, _ADB_CFG, _adbPend, _adbSabido, _adbPrepararCuenta, _adbNuestros, get pausa(){ return _adbPausaHasta; }, get limpiando(){ return _adbBombeando || _adbLimpiando || _adbPorLimpiar.length>0; }';
  vm.runInContext(codigo + `\n;globalThis.__d = {${exportar}};`, ctx);
  const d = ctx.__d;
  if(d._adbReloj){ d._adbReloj.ahora = () => srv.reloj.t; d._adbReloj.esperar = srv.esperar; }
  return d;
}
const hashDe = i => (i.toString(16).padStart(8,'0') + 'abcdef0123456789abcdef0123456789').slice(0, 40);
async function esperarLimpieza(d, srv){ for(let i=0; i<5000 && d.limpiando; i++) await srv.esperar(500); }

// n resultados de addons → hashes (un 25 % repetidos entre addons), 40 % en la caché de AllDebrid;
// en la cuenta del usuario: 3 descargas suyas a medias y 2 listas, que coinciden con hashes de la lista
function escenario(n){
  const unicos = Math.ceil(n * 0.75), hashes = [];
  for(let i=0; i<n; i++) hashes.push(hashDe(i < unicos ? i : (i * 7) % unicos));
  const cache = [...Array(unicos).keys()].filter(i=>i % 5 < 2).map(hashDe);
  const srv = servidor({cache});
  const tuyas = [];
  [1, 6, 11].filter(i=>i<unicos).forEach(i=>tuyas.push(srv.crear(hashDe(i), 1, 3600e3)));   // descargando (no están en caché)
  [0, 5].filter(i=>i<unicos).forEach(i=>tuyas.push(srv.crear(hashDe(i), 4, 86400e3)));      // ya listas
  return {srv, hashes, unicos, cache:new Set(cache), tuyas, antes: srv.cuenta()};
}

const informe = [];
for(const n of [30, 100, 300, 500]){
  test(`${n} resultados: todo comprobado, sin duplicados, sin 429 y la cuenta queda igual`, async ()=>{
    const e = escenario(n), d = cargar(e.srv);
    const heap0 = process.memoryUsage().heapUsed, t0 = e.srv.reloj.t;
    let primero = null, parciales = 0;
    const res = await d._adbComprobar(e.hashes, {alAvanzar: p=>{ parciales++; if(primero==null && [...p.values()].some(v=>v!==null)) primero = e.srv.reloj.t - t0; }});
    const tComprobar = e.srv.reloj.t - t0;
    await esperarLimpieza(d, e.srv);
    assert.equal(res.size, e.unicos, 'un resultado por hash');
    for(let i=0; i<e.unicos; i++){
      const h = hashDe(i), tuya = e.tuyas.find(m=>m.hash===h);
      const esperado = tuya ? tuya.statusCode===4 : e.cache.has(h);
      assert.equal(res.get(h), esperado, 'hash '+i);
    }
    const subidos = e.srv.log.filter(x=>x.ruta==='/magnet/upload').reduce((a,x)=>a+x.n, 0);
    assert.equal(subidos, e.unicos, 'cada hash se sube una sola vez');
    assert.deepEqual(e.srv.cuenta(), e.antes, 'tu cuenta queda como estaba (tus descargas intactas, nada nuestro)');
    assert.equal(e.srv.recibio429, 0, 'ningún 429');
    assert.ok(e.srv.max1s <= 12, 'nunca más de 12 peticiones en un segundo');
    assert.ok(e.srv.maxActivas <= 30, 'nunca más de 30 descargas activas');
    assert.ok(d._adbSabido.size <= d._ADB_CFG.sabidoMax);
    const heap = Math.max(0, process.memoryUsage().heapUsed - heap0);
    informe.push({resultados:n, hashes:e.unicos, peticiones:e.srv.log.length, subidas:e.srv.n('/magnet/upload'), estado:e.srv.n('/magnet/status'),
      borrados:e.srv.n('/magnet/delete'), 'primer resultado (ms)':primero, 'todo comprobado (ms)':tComprobar, lotes:parciales, 'máx/s':e.srv.max1s, 'memoria (KB)':Math.round(heap/1024)});
    // Segunda vez (otra ficha con lo mismo): todo sale de la caché, sin ninguna petición
    const antes = e.srv.log.length;
    const res2 = await d._adbComprobar(e.hashes);
    assert.equal(e.srv.log.length, antes, 'reutiliza lo ya comprobado');
    assert.equal(res2.size, e.unicos);
  });
}
test('informe', { skip: !process.env.ADB_INFORME }, ()=>{ console.table(informe); });

test('antes: el código anterior borraba una descarga tuya a medias', async ()=>{
  const srv = servidor();
  const tuya = srv.crear(hashDe(1), 1, 3600e3);
  const viejo = cargar(srv, '../pruebas/adb-debrid-anterior.js');
  await viejo._adbEnCache([hashDe(1), hashDe(2)]);
  for(let i=0; i<20; i++) await srv.esperar(10);
  assert.equal(srv.magnets.has(tuya.id), false, 'el código anterior la borraba (por eso se ha cambiado)');
});

test('la descarga tuya a medias no se toca, ni al comprobar ni al reproducir', async ()=>{
  const srv = servidor();
  const tuya = srv.crear(hashDe(1), 1, 3600e3);
  const d = cargar(srv);
  const r = await d._adbComprobar([hashDe(1), hashDe(2)]);
  assert.equal(r.get(hashDe(1)), false);
  await esperarLimpieza(d, srv);
  assert.ok(srv.magnets.has(tuya.id), 'sigue en tu cuenta');
  // Al reproducir (sin foto previa de la cuenta): AllDebrid devuelve el mismo id; por su fecha se sabe que era tuya
  const d2 = cargar(srv);
  await assert.rejects(d2.adbResolverTorrent({infoHash: hashDe(1)}, {}), /preparando en tu cuenta/);
  assert.ok(srv.magnets.has(tuya.id), 'sigue en tu cuenta tras reproducir');
  // Una que no está y la crea CineMood al reproducir: se quita
  await assert.rejects(d2.adbResolverTorrent({infoHash: hashDe(3)}, {}), /no tiene este torrent/);
  for(let i=0; i<50; i++) await srv.esperar(20);
  assert.equal(srv.porHash.has(hashDe(3)), false);
});

test('lo que estás viendo se queda en tu cuenta', async ()=>{
  const srv = servidor({cache:[hashDe(4)]});
  const d = cargar(srv);
  await d._adbComprobar([hashDe(4)]);            // la comprobación la crea (lista) y la pondría a limpiar
  const link = await d.adbResolverTorrent({infoHash: hashDe(4)}, {});
  assert.match(link, /^https:\/\/cdn/);
  await esperarLimpieza(d, srv);
  assert.ok(srv.porHash.has(hashDe(4)), 'no se borra lo que se está reproduciendo');
});

test('duplicados: el panel y «Ver» a la vez preguntan cada hash una sola vez; «Ver» va primero', async ()=>{
  const hs = [...Array(60).keys()].map(hashDe);
  const srv = servidor({cache: hs.filter((_,i)=>i%2)});
  const d = cargar(srv);
  const orden = [];
  const panel = d._adbComprobar(hs, {alAvanzar:p=>orden.push(['panel', p.size])});
  const ver = d._adbComprobar(hs.slice(40, 50), {prioridad:2, alAvanzar:p=>orden.push(['ver', p.size])});
  const [a, b] = await Promise.all([panel, ver]);
  assert.equal(a.size, 60); assert.equal(b.size, 10);
  assert.equal(srv.log.filter(x=>x.ruta==='/magnet/upload').reduce((s,x)=>s+x.n, 0), 60);
  assert.ok(orden.findIndex(x=>x[0]==='ver') <= 1, '«Ver» recibe su resultado en el primer lote: ' + JSON.stringify(orden));
  assert.equal(orden[orden.findIndex(x=>x[0]==='ver')][1], 10, 'los 10 de «Ver» en ese lote');
  // Y si «Ver» llega con el panel ya en marcha, pasa delante en el lote siguiente
  const srv2 = servidor({cache: hs}); const d2 = cargar(srv2); const orden2 = [];
  const panel2 = d2._adbComprobar(hs, {alAvanzar:p=>orden2.push('panel')});
  await srv2.esperar(1);
  const ver2 = d2._adbComprobar(hs.slice(40, 50), {prioridad:2, alAvanzar:p=>orden2.push('ver')});
  await Promise.all([panel2, ver2]);
  assert.ok(orden2.indexOf('ver') <= 2, 'en el lote siguiente al que ya estaba en marcha (el panel también lo recibe): ' + orden2.join(','));
});

test('cancelar al salir de la ficha: no sale ningún lote más y lo creado se limpia', async ()=>{
  const hs = [...Array(200).keys()].map(hashDe);
  const srv = servidor({cache: hs.filter((_,i)=>i%3===0)});
  const d = cargar(srv);
  const ctl = new AbortController();
  let lotes = 0;
  const r = await d._adbComprobar(hs, {senal: ctl.signal, alAvanzar:()=>{ if(++lotes===2) ctl.abort(); }});
  await esperarLimpieza(d, srv);
  const subidas = srv.n('/magnet/upload');
  assert.ok(subidas <= 3, 'como mucho el lote que estaba en marcha (' + subidas + ')');
  assert.ok(r.size < 200);
  assert.equal(d._adbPend.size, 0, 'nada pendiente');
  assert.equal(srv.magnets.size, 0, 'la cuenta queda vacía');
});

test('429: reintenta con espera y, si sigue, deja de preguntar un rato (desconocido)', async ()=>{
  const hs = [...Array(30).keys()].map(hashDe);
  const srv = servidor({cache: hs, fallar429: 2});
  const d = cargar(srv);
  const r = await d._adbComprobar(hs);
  assert.ok([...r.values()].every(v=>v===true), 'tras 2 respuestas 429, funciona');
  const srv2 = servidor({cache: hs}); srv2.siempre429 = true;
  const d2 = cargar(srv2);
  const r2 = await d2._adbComprobar(hs);
  assert.ok([...r2.values()].every(v=>v===null), 'desconocido, sin bloquear');
  assert.ok(srv2.log.length <= 4, '1 intento + 3 reintentos (' + srv2.log.length + ')');
  const n = srv2.log.length;
  const r3 = await d2._adbComprobar([hashDe(99)]);
  assert.equal(r3.get(hashDe(99)), null);
  assert.equal(srv2.log.length, n, 'durante la pausa no se pregunta');
});

test('tiempo de espera: una petición colgada no bloquea (desconocido) y no se insiste', async ()=>{
  const hs = [...Array(80).keys()].map(hashDe);
  const srv = servidor(); srv.colgar = true;
  const d = cargar(srv); d._ADB_CFG.tiempo = 30;
  const t = Date.now();
  const r = await d._adbComprobar(hs);
  assert.ok([...r.values()].every(v=>v===null));
  assert.ok(srv.log.length <= 2, 'deja de insistir al segundo fallo (' + srv.log.length + ')');
  assert.ok(Date.now() - t < 2000);
});

test('plazas ocupadas: con 28 descargas tuyas activas no se sube nada', async ()=>{
  const srv = servidor();
  for(let i=0; i<28; i++) srv.crear(hashDe(1000+i), 1, 3600e3);
  const antes = srv.cuenta();
  const d = cargar(srv);
  const r = await d._adbComprobar([...Array(20).keys()].map(hashDe));
  assert.ok([...r.values()].every(v=>v===null));
  assert.equal(srv.n('/magnet/upload'), 0);
  assert.deepEqual(srv.cuenta(), antes);
});

test('con 20 plazas ocupadas, los lotes se ajustan a las libres', async ()=>{
  const srv = servidor();
  for(let i=0; i<20; i++) srv.crear(hashDe(1000+i), 1, 3600e3);
  const antes = srv.cuenta();
  const d = cargar(srv);
  const r = await d._adbComprobar([...Array(40).keys()].map(hashDe));
  await esperarLimpieza(d, srv);
  assert.ok([...r.values()].every(v=>v===false));
  assert.ok(srv.maxActivas <= 30);
  assert.ok(srv.log.filter(x=>x.ruta==='/magnet/upload').every(x=>x.n<=7), 'lotes de 7 como mucho');
  assert.deepEqual(srv.cuenta(), antes);
});

test('la clave no sale en ninguna dirección ni mensaje', async ()=>{
  const srv = servidor(); srv.siempre429 = true;
  const d = cargar(srv);
  await d._adbComprobar([hashDe(1)]);
  assert.ok(srv.log.every(x=>!x.url.includes(CLAVE)));
  const d2 = cargar(servidor());
  const e = await d2.adbResolverTorrent({infoHash:'zz'}, {}).catch(e=>e);
  assert.ok(!String(e && e.message).includes(CLAVE));
});
