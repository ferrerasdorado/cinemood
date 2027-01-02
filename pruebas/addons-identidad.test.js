// Fase 1 del encargo de addons: identidad estable, alias, pausa reversible y sincronización por cuenta.
// Todo con manifiestos ficticios (addon-a.test, addon-b.test) y una nube simulada: no toca ninguna cuenta real.
//   node --test pruebas/addons-identidad.test.js
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const AN = require('../js/addons-nucleo.js');

const RES = [{name:'stream', types:['movie','series'], idPrefixes:['tt']}];
const man = (nombre) => ({nombre, version:'1.0.0', descripcion:'', resources:RES});

test('id opaco y estable; los integrados van aparte', () => {
  const id = AN.nuevoId();
  assert.ok(AN.esIdInstalacion(id));
  assert.notStrictEqual(id, AN.nuevoId());
  assert.strictEqual(AN.idInterno('The Pirate Bay'), 'int:the-pirate-bay');
  assert.strictEqual(AN.idInterno('Knaben'), 'int:knaben');
  assert.ok(AN.esInterno('int:nyaa') && !AN.esIdInstalacion('int:nyaa'));
});

test('lista antigua sin ids: todo activo, ids nuevos y estables al releer', () => {
  const antigua = [{url:'https://addon-a.test/manifest.json', ...man('PeLis')}, {url:'https://addon-b.test/manifest.json', ...man('PeLis')}];
  const r1 = AN.completar(antigua, 1000);
  assert.ok(r1.cambio);
  assert.ok(r1.lista.every(a => a.activo === true && AN.esIdInstalacion(a.id)));
  const r2 = AN.completar(r1.lista, 99999);
  assert.ok(!r2.cambio, 'releer no cambia nada');
  assert.deepStrictEqual(r2.lista.map(a => a.id), r1.lista.map(a => a.id));
});

test('nombres repetidos: «PeLis 1» y «PeLis 2» por orden de instalación, no por posición', () => {
  const [a, b] = AN.completar([{url:'https://addon-a.test/manifest.json', ...man('PeLis')}, {url:'https://addon-b.test/manifest.json', ...man('PeLis')}], 1000).lista;
  const e1 = AN.etiquetas([a, b]), e2 = AN.etiquetas([b, a]);
  assert.strictEqual(e1.get(a.id), 'PeLis 1'); assert.strictEqual(e1.get(b.id), 'PeLis 2');
  assert.deepStrictEqual([...e1.entries()].sort(), [...e2.entries()].sort());
  // con alias, el otro se queda sin número
  const [a2] = AN.editarPrefs([a], a.id, {alias:'PeLis castellano'});
  const e3 = AN.etiquetas([a2, b]);
  assert.strictEqual(e3.get(a.id), 'PeLis castellano'); assert.strictEqual(e3.get(b.id), 'PeLis');
});

test('alias: hasta 40 caracteres, sin saltos ni controles; vacío = sin alias', () => {
  assert.strictEqual(AN.aliasLimpio('  Torrentio\n  AD  '), 'Torrentio AD');
  assert.strictEqual(AN.aliasLimpio('x'.repeat(60)).length, 40);
  assert.strictEqual(AN.aliasLimpio('   '), null);
  assert.strictEqual(AN.aliasLimpio('<img src=x onerror=alert(1)>'), '<img src=x onerror=alert(1)>', 'se guarda como texto; se pinta con textContent');
});

test('pausa: solo se consulta la activa que maneja el recurso', () => {
  let l = AN.completar([{url:'https://addon-a.test/manifest.json', ...man('PeLis')}, {url:'https://addon-b.test/manifest.json', ...man('PeLis')},
    {url:'https://subs.test/manifest.json', nombre:'Subs', resources:[{name:'subtitles', types:['movie']}]}], 1).lista;
  const [a, b] = l;
  l = AN.editarPrefs(l, a.id, {activo:false});
  assert.deepStrictEqual(AN.activasPara(l, 'stream', 'movie', 'tt0013442').map(x => x.id), [b.id]);
  assert.deepStrictEqual(AN.activasPara(l, 'stream', 'movie', 'kitsu:1'), [], 'prefijo incompatible');
  l = AN.editarPrefs(l, a.id, {activo:true});
  assert.deepStrictEqual(AN.activasPara(l, 'stream', 'movie', 'tt0013442').map(x => x.id).sort(), [a.id, b.id].sort());
});

// ── Nube simulada y addons.js de verdad, en un contexto aislado ──
function nube(){
  const filas = [];   // {id,user_id,transport_url,manifest,created_at,alias,activo,prefs_at}
  let conColumnas = true, n = 0;
  const q = (tabla) => {
    const st = {op:'select', filtros:[], or:null, payload:null, opts:null};
    const api = {
      select(){ if(st.op === 'select') st.cols = arguments[0]; else st.devolver = true; return api; },
      eq(c, v){ st.filtros.push([c, v]); return api; },
      or(expr){ st.or = expr; return api; },
      update(p){ st.op = 'update'; st.payload = p; return api; },
      upsert(p, o){ st.op = 'upsert'; st.payload = Array.isArray(p) ? p : [p]; st.opts = o; return api; },
      delete(){ st.op = 'delete'; return api; },
      then(ok, mal){ return Promise.resolve(ejecutar()).then(ok, mal); },
    };
    const pasa = f => st.filtros.every(([c, v]) => f[c] === v);
    function ejecutar(){
      if(tabla !== 'mis_addons') return {data:[], error:null};
      if(st.op === 'select'){
        if(!conColumnas && /alias|activo|prefs_at/.test(st.cols)) return {data:null, error:{code:'42703', message:'column mis_addons.alias does not exist'}};
        return {data:filas.filter(pasa).map(f => ({...f})), error:null};
      }
      if(st.op === 'upsert'){
        st.payload.forEach(p => {
          const ya = filas.find(f => f.user_id === p.user_id && f.transport_url === p.transport_url);
          if(ya){ if(!st.opts || !st.opts.ignoreDuplicates) Object.assign(ya, p); return; }
          filas.push({alias:null, activo:true, prefs_at:null, created_at:new Date(1700000000000 + (n++) * 1000).toISOString(), ...p, id:p.id || AN.nuevoId()});
        });
        return {data:null, error:null};
      }
      if(st.op === 'update'){
        if(!conColumnas) return {data:null, error:{code:'PGRST204', message:"Could not find the 'alias' column"}};
        let cand = filas.filter(pasa);
        if(st.or){ const iso = st.or.match(/prefs_at\.lt\.(.+)$/)[1]; cand = cand.filter(f => !f.prefs_at || f.prefs_at < iso); }
        cand.forEach(f => Object.assign(f, st.payload));
        return {data:cand.map(f => ({id:f.id})), error:null};
      }
      if(st.op === 'delete'){ for(let i = filas.length - 1; i >= 0; i--) if(pasa(filas[i])) filas.splice(i, 1); return {data:null, error:null}; }
    }
    return api;
  };
  return {filas, sb:{from:q}, set columnas(v){ conColumnas = v; }};
}
function aparato(cloud){
  const almacen = new Map();
  const ctx = {
    console, URL, JSON, Date, Math, Promise, Set, Map, Array, Object, String, Number, Boolean, Error, SyntaxError, setTimeout, clearTimeout,
    crypto: globalThis.crypto,
    localStorage:{getItem:k => almacen.has(k) ? almacen.get(k) : null, setItem:(k, v) => almacen.set(k, String(v)), removeItem:k => almacen.delete(k)},
    document:{getElementById:() => null, createElement:() => ({})},
    sb: cloud.sb, sesionActual: null, olvidos: 0,
  };
  ctx.window = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/addons-nucleo.js'), 'utf8'), ctx);
  // _fteOlvidarBusquedas es de fuentes.js: aquí solo se cuenta cuántas veces se pide
  vm.runInContext('function _fteOlvidarBusquedas(){ window.olvidos++; }\n' + fs.readFileSync(path.join(__dirname, '../js/addons.js'), 'utf8') +
    '\nwindow.api = {addonsLeer, addonsSync, addonsActivas, addonPrefs, addonEtiqueta, addonQuitar, _addonNueva, _addonSubirNueva, addonsGuardar};', ctx);
  ctx.renderAddons = () => {};
  vm.runInContext('renderAddons = function(){}', ctx);
  return {ctx, api:ctx.api, almacen, entrar(uid){ ctx.sesionActual = {user:{id:uid}}; vm.runInContext(`sesionActual = ${JSON.stringify({user:{id:uid}})}`, ctx); },
    salir(){ vm.runInContext('sesionActual = null', ctx); }};
}
const UID_A = '11111111-1111-4111-8111-111111111111', UID_B = '22222222-2222-4222-8222-222222222222';
function instalar(ap, url, nombre){ const e = ap.api._addonNueva(url, man(nombre)); ap.api.addonsGuardar([...ap.api.addonsLeer(), e]); return ap.api._addonSubirNueva(e).then(() => e); }
// addons.js declara sesionActual con typeof: aquí es una variable del contexto
function prep(ap){ vm.runInContext('var sesionActual = null;', ap.ctx); }

test('aceptación: dos «PeLis», renombrar, pausar, reiniciar, sincronizar con otro aparato y reactivar', async () => {
  const cloud = nube();
  const web = aparato(cloud); prep(web); web.entrar(UID_A);
  const a = await instalar(web, 'https://addon-a.test/manifest.json', 'PeLis');
  const b = await instalar(web, 'https://addon-b.test/manifest.json', 'PeLis');
  assert.strictEqual(cloud.filas.length, 2);
  assert.deepStrictEqual(cloud.filas.map(f => f.id).sort(), [a.id, b.id].sort(), 'la nube usa el mismo id');
  assert.ok(cloud.filas.every(f => !('alias' in f.manifest) && !('activo' in f.manifest)), 'el manifiesto se guarda original');
  assert.strictEqual(web.api.addonEtiqueta(a), 'PeLis 1');
  assert.strictEqual(web.api.addonEtiqueta(b), 'PeLis 2');

  await web.api.addonPrefs(a.id, {alias:'PeLis pruebas'});
  await web.api.addonPrefs(a.id, {activo:false});
  assert.ok(web.ctx.olvidos >= 1, 'pausar olvida las búsquedas guardadas');
  assert.deepStrictEqual([...web.api.addonsActivas('stream', 'movie', 'tt0013442').map(x => x.id)], [b.id], 'solo se consulta el otro');
  const filaA = cloud.filas.find(f => f.id === a.id);
  assert.strictEqual(filaA.alias, 'PeLis pruebas'); assert.strictEqual(filaA.activo, false);

  // «Reiniciar»: otro aparato con el almacenamiento vacío (la tele, o el móvil) sincroniza y ve lo mismo
  const tele = aparato(cloud); prep(tele); tele.entrar(UID_A);
  await tele.api.addonsSync();
  const enTele = tele.api.addonsLeer();
  assert.strictEqual(enTele.find(x => x.id === a.id).activo, false);
  assert.strictEqual(tele.api.addonEtiqueta(enTele.find(x => x.id === a.id)), 'PeLis pruebas');

  // Reactivar en el otro aparato: conserva id, alias y datos
  await tele.api.addonPrefs(a.id, {activo:true});
  await web.api.addonsSync();
  const enWeb = web.api.addonsLeer().find(x => x.id === a.id);
  assert.strictEqual(enWeb.activo, true); assert.strictEqual(enWeb.alias, 'PeLis pruebas'); assert.strictEqual(enWeb.url, a.url);
  assert.strictEqual(web.api.addonsActivas('stream', 'movie', 'tt0013442').length, 2);
});

test('cambiar de usuario no muestra los addons ni las preferencias del anterior', async () => {
  const cloud = nube();
  const ap = aparato(cloud); prep(ap); ap.entrar(UID_A);
  const a = await instalar(ap, 'https://addon-a.test/manifest.json', 'PeLis');
  await ap.api.addonPrefs(a.id, {alias:'Privado de A', activo:false});
  ap.salir();
  assert.strictEqual(ap.api.addonsLeer().length, 0, 'sin sesión no se ve la lista de A');
  ap.entrar(UID_B);
  assert.strictEqual(ap.api.addonsLeer().length, 0, 'B no ve la lista de A');
  await ap.api.addonsSync();
  assert.strictEqual(ap.api.addonsLeer().length, 0, 'ni después de sincronizar');
  assert.strictEqual(cloud.filas.filter(f => f.user_id === UID_B).length, 0, 'lo de A no se sube a B');
  ap.entrar(UID_A); await ap.api.addonsSync();
  const vuelta = ap.api.addonsLeer();
  assert.strictEqual(vuelta.length, 1); assert.strictEqual(vuelta[0].alias, 'Privado de A'); assert.strictEqual(vuelta[0].activo, false);
});

test('lo quitado en otro aparato no resucita con una caché antigua', async () => {
  const cloud = nube();
  const web = aparato(cloud); prep(web); web.entrar(UID_A);
  const a = await instalar(web, 'https://addon-a.test/manifest.json', 'A');
  await instalar(web, 'https://addon-b.test/manifest.json', 'B');
  const movil = aparato(cloud); prep(movil); movil.entrar(UID_A); await movil.api.addonsSync();
  await movil.api.addonQuitar(a.id);
  assert.strictEqual(cloud.filas.length, 1);
  await web.api.addonsSync();   // la web aún tenía A guardado
  assert.strictEqual(cloud.filas.length, 1, 'no se vuelve a subir');
  assert.deepStrictEqual([...web.api.addonsLeer().map(x => x.nombre)], ['B']);
});

test('sin columnas en la nube (migración sin aplicar): todo sigue funcionando y la pausa queda «sin sincronizar»', async () => {
  const cloud = nube(); cloud.columnas = false;
  const ap = aparato(cloud); prep(ap); ap.entrar(UID_A);
  const a = await instalar(ap, 'https://addon-a.test/manifest.json', 'A');
  await ap.api.addonsSync();
  assert.strictEqual(ap.api.addonsLeer()[0].activo, true, 'una cuenta antigua sin preferencias: todo activo');
  await ap.api.addonPrefs(a.id, {activo:false});
  await ap.api.addonsSync();
  const x = ap.api.addonsLeer()[0];
  assert.strictEqual(x.activo, false, 'la pausa se conserva en el aparato');
  assert.strictEqual(x.prefsPend, true, 'y se distingue de un cambio confirmado');
  assert.strictEqual(ap.ctx.window._addonsPrefsNube, false);
});

test('al reconectar no se pisa una edición remota más reciente', async () => {
  const cloud = nube();
  const web = aparato(cloud); prep(web); web.entrar(UID_A);
  const a = await instalar(web, 'https://addon-a.test/manifest.json', 'A');
  // edición local «sin conexión» (antigua)…
  web.api.addonsGuardar(AN.editarPrefs(web.api.addonsLeer(), a.id, {alias:'Antiguo'}, Date.parse('2027-01-01T10:00:00Z')));
  // …y otra más reciente hecha en la tele
  Object.assign(cloud.filas[0], {alias:'Nuevo de la tele', prefs_at:'2027-01-02T10:00:00.000Z'});
  await web.api.addonsSync();
  assert.strictEqual(web.api.addonsLeer()[0].alias, 'Nuevo de la tele');
  assert.strictEqual(cloud.filas[0].alias, 'Nuevo de la tele');
  // y al revés: la local más nueva se sube
  web.api.addonsGuardar(AN.editarPrefs(web.api.addonsLeer(), a.id, {alias:'Más nuevo'}, Date.parse('2027-01-03T10:00:00Z')));
  await web.api.addonsSync();
  assert.strictEqual(cloud.filas[0].alias, 'Más nuevo');
  assert.strictEqual(web.api.addonsLeer()[0].prefsPend, false);
});

test('un upsert antiguo (solo manifest) no revierte la pausa', async () => {
  const cloud = nube();
  const web = aparato(cloud); prep(web); web.entrar(UID_A);
  const a = await instalar(web, 'https://addon-a.test/manifest.json', 'A');
  await web.api.addonPrefs(a.id, {activo:false});
  // lo que hacía la versión anterior: upsert de {user_id, transport_url, manifest}
  await cloud.sb.from('mis_addons').upsert({user_id:UID_A, transport_url:a.url, manifest:{nombre:'A', resources:RES}}, {onConflict:'user_id,transport_url'});
  assert.strictEqual(cloud.filas[0].activo, false);
});
