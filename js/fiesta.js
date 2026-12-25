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
  const inicial = (n) => esc((n || '?').trim().charAt(0).toUpperCase());
  const ficha = (j, extra = '') => `<span class="ava" style="--c:${j.color}">${inicial(j.nombre)}</span><span class="nom">${esc(j.nombre)}</span>${extra}`;
  const modoDe = (q, cat) => (cat && cat.pulsador && q.t === 'opciones') ? 'pulsador' : q.t;
  const duracion = (q, modo) => modo === 'pulsador' ? 30000 : q.t === 'orden' ? 30000 : (q.m && q.m.youtube) ? 25000 : (q.x && q.x.length > 160) ? 25000 : 20000;

  const sala = (new URLSearchParams(location.search).get('sala') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  const esMovil = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
  if (sala) movil(sala); else if (esMovil) inicioMovil(); else tele();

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
      </div>`;
    const inp = document.getElementById('m-codigo');
    const unir = () => { const c = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length < 4) { inp.focus(); return; } history.replaceState(null, '', '?sala=' + c); movil(c); };
    document.getElementById('m-unir').onclick = unir;
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') unir(); });
    document.getElementById('m-crear').onclick = () => {
      desbloquearAudio();
      let repintar = () => {};
      const motor = tele({ sinPantalla: true, alCambiar: () => repintar() });
      repintar = movil(motor.codigo, { motor });
    };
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
    const sinPantalla = !!op.sinPantalla, raiz = sinPantalla ? document.createElement('div') : app;
    if (!sinPantalla) document.documentElement.classList.add('es-tele');
    const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const codigo = Array.from({ length: 4 }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join('');
    const enlace = `${location.origin}${location.pathname.replace(/[^/]*$/, '')}fiesta.html?sala=${codigo}`;
    const G = {
      fase: 'sala', tipo: ls.get('fiesta:tipo', 0), partida: 'normal', elegidas: [], jugadores: new Map(),
      rondas: [], r: 0, i: 0, q: null, modo: '', dura: 0, fin: 0, restante: 0, respuestas: new Map(), bloqueados: new Set(),
      pul: null, res: null, timer: null, paso: null, seq: 0, cache: {}
    };
    const disponibles = () => CATS.filter((c) => G.tipo === 0 ? c.p : G.tipo === 1 ? c.s : true);
    const elegirPartida = (k) => {
      G.partida = k; const n = PARTIDAS.find((p) => p.k === k).r, disp = disponibles().map((c) => c.k);
      G.elegidas = FAVORITAS.filter((x) => disp.includes(x)).slice(0, n);
    };
    elegirPartida('normal');

    const canal = sb.channel('fiesta-' + codigo, { config: { broadcast: { self: false }, presence: { key: 'tele' } } });
    canal
      .on('presence', { event: 'sync' }, () => {
        const est = canal.presenceState(), vistos = new Set();
        for (const [id, l] of Object.entries(est)) {
          if (id === 'tele') continue;
          const p = (l && l[0]) || {}; vistos.add(id);
          const j = G.jugadores.get(id);
          if (j) { j.online = true; if (p.nombre) j.nombre = p.nombre; if (p.color) j.color = p.color; }
          else if (G.jugadores.size >= MAX_JUGADORES || G.fase !== 'sala') continue;
          else G.jugadores.set(id, { id, nombre: String(p.nombre || 'Jugador').slice(0, 14), color: p.color || COLORES[G.jugadores.size % COLORES.length], puntos: 0, online: true });
        }
        for (const j of G.jugadores.values()) j.online = vistos.has(j.id);
        if (G.fase === 'sala') for (const [id, j] of [...G.jugadores]) if (!j.online) G.jugadores.delete(id);
        if (G.fase === 'pregunta' || G.fase === 'resultado') pintarLado(); else pintar();
        enviar();
      })
      .on('broadcast', { event: 'hola' }, () => enviar())
      .on('broadcast', { event: 'pulsar' }, ({ payload }) => pulsar(payload && payload.id))
      .on('broadcast', { event: 'respuesta' }, ({ payload }) => responder(payload || {}))
      .subscribe((s) => { if (s === 'SUBSCRIBED') canal.track({ tele: 1 }); });

    // ─── estado público: nunca lleva la respuesta buena antes de enseñarla ───
    let envioPend = null, ultimoEnvio = 0;
    function enviar() {
      const ahora = Date.now(), hueco = 250 - (ahora - ultimoEnvio);
      if (hueco > 0) { if (!envioPend) envioPend = setTimeout(() => { envioPend = null; enviar(); }, hueco); return; }
      ultimoEnvio = ahora;
      const q = G.q, ronda = G.rondas[G.r];
      const e = { fase: G.fase, seq: ++G.seq, tabla: tabla().map(({ id, nombre, color, puntos }) => ({ id, nombre, color, puntos })) };
      if (ronda) Object.assign(e, { ronda: G.r + 1, rondas: G.rondas.length, cat: ronda.cat.n, i: G.i + 1, n: ronda.preguntas.length });
      if (q && (G.fase === 'pregunta' || G.fase === 'resultado')) {
        e.q = { t: q.t, modo: G.modo, o: q.o || null, p: q.p, min: ANIO_MIN, max: ANIO_MAX };
        if (sinPantalla) Object.assign(e.q, { m: q.m || null, x: q.x || null, k: q.k || null, w: G.fase === 'resultado' ? q.w || null : null });
        e.quedan = G.fase === 'pregunta' ? quedan() : 0; e.dura = G.dura;
        e.resp = [...G.respuestas.keys()]; e.bloq = [...G.bloqueados];
        if (G.pul) e.pul = { id: G.pul.id, nombre: (G.jugadores.get(G.pul.id) || {}).nombre || '', quedan: Math.max(0, G.pul.hasta - Date.now()) };
        if (G.fase === 'resultado') e.res = G.res;
      }
      canal.send({ type: 'broadcast', event: 'estado', payload: e });
    }
    const tabla = () => [...G.jugadores.values()].sort((a, b) => b.puntos - a.puntos || a.nombre.localeCompare(b.nombre));
    const quedan = () => G.pul ? G.restante : Math.max(0, G.fin - Date.now());

    // ─── preguntas ───
    async function cargar(dir, k) {
      const clave = dir + '/' + k;
      if (!G.cache[clave]) G.cache[clave] = fetch(`fiesta/${dir}/${k}.json`).then((r) => r.ok ? r.json() : []).catch(() => []);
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
      if (!G.jugadores.size || !G.elegidas.length) return;
      ls.set('fiesta:tipo', G.tipo);
      G.fase = 'cargando'; pintar();
      const cats = G.elegidas.map((k) => CATS.find((c) => c.k === k));
      const rondas = [];
      for (const cat of cats) { const p = escoger(await preguntasDe(cat)); if (p.length) rondas.push({ cat, preguntas: p }); }
      if (!rondas.length) { G.fase = 'sala'; pintar(); return; }
      G.rondas = rondas; G.r = 0; G.i = 0;
      for (const j of G.jugadores.values()) j.puntos = 0;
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
      G.respuestas = new Map(); G.bloqueados = new Set(); G.pul = null; G.res = null;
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
    function pulsar(id) {
      if (G.fase !== 'pregunta' || G.modo !== 'pulsador' || G.pul || !G.jugadores.has(id) || G.bloqueados.has(id)) return;
      G.restante = quedan(); G.pul = { id, hasta: Date.now() + 8000 };
      pausarMedia(true); pintarPulsador(); pintarLado(); enviar();
    }
    function fallaPulsador() {
      if (!G.pul) return;
      G.bloqueados.add(G.pul.id); G.pul = null; G.fin = Date.now() + G.restante;
      if (activos().every((j) => G.bloqueados.has(j.id))) return cerrar();
      pausarMedia(false); pintarPulsador(); pintarLado(); actualizarReloj(quedan()); enviar();
    }
    function responder({ id, v }) {
      if (G.fase !== 'pregunta' || !G.jugadores.has(id)) return;
      const q = G.q;
      if (G.modo === 'pulsador') {
        if (!G.pul || G.pul.id !== id) return;
        if (+v === q.c) {
          const frac = G.restante / G.dura;
          G.respuestas.set(id, { v: +v, g: Math.round((400 + 600 * frac) / 10) * 10 });
          G.pul = null; return cerrar();
        }
        G.respuestas.set(id, { v: +v, g: 0 });
        return fallaPulsador();
      }
      if (G.respuestas.has(id)) return;
      G.respuestas.set(id, { v, t: G.dura - quedan() });
      pintarLado(); enviar();
      if (activos().every((j) => G.respuestas.has(j.id))) {
        const minimo = q.m && (q.m.youtube || q.m.audio) ? G.inicio + 12000 : 0;
        G.fin = Math.min(G.fin, Math.max(Date.now() + 700, minimo));
      }
    }
    function puntos(r) {
      const q = G.q, rapido = (t) => Math.round((500 + 500 * Math.max(0, 1 - t / G.dura)) / 10) * 10;
      if (q.t === 'numero') { const d = Math.abs(+r.v - q.r); return { ok: d === 0, cerca: d <= 2, g: d === 0 ? 1000 : Math.max(0, 800 - d * 100) }; }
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
        p.v = r.v; j.puntos += p.g; por[id] = p;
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
          </section>
        </div>`;
      raiz.querySelectorAll('[data-tipo]').forEach((b) => b.onclick = () => { G.tipo = +b.dataset.tipo; const disp2 = disponibles().map((c) => c.k); G.elegidas = G.elegidas.filter((k) => disp2.includes(k)); if (!G.elegidas.length) elegirPartida(G.partida); pintarSala(); });
      raiz.querySelectorAll('[data-partida]').forEach((b) => b.onclick = () => { elegirPartida(b.dataset.partida); pintarSala(); });
      raiz.querySelectorAll('[data-cat]').forEach((b) => b.onclick = () => { const k = b.dataset.cat; G.elegidas = G.elegidas.includes(k) ? G.elegidas.filter((x) => x !== k) : [...G.elegidas, k]; pintarSala(); });
      raiz.querySelector('.h-empezar').onclick = empezar;
      const f2 = foco && raiz.querySelector(`[data-foco="${foco}"]`);
      (f2 && !f2.disabled ? f2 : raiz.querySelector('.h-empezar:not([disabled])') || raiz.querySelector('[data-foco="partida-normal"]')).focus({ preventScroll: true });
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
        return `<div class="op ${cls}" style="--c:${OPS[i]}">${FORMAS[i]}${fotos && fotos[o] ? `<img class="op-foto" src="${esc(fotos[o])}" alt="">` : ''}<span class="op-t">${esc(o)}</span>${quien.length ? `<span class="op-quien">${quien.map((j) => `<span class="ava mini" style="--c:${j.color}">${inicial(j.nombre)}</span>`).join('')}</span>` : ''}</div>`;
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
      if (!t.classList.contains('on') || t.dataset.id !== j.id) { t.dataset.id = j.id; t.classList.add('on'); t.innerHTML = `<div class="h-turno-c" style="--c:${j.color}"><span class="ava grande" style="--c:${j.color}">${inicial(j.nombre)}</span><span class="nom">${esc(j.nombre)}</span><span class="cuenta"></span></div>`; }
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
      raiz.innerHTML = `<div class="h-marcador"><h2>Tras la ronda ${G.r + 1} de ${G.rondas.length}</h2><ol>${t.map((j, i) => `<li style="--c:${j.color};--w:${Math.max(4, j.puntos / max * 100)}%;--d:${i * 90}ms"><span class="pos">${i + 1}</span>${ficha(j)}<span class="barra"><i></i></span><span class="pts">${j.puntos}</span></li>`).join('')}</ol></div>`;
    }
    function pintarPodio() {
      const t = tabla(), [a, b, c] = t;
      const col = (j, n) => j ? `<div class="col p${n}" style="--c:${j.color}"><span class="ava grande" style="--c:${j.color}">${inicial(j.nombre)}</span><span class="nom">${esc(j.nombre)}</span><span class="pts">${j.puntos}</span><div class="peana"><b>${n}</b></div></div>` : '<div class="col vacia"></div>';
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
        const els = [...raiz.querySelectorAll('button:not([disabled]), a[href]')]; if (!els.length) return;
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
    window.addEventListener('beforeunload', () => { try { canal.untrack(); sb.removeChannel(canal); } catch (e) {} });
    setInterval(() => { if (G.fase !== 'pregunta') enviar(); }, 4000);
    pintar();
    return {
      codigo, enlace, G, disponibles,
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
    if (!id) { id = 'j' + Math.random().toString(36).slice(2, 10); ls.set('fiesta:id', id); }
    const yo = { id, nombre: ls.get('fiesta:nombre', ''), color: ls.get('fiesta:color', COLORES[Math.floor(Math.random() * COLORES.length)]) };
    let E = null, dentro = false, canal = null, hayTele = false, mia = null, seqVisto = 0, local = { anio: 2000, orden: [] }, claveLocal = '', relojFin = 0, relojPausa = null, relojTimer = null, vista = '';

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
      canal = cli.channel('fiesta-' + codigo, { config: { broadcast: { self: false }, presence: { key: id } } });
      canal
        .on('presence', { event: 'sync' }, () => { hayTele = !!canal.presenceState().tele; pintar(); })
        .on('broadcast', { event: 'estado' }, ({ payload }) => { if (!payload || payload.seq < seqVisto - 50) return; seqVisto = payload.seq; recibir(payload); })
        .subscribe((s) => {
          if (s === 'SUBSCRIBED') { canal.track({ nombre: yo.nombre, color: yo.color }); canal.send({ type: 'broadcast', event: 'hola', payload: { id } }); }
          if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') pintar();
        });
      pintar();
      setTimeout(() => { if (!hayTele && !E) { const a = document.getElementById('m-aviso2'); if (a) a.textContent = 'No encuentro la sala ' + codigo; } }, 6000);
    }
    const mandar = (event, payload) => canal && canal.send({ type: 'broadcast', event, payload: { id, ...payload } });
    function recibir(e) {
      const clave = `${e.fase}|${e.ronda}|${e.i}`;
      if (clave !== claveLocal) { claveLocal = clave; mia = null; local = { anio: 2000, orden: [] }; if (e.fase === 'pregunta' && navigator.vibrate) navigator.vibrate(25); }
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
      return `<header class="m-top"><span class="ava" style="--c:${yo.color}">${inicial(yo.nombre)}</span><span class="nom">${esc(yo.nombre)}</span><span class="pts">${j.puntos || 0}</span></header>`;
    }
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
        </div>
        <div class="m-pie"><button type="button" class="m-entrar" id="m-empezar" ${G.fase === 'cargando' || !n || !js.length ? 'disabled' : ''}>${G.fase === 'cargando' ? '…' : `Empezar · ${n * POR_RONDA}`}</button></div>`;
      app.querySelectorAll('[data-tipo]').forEach((b) => b.onclick = () => motor.tipo(+b.dataset.tipo));
      app.querySelectorAll('[data-partida]').forEach((b) => b.onclick = () => motor.partida(b.dataset.partida));
      app.querySelectorAll('[data-cat]').forEach((b) => b.onclick = () => motor.alternar(b.dataset.cat));
      document.getElementById('m-empezar').onclick = () => { desbloquearAudio(); motor.empezar(); };
      document.getElementById('m-compartir').onclick = async (ev) => {
        try { if (navigator.share) { await navigator.share({ title: 'FiestaMood', url: motor.enlace }); return; } } catch (e) { return; }
        try { await navigator.clipboard.writeText(motor.enlace); ev.target.textContent = 'Enlace copiado'; } catch (e) {}
      };
    }
    function pintarBase() {
      if (!dentro) return;
      const f0 = E && E.fase, firma = [hayTele, f0, claveLocal, f0 === 'pregunta'
        ? [E.q.modo, E.pul && E.pul.id, (E.bloq || []).includes(id), (E.resp || []).includes(id) || mia != null, local.orden.join('.')].join(',')
        : JSON.stringify([yoEn(), E && (E.tabla || []).length, puesto(), E && E.res && E.res.por && E.res.por[id], motor && [motor.G.tipo, motor.G.elegidas, motor.G.jugadores.size, motor.G.fase]])].join('|');
      if (firma === vista && app.className === 'movil') return;
      vista = firma;
      app.className = 'movil';
      clearInterval(relojTimer); relojTimer = null;
      if (!E || !hayTele) {
        app.innerHTML = `${barra()}<div class="m-centro"><div class="giro"></div><div class="m-sub" id="m-aviso2">${hayTele ? '' : 'Sala ' + esc(codigo)}</div></div>`;
        return;
      }
      const f = E.fase;
      app.classList.toggle('con-media', !!(E.q && (E.q.m || E.q.x)));
      if (!yoEn() && (f !== 'sala' || (E.tabla || []).length >= MAX_JUGADORES)) {
        app.innerHTML = `${barra()}<div class="m-centro"><div class="m-tit">${f === 'sala' ? 'Sala llena' : 'Partida en marcha'}</div><div class="m-sub">${esc(codigo)}</div></div>`; return;
      }
      if (motor && (f === 'sala' || f === 'cargando')) return pintarSalaCreador();
      if (f === 'sala' || f === 'cargando') { app.innerHTML = `${barra()}<div class="m-centro"><span class="ava enorme" style="--c:${yo.color}">${inicial(yo.nombre)}</span><div class="m-tit">${esc(yo.nombre)}</div><div class="m-sub">${(E.tabla || []).length} en la sala</div><button type="button" class="m-sec" id="m-cambiar">Cambiar nombre</button></div>`; document.getElementById('m-cambiar').onclick = () => { dentro = false; vista = ''; unirse(); }; return; }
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
    function botonesOps(o, deshabilitar) {
      const fotos = E && E.q && E.q.m && E.q.m.fotos;
      return `<div class="m-ops n${o.length}">${o.map((t, i) => `<button type="button" class="m-op" style="--c:${OPS[i]}" data-v="${i}" ${deshabilitar ? 'disabled' : ''}>${FORMAS[i]}${fotos && fotos[t] ? `<img class="op-foto" src="${esc(fotos[t])}" alt="">` : ''}<span>${esc(t)}</span></button>`).join('')}</div>`;
    }
    function reloj() {
      const pinta = () => { const b = app.querySelector('.m-reloj i'); if (!b) return; const t = relojPausa != null ? relojPausa : Math.max(0, relojFin - Date.now()); b.style.transform = `scaleX(${E.dura ? t / E.dura : 0})`; if (pixelM && E.dura) pixelM(1 - t / E.dura); };
      pinta(); relojTimer = setInterval(pinta, 200);
    }
    function pintarPregunta() {
      const q = E.q, ya = (E.resp || []).includes(id) || mia != null;
      const cab = `${barra()}<div class="m-reloj"><i></i></div><div class="m-preg">${esc(q.p)}</div>${mediaM(q, null)}`;
      if (q.modo === 'pulsador') {
        const bloq = (E.bloq || []).includes(id);
        if (E.pul && E.pul.id === id) {
          app.innerHTML = `${cab}<div class="m-tuyo">¡Tu turno!</div>${botonesOps(q.o || [], false)}`;
          app.querySelectorAll('.m-op').forEach((b) => b.onclick = () => { mandar('respuesta', { v: +b.dataset.v }); mia = +b.dataset.v; app.querySelectorAll('.m-op').forEach((x) => { x.disabled = true; x.classList.toggle('elegida', x === b); }); });
        } else if (E.pul) {
          app.innerHTML = `${cab}<div class="m-centro"><span class="ava enorme" style="--c:${(E.tabla.find((j) => j.id === E.pul.id) || {}).color || '#888'}">${inicial(E.pul.nombre)}</span><div class="m-tit">${esc(E.pul.nombre)}</div></div>`;
        } else if (bloq) {
          app.innerHTML = `${cab}<div class="m-centro"><div class="m-x">✕</div></div>`;
        } else if (q.m) {
          // solo móviles: tocar una opción es pulsar y responder a la vez; el primero que acierta se lo lleva
          app.innerHTML = `${cab}${botonesOps(q.o || [], false)}`;
          app.querySelectorAll('.m-op').forEach((b) => b.onclick = () => {
            if (navigator.vibrate) navigator.vibrate(40);
            mandar('pulsar', {}); mandar('respuesta', { v: +b.dataset.v }); mia = +b.dataset.v;
            app.querySelectorAll('.m-op').forEach((x) => { x.disabled = true; x.classList.toggle('elegida', x === b); });
          });
        } else {
          app.innerHTML = `${cab}<div class="m-centro"><button type="button" class="m-pulsador" id="m-pul">¡La sé!</button></div>`;
          const b = document.getElementById('m-pul');
          const go = (ev) => { ev.preventDefault(); if (b.disabled) return; b.disabled = true; b.classList.add('pulsado'); if (navigator.vibrate) navigator.vibrate(40); mandar('pulsar', {}); };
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
      const p = E.res && E.res.por ? E.res.por[id] : null, q = E.q;
      let det = '';
      if (q.t === 'numero') det = `<div class="m-sub">${E.res.c}${p && p.v != null ? ' · tú: ' + esc(p.v) : ''}</div>`;
      else if (q.o && typeof E.res.c === 'number') det = `<div class="m-sol" style="--c:${OPS[E.res.c]}">${FORMAS[E.res.c]}<span>${esc(q.o[E.res.c])}</span></div>`;
      app.innerHTML = `${barra()}${mediaM(q, E.res)}<div class="m-centro">${p && p.g ? `<div class="m-ok grande">+${p.g}</div>` : `<div class="m-x">${p ? '✕' : '—'}</div>`}${det}<div class="m-sub">${puesto()}º</div></div>`;
    }
    window.addEventListener('beforeunload', () => { try { canal && canal.untrack(); } catch (e) {} });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && canal) mandar('hola', {}); });
    unirse();
    return () => { if (motor && ['sala', 'cargando', 'podio'].includes(motor.G.fase)) { vista = ''; pintar(); } };
  }
})();
