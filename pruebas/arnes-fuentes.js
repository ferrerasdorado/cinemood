// Arnés compartido de las pruebas de addons: addons.js, nas.js (_hashDeFuente) y fuentes.js de verdad en un contexto aislado,
// con fetch simulado por dirección. No hace peticiones reales.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const H = n => n.toString(16).padStart(40, '0');   // hash ficticio
const fila = (h, extra) => ({infoHash:H(h), name:'Prueba', title:'Pelicula.Prueba.1922.1080p\n👤 10 💾 1.2 GB', ...extra});

// Contexto aislado con addons.js, nas.js (_hashDeFuente) y fuentes.js de verdad; fetch simulado por dirección
function entorno(respuestas){
  const almacen = new Map(), llamadas = [], modos = [];
  const elemento = () => ({canPlayType:() => '', addEventListener(){}, classList:{add(){}, remove(){}, contains:() => false}, style:{}});
  const ctx = {
    console, URL, JSON, Date, Math, Promise, Set, Map, Array, Object, String, Number, Boolean, Error, SyntaxError, TypeError,
    setTimeout, clearTimeout, AbortController, crypto: globalThis.crypto, performance,
    localStorage:{getItem:k => almacen.has(k) ? almacen.get(k) : null, setItem:(k, v) => almacen.set(k, String(v)), removeItem:k => almacen.delete(k)},
    document:{getElementById:() => null, createElement:elemento, addEventListener(){}, querySelector:() => null, body:{style:{}}},
    navigator:{userAgent:'node', platform:'node', maxTouchPoints:0}, screen:{width:1280, height:800},
    requestAnimationFrame: f => setTimeout(f, 0),
    fetch(url, opts){
      llamadas.push(url); modos.push(opts && opts.cache);
      const clave = Object.keys(respuestas).find(k => url.includes(k));
      const r = respuestas[clave];
      return typeof r === 'function' ? r(opts, url) : Promise.resolve(r);
    },
  };
  ctx.window = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext('var sesionActual = null; var sb = null;', ctx);
  for(const f of ['js/addons-nucleo.js', 'js/addons.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), ctx);
  // de nas.js solo hace falta _hashDeFuente
  const nas = fs.readFileSync(path.join(__dirname, '../js/nas.js'), 'utf8');
  vm.runInContext(nas.match(/const _HASH_TORRENT[^\n]*\n/)[0] + nas.match(/function _hashDeFuente\(s\)\{[\s\S]*?\n    \}\n/)[0], ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/fuentes.js'), 'utf8') +
    '\nwindow.api = {_fteBuscarEn, _fteOlvidarBusquedas, _fetchAddon, addonsDiagLeer, addonsDiagDe, addonsDiagBorrar, ADDON_MS, ADDON_MS_REINTENTO, _fteRecuento};', ctx);
  return {api:ctx.api, llamadas, modos, ctx, ls:ctx.localStorage};
}
const ok = (streams, headers) => ({ok:true, status:200, headers:{get:k => (headers||{})[k] || null}, text:async () => JSON.stringify({streams})});
const http = (status, headers) => ({ok:false, status, headers:{get:k => (headers||{})[k] || null}, text:async () => ''});
const colgado = opts => new Promise((_, mal) => opts.signal.addEventListener('abort', () => mal(Object.assign(new Error('abort'), {name:'AbortError'}))));
const addon = (id, host) => ({id, nombre:host, url:`https://${host}/manifest.json`, resources:[{name:'stream', types:['movie'], idPrefixes:['tt']}]});
const CTX = {tipo:'movie', tmdbId:1};
const esperar = b => new Promise(ok => { const f = () => b.pend ? setTimeout(f, 5) : ok(); f(); });


module.exports = {H, fila, entorno, ok, http, colgado, addon, CTX, esperar};
