// CineMood · FiestaMood: concurso de cine en grupo. La tele hace de presentador y cada móvil de pulsador.
//
//  · Tele (fiesta.html): crea una sala con un código, enseña el QR y lleva toda la partida.
//  · Móvil (fiesta.html?sala=CODIGO): entra con un nombre y un color; responde desde ahí.
//  · Se hablan por un canal en tiempo real de Supabase (fiesta-CODIGO), sin cuenta y sin guardar nada.
//    La tele manda «estado» cada vez que algo cambia; los móviles mandan «pulsar» y «respuesta».
//    La tele es la única que sabe la respuesta buena hasta que la enseña, y cuenta los tiempos con su reloj.
//  · Las preguntas están en fiesta/peliculas/*.json y fiesta/series/*.json (formato compacto:
//    t tipo, p pregunta, d dificultad, m media, x texto, o opciones, c correcta, r respuesta, k carteles, e explicación).

(() => {
  const SB_URL = 'https://qdkoksbclukpdvhgrucg.supabase.co';
  const SB_KEY = 'sb_publishable_mEC3C3ZxRmSk8EKSm0HTSw_73a4bOMt';
  const sb = supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'fiesta-anonimo' } });

  const CATS = [
    { k: 'cartel', n: 'El cartel', p: 1, s: 1, pulsador: 1 },
    { k: 'fotograma', n: 'El fotograma', p: 1, s: 1 },
    { k: 'frase', n: 'La frase', p: 1 },
    { k: 'banda-sonora', n: 'La banda sonora', p: 1, pulsador: 1 },
    { k: 'reparto', n: 'El reparto', p: 1, s: 1 },
    { k: 'personaje', n: 'El personaje', p: 1, s: 1 },
    { k: 'antes-despues', n: '¿Antes o después?', p: 1, s: 1 },
    { k: 'anio', n: 'El año', p: 1, s: 1 },
    { k: 'director', n: 'El director', p: 1 },
    { k: 'creador', n: 'El creador', s: 1 },
    { k: 'taquilla', n: 'La taquilla', p: 1 },
    { k: 'nota', n: 'La nota', p: 1, s: 1 },
    { k: 'oscar', n: 'El Óscar', p: 1 },
    { k: 'sinopsis', n: 'La sinopsis', p: 1, s: 1 },
    { k: 'intruso', n: 'El intruso', p: 1 },
    { k: 'saga', n: 'La saga', p: 1 },
    { k: 'trailer', n: 'El tráiler', p: 1, s: 1 }
  ];
  const FAVORITAS = ['cartel', 'frase', 'banda-sonora', 'reparto', 'antes-despues', 'trailer', 'fotograma', 'anio', 'personaje', 'creador', 'oscar', 'director', 'nota', 'sinopsis', 'taquilla', 'intruso', 'saga'];
  const PARTIDAS = [{ k: 'rapida', n: 'Rápida', r: 3 }, { k: 'normal', n: 'Normal', r: 5 }, { k: 'larga', n: 'Larga', r: 8 }];
  const TIPOS = ['Películas', 'Series', 'Las dos'];
  const POR_RONDA = 5, MAX_JUGADORES = 8;
  const OPS = ['#E5484D', '#3E8EF7', '#F5B83D', '#3ECF8E'];
  const FORMAS = [
    '<svg viewBox="0 0 24 24"><path d="M12 3l10 18H2z"/></svg>',
    '<svg viewBox="0 0 24 24"><path d="M12 2l10 10-10 10L2 12z"/></svg>',
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>',
    '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>'
  ];
  const COLORES = ['#E5484D', '#3E8EF7', '#F5B83D', '#3ECF8E', '#A66BFF', '#FF7AB6', '#2CD4D9', '#FF9F43'];
  const ANIO_MIN = 1920, ANIO_MAX = new Date().getFullYear();

  const app = document.getElementById('app');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const azar = (l) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const despierto = () => { try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch (e) {} };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') despierto(); });
  // todo lo que llega de otro móvil o de la tele se valida antes de pintarlo
  const COLOR_OK = /^#[0-9a-f]{6}$/i, ID_OK = /^j[a-z0-9]{1,16}$/, TK_OK = /^[a-z0-9]{8,32}$/;
  const num = (n) => typeof n === 'number' ? n : (typeof n === 'string' && n.trim() !== '' ? +n : NaN);
  const entero = (n, d = 0) => { const x = num(n); return Number.isFinite(x) ? Math.round(x) : d; };
  const colorDe = (c, otro = '#888888') => typeof c === 'string' && COLOR_OK.test(c) ? c : otro;
  const nombreDe = (n) => (typeof n === 'string' || typeof n === 'number' ? String(n) : '').replace(/\s+/g, ' ').trim().slice(0, 14) || 'Jugador';
  const inicial = (n) => esc((typeof n === 'string' && n.trim() ? n.trim() : '?').charAt(0).toUpperCase());
  const ficha = (j, extra = '') => `<span class="ava" style="--c:${colorDe(j.color)}">${inicial(j.nombre)}</span><span class="nom">${esc(j.nombre)}</span>${extra}`;
  const versionDatos = () => encodeURIComponent(document.documentElement.dataset.v || '1');

  // ─── aviso de «sin conexión» común a la tele, al móvil que lleva la partida y a los jugadores ───
  let saliendo = false;
  window.addEventListener('beforeunload', () => { saliendo = true; });
  window.addEventListener('pagehide', () => { saliendo = true; });
  const caidas = new Map();
  function avisoRed(clave, caido, reintentar) {
    if (saliendo) return;
    if (caido) caidas.set(clave, reintentar); else caidas.delete(clave);
    document.documentElement.classList.toggle('sin-red', caidas.size > 0);
    let el = document.getElementById('f-sinred');
    if (!caidas.size) { if (el) el.remove(); return; }
    if (el) return;
    el = document.createElement('div'); el.id = 'f-sinred'; el.className = 'f-sinred'; el.setAttribute('role', 'alert');
    el.innerHTML = '<span>Sin conexión con la sala</span><button type="button">Reintentar</button>';
    const b = el.querySelector('button');
    b.onclick = () => {
      b.disabled = true; b.textContent = 'Conectando…';
      [...caidas.values()].forEach((f) => { try { f && f(); } catch (e) {} });
      setTimeout(() => { b.disabled = false; b.textContent = 'Reintentar'; }, 4000);
    };
    document.body.appendChild(el);
    if (document.documentElement.classList.contains('es-tele')) b.focus({ preventScroll: true });
  }
  // quita un canal y se asegura de que el cliente lo olvida, para poder abrir otro con el mismo nombre
  function quitarCanal(cliente, c) {
    if (!c) return Promise.resolve();
    const quitar = Promise.resolve().then(() => cliente.removeChannel(c)).catch(() => {});
    return Promise.race([quitar, new Promise((r) => setTimeout(r, 2500))]).then(() => {
      try { const l = cliente.getChannels(), k = l.indexOf(c); if (k >= 0) l.splice(k, 1); } catch (e) {}
    });
  }
  const modoDe = (q, cat) => (cat && cat.pulsador && q.t === 'opciones') ? 'pulsador' : q.t;
  const duracion = (q, modo) => modo === 'pulsador' ? 30000 : q.t === 'orden' ? 30000 : (q.m && q.m.youtube) ? 25000 : (q.x && q.x.length > 160) ? 25000 : 20000;

  // ─── el móvil que lleva la partida (solo móviles) guarda la sala en este aparato: si recarga, sigue donde iba ───
  const MOTOR_K = 'fiesta:motor', MOTOR_VIDA = 6 * 3600e3, CARGA_MS = 15000;
  function motorGuardado(codigo) {
    const g = ls.get(MOTOR_K, null);
    if (!g || typeof g !== 'object' || g.codigo !== codigo || !TK_OK.test(g.tk || '') || !(Date.now() - entero(g.t, 0) < MOTOR_VIDA)) return null;
    const l = ls.get(MOTOR_K + ':rondas', null);
    g.rondas = l && l.codigo === codigo && Array.isArray(l.l) ? l.l : [];
    return g;
  }
  function olvidarMotor() { try { localStorage.removeItem(MOTOR_K); localStorage.removeItem(MOTOR_K + ':rondas'); } catch (e) {} }

  const params = new URLSearchParams(location.search);
  const sala = (params.get('sala') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  const esMovil = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
  const guardado = sala && params.get('motor') === '1' ? motorGuardado(sala) : null;
  if (guardado) reanudarMotor(guardado);
  else if (sala && params.get('motor') === '1') { olvidarMotor(); history.replaceState(null, '', location.pathname); if (esMovil) inicioMovil(); else tele(); }   // la sala ya caducó
  else if (sala) movil(sala); else if (esMovil) inicioMovil(); else tele();

  // ─── móvil sin sala: crear una (el móvil lleva la partida y juega) o unirse con el código ───
  function inicioMovil() {
    document.documentElement.classList.add('es-movil');
    app.className = 'movil';
    app.innerHTML = `
      <div class="m-unirse">
        <h1 class="marca">Fiesta<b>Mood</b></h1>
        <button type="button" class="m-entrar" id="m-crear">Crear sala</button>
        <div class="m-o"><span>o</span></div>
        <input id="m-codigo" class="m-input centro" maxlength="4" autocapitalize="characters" autocomplete="off" enterkeyhint="go" placeholder="Código">
        <button type="button" class="m-sec ancho" id="m-unir">Unirme</button>
        <a class="m-volver" href="./">CineMood</a>
        <div class="f-tmdb">Datos e imágenes: TMDB</div>
      </div>`;
    const inp = document.getElementById('m-codigo');
    const unir = () => { const c = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length < 4) { inp.focus(); return; } history.replaceState(null, '', '?sala=' + c); movil(c); };
    document.getElementById('m-unir').onclick = unir;
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') unir(); });
    document.getElementById('m-crear').onclick = () => {
      desbloquearAudio();
      let repintar = () => {};
      const motor = tele({ sinPantalla: true, alCambiar: () => repintar() });
      history.replaceState(null, '', '?sala=' + motor.codigo + '&motor=1');   // si el móvil recarga, sigue siendo esta sala
      repintar = movil(motor.codigo, { motor });
    };
  }
  function reanudarMotor(g) {
    document.documentElement.classList.add('es-movil');
    let repintar = () => {};
    const motor = tele({ sinPantalla: true, alCambiar: () => repintar(), reanudar: g });
    repintar = movil(motor.codigo, { motor, reanudar: true });
  }

  // ─── audio en el móvil: se desbloquea con el primer toque y se reutiliza ───
  let audioM = null;
  function desbloquearAudio() {
    if (audioM) return;
    audioM = new Audio();
    const n = 800, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o, t) => [...t].forEach((c, i) => { b[o + i] = c.charCodeAt(0); });
    w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
    let txt = ''; b.forEach((x) => { txt += String.fromCharCode(x); });
    audioM.src = 'data:audio/wav;base64,' + btoa(txt);
    audioM.play().then(() => audioM.pause()).catch(() => {});
  }

  // ═════════════════════════════════ TELE ═════════════════════════════════
  function tele(op = {}) {
    const sinPantalla = !!op.sinPantalla, raiz = sinPantalla ? document.createElement('div') : app, R = sinPantalla ? op.reanudar || null : null;
    if (!sinPantalla) document.documentElement.classList.add('es-tele');
    const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const codigo = R ? R.codigo : Array.from({ length: 4 }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join('');
    const enlace = `${location.origin}${location.pathname.replace(/[^/]*$/, '')}fiesta.html?sala=${codigo}`;
    const G = {
      fase: 'sala', tipo: ls.get('fiesta:tipo', 0), partida: 'normal', elegidas: [], jugadores: new Map(),
      rondas: [], r: 0, i: 0, q: null, modo: '', dura: 0, fin: 0, restante: 0, respuestas: new Map(), bloqueados: new Set(), tarde: new Map(),
      pul: null, res: null, timer: null, paso: null, seq: 0, cache: {}, intento: 0, fallo: ''
    };
    let guardarT = null, ultimoGuardado = 0, cerrada = false;   // guardado en el aparato (solo móviles, ver guardar())
    const disponibles = () => CATS.filter((c) => G.tipo === 0 ? c.p : G.tipo === 1 ? c.s : true);
    const elegirPartida = (k) => {
      G.partida = k; const n = PARTIDAS.find((p) => p.k === k).r, disp = disponibles().map((c) => c.k);
      G.elegidas = FAVORITAS.filter((x) => disp.includes(x)).slice(0, n);
    };
    elegirPartida('normal');

    // ficha de esta sesión: va en la presencia y en cada «estado»; los móviles solo hacen caso a esta tele
    // (si el móvil que lleva la partida recarga, conserva la suya: los jugadores siguen escuchándole sin cambiar nada)
    const token = R ? R.tk : (() => { try { return Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) => b.toString(16).padStart(2, '0')).join(''); } catch (e) { return (Math.random().toString(36).slice(2) + Date.now().toString(36)).slice(0, 24); } })();
    if (R) recuperar(R);
    let canal = null, unido = false;
    function abrirCanal() {
      const c = sb.channel('fiesta-' + codigo, { config: { broadcast: { self: false }, presence: { key: 'tele' } } });
      canal = c; unido = false;
      c
        .on('presence', { event: 'sync' }, () => {
          if (canal !== c) return;
          const est = c.presenceState(), vistos = new Set();
          for (const [id, l] of Object.entries(est)) {
            if (id === 'tele' || !ID_OK.test(id)) continue;
            const p = (Array.isArray(l) && l[0]) || {}; vistos.add(id);
            const j = G.jugadores.get(id);
            if (j) { j.online = true; if (p.nombre) j.nombre = nombreDe(p.nombre); if (p.color) j.color = colorDe(p.color, j.color); }
            else if (G.jugadores.size >= MAX_JUGADORES || G.fase !== 'sala') continue;
            else G.jugadores.set(id, { id, nombre: nombreDe(p.nombre), color: colorDe(p.color, COLORES[G.jugadores.size % COLORES.length]), puntos: 0, online: true });
          }
          for (const j of G.jugadores.values()) j.online = vistos.has(j.id);
          if (G.fase === 'sala') for (const [id, j] of [...G.jugadores]) if (!j.online) G.jugadores.delete(id);
          if (G.fase === 'pregunta' || G.fase === 'resultado') pintarLado(); else pintar();
          enviar();
        })
        .on('broadcast', { event: 'hola' }, () => enviar())
        .on('broadcast', { event: 'pulsar' }, ({ payload }) => payload && pulsar(payload.id, payload.n))
        .on('broadcast', { event: 'respuesta' }, ({ payload }) => payload && typeof payload === 'object' && responder(payload))
        .subscribe((s) => {
          if (canal !== c) return;
          if (s === 'SUBSCRIBED') { unido = true; avisoRed('tele', false); c.track({ tele: 1, tk: token }); enviar(); }
          else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') { unido = false; avisoRed('tele', true, reabrirCanal); }
        });
    }
    function reabrirCanal() { const viejo = canal; canal = null; quitarCanal(sb, viejo).then(abrirCanal); }
    abrirCanal();

    // ─── estado público: nunca lleva la respuesta buena antes de enseñarla ───
    let envioPend = null, ultimoEnvio = 0;
    function enviar() {
      const ahora = Date.now(), hueco = 250 - (ahora - ultimoEnvio);
      if (hueco > 0) { if (!envioPend) envioPend = setTimeout(() => { envioPend = null; enviar(); }, hueco); return; }
      guardar();
      if (!canal || !unido) return;   // al conectar se manda el estado entero
      ultimoEnvio = ahora;
      const q = G.q, ronda = G.rondas[G.r];
      const e = { fase: G.fase === 'fallo' ? 'sala' : G.fase, seq: ++G.seq, tk: token, tabla: tabla().map(({ id, nombre, color, puntos }) => ({ id, nombre, color, puntos })) };
      if (ronda) Object.assign(e, { ronda: G.r + 1, rondas: G.rondas.length, cat: ronda.cat.n, i: G.i + 1, n: ronda.preguntas.length });
      if (q && (G.fase === 'pregunta' || G.fase === 'resultado')) {
        e.q = { t: q.t, modo: G.modo, o: q.o || null, p: q.p, min: ANIO_MIN, max: ANIO_MAX };
        if (sinPantalla) Object.assign(e.q, { m: q.m || null, x: q.x || null, k: q.k || null, w: G.fase === 'resultado' ? q.w || null : null });
        e.quedan = G.fase === 'pregunta' ? quedan() : 0; e.dura = G.dura;
        e.resp = [...G.respuestas.keys()]; e.bloq = [...G.bloqueados];
        if (G.pul) e.pul = { id: G.pul.id, nombre: (G.jugadores.get(G.pul.id) || {}).nombre || '', quedan: Math.max(0, G.pul.hasta - Date.now()) };
        if (G.tarde.size) e.tarde = Object.fromEntries(G.tarde);
        if (G.fase === 'resultado') e.res = G.res;
      }
      canal.send({ type: 'broadcast', event: 'estado', payload: e });
    }
    const tabla = () => [...G.jugadores.values()].sort((a, b) => b.puntos - a.puntos || a.nombre.localeCompare(b.nombre));
    const quedan = () => G.pul ? G.restante : Math.max(0, G.fin - Date.now());

    // ─── preguntas ───
    // si una lista no llega (sin red, error o se queda colgada más de 15 s) falla, y no se guarda: «Reintentar» la vuelve a pedir
    function cargar(dir, k) {
      const clave = dir + '/' + k;
      if (!G.cache[clave]) {
        const corte = typeof AbortController === 'function' ? new AbortController() : null, t = setTimeout(() => corte && corte.abort(), CARGA_MS);
        const p = G.cache[clave] = fetch(`fiesta/${dir}/${k}.json?v=${versionDatos()}`, corte ? { signal: corte.signal } : {})
          .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
          .then((l) => { if (!Array.isArray(l) || !l.length) throw new Error('vacía'); return l; })
          .finally(() => clearTimeout(t));
        p.catch(() => { if (G.cache[clave] === p) delete G.cache[clave]; });
      }
      return G.cache[clave];
    }
    async function preguntasDe(cat) {
      const dirs = G.tipo === 0 ? ['peliculas'] : G.tipo === 1 ? ['series'] : ['peliculas', 'series'];
      const listas = await Promise.all(dirs.filter((d) => (d === 'peliculas' ? cat.p : cat.s)).map((d) => cargar(d, cat.k)));
      return listas.flat();
    }
    function escoger(lista) {
      let usadas = new Set(ls.get('fiesta:usadas', []));
      let libres = lista.filter((q) => !usadas.has(q.id));
      if (libres.length < POR_RONDA * 2) { const ids = new Set(lista.map((q) => q.id)); usadas = new Set([...usadas].filter((x) => !ids.has(x))); libres = lista.slice(); }
      const por = { f: azar(libres.filter((q) => q.d === 'f')), m: azar(libres.filter((q) => q.d === 'm')), d: azar(libres.filter((q) => q.d === 'd')) };
      const plan = ['f', 'f', 'm', 'm', 'd'].slice(0, POR_RONDA), sel = [];
      for (const d of plan) { const q = por[d].shift() || por.m.shift() || por.f.shift() || por.d.shift(); if (q) sel.push(q); }
      sel.forEach((q) => usadas.add(q.id));
      ls.set('fiesta:usadas', [...usadas].slice(-8000));
      return sel.map(preparar);
    }
    function preparar(q) {
      if (q.t !== 'orden' || !q.o) return q;
      const perm = azar(q.o.map((_, i) => i));
      return { ...q, o: perm.map((i) => q.o[i]), k: q.k ? perm.map((i) => q.k[i]) : null, c: q.c.map((i) => perm.indexOf(i)) };
    }
    function precargar(q) {
      if (!q || !q.m) return;
      const urls = [q.m.imagen, ...(q.m.carteles || []), ...((q.m.personas || []).map((p) => p.foto)), ...Object.values(q.m.fotos || {}), ...(q.k || [])].filter(Boolean);
      urls.forEach((u) => { const i = new Image(); i.src = u; });
    }

    // ─── desarrollo de la partida ───
    async function empezar() {
      if (!G.jugadores.size || !G.elegidas.length || G.fase === 'cargando') return;
      ls.set('fiesta:tipo', G.tipo);
      const intento = ++G.intento;
      G.fase = 'cargando'; G.fallo = ''; pintar();
      const cats = G.elegidas.map((k) => CATS.find((c) => c.k === k)).filter(Boolean);
      let listas = null;
      try {
        listas = await Promise.race([Promise.all(cats.map(preguntasDe)), new Promise((_, mal) => setTimeout(() => mal(new Error('tiempo')), CARGA_MS + 1500))]);
      } catch (e) { listas = null; }
      if (intento !== G.intento || G.fase !== 'cargando') return;   // mientras tanto se volvió a la sala
      const rondas = [];
      if (listas) cats.forEach((cat, k) => { const p = escoger(listas[k]); if (p.length) rondas.push({ cat, preguntas: p }); });
      if (!rondas.length) {
        G.fase = 'fallo'; G.fallo = navigator.onLine === false ? 'Sin conexión: no han llegado las preguntas.' : 'No han llegado las preguntas.';
        pintar(); enviar(); return;
      }
      G.rondas = rondas; G.r = 0; G.i = 0;
      for (const j of G.jugadores.values()) j.puntos = 0;
      if (sinPantalla) ls.set(MOTOR_K + ':rondas', { codigo, l: rondas.map((r) => ({ k: r.cat.k, preguntas: r.preguntas })) });
      despierto(); intro();
    }
    function intro() {
      parar(); G.fase = 'intro'; G.q = null; pintar(); enviar();
      precargar(G.rondas[G.r].preguntas[0]);
      G.paso = setTimeout(pregunta, 3800);
    }
    function pregunta() {
      parar();
      const ronda = G.rondas[G.r];
      G.q = ronda.preguntas[G.i]; G.modo = modoDe(G.q, ronda.cat); G.dura = duracion(G.q, G.modo);
      G.respuestas = new Map(); G.bloqueados = new Set(); G.tarde = new Map(); G.pul = null; G.res = null;
      G.fase = 'pregunta'; G.inicio = Date.now(); G.fin = G.inicio + G.dura;
      pintar(); enviar();
      precargar(ronda.preguntas[G.i + 1]);
      G.timer = setInterval(tic, 100);
    }
    function tic() {
      if (G.fase !== 'pregunta') return;
      if (G.pul) { if (Date.now() >= G.pul.hasta) fallaPulsador(); else pintarPulsador(); return; }
      const t = quedan(); actualizarReloj(t);
      if (t <= 0) cerrar();
    }
    const activos = () => [...G.jugadores.values()].filter((j) => j.online);
    // quien pulsa cuando otro ya tiene el turno queda apuntado con su número de toque para que su móvil lo sepa
    const llegaTarde = (id, n) => { G.tarde.set(id, entero(n, 0)); enviar(); };
    function pulsar(id, n) {
      if (G.fase !== 'pregunta' || G.modo !== 'pulsador' || !G.jugadores.has(id) || G.bloqueados.has(id)) return;
      if (G.pul) { if (G.pul.id !== id) llegaTarde(id, n); return; }
      G.restante = quedan(); G.pul = { id, hasta: Date.now() + 8000 };
      pausarMedia(true); pintarPulsador(); pintarLado(); enviar();
    }
    function fallaPulsador() {
      if (!G.pul) return;
      G.bloqueados.add(G.pul.id); G.pul = null; G.fin = Date.now() + G.restante;
      if (activos().every((j) => G.bloqueados.has(j.id))) return cerrar();
      pausarMedia(false); pintarPulsador(); pintarLado(); actualizarReloj(quedan()); enviar();
    }
    // la respuesta llega de la red: se comprueba que tiene la forma que toca y nunca entra un NaN
    function valorValido(q, v) {
      if (q.t === 'numero') { const x = num(v); return Number.isFinite(x) ? Math.min(ANIO_MAX, Math.max(ANIO_MIN, Math.round(x))) : null; }
      const n = Array.isArray(q.o) ? q.o.length : 0;
      if (q.t === 'orden') {
        if (!Array.isArray(v) || !v.length || v.length > n) return null;
        const a = v.map((x) => entero(x, -1));
        return a.every((x) => x >= 0 && x < n) && new Set(a).size === a.length ? a : null;
      }
      const x = entero(v, -1);
      return x >= 0 && x < n ? x : null;
    }
    function responder({ id, v, n }) {
      if (G.fase !== 'pregunta' || !G.jugadores.has(id)) return;
      const q = G.q, val = valorValido(q, v);
      if (G.modo === 'pulsador') {
        if (!G.pul || G.pul.id !== id) { if (!G.bloqueados.has(id)) llegaTarde(id, n); return; }
        if (val == null) return;
        if (val === q.c) {
          const frac = Math.max(0, Math.min(1, G.restante / G.dura));
          G.respuestas.set(id, { v: val, g: Math.round((400 + 600 * frac) / 10) * 10 });
          G.pul = null; return cerrar();
        }
        G.respuestas.set(id, { v: val, g: 0 });
        return fallaPulsador();
      }
      if (G.respuestas.has(id) || val == null) return;
      G.respuestas.set(id, { v: val, t: G.dura - quedan() });
      pintarLado(); enviar();
      if (activos().every((j) => G.respuestas.has(j.id))) {
        const minimo = q.m && (q.m.youtube || q.m.audio) ? G.inicio + 12000 : 0;
        G.fin = Math.min(G.fin, Math.max(Date.now() + 700, minimo));
      }
    }
    function puntos(r) {
      const q = G.q, rapido = (t) => Math.round((500 + 500 * Math.max(0, 1 - t / G.dura)) / 10) * 10;
      if (q.t === 'numero') { const d = Math.abs(num(r.v) - q.r); if (!Number.isFinite(d)) return { ok: false, cerca: false, g: 0 }; return { ok: d === 0, cerca: d <= 2, g: d === 0 ? 1000 : Math.max(0, 800 - d * 100) }; }
      if (q.t === 'orden') {
        const v = Array.isArray(r.v) ? r.v : [], bien = q.c.filter((x, i) => v[i] === x).length;
        return bien === q.c.length ? { ok: true, g: rapido(r.t) } : { ok: false, g: bien * 100 };
      }
      return +r.v === q.c ? { ok: true, g: rapido(r.t) } : { ok: false, g: 0 };
    }
    function cerrar() {
      if (G.fase !== 'pregunta') return;
      parar(); G.pul = null;
      const por = {};
      for (const [id, r] of G.respuestas) {
        const j = G.jugadores.get(id); if (!j) continue;
        const p = G.modo === 'pulsador' ? { ok: r.g > 0, g: r.g } : puntos(r);
        if (!Number.isFinite(p.g)) p.g = 0;
        p.v = r.v; j.puntos = (Number.isFinite(j.puntos) ? j.puntos : 0) + p.g; por[id] = p;
      }
      G.res = { c: G.q.t === 'numero' ? G.q.r : G.q.c, e: G.q.e || '', por };
      G.fase = 'resultado'; pausarMedia(false, true); pintar(); enviar();
      G.paso = setTimeout(siguiente, G.q.e || G.q.t === 'numero' ? 6500 : 5500);
    }
    function siguiente() {
      parar(); pararMedia();
      const ronda = G.rondas[G.r];
      if (G.i + 1 < ronda.preguntas.length) { G.i++; return pregunta(); }
      if (G.r + 1 < G.rondas.length) { G.fase = 'marcador'; G.q = null; pintar(); enviar(); G.paso = setTimeout(() => { G.r++; G.i = 0; intro(); }, 7000); return; }
      G.fase = 'podio'; G.q = null; pintar(); enviar();
    }
    function parar() { clearInterval(G.timer); clearTimeout(G.paso); G.timer = null; G.paso = null; }
    function aSala() { parar(); pararMedia(); G.fase = 'sala'; G.rondas = []; G.q = null; for (const [id, j] of [...G.jugadores]) { j.puntos = 0; if (!j.online) G.jugadores.delete(id); } pintar(); enviar(); }

    // ─── audio y vídeo ───
    let audio = null;
    function pausarMedia(pausa, final) {
      if (audio) { if (pausa) audio.pause(); else audio.play().catch(() => {}); }
      if (final) { const v = raiz.querySelector('.h-video'); if (v) v.classList.add('visto'); }
    }
    function pararMedia() { if (audio) { audio.pause(); audio = null; } }

    // ─── pintar ───
    let pixel = null;
    function pintar() {
      if (sinPantalla) { if (op.alCambiar) op.alCambiar(); return; }
      const f = G.fase;
      raiz.className = 'tele fase-' + f;
      if (f === 'sala') return pintarSala();
      if (f === 'cargando') { raiz.innerHTML = `<div class="h-cargando"><div class="giro"></div></div>`; return; }
      if (f === 'fallo') return pintarFallo();
      if (f === 'intro') return pintarIntro();
      if (f === 'pregunta' || f === 'resultado') return pintarPregunta();
      if (f === 'marcador') return pintarMarcador();
      if (f === 'podio') return pintarPodio();
    }
    function pintarSala() {
      const disp = disponibles(), n = G.elegidas.length, js = [...G.jugadores.values()];
      const foco = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.foco : '';
      const preguntas = n * POR_RONDA, minutos = Math.max(1, Math.round(preguntas * 30 / 60));
      raiz.innerHTML = `
        <div class="h-sala">
          <section class="h-ajustes">
            <a class="h-volver" href="./" data-foco="volver" aria-label="Volver a CineMood"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></a>
            <h1 class="marca">Fiesta<b>Mood</b></h1>
            <div class="seg">${TIPOS.map((t, i) => `<button type="button" class="${G.tipo === i ? 'on' : ''}" data-foco="tipo-${i}" data-tipo="${i}">${t}</button>`).join('')}</div>
            <div class="seg">${PARTIDAS.map((p) => { const on = n === p.r && FAVORITAS.filter((x) => disp.some((c) => c.k === x)).slice(0, p.r).every((x) => G.elegidas.includes(x)); return `<button type="button" class="${on ? 'on' : ''}" data-foco="partida-${p.k}" data-partida="${p.k}">${p.n} · ${p.r}</button>`; }).join('')}</div>
            <div class="h-cats">${disp.map((c) => `<button type="button" class="chip ${G.elegidas.includes(c.k) ? 'on' : ''}" data-foco="cat-${c.k}" data-cat="${c.k}">${c.n}</button>`).join('')}</div>
            <div class="h-pie">
              <span class="h-resumen">${n} ${n === 1 ? 'ronda' : 'rondas'} · ${preguntas} preguntas · ${minutos} min</span>
              <button type="button" class="h-empezar" data-foco="empezar" ${js.length && n ? '' : 'disabled'}>Empezar</button>
            </div>
          </section>
          <section class="h-entrar">
            <div class="qr">${fiestaQR(enlace)}</div>
            <div class="h-codigo">${codigo}</div>
            <div class="h-url">${esc(enlace.replace(/^https?:\/\//, '').replace(/\?sala=.*/, ''))}</div>
            <div class="h-jugs">${js.length ? js.map((j) => `<span class="jug">${ficha(j)}</span>`).join('') : `<span class="h-vacio">0 jugadores</span>`}</div>
            <div class="f-tmdb">Datos e imágenes: TMDB</div>
          </section>
        </div>`;
      raiz.querySelectorAll('[data-tipo]').forEach((b) => b.onclick = () => { G.tipo = +b.dataset.tipo; const disp2 = disponibles().map((c) => c.k); G.elegidas = G.elegidas.filter((k) => disp2.includes(k)); if (!G.elegidas.length) elegirPartida(G.partida); pintarSala(); });
      raiz.querySelectorAll('[data-partida]').forEach((b) => b.onclick = () => { elegirPartida(b.dataset.partida); pintarSala(); });
      raiz.querySelectorAll('[data-cat]').forEach((b) => b.onclick = () => { const k = b.dataset.cat; G.elegidas = G.elegidas.includes(k) ? G.elegidas.filter((x) => x !== k) : [...G.elegidas, k]; pintarSala(); });
      raiz.querySelector('.h-empezar').onclick = empezar;
      const f2 = foco && raiz.querySelector(`[data-foco="${foco}"]`);
      (f2 && !f2.disabled ? f2 : raiz.querySelector('.h-empezar:not([disabled])') || raiz.querySelector('[data-foco="partida-normal"]')).focus({ preventScroll: true });
    }
    function pintarFallo() {
      raiz.innerHTML = `<div class="h-fallo" role="alert"><h2>${esc(G.fallo)}</h2><p>Comprueba la conexión y vuelve a intentarlo.</p><div class="h-acciones"><button type="button" class="h-empezar" data-foco="reintentar">Reintentar</button><button type="button" class="h-sec" data-foco="sala">Volver a la sala</button></div></div>`;
      raiz.querySelector('[data-foco="reintentar"]').onclick = empezar;
      raiz.querySelector('[data-foco="sala"]').onclick = aSala;
      raiz.querySelector('[data-foco="reintentar"]').focus({ preventScroll: true });
    }
    function pintarIntro() {
      const ronda = G.rondas[G.r];
      raiz.innerHTML = `<div class="h-intro"><div class="h-intro-n">Ronda ${G.r + 1} de ${G.rondas.length}</div><div class="h-intro-t">${esc(ronda.cat.n)}</div></div>`;
    }
    function opcionesHTML(q, res) {
      if (!q.o || q.t === 'orden' || q.t === 'numero') return '';
      const fotos = (q.m && q.m.fotos) || null, dos = q.o.length === 2;
      return `<div class="h-ops ${dos ? 'dos' : ''}">${q.o.map((o, i) => {
        const cls = res ? (i === res.c ? 'bien' : 'mal') : '';
        const quien = res ? Object.entries(res.por).filter(([, p]) => +p.v === i).map(([id]) => G.jugadores.get(id)).filter(Boolean) : [];
        return `<div class="op ${cls}" style="--c:${OPS[i]}">${FORMAS[i]}${fotos && fotos[o] ? `<img class="op-foto" src="${esc(fotos[o])}" alt="">` : ''}<span class="op-t">${esc(o)}</span>${quien.length ? `<span class="op-quien">${quien.map((j) => `<span class="ava mini" style="--c:${colorDe(j.color)}">${inicial(j.nombre)}</span>`).join('')}</span>` : ''}</div>`;
      }).join('')}</div>`;
    }
    function mediaHTML(q, res) {
      const m = q.m || {};
      if (m.youtube) {
        const desde = m.desde || 0, hasta = m.hasta || desde + 20;
        return `<div class="h-video" data-id="${esc(q.id)}"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(m.youtube)}?autoplay=1&controls=0&disablekb=1&modestbranding=1&rel=0&playsinline=1&iv_load_policy=3&fs=0&start=${desde}&end=${hasta}" allow="autoplay; encrypted-media" tabindex="-1"></iframe><i class="tapa arriba"></i><i class="tapa abajo"></i></div>`;
      }
      if (m.audio) return `<div class="h-musica ${res ? 'parada' : ''}">${Array.from({ length: 24 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}${res && m.pista ? `<div class="h-pista">${esc(m.pista)}${m.artista ? ' · ' + esc(m.artista) : ''}</div>` : ''}</div>`;
      if (q.t === 'orden' && q.k) {
        const orden = res ? res.c : q.o.map((_, i) => i);
        return `<div class="h-saga">${orden.map((i, n) => `<figure><img src="${esc(q.k[i])}" alt=""><figcaption>${res ? `<b>${n + 1}</b>` : `<b class="letra">${'ABCDEFG'[i]}</b>`}${esc(q.o[i])}</figcaption></figure>`).join('')}</div>`;
      }
      if (m.carteles && m.carteles.length) return `<div class="h-carteles">${m.carteles.map((u, i) => `<figure class="${res ? (i === res.c ? 'bien' : 'mal') : ''}" style="--c:${OPS[i]}"><img src="${esc(u)}" alt="">${q.t === 'pareja' ? `<span class="forma">${FORMAS[i]}</span>` : ''}</figure>`).join('')}</div>`;
      if (m.personas) return `<div class="h-personas">${m.personas.map((p) => `<figure>${p.foto ? `<img src="${esc(p.foto)}" alt="">` : '<span class="sin-foto"></span>'}<figcaption>${esc(p.nombre)}</figcaption></figure>`).join('')}</div>`;
      if (q.x) return `<blockquote class="h-texto ${q.x.length > 160 ? 'largo' : ''}">${esc(q.x)}${res && q.w ? `<cite>${esc(q.w)}</cite>` : ''}</blockquote>`;
      if (m.imagen) {
        if (m.efecto === 'pixelado' && !res) return `<div class="h-img cartel"><canvas class="pixel"></canvas></div>`;
        const ancho = /\/w1280\//.test(m.imagen);
        return `<div class="h-img ${ancho ? 'ancha' : 'cartel'}"><img src="${esc(m.imagen)}" alt=""></div>`;
      }
      return '';
    }
    function pintarPregunta() {
      const q = G.q, res = G.fase === 'resultado' ? G.res : null, ronda = G.rondas[G.r];
      const video = raiz.querySelector('.h-video');
      const anio = q.t === 'numero' && res ? `<div class="h-anio">${q.r}</div>` : (q.t === 'numero' ? `<div class="h-anio">¿?</div>` : '');
      raiz.innerHTML = `
        <div class="h-juego ${G.modo === 'pulsador' ? 'pulsador' : ''} t-${q.t}">
          <header class="h-top"><span class="h-ronda">${esc(ronda.cat.n)}</span><span class="h-der"><span class="h-seg"></span><span class="h-num">${G.r + 1}·${G.i + 1}<small>/${G.rondas.length}·${ronda.preguntas.length}</small></span></span></header>
          <div class="h-reloj"><i></i></div>
          <div class="h-cuerpo">
            <div class="h-principal">
              <h2 class="h-preg">${esc(q.p)}</h2>
              <div class="h-media">${mediaHTML(q, res)}${anio}</div>
              ${opcionesHTML(q, res)}
              ${res && res.e ? `<div class="h-expl">${esc(res.e)}</div>` : ''}
            </div>
            <aside class="h-lado"></aside>
          </div>
          <div class="h-turno"></div>
        </div>`;
      const nuevo = raiz.querySelector('.h-video');
      if (video && nuevo && video.dataset.id === nuevo.dataset.id) nuevo.replaceWith(video);
      pintarLado();
      if (G.fase === 'pregunta') {
        actualizarReloj(quedan());
        const m = q.m || {};
        if (m.audio && !audio) { audio = new Audio(m.audio); audio.volume = 1; audio.play().catch(() => {}); }
        if (m.efecto === 'pixelado') iniciarPixel(m.imagen);
        pintarPulsador();
      } else raiz.querySelector('.h-reloj').classList.add('fin');
    }
    function pintarLado() {
      const lado = raiz.querySelector('.h-lado'); if (!lado) return;
      const res = G.fase === 'resultado' ? G.res : null, q = G.q;
      lado.innerHTML = tabla().map((j) => {
        let est = '';
        if (res) { const p = res.por[j.id]; est = p ? `<b class="g ${p.g ? 'si' : 'no'}">${p.g ? '+' + p.g : '0'}</b>${q.t === 'numero' && p.v != null ? `<small>${esc(p.v)}</small>` : ''}` : `<b class="g no">—</b>`; }
        else if (G.modo === 'pulsador') est = G.bloqueados.has(j.id) ? `<b class="g no">✕</b>` : '';
        else est = G.respuestas.has(j.id) ? `<b class="g listo">✓</b>` : '';
        return `<div class="fila ${j.online ? '' : 'fuera'}">${ficha(j)}<span class="pts">${j.puntos}</span>${est}</div>`;
      }).join('');
    }
    function pintarPulsador() {
      const t = raiz.querySelector('.h-turno'); if (!t) return;
      if (!G.pul) { t.classList.remove('on'); t.innerHTML = ''; return; }
      const j = G.jugadores.get(G.pul.id) || { nombre: '?', color: '#888' }, s = Math.max(0, Math.ceil((G.pul.hasta - Date.now()) / 1000));
      if (!t.classList.contains('on') || t.dataset.id !== j.id) { t.dataset.id = j.id; t.classList.add('on'); t.innerHTML = `<div class="h-turno-c" style="--c:${colorDe(j.color)}"><span class="ava grande" style="--c:${colorDe(j.color)}">${inicial(j.nombre)}</span><span class="nom">${esc(j.nombre)}</span><span class="cuenta"></span></div>`; }
      t.querySelector('.cuenta').textContent = s;
    }
    function actualizarReloj(t) {
      const r = raiz.querySelector('.h-reloj'); if (!r) return;
      r.querySelector('i').style.transform = `scaleX(${Math.max(0, t / G.dura)})`;
      const sg = raiz.querySelector('.h-seg'); if (sg) sg.textContent = G.fase === 'pregunta' ? Math.ceil(t / 1000) : '';
      r.classList.toggle('poco', t < 5000);
      if (pixel) pixel(1 - t / G.dura);
    }
    function iniciarPixel(url) {
      const cv = raiz.querySelector('canvas.pixel'); pixel = null; if (!cv) return;
      const img = new Image();
      img.onload = () => {
        const pasos = [5, 7, 9, 12, 16, 21, 28, 38, 50, 66, 88, 118, 160, 220], ratio = img.naturalHeight / img.naturalWidth;
        let ultimo = -1;
        pixel = (p) => {
          const k = Math.min(pasos.length - 1, Math.floor(Math.max(0, p) * pasos.length));
          if (k === ultimo || !cv.isConnected) return; ultimo = k;
          const w = pasos[k], h = Math.max(1, Math.round(w * ratio));
          cv.width = w; cv.height = h;
          const c = cv.getContext('2d'); c.imageSmoothingEnabled = true; c.drawImage(img, 0, 0, w, h);
        };
        cv.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`;
        pixel(1 - quedan() / G.dura);
      };
      img.src = url;
    }
    function pintarMarcador() {
      const t = tabla(), max = Math.max(1, ...t.map((j) => j.puntos));
      raiz.innerHTML = `<div class="h-marcador"><h2>Tras la ronda ${G.r + 1} de ${G.rondas.length}</h2><ol>${t.map((j, i) => `<li style="--c:${colorDe(j.color)};--w:${Math.max(4, j.puntos / max * 100)}%;--d:${i * 90}ms"><span class="pos">${i + 1}</span>${ficha(j)}<span class="barra"><i></i></span><span class="pts">${j.puntos}</span></li>`).join('')}</ol></div>`;
    }
    function pintarPodio() {
      const t = tabla(), [a, b, c] = t;
      const col = (j, n) => j ? `<div class="col p${n}" style="--c:${colorDe(j.color)}"><span class="ava grande" style="--c:${colorDe(j.color)}">${inicial(j.nombre)}</span><span class="nom">${esc(j.nombre)}</span><span class="pts">${j.puntos}</span><div class="peana"><b>${n}</b></div></div>` : '<div class="col vacia"></div>';
      raiz.innerHTML = `
        <div class="h-podio">
          <h2 class="marca">Fiesta<b>Mood</b></h2>
          <div class="podio">${col(b, 2)}${col(a, 1)}${col(c, 3)}</div>
          ${t.length > 3 ? `<ol class="resto" start="4">${t.slice(3).map((j) => `<li>${ficha(j)}<span class="pts">${j.puntos}</span></li>`).join('')}</ol>` : ''}
          <div class="h-acciones"><button type="button" class="h-empezar" data-foco="otra">Otra partida</button><a class="h-sec" href="./" data-foco="salir">Salir</a></div>
        </div>`;
      raiz.querySelector('[data-foco="otra"]').onclick = aSala;
      raiz.querySelector('[data-foco="otra"]').focus({ preventScroll: true });
    }

    // ─── mando de la tele: flechas entre botones; atrás vuelve ───
    if (!sinPantalla) document.addEventListener('keydown', (e) => {
      const dir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
      if (dir) {
        const els = [...raiz.querySelectorAll('button:not([disabled]), a[href]'), ...document.querySelectorAll('#f-sinred button:not([disabled])')]; if (!els.length) return;
        const act = document.activeElement; if (!els.includes(act)) { els[0].focus(); e.preventDefault(); return; }
        const r = act.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        let mejor = null, md = Infinity;
        for (const el of els) {
          if (el === act) continue;
          const b = el.getBoundingClientRect(), x = b.left + b.width / 2 - cx, y = b.top + b.height / 2 - cy;
          const avance = x * dir[0] + y * dir[1]; if (avance <= 4) continue;
          const lateral = Math.abs(x * dir[1] + y * dir[0]), d = avance + lateral * 2.2;
          if (d < md) { md = d; mejor = el; }
        }
        if (mejor) { mejor.focus(); e.preventDefault(); }
        return;
      }
      if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'GoBack') {
        if (G.fase === 'sala') location.href = './';
        else if (G.fase !== 'cargando') aSala();
        e.preventDefault();
      }
      if ((e.key === 'Enter' || e.key === ' ') && G.fase === 'resultado') { siguiente(); e.preventDefault(); }
    });
    // ─── solo móviles: la partida se guarda en este aparato (como mucho una vez por segundo) para seguir si recarga ───
    function guardar(ya) {
      if (!sinPantalla || cerrada) return;
      if (!ya) {
        if (guardarT) return;
        const hueco = 1000 - (Date.now() - ultimoGuardado);
        if (hueco > 0) { guardarT = setTimeout(() => { guardarT = null; guardar(true); }, hueco); return; }
      }
      clearTimeout(guardarT); guardarT = null; ultimoGuardado = Date.now();
      const enPregunta = G.fase === 'pregunta';
      ls.set(MOTOR_K, {
        codigo, tk: token, t: Date.now(), seq: G.seq, fase: G.fase, tipo: G.tipo, partida: G.partida, elegidas: G.elegidas, r: G.r, i: G.i,
        jugadores: [...G.jugadores.values()].map(({ id, nombre, color, puntos, online }) => ({ id, nombre, color, puntos, online })),
        quedan: enPregunta ? quedan() : 0, resp: enPregunta ? [...G.respuestas] : [], bloq: enPregunta ? [...G.bloqueados] : [], tarde: enPregunta ? [...G.tarde] : [],
        res: G.fase === 'resultado' ? G.res : null
      });
    }
    if (sinPantalla) {
      window.addEventListener('pagehide', () => guardar(true));
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') guardar(true); });
    }
    // lo guardado vuelve a G antes de abrir el canal (los jugadores no notan nada: misma ficha y números de «estado» que siguen subiendo)
    function recuperar(g) {
      const tipo = entero(g.tipo, 0); G.tipo = tipo >= 0 && tipo < TIPOS.length ? tipo : 0;
      if (PARTIDAS.some((p) => p.k === g.partida)) G.partida = g.partida;
      const disp = disponibles().map((c) => c.k), el = Array.isArray(g.elegidas) ? g.elegidas.filter((k) => disp.includes(k)) : [];
      if (el.length) G.elegidas = el; else elegirPartida(G.partida);
      for (const j of Array.isArray(g.jugadores) ? g.jugadores : []) {
        if (!j || !ID_OK.test(j.id) || G.jugadores.size >= MAX_JUGADORES) continue;
        G.jugadores.set(j.id, { id: j.id, nombre: nombreDe(j.nombre), color: colorDe(j.color, COLORES[G.jugadores.size % COLORES.length]), puntos: Math.max(0, entero(j.puntos, 0)), online: !!j.online });
      }
      G.seq = Math.max(0, entero(g.seq, 0)) + 100;
      G.rondas = (Array.isArray(g.rondas) ? g.rondas : []).map((x) => ({ cat: x && CATS.find((c) => c.k === x.k), preguntas: x && Array.isArray(x.preguntas) ? x.preguntas.filter((q) => q && typeof q === 'object') : [] }))
        .filter((x) => x.cat && x.preguntas.length);
      G.r = Math.min(Math.max(0, entero(g.r, 0)), Math.max(0, G.rondas.length - 1));
      G.i = G.rondas.length ? Math.min(Math.max(0, entero(g.i, 0)), G.rondas[G.r].preguntas.length - 1) : 0;
    }
    function seguir(g) {
      const f = g.fase;
      if (!G.rondas.length || !['intro', 'pregunta', 'resultado', 'marcador', 'podio'].includes(f)) { G.fase = 'sala'; G.rondas = []; G.r = G.i = 0; pintar(); enviar(); return; }
      despierto();
      if (f === 'intro') return intro();
      if (f === 'podio') { G.fase = 'podio'; G.q = null; pintar(); enviar(); return; }
      if (f === 'marcador') { G.fase = 'marcador'; G.q = null; pintar(); enviar(); G.paso = setTimeout(() => { G.r++; G.i = 0; intro(); }, 4000); return; }
      const ronda = G.rondas[G.r];
      G.q = ronda.preguntas[G.i]; G.modo = modoDe(G.q, ronda.cat); G.dura = duracion(G.q, G.modo); G.pul = null;
      if (f === 'resultado' && g.res && typeof g.res === 'object') {
        G.res = { c: g.res.c, e: texto(g.res.e), por: g.res.por && typeof g.res.por === 'object' ? g.res.por : {} };
        G.respuestas = new Map(); G.bloqueados = new Set(); G.tarde = new Map();
        G.fase = 'resultado'; pintar(); enviar();
        G.paso = setTimeout(siguiente, 3000); return;
      }
      // en plena pregunta: se respetan las respuestas que ya habían llegado y el tiempo que quedaba (como mínimo 8 s)
      const par = (l) => Array.isArray(l) ? l.filter((x) => Array.isArray(x) && ID_OK.test(x[0])) : [];
      G.respuestas = new Map(par(g.resp).filter((x) => x[1] && typeof x[1] === 'object'));
      G.bloqueados = new Set((Array.isArray(g.bloq) ? g.bloq : []).filter((x) => ID_OK.test(x)));
      G.tarde = new Map(par(g.tarde).map(([k, v]) => [k, entero(v, 0)]));
      G.res = null; G.fase = 'pregunta';
      const resto = Math.min(G.dura, Math.max(8000, entero(g.quedan, G.dura)));
      G.fin = Date.now() + resto; G.inicio = G.fin - G.dura;
      pintar(); enviar();
      precargar(ronda.preguntas[G.i + 1]);
      G.timer = setInterval(tic, 100);
    }
    const texto = (s) => typeof s === 'string' ? s.slice(0, 400) : '';

    window.addEventListener('beforeunload', () => { try { if (canal) { canal.untrack(); sb.removeChannel(canal); } } catch (e) {} });
    setInterval(() => { if (G.fase !== 'pregunta') enviar(); }, 4000);
    if (R) seguir(R); else pintar();
    return {
      codigo, enlace, token, G, disponibles,
      cerrar() { cerrada = true; clearTimeout(guardarT); olvidarMotor(); },
      tipo(i) { G.tipo = i; const d = disponibles().map((c) => c.k); G.elegidas = G.elegidas.filter((k) => d.includes(k)); if (!G.elegidas.length) elegirPartida(G.partida); pintar(); },
      partida(k) { elegirPartida(k); pintar(); },
      alternar(k) { G.elegidas = G.elegidas.includes(k) ? G.elegidas.filter((x) => x !== k) : [...G.elegidas, k]; pintar(); },
      empezar, otra: aSala, siguiente: () => { if (G.fase === 'resultado') siguiente(); }
    };
  }

  // ═════════════════════════════════ MÓVIL ═════════════════════════════════
  function movil(codigo, op = {}) {
    document.documentElement.classList.add('es-movil');
    const motor = op.motor || null;
    const cli = motor ? supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'fiesta-creador' } }) : sb;
    let pixelM = null, sonando = '';
    let id = ls.get('fiesta:id', '');
    if (typeof id !== 'string' || !ID_OK.test(id)) { id = 'j' + Math.random().toString(36).slice(2, 10); ls.set('fiesta:id', id); }
    const nomGuardado = ls.get('fiesta:nombre', '');
    const yo = { id, nombre: typeof nomGuardado === 'string' ? nomGuardado.slice(0, 14) : '', color: colorDe(ls.get('fiesta:color', ''), COLORES[Math.floor(Math.random() * COLORES.length)]) };
    let E = null, dentro = false, canal = null, hayTele = false, mia = null, seqVisto = 0, local = { anio: 2000, orden: [] }, claveLocal = '', claveQ = '', relojFin = 0, relojPausa = null, relojTimer = null, vista = '';
    // tkTele: ficha de la tele a la que hacemos caso; toque: número del último pulsar de este móvil
    let tkTele = motor ? motor.token : '', estadoEnEspera = null, toque = Date.now(), noSala = false, salirHasta = 0, salirTimer = null;

    function unirse() {
      app.className = 'movil';
      app.innerHTML = `
        <div class="m-unirse">
          <h1 class="marca">Fiesta<b>Mood</b></h1>
          <div class="m-sala">${esc(codigo)}</div>
          <input id="m-nombre" class="m-input" maxlength="14" autocomplete="nickname" enterkeyhint="go" placeholder="Tu nombre" value="${esc(yo.nombre)}">
          <div class="m-colores">${COLORES.map((c) => `<button type="button" class="${c === yo.color ? 'on' : ''}" style="--c:${c}" data-c="${c}" aria-label="Color"></button>`).join('')}</div>
          <button type="button" class="m-entrar" id="m-entrar">Entrar</button>
          <div class="m-aviso" id="m-aviso"></div>
          <a class="m-volver" href="${esc(location.pathname)}">Salir</a>
        </div>`;
      const inp = document.getElementById('m-nombre');
      app.querySelectorAll('[data-c]').forEach((b) => b.onclick = () => { yo.color = b.dataset.c; app.querySelectorAll('[data-c]').forEach((x) => x.classList.toggle('on', x === b)); });
      const ir = () => { desbloquearAudio(); const n = inp.value.trim().replace(/\s+/g, ' '); if (!n) { inp.focus(); return; } yo.nombre = n.slice(0, 14); ls.set('fiesta:nombre', yo.nombre); ls.set('fiesta:color', yo.color); conectar(); };
      document.getElementById('m-entrar').onclick = ir;
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') ir(); });
      if (!yo.nombre) setTimeout(() => inp.focus(), 200);
    }
    function conectar() {
      dentro = true; despierto();
      if (canal) { canal.track({ nombre: yo.nombre, color: yo.color }); pintar(); return; }
      abrirCanal();
      pintar();
      setTimeout(() => { if (!hayTele && !E) { noSala = true; vista = ''; pintar(); } }, 6000);
    }
    function abrirCanal() {
      const c = cli.channel('fiesta-' + codigo, { config: { broadcast: { self: false }, presence: { key: id } } });
      canal = c;
      c
        .on('presence', { event: 'sync' }, () => {
          if (canal !== c) return;
          const metas = c.presenceState().tele;
          hayTele = Array.isArray(metas) && metas.length > 0;
          if (hayTele) noSala = false;
          // la tele se ha recargado (otra ficha): nos pasamos a la nueva
          if (!motor && hayTele) {
            const tks = metas.map((m) => m && m.tk).filter((t) => typeof t === 'string' && TK_OK.test(t));
            if (tks.length && !tks.includes(tkTele)) { tkTele = tks[0]; seqVisto = 0; }
            if (estadoEnEspera && estadoEnEspera.tk === tkTele) { const p = estadoEnEspera; estadoEnEspera = null; aceptar(p); }
          }
          pintar();
        })
        .on('broadcast', { event: 'estado' }, ({ payload }) => {
          if (canal !== c || !payload || typeof payload !== 'object') return;
          if (!tkTele || payload.tk !== tkTele) { if (!motor && typeof payload.tk === 'string') estadoEnEspera = payload; return; }
          aceptar(payload);
        })
        .subscribe((s) => {
          if (canal !== c) return;
          if (s === 'SUBSCRIBED') { avisoRed('movil', false); c.track({ nombre: yo.nombre, color: yo.color }); c.send({ type: 'broadcast', event: 'hola', payload: { id } }); }
          else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') { avisoRed('movil', true, reabrirCanal); pintar(); }
        });
    }
    function reabrirCanal() { const viejo = canal; canal = null; quitarCanal(cli, viejo).then(abrirCanal); }
    function aceptar(payload) {
      const e = limpiar(payload);
      if (!e || e.seq < seqVisto - 50) return;
      seqVisto = e.seq; recibir(e);
    }
    const mandar = (event, payload) => canal && canal.send({ type: 'broadcast', event, payload: { id, ...payload } });

    // ─── el «estado» viene de la red: solo se queda lo que tiene la forma esperada ───
    const FASES = ['sala', 'cargando', 'intro', 'pregunta', 'resultado', 'marcador', 'podio'];
    const texto = (s, max = 400) => typeof s === 'string' ? s.slice(0, max) : '';
    const web = (u) => typeof u === 'string' && /^https:\/\/[^\s"'<>]+$/i.test(u) ? u : '';
    const opc = (n) => { const x = num(n); return Number.isFinite(x) ? Math.round(x) : undefined; };
    const esId = (x) => typeof x === 'string' && ID_OK.test(x);
    const ids = (l) => Array.isArray(l) ? l.filter(esId) : [];
    const valor = (v) => typeof v === 'number' && Number.isFinite(v) ? v : Array.isArray(v) ? v.slice(0, 10).map((x) => entero(x, -1)) : null;
    function limpiarMedia(m0) {
      if (!m0 || typeof m0 !== 'object') return null;
      const m = { efecto: m0.efecto === 'pixelado' ? 'pixelado' : '', pista: texto(m0.pista, 120), artista: texto(m0.artista, 120) };
      if (typeof m0.youtube === 'string' && /^[\w-]{6,20}$/.test(m0.youtube)) { m.youtube = m0.youtube; m.desde = Math.max(0, entero(m0.desde, 0)); const h = opc(m0.hasta); if (h > m.desde) m.hasta = h; }
      if (web(m0.audio)) m.audio = web(m0.audio);
      if (web(m0.imagen)) m.imagen = web(m0.imagen);
      if (Array.isArray(m0.carteles)) m.carteles = m0.carteles.slice(0, 8).map(web);
      if (Array.isArray(m0.personas)) m.personas = m0.personas.slice(0, 8).map((p) => ({ nombre: texto(p && p.nombre, 80), foto: web(p && p.foto) }));
      if (m0.fotos && typeof m0.fotos === 'object') { m.fotos = {}; for (const [k, v] of Object.entries(m0.fotos).slice(0, 8)) if (web(v)) m.fotos[k] = web(v); }
      return m;
    }
    function limpiar(p) {
      if (!FASES.includes(p.fase) || !Number.isFinite(p.seq)) return null;
      const e = { fase: p.fase, seq: p.seq, tk: p.tk };
      e.tabla = (Array.isArray(p.tabla) ? p.tabla : []).filter((j) => j && esId(j.id)).slice(0, 16)
        .map((j) => ({ id: j.id, nombre: nombreDe(j.nombre), color: colorDe(j.color), puntos: entero(j.puntos, 0) }));
      e.ronda = opc(p.ronda); e.rondas = opc(p.rondas); e.i = opc(p.i); e.n = opc(p.n); e.cat = texto(p.cat, 80);
      const q = p.q;
      if ((e.fase === 'pregunta' || e.fase === 'resultado') && q && typeof q === 'object') {
        e.q = {
          t: texto(q.t, 20), modo: texto(q.modo, 20), p: texto(q.p, 400),
          o: Array.isArray(q.o) ? q.o.slice(0, 8).map((x) => texto(x, 200)) : null,
          min: entero(q.min, ANIO_MIN), max: entero(q.max, ANIO_MAX),
          m: limpiarMedia(q.m), x: typeof q.x === 'string' ? q.x.slice(0, 2000) : null,
          k: Array.isArray(q.k) ? q.k.slice(0, 8).map(web) : null, w: texto(q.w, 200) || null
        };
        if (e.q.max < e.q.min) e.q.max = e.q.min;
        e.quedan = Math.max(0, entero(p.quedan, 0)); e.dura = Math.max(0, entero(p.dura, 0));
        e.resp = ids(p.resp); e.bloq = ids(p.bloq);
        if (p.pul && typeof p.pul === 'object' && esId(p.pul.id)) e.pul = { id: p.pul.id, nombre: nombreDe(p.pul.nombre), quedan: Math.max(0, entero(p.pul.quedan, 0)) };
        if (p.tarde && typeof p.tarde === 'object') { e.tarde = {}; for (const [k, v] of Object.entries(p.tarde)) if (ID_OK.test(k)) e.tarde[k] = entero(v, -1); }
        if (e.fase === 'resultado') {
          const r = p.res && typeof p.res === 'object' ? p.res : {}, por = {};
          if (r.por && typeof r.por === 'object') for (const [k, x] of Object.entries(r.por)) if (ID_OK.test(k) && x && typeof x === 'object') por[k] = { ok: !!x.ok, g: Math.max(0, entero(x.g, 0)), v: valor(x.v) };
          e.res = { c: Array.isArray(r.c) ? r.c.slice(0, 10).map((x) => entero(x, -1)) : opc(r.c), e: texto(r.e, 400), por };
        }
      } else if (e.fase === 'pregunta' || e.fase === 'resultado') return null;
      return e;
    }
    const tardeYo = () => !!(E && E.tarde && E.tarde[id] === toque);
    function recibir(e) {
      const clave = `${e.fase}|${e.ronda}|${e.i}`, claveP = e.fase === 'pregunta' || e.fase === 'resultado' ? `${e.ronda}|${e.i}` : '';
      // la respuesta propia se guarda hasta que cambia la pregunta (en el resultado hace falta para saber si llegó tarde)
      if (claveP !== claveQ) { claveQ = claveP; mia = null; local = { anio: 2000, orden: [] }; }
      if (clave !== claveLocal) { claveLocal = clave; if (e.fase === 'pregunta' && navigator.vibrate) navigator.vibrate(25); }
      if (e.fase === 'pregunta' && e.quedan != null) { relojFin = Date.now() + e.quedan; relojPausa = e.pul ? e.quedan : null; }
      E = e; sonido(); pintar();
    }
    // la música suena en cada móvil cuando la pregunta trae audio (modo solo móviles)
    function sonido() {
      const url = E && (E.fase === 'pregunta' || E.fase === 'resultado') && E.q && E.q.m && E.q.m.audio;
      if (!url) { if (sonando && audioM) audioM.pause(); sonando = ''; return; }
      if (!audioM) return;
      if (sonando !== claveLocal.replace(/^resultado/, 'pregunta')) { sonando = claveLocal.replace(/^resultado/, 'pregunta'); audioM.src = url; audioM.currentTime = 0; }
      if (E.fase === 'pregunta' && E.pul) audioM.pause(); else audioM.play().catch(() => {});
    }
    const yoEn = () => (E && E.tabla || []).find((j) => j.id === id);
    const puesto = () => (E && E.tabla || []).findIndex((j) => j.id === id) + 1;
    function barra() {
      const j = yoEn() || { ...yo, puntos: 0 };
      return `<header class="m-top"><span class="ava" style="--c:${colorDe(yo.color)}">${inicial(yo.nombre)}</span><span class="nom">${esc(yo.nombre)}</span><span class="pts">${entero(j.puntos, 0)}</span>${botonSalir()}</header>`;
    }

    // ─── ✕ para salir en todas las pantallas; si hay algo que perder pide un segundo toque ───
    const motorJugando = () => motor && ['intro', 'pregunta', 'resultado', 'marcador'].includes(motor.G.fase);
    const salirPregunta = () => motorJugando() ? '¿Terminar?' : motor ? '¿Cerrar sala?' : (E && yoEn() && E.fase !== 'sala') ? '¿Salir?' : '';
    function botonSalir() {
      const armado = salirHasta > Date.now() && salirPregunta();
      return `<button type="button" class="f-salir${armado ? ' seguro' : ''}" data-salir aria-label="${armado ? 'Toca otra vez para confirmar' : 'Salir'}">${armado ? esc(armado) : '✕'}</button>`;
    }
    function refrescarSalir() { app.querySelectorAll('[data-salir]').forEach((b) => { b.outerHTML = botonSalir(); }); }
    function salir() {
      if (salirPregunta() && salirHasta <= Date.now()) {
        salirHasta = Date.now() + 3000; clearTimeout(salirTimer);
        salirTimer = setTimeout(() => { salirHasta = 0; refrescarSalir(); }, 3000);
        refrescarSalir(); return;
      }
      salirHasta = 0; clearTimeout(salirTimer);
      if (motorJugando()) { motor.otra(); refrescarSalir(); return; }
      try { audioM && audioM.pause(); } catch (e) {}
      try { canal && canal.untrack(); } catch (e) {}
      if (motor) motor.cerrar();
      location.href = location.pathname;
    }
    app.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-salir]')) salir(); });
    function pintar() {
      const vid = app.querySelector('.m-video');
      pintarBase();
      const nuevo = app.querySelector('.m-video');
      if (vid && nuevo && vid !== nuevo && vid.dataset.id === nuevo.dataset.id) nuevo.replaceWith(vid);
      prepararPixel();
    }
    function prepararPixel() {
      const cv = app.querySelector('canvas.m-pixel'); if (!cv || cv.dataset.ok) return;
      cv.dataset.ok = '1'; pixelM = null;
      const img = new Image();
      img.onload = () => {
        const pasos = [5, 7, 9, 12, 16, 21, 28, 38, 50, 66, 88, 118, 160, 220], ratio = img.naturalHeight / img.naturalWidth;
        let ultimo = -1;
        cv.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`;
        pixelM = (p) => {
          const k = Math.min(pasos.length - 1, Math.floor(Math.max(0, p) * pasos.length));
          if (k === ultimo || !cv.isConnected) return; ultimo = k;
          const w = pasos[k]; cv.width = w; cv.height = Math.max(1, Math.round(w * ratio));
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        };
        const t = relojPausa != null ? relojPausa : Math.max(0, relojFin - Date.now());
        pixelM(E && E.dura ? 1 - t / E.dura : 0);
      };
      img.src = cv.dataset.src;
    }
    function mediaM(q, res) {
      const m = q.m || {}, caja = (h) => `<div class="m-media">${h}</div>`;
      if (m.youtube) {
        const d = m.desde || 0, h = m.hasta || d + 20;
        return caja(`<div class="m-video" data-id="${esc(claveLocal.replace(/^resultado/, 'pregunta'))}"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(m.youtube)}?autoplay=1&controls=0&modestbranding=1&rel=0&playsinline=1&iv_load_policy=3&fs=0&start=${d}&end=${h}" allow="autoplay; encrypted-media"></iframe><i class="tapa arriba"></i><i class="tapa abajo"></i></div>`);
      }
      if (m.audio) return caja(`<div class="h-musica ${res || (E && E.pul) ? 'parada' : ''}">${Array.from({ length: 18 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>${res && m.pista ? `<div class="m-sub">${esc(m.pista)}</div>` : ''}`);
      if (q.t === 'orden') return '';
      if (m.carteles && m.carteles.length) return caja(`<div class="m-carteles">${m.carteles.map((u, i) => `<figure class="${res ? (i === res.c ? 'bien' : 'mal') : ''}" style="--c:${OPS[i]}"><img src="${esc(u)}" alt="">${q.t === 'pareja' ? `<span class="forma">${FORMAS[i]}</span>` : ''}</figure>`).join('')}</div>`);
      if (m.personas) return caja(`<div class="m-personas">${m.personas.map((x) => `<figure>${x.foto ? `<img src="${esc(x.foto)}" alt="">` : '<span></span>'}<figcaption>${esc(x.nombre)}</figcaption></figure>`).join('')}</div>`);
      if (q.x) return caja(`<blockquote class="m-texto ${q.x.length > 160 ? 'largo' : ''}">${esc(q.x)}${res && q.w ? `<cite>${esc(q.w)}</cite>` : ''}</blockquote>`);
      if (m.imagen) return caja(m.efecto === 'pixelado' && !res ? `<canvas class="m-pixel" data-src="${esc(m.imagen)}"></canvas>` : `<img src="${esc(m.imagen)}" alt="">`);
      return '';
    }
    function pintarSalaCreador() {
      const G = motor.G, disp = motor.disponibles(), n = G.elegidas.length, js = [...G.jugadores.values()];
      const favs = FAVORITAS.filter((x) => disp.some((c) => c.k === x));
      app.innerHTML = `${barra()}
        <div class="m-crear">
          <div class="m-invita"><div class="qr">${fiestaQR(motor.enlace)}</div><div class="m-invita-d"><div class="m-codigo">${esc(codigo)}</div><button type="button" class="m-sec" id="m-compartir">Invitar</button></div></div>
          <div class="m-jugs">${js.map((j) => `<span class="jug">${ficha(j)}</span>`).join('')}<span class="m-cuenta">${js.length}/${MAX_JUGADORES}</span></div>
          <div class="seg">${TIPOS.map((t, i) => `<button type="button" class="${G.tipo === i ? 'on' : ''}" data-tipo="${i}">${t}</button>`).join('')}</div>
          <div class="seg">${PARTIDAS.map((p) => `<button type="button" class="${n === p.r && favs.slice(0, p.r).every((x) => G.elegidas.includes(x)) ? 'on' : ''}" data-partida="${p.k}">${p.n} · ${p.r}</button>`).join('')}</div>
          <div class="m-cats">${disp.map((c) => `<button type="button" class="chip ${G.elegidas.includes(c.k) ? 'on' : ''}" data-cat="${c.k}">${c.n}</button>`).join('')}</div>
          <div class="f-tmdb">Datos e imágenes: TMDB</div>
        </div>
        <div class="m-pie">${G.fase === 'fallo'
          ? `<div class="m-fallo" role="alert"><b>${esc(G.fallo)}</b><div class="m-fallo-b"><button type="button" class="m-sec" id="m-a-sala">Volver a la sala</button><button type="button" class="m-entrar" id="m-reintentar">Reintentar</button></div></div>`
          : `<button type="button" class="m-entrar" id="m-empezar" ${G.fase === 'cargando' || !n || !js.length ? 'disabled' : ''}>${G.fase === 'cargando' ? '…' : `Empezar · ${n * POR_RONDA}`}</button>`}</div>`;
      app.querySelectorAll('[data-tipo]').forEach((b) => b.onclick = () => motor.tipo(+b.dataset.tipo));
      app.querySelectorAll('[data-partida]').forEach((b) => b.onclick = () => motor.partida(b.dataset.partida));
      app.querySelectorAll('[data-cat]').forEach((b) => b.onclick = () => motor.alternar(b.dataset.cat));
      const emp = document.getElementById('m-empezar'); if (emp) emp.onclick = () => { desbloquearAudio(); motor.empezar(); };
      const rei = document.getElementById('m-reintentar'); if (rei) rei.onclick = () => { desbloquearAudio(); motor.empezar(); };
      const vol = document.getElementById('m-a-sala'); if (vol) vol.onclick = () => motor.otra();
      document.getElementById('m-compartir').onclick = async (ev) => {
        try { if (navigator.share) { await navigator.share({ title: 'FiestaMood', url: motor.enlace }); return; } } catch (e) { return; }
        try { await navigator.clipboard.writeText(motor.enlace); ev.target.textContent = 'Enlace copiado'; } catch (e) {}
      };
    }
    function pintarBase() {
      if (!dentro) return;
      const f0 = E && E.fase, firma = [hayTele, noSala, f0, claveLocal, f0 === 'pregunta'
        ? [E.q.modo, E.pul && E.pul.id, (E.bloq || []).includes(id), (E.resp || []).includes(id) || mia != null, JSON.stringify(mia), tardeYo(), local.orden.join('.')].join(',')
        : JSON.stringify([yoEn(), E && (E.tabla || []).length, puesto(), E && E.res && E.res.por && E.res.por[id], motor && [motor.G.tipo, motor.G.elegidas, motor.G.jugadores.size, motor.G.fase]])].join('|');
      // (antes comparaba className === 'movil' y con «con-media» repintaba en cada mensaje, cambiando los botones bajo el dedo)
      if (firma === vista && app.classList.contains('movil') && !app.querySelector('.m-unirse')) return;
      vista = firma;
      app.className = 'movil';
      clearInterval(relojTimer); relojTimer = null;
      if (!E || !hayTele) {
        app.innerHTML = `${barra()}<div class="m-centro"><div class="giro"></div><div class="m-sub" id="m-aviso2">${hayTele ? '' : (noSala ? 'No encuentro la sala ' : 'Sala ') + esc(codigo)}</div></div>`;
        return;
      }
      const f = E.fase;
      app.classList.toggle('con-media', !!(E.q && (E.q.m || E.q.x)));
      if (!yoEn() && (f !== 'sala' || (E.tabla || []).length >= MAX_JUGADORES)) {
        app.innerHTML = `${barra()}<div class="m-centro"><div class="m-tit">${f === 'sala' ? 'Sala llena' : 'Partida en marcha'}</div><div class="m-sub">${esc(codigo)}</div></div>`; return;
      }
      if (motor && (f === 'sala' || f === 'cargando')) return pintarSalaCreador();
      if (f === 'sala' || f === 'cargando') { app.innerHTML = `${barra()}<div class="m-centro"><span class="ava enorme" style="--c:${colorDe(yo.color)}">${inicial(yo.nombre)}</span><div class="m-tit">${esc(yo.nombre)}</div><div class="m-sub">${(E.tabla || []).length} en la sala</div><button type="button" class="m-sec" id="m-cambiar">Cambiar nombre</button></div>`; document.getElementById('m-cambiar').onclick = () => { dentro = false; vista = ''; unirse(); }; return; }
      if (f === 'intro') { app.innerHTML = `${barra()}<div class="m-centro"><div class="m-sub">Ronda ${E.ronda} de ${E.rondas}</div><div class="m-tit grande">${esc(E.cat)}</div></div>`; return; }
      if (f === 'marcador' || f === 'podio') {
        const p = puesto(), j = yoEn() || { puntos: 0 };
        app.innerHTML = `${barra()}<div class="m-centro"><div class="m-puesto ${p === 1 ? 'oro' : ''}">${p || '–'}º</div><div class="m-sub">${j.puntos} puntos</div>${f === 'podio' ? `<div class="m-tit">${p === 1 ? '¡Has ganado!' : ''}</div>` : ''}${f === 'podio' && motor ? `<button type="button" class="m-entrar corto" id="m-otra">Otra partida</button>` : ''}</div>`;
        const o = document.getElementById('m-otra'); if (o) o.onclick = () => motor.otra();
        return;
      }
      if (f === 'resultado') return pintarResultado();
      if (f === 'pregunta') return pintarPregunta();
    }
    function botonesOps(o, deshabilitar, elegida = null) {
      const fotos = E && E.q && E.q.m && E.q.m.fotos;
      o = o.slice(0, OPS.length);
      return `<div class="m-ops n${o.length}">${o.map((t, i) => `<button type="button" class="m-op${elegida === i ? ' elegida' : ''}" style="--c:${OPS[i]}" data-v="${i}" ${deshabilitar ? 'disabled' : ''}>${FORMAS[i]}${fotos && fotos[t] ? `<img class="op-foto" src="${esc(fotos[t])}" alt="">` : ''}<span>${esc(t)}</span></button>`).join('')}</div>`;
    }
    function reloj() {
      const pinta = () => { const b = app.querySelector('.m-reloj i'); if (!b) return; const t = relojPausa != null ? relojPausa : Math.max(0, relojFin - Date.now()); b.style.transform = `scaleX(${E.dura ? t / E.dura : 0})`; if (pixelM && E.dura) pixelM(1 - t / E.dura); };
      pinta(); relojTimer = setInterval(pinta, 200);
    }
    function pintarPregunta() {
      const q = E.q, ya = (E.resp || []).includes(id) || mia != null;
      const cab = `${barra()}<div class="m-reloj"><i></i></div><div class="m-preg">${esc(q.p)}</div>${mediaM(q, null)}`;
      if (q.modo === 'pulsador') {
        // la tele dice quién tiene el turno y apunta en «tarde» a quien pulsó cuando ya lo tenía otro
        const bloq = (E.bloq || []).includes(id), tarde = tardeYo(), aviso = (t) => `<div class="m-aviso-pul">${t}</div>`;
        const marcar = (b) => app.querySelectorAll('.m-op').forEach((x) => { x.disabled = true; x.classList.toggle('elegida', x === b); });
        if (E.pul && E.pul.id === id) {
          // en solo móviles la respuesta ya salió con el toque; con tele se elige ahora
          const ya = mia != null;
          app.innerHTML = `${cab}<div class="m-tuyo">¡Tu turno!</div>${botonesOps(q.o || [], ya, ya ? mia : null)}`;
          if (!ya) app.querySelectorAll('.m-op').forEach((b) => b.onclick = () => { mia = +b.dataset.v; mandar('respuesta', { v: mia, n: toque }); marcar(b); });
        } else if (E.pul) {
          const quien = (E.tabla || []).find((j) => j.id === E.pul.id) || {};
          app.innerHTML = `${cab}<div class="m-centro"><span class="ava enorme" style="--c:${colorDe(quien.color)}">${inicial(E.pul.nombre)}</span><div class="m-tit">${esc(E.pul.nombre)}</div>${!bloq && (tarde || mia != null) ? aviso('Ha pulsado antes que tú') : ''}</div>`;
        } else if (bloq) {
          app.innerHTML = `${cab}<div class="m-centro"><div class="m-x">✕</div></div>`;
        } else if (q.m) {
          // solo móviles: tocar una opción es pulsar y responder a la vez; el primero que acierta se lo lleva
          const espera = mia != null && !tarde;
          app.innerHTML = `${cab}${tarde ? aviso('Otro jugador pulsó antes y no acertó. Puedes volver a probar') : ''}${botonesOps(q.o || [], espera, espera ? mia : null)}`;
          if (!espera) app.querySelectorAll('.m-op').forEach((b) => b.onclick = () => {
            if (b.disabled) return;
            if (navigator.vibrate) navigator.vibrate(40);
            const n = ++toque; mia = +b.dataset.v;
            mandar('pulsar', { n }); mandar('respuesta', { v: mia, n });
            marcar(b);
            const av = app.querySelector('.m-aviso-pul'); if (av) av.remove();
          });
        } else {
          app.innerHTML = `${cab}<div class="m-centro">${tarde ? aviso('Otro jugador pulsó antes y no acertó. Puedes volver a probar') : ''}<button type="button" class="m-pulsador" id="m-pul">¡La sé!</button></div>`;
          const b = document.getElementById('m-pul');
          const go = (ev) => { ev.preventDefault(); if (b.disabled) return; b.disabled = true; b.classList.add('pulsado'); if (navigator.vibrate) navigator.vibrate(40); mandar('pulsar', { n: ++toque }); };
          b.addEventListener('pointerdown', go); b.addEventListener('click', go);
        }
        reloj(); return;
      }
      if (ya) {
        const v = mia;
        const elegido = typeof v === 'number' && q.o && q.o[v] != null && q.t !== 'numero'
          ? `<div class="m-sol" style="--c:${OPS[v]}">${FORMAS[v]}<span>${esc(q.o[v])}</span></div>`
          : q.t === 'numero' && v != null ? `<div class="m-puesto">${esc(v)}</div>` : `<div class="m-enviado"></div>`;
        app.innerHTML = `${cab}<div class="m-centro">${elegido}</div>`; reloj(); return;
      }
      if (q.t === 'numero') {
        app.innerHTML = `${cab}<div class="m-anio"><div class="m-anio-n" id="m-anio">${local.anio}</div>
          <div class="m-anio-b">${[-10, -1, 1, 10].map((d) => `<button type="button" data-d="${d}">${d > 0 ? '+' + d : '−' + Math.abs(d)}</button>`).join('')}</div>
          <input type="range" id="m-rango" min="${q.min}" max="${q.max}" value="${local.anio}"></div>
          <button type="button" class="m-entrar" id="m-enviar">Enviar</button>`;
        const n = document.getElementById('m-anio'), rg = document.getElementById('m-rango');
        const pon = (v) => { local.anio = Math.max(q.min, Math.min(q.max, v)); n.textContent = local.anio; rg.value = local.anio; };
        app.querySelectorAll('[data-d]').forEach((b) => b.onclick = () => pon(local.anio + +b.dataset.d));
        rg.oninput = () => pon(+rg.value);
        document.getElementById('m-enviar').onclick = () => { mia = local.anio; mandar('respuesta', { v: local.anio }); pintar(); };
        reloj(); return;
      }
      if (q.t === 'orden') {
        const sel = local.orden, todos = sel.length === q.o.length;
        app.innerHTML = `${cab}<div class="m-orden">${q.o.map((t, i) => { const p = sel.indexOf(i); return `<button type="button" class="${p >= 0 ? 'on' : ''}" data-i="${i}"><b>${p >= 0 ? p + 1 : 'ABCDEFG'[i]}</b>${q.k && q.k[i] ? `<img src="${esc(q.k[i])}" alt="">` : ''}<span>${esc(t)}</span></button>`; }).join('')}</div>
          <button type="button" class="m-entrar" id="m-enviar" ${todos ? '' : 'disabled'}>Enviar</button>`;
        app.querySelectorAll('[data-i]').forEach((b) => b.onclick = () => { const i = +b.dataset.i, p = sel.indexOf(i); if (p >= 0) sel.splice(p); else sel.push(i); pintar(); });
        document.getElementById('m-enviar').onclick = () => { if (sel.length !== q.o.length) return; mia = sel.slice(); mandar('respuesta', { v: sel.slice() }); pintar(); };
        reloj(); return;
      }
      app.innerHTML = `${cab}${botonesOps(q.o || [], false)}`;
      app.querySelectorAll('.m-op').forEach((b) => b.onclick = () => { mia = +b.dataset.v; mandar('respuesta', { v: mia }); pintar(); });
      reloj();
    }
    function pintarResultado() {
      const res = E.res || { c: undefined, e: '', por: {} }, p = res.por[id] || null, q = E.q, c = res.c;
      let det = '';
      if (q.t === 'numero') det = `<div class="m-sub">${Number.isFinite(c) ? c : '—'}${p && p.v != null ? ' · tú: ' + esc(p.v) : ''}</div>`;
      else if (q.o && Number.isInteger(c) && c >= 0 && c < Math.min(q.o.length, OPS.length)) det = `<div class="m-sol" style="--c:${OPS[c]}">${FORMAS[c]}<span>${esc(q.o[c])}</span></div>`;
      // pulsador: si mi toque no contó es que otro pulsó antes
      const tarde = !p && q.modo === 'pulsador' && (tardeYo() || mia != null) ? `<div class="m-aviso-pul">Otro jugador ha pulsado antes</div>` : '';
      app.innerHTML = `${barra()}${mediaM(q, res)}<div class="m-centro">${p && p.g ? `<div class="m-ok grande">+${p.g}</div>` : `<div class="m-x">${p ? '✕' : '—'}</div>`}${tarde}${det}<div class="m-sub">${puesto()}º</div></div>`;
    }
    window.addEventListener('beforeunload', () => { try { canal && canal.untrack(); } catch (e) {} });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && canal) mandar('hola', {}); });
    if (op.reanudar && yo.nombre) {
      // tras recargar, el sonido necesita otro toque en la pantalla
      app.addEventListener('pointerdown', () => { desbloquearAudio(); sonando = ''; sonido(); }, { once: true });
      conectar();
    } else unirse();
    return () => { if (motor && ['sala', 'cargando', 'podio', 'fallo'].includes(motor.G.fase)) { vista = ''; pintar(); } };
  }
})();
