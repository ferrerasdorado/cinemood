// Arnés de VideoMood: carga los scripts de verdad (js/videomood*.js) en un contexto aislado, con un DOM mínimo,
// localStorage en memoria, reloj controlado y un reproductor de YouTube simulado que habla por postMessage
// como el iframe real (onReady, infoDelivery con playerState, onStateChange, onError, onAutoplayBlocked).
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const RAIZ = path.join(__dirname, '..');
const YT = 'https://www.youtube-nocookie.com';

function crear({ raiz = RAIZ, scripts = ['videomood-control.js', 'videomood.js', 'videomood-jukebox.js', 'videomood-canal.js'].filter(f => fs.existsSync(path.join(raiz, 'js', f))), ls = null, clips = null, visible = true, online = true } = {}) {
  // ── reloj ──
  let ahora = 1_800_000_000_000, nT = 0; const tiempos = new Map();
  const setTimeout_ = (f, ms = 0) => { const id = ++nT; tiempos.set(id, { f, t: ahora + Math.max(0, ms) }); return id; };
  const clearTimeout_ = id => { tiempos.delete(id); };
  const setInterval_ = (f, ms) => { const id = ++nT; const x = { f, t: ahora + ms, cada: ms }; tiempos.set(id, x); return id; };
  function avanzar(ms) {
    const fin = ahora + ms;
    for (;;) {
      let sig = null, sid = 0;
      for (const [id, x] of tiempos) if (x.t <= fin && (!sig || x.t < sig.t)) { sig = x; sid = id; }
      if (!sig) break;
      ahora = sig.t;
      if (sig.cada) sig.t += sig.cada; else tiempos.delete(sid);
      sig.f();
    }
    ahora = fin;
  }

  // ── DOM mínimo ──
  const porId = new Map(), oyentesVentana = {}, oyentesDoc = {};
  class El {
    constructor(tag) { this.tagName = String(tag).toUpperCase(); this._html = ''; this.textContent = ''; this.dataset = {}; this.style = {}; this.attrs = {}; this.hijos = []; this.padre = null; this._oy = {}; this.scrollTop = 0; this.hidden = false;
      const s = new Set(); this.classList = { add: (...c) => c.forEach(x => s.add(x)), remove: (...c) => c.forEach(x => s.delete(x)), toggle: (c, v) => { const on = v === undefined ? !s.has(c) : !!v; on ? s.add(c) : s.delete(c); return on; }, contains: c => s.has(c) };
      if (this.tagName === 'IFRAME') { const fr = this; this.contentWindow = { postMessage(m) { fr.recibidos.push(typeof m === 'string' ? JSON.parse(m) : m); } }; this.recibidos = []; this._src = ''; }
    }
    get id() { return this.attrs.id || ''; }
    set id(v) { this.attrs.id = v; porId.set(v, this); }
    get src() { return this._src; }
    set src(v) { this._src = v; if (this.tagName === 'IFRAME' && /\/embed\//.test(v)) { this.cargas = (this.cargas || 0) + 1; H.iframes.push({ fr: this, src: v }); } }
    get innerHTML() { return this._html; }
    set innerHTML(v) { this._html = String(v); for (const m of this._html.matchAll(/<(\w+)[^>]*\sid="([^"]+)"/g)) { const e = new El(m[1]); e.id = m[2]; e.padre = this; if (e.tagName === 'IFRAME') { const s = /src="([^"]*)"/.exec(m[0]); if (s) e.src = s[1]; } } }
    get childElementCount() { return this._html ? 1 : 0; }
    setAttribute(k, v) { if (k === 'id') this.id = v; else this.attrs[k] = v; }
    getAttribute(k) { return this.attrs[k]; }
    addEventListener(t, f) { (this._oy[t] ||= []).push(f); }
    removeEventListener(t, f) { this._oy[t] = (this._oy[t] || []).filter(x => x !== f); }
    disparar(t, e = {}) { (this._oy[t] || []).forEach(f => f({ target: this, ...e })); }
    prepend(e) { return this.appendChild(e); }
    appendChild(e) { e.padre = this; this.hijos.push(e); if (e.id) porId.set(e.id, e); return e; }
    insertAdjacentHTML(_, h) { this._html += h; for (const m of String(h).matchAll(/<(\w+)[^>]*\sid="([^"]+)"/g)) { const e = new El(m[1]); e.id = m[2]; } }
    remove() { this.quitado = true; if (this.id && porId.get(this.id) === this) porId.delete(this.id); if (this.padre) this.padre.hijos = this.padre.hijos.filter(x => x !== this); }
    replaceWith(e) { const p = this.padre; this.remove(); if (p) p.appendChild(e); else if (e.id) porId.set(e.id, e); }
    querySelector(sel) { const m = /#([\w-]+)/.exec(sel); if (m && sel.trim().split(/\s+/).length === 1) return porId.get(m[1]) || null; if (/\.vmv-pant$/.test(sel)) return H.pant(); if (/\.vmv-bot$/.test(sel)) return H.dummy; return null; }
    querySelectorAll() { return []; }
    closest() { return null; }
    focus() {}
  }
  const dummy = new El('div');
  const body = new El('body');
  const document = {
    body, visibilityState: visible ? 'visible' : 'hidden',
    getElementById: id => porId.get(id) || null,
    createElement: t => new El(t),
    querySelector: sel => { const m = /^#([\w-]+)$/.exec(sel.trim()); if (m) return porId.get(m[1]) || null; if (/\.vmv-pant$/.test(sel)) return H.pant(); if (/\.vmv-bot$/.test(sel)) return dummy; if (/vm-fiesta-bt/.test(sel)) return null; return null; },
    querySelectorAll: () => [],
    addEventListener: (t, f) => { (oyentesDoc[t] ||= []).push(f); },
  };
  // elementos que VideoMood espera encontrar en index.html
  for (const id of ['p-video-lista', 'vml-tit', 'vml-modos', 'vml-lista', 'vm-dial', 'vm-cuerpo']) { const e = new El('div'); e.id = id; }

  // ── almacenamiento ──
  const datos = ls || new Map();
  const localStorage = { get length() { return datos.size; }, key: i => [...datos.keys()][i] ?? null, getItem: k => datos.has(k) ? datos.get(k) : null, setItem: (k, v) => { datos.set(k, String(v)); }, removeItem: k => { datos.delete(k); }, clear: () => datos.clear() };

  const avisos = [], subidas = [], abiertas = [];
  const historial = { state: null, pushState(s) { this.state = s; }, back() { this.state = null; } };
  const window = {};
  const navigator_ = { onLine: online };
  const ctx = {
    window, document, localStorage, history: historial, navigator: navigator_,
    location: { origin: 'https://cinemood.es', hostname: 'cinemood.es', href: 'https://cinemood.es/' },
    setTimeout: setTimeout_, clearTimeout: clearTimeout_, setInterval: setInterval_, clearInterval: clearTimeout_,
    Date: class extends Date { constructor(...a) { if (a.length) super(...a); else super(ahora); } static now() { return ahora; } },
    console, JSON, Math, Map, Set, Promise, Intl, Array, Object, String, Number, RegExp, Error, encodeURIComponent, parseInt, isFinite,
    fetch: async () => ({ ok: true, json: async () => H.catalogo }),
    // lo que VideoMood toma de la app
    _AUI: { corazon: '' }, _CASA_ICO: { lista: '' }, _CASA: {}, _CASA_DE: {}, _CASA_TAB: {}, _TAB_DE_PANTALLA: {}, _CASA_DETALLE: new Set(), _CASA_BARRA: {}, _CASA_PINTA: {},
    _tabActualizar: () => {}, irA: () => {}, _casa: '', _casaPerfil: () => {}, casaSalir: () => {}, _saludo: () => 'Hola',
    auFilaCab: t => `<h2>${t}</h2>`, auDial: () => {}, auPerezosa: () => {}, _animo: () => '',
    _escHtml: s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    _auIco: () => '', _aviso: t => avisos.push(t),
    sesionActual: { user: { id: 'u1' } }, perfilActivo: 'p1',
    sb: { from: () => ({ upsert: async fila => { subidas.push(fila); return {}; } }) },
    open: (u) => { abiertas.push(u); },
  };
  ctx._lsPerfil = k => `cm:p:${ctx.sesionActual?.user?.id || 'anon'}:${ctx.perfilActivo || '-'}:${k}`;
  ctx.auLeer = (k, d) => { try { const v = JSON.parse(localStorage.getItem(ctx._lsPerfil('au:' + k))); return v == null ? d : v; } catch (e) { return d; } };
  ctx.auGuardar = (k, v) => { localStorage.setItem(ctx._lsPerfil('au:' + k), JSON.stringify(v)); };
  window.addEventListener = (t, f) => { (oyentesVentana[t] ||= []).push(f); };
  window.removeEventListener = (t, f) => { oyentesVentana[t] = (oyentesVentana[t] || []).filter(x => x !== f); };
  window.open = ctx.open;
  ctx.addEventListener = window.addEventListener; ctx.removeEventListener = window.removeEventListener;
  Object.setPrototypeOf(window, null);
  vm.createContext(ctx);
  // window y el ámbito global son el mismo objeto, como en el navegador
  vm.runInContext('window = globalThis;', ctx);

  const H = {
    ctx, avisos, subidas, abiertas, iframes: [], dummy, localStorage, datos,
    catalogo: null,
    get ahora() { return ahora; },
    avanzar,
    pant() { const z = porId.get('vm-ver'); return z ? (z._pant ||= (() => { const p = new El('div'); p.padre = z; return p; })()) : null; },
    // el iframe de YouTube que hay ahora en pantalla
    fr() { const f = porId.get('vm-fr'); return f && !f.quitado ? f : null; },
    // lo que YouTube enviaría desde un iframe concreto (por defecto, el actual)
    yt(evento, info, fr = H.fr(), origen = YT) {
      const e = { source: fr && fr.contentWindow, origin: origen, data: JSON.stringify({ event: evento, info, id: 1, channel: 'widget' }) };
      (oyentesVentana.message || []).forEach(f => f(e));
    },
    estado(st, fr) { H.yt('infoDelivery', { playerState: st, currentTime: st === 1 ? 3 : 0 }, fr); H.yt('onStateChange', st, fr); },
    cargar(fr = H.fr()) { fr.disparar('load'); H.yt('onReady', null, fr); },
    verVisibilidad(v) { document.visibilityState = v ? 'visible' : 'hidden'; (oyentesDoc.visibilitychange || []).forEach(f => f({})); },
    red(v) { navigator_.onLine = v; (oyentesVentana[v ? 'online' : 'offline'] || []).forEach(f => f({})); },
    leer: k => ctx.auLeer(k, null),
    run: c => vm.runInContext(c, ctx),
  };
  H.catalogo = clips || catalogoPrueba();
  for (const f of scripts) vm.runInContext(fs.readFileSync(path.join(raiz, 'js', f), 'utf8'), ctx, { filename: f });
  return H;
}

// Catálogo pequeño con el formato de datos/videomood.json
function catalogoPrueba() {
  const artistas = ['Artista A', 'Artista B', 'Artista C', 'Artista D', 'Artista E', 'Artista F', 'Artista G', 'Artista H'];
  const id = n => ('vid' + String(n).padStart(8, '0')).slice(0, 11);
  const clips = [];
  for (let i = 0; i < 40; i++) clips.push([id(i), 'Canción ' + i, i % 8, 1990 + i % 30, 1, 1, 2, 7, 0, 200]);
  // misma canción publicada dos veces (alternativas) para la canción 0 y la 1
  clips.push([id(100), 'Canción 0 (Official Video)', 0, 1990, 1, 1, 2, 8, 0, 204]);
  clips.push([id(101), 'Canción 0', 0, 1990, 1, 1, 2, 6, 0, 0]);
  clips.push([id(102), 'Canción 0 (Live)', 0, 1990, 1, 1, 2, 6, 0, 260]);
  clips.push([id(103), 'Canción 1', 1, 1991, 1, 1, 2, 6, 0, 320]);   // duración muy distinta: dudosa
  return { artistas, clips, joyas: [], sets: [], listas: [] };
}

module.exports = { crear, catalogoPrueba, YT, idDe: n => ('vid' + String(n).padStart(8, '0')).slice(0, 11) };
