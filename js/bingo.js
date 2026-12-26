// CineMood · BingoMood: bingo de películas, series o música para jugar con el móvil.
//
//  · Un móvil crea la sala (bingo.html) y es el anfitrión: lleva la partida y además juega.
//  · Los demás entran con el código o el QR (bingo.html?sala=CODIGO), hasta 8 jugadores.
//  · Cada jugador tiene su cartón (de 4×4 a 8×8). Cada casilla es un reto (el año, el director…).
//    En cada ronda suena o se ve una pista (tráiler, banda sonora, fotograma, frase o canción);
//    cada uno elige una casilla y responde su reto sobre esa película, serie o canción.
//    Si acierta, la casilla queda marcada. Primero se canta línea y después bingo.
//  · Se hablan por un canal en tiempo real de Supabase (bingo-CODIGO), sin cuenta y sin guardar nada.
//    El anfitrión es el único que sabe las respuestas hasta enseñarlas.
//  · Datos en bingo/peliculas.json, bingo/series.json y bingo/musica.json.

(() => {
  const SB_URL = 'https://qdkoksbclukpdvhgrucg.supabase.co';
  const SB_KEY = 'sb_publishable_mEC3C3ZxRmSk8EKSm0HTSw_73a4bOMt';
  const sb = supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'bingo-anonimo' } });
  const IMG = 'https://image.tmdb.org/t/p/';
  const MAX_JUGADORES = 8, REVELA = 9000, GIRO = 3600;

  const HAY_MUSICA = true;
  const MODOS = [{ k: 'peliculas', n: 'Películas' }, { k: 'series', n: 'Series' }, { k: 'musica', n: 'Música' }].filter((m) => HAY_MUSICA || m.k !== 'musica');
  const CATS = {
    peliculas: [
      ['titulo', 'Título', 'Título'], ['anio', 'Año exacto', 'Año'], ['anio3', 'Año ±3', '±3'], ['anio5', 'Año ±5', '±5'],
      ['decada', 'Década', 'Década'], ['siglo', '¿Antes del 2000?', 'Antes 2000'], ['director', 'Director', 'Director'],
      ['protagonista', 'Protagonista', 'Prota'], ['personaje', 'Personaje', 'Personaje'], ['reparto', 'Reparto', 'Reparto'],
      ['genero', 'Género', 'Género'], ['animacion', 'Animación', 'Animación'], ['idioma', 'Idioma', 'Idioma'],
      ['oscar', 'Óscar', 'Óscar'], ['nota', 'Nota +7', 'Nota'], ['duracion', 'Más de 2 h', '2 h'],
      ['taquilla', 'Taquilla', 'Taquilla'], ['presupuesto', 'Presupuesto', 'Coste'], ['saga', '¿Es de una saga?', 'Saga'], ['sagan', 'Nº en la saga', 'Nº saga']
    ],
    series: [
      ['titulo', 'Título', 'Título'], ['anio', 'Año de estreno', 'Año'], ['anio3', 'Año ±3', '±3'], ['anio5', 'Año ±5', '±5'],
      ['decada', 'Década', 'Década'], ['siglo', '¿Antes del 2000?', 'Antes 2000'], ['creador', 'Creador', 'Creador'],
      ['protagonista', 'Protagonista', 'Prota'], ['personaje', 'Personaje', 'Personaje'], ['reparto', 'Reparto', 'Reparto'],
      ['genero', 'Género', 'Género'], ['animacion', 'Animación', 'Animación'], ['idioma', 'Idioma', 'Idioma'],
      ['emision', '¿Sigue en emisión?', 'Emisión'], ['nota', 'Nota +7', 'Nota'], ['temporadas', 'Temporadas', 'Temp.'],
      ['tempo3', 'Más de 3 temporadas', '+3 temp.'], ['episodios', 'Más de 50 episodios', '+50 ep.'], ['cadena', 'Cadena', 'Cadena'], ['final', 'Año del final', 'Final']
    ],
    musica: [
      ['siglo', '¿Antes del 2000?', 'Antes 2000'], ['decada', 'Década', 'Década'], ['grupo', 'Grupo o solista', 'Grupo'],
      ['titulo', 'Título', 'Título'], ['artista', 'Artista', 'Artista'], ['anio3', 'Año ±3', '±3'], ['anio5', 'Año ±5', '±5'], ['anio', 'Año exacto', 'Año']
    ]
  };
  const POR_DEFECTO = {
    peliculas: ['titulo', 'anio5', 'decada', 'siglo', 'director', 'protagonista', 'reparto', 'genero', 'oscar', 'saga'],
    series: ['titulo', 'anio5', 'decada', 'siglo', 'protagonista', 'reparto', 'genero', 'emision', 'cadena', 'tempo3'],
    musica: CATS.musica.map((c) => c[0])
  };
  const PISTAS = {
    peliculas: [['trailer', 'Tráiler'], ['bso', 'Banda sonora'], ['fotograma', 'Fotograma'], ['frase', 'Frase']],
    series: [['trailer', 'Tráiler'], ['fotograma', 'Fotograma']],
    musica: []
  };
  const GEN = { 28: 'Acción', 12: 'Aventura', 16: 'Animación', 35: 'Comedia', 80: 'Crimen', 18: 'Drama', 10751: 'Familia', 14: 'Fantasía', 36: 'Historia', 27: 'Terror', 10402: 'Musical', 9648: 'Misterio', 10749: 'Romance', 878: 'Ciencia ficción', 53: 'Suspense', 10752: 'Bélica', 37: 'Western', 10759: 'Acción y aventura', 10762: 'Infantil', 10765: 'Ciencia ficción y fantasía', 10766: 'Telenovela', 10768: 'Guerra y política' };
  const IDIOMA = { en: 'Inglés', es: 'Español', fr: 'Francés', it: 'Italiano', ja: 'Japonés', ko: 'Coreano', de: 'Alemán', zh: 'Chino', cn: 'Chino', hi: 'Hindi', pt: 'Portugués', ru: 'Ruso', sv: 'Sueco', da: 'Danés', no: 'Noruego', nl: 'Neerlandés', pl: 'Polaco', tr: 'Turco', ca: 'Catalán', th: 'Tailandés', fi: 'Finés', el: 'Griego' };
  const TONOS = ['#E5484D', '#3E8EF7', '#F5B83D', '#3ECF8E', '#A66BFF', '#FF7AB6', '#2CD4D9', '#FF9F43', '#9BE15D', '#E0B0FF', '#F28C8C', '#7FB3FF', '#FFD27F', '#6EE7B7', '#C4A1FF', '#FFA8D2', '#76E4E8', '#FFC08A', '#C7F09B', '#D9C3A5'];
  const OPS = ['#E5484D', '#3E8EF7', '#F5B83D', '#3ECF8E', '#A66BFF', '#FF9F43'];
  const COLORES = ['#E5484D', '#3E8EF7', '#F5B83D', '#3ECF8E', '#A66BFF', '#FF7AB6', '#2CD4D9', '#FF9F43'];
  const ANIO_MIN = 1930, ANIO_MAX = new Date().getFullYear();

  const app = document.getElementById('app');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const azar = (l) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const uno = (l) => l[Math.floor(Math.random() * l.length)];
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const despierto = () => { try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch (e) {} };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') despierto(); });
  const inicial = (n) => esc((n || '?').trim().charAt(0).toUpperCase());
  const ava = (j, cls = '') => `<span class="ava ${cls}" style="--c:${j.c}">${inicial(j.n)}</span>`;
  const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' y ').replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const base = (s) => norm(s).replace(/^(el|la|los|las|lo|the|a|an|un|una|il|le|les) /, '');
  function lev(a, b) {
    if (a === b) return 0; const m = a.length, n = b.length; if (!m || !n) return m || n;
    let p = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) { const q = [i]; for (let j = 1; j <= n; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; }
    return p[n];
  }
  const margen = (n) => n <= 4 ? 0 : n <= 8 ? 1 : n <= 14 ? 2 : Math.floor(n * 0.18);
  function parecido(v, a, persona) {
    const V = base(v), A = base(a); if (V.length < 2 || !A) return false;
    if (V === A || lev(V, A) <= margen(A.length)) return true;
    const corto = base(String(a).split(/[:(\[–—]| - /)[0]);
    if (corto.length >= 4 && corto !== A && lev(V, corto) <= margen(corto.length)) return true;
    if (persona) {
      const ws = A.split(' ');
      if (ws.length > 1) {
        const ult = ws[ws.length - 1], resto = ws.slice(1).join(' ');
        if (ult.length >= 4 && lev(V, ult) <= margen(ult.length)) return true;
        if (resto.length >= 4 && lev(V, resto) <= margen(resto.length)) return true;
        if (ws[0].length >= 4 && lev(V, ws[0]) <= margen(ws[0].length) && persona === 'personaje') return true;
      }
    }
    return false;
  }
  const decada = (y) => Math.floor(y / 10) * 10;
  const nomDecada = (d) => d < 2000 ? `Años ${String(d).slice(2)}` : `Años ${d}`;
  const audio = new Audio(); audio.preload = 'auto';
  let audioOk = false;
  function desbloquearAudio() {
    if (audioOk) return; audioOk = true;
    try { audio.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; audio.play().catch(() => {}); } catch (e) {}
  }

  const sala = (new URLSearchParams(location.search).get('sala') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  document.documentElement.classList.add('es-movil');
  if (sala) jugar(sala, false); else inicio();

  function inicio() {
    app.className = 'movil';
    app.innerHTML = `
      <div class="m-unirse">
        <h1 class="marca">Bingo<b>Mood</b></h1>
        <button type="button" class="m-entrar" id="b-crear">Crear sala</button>
        <div class="m-o"><span>o</span></div>
        <input id="b-codigo" class="m-input centro" maxlength="4" autocapitalize="characters" autocomplete="off" enterkeyhint="go" placeholder="Código">
        <button type="button" class="m-sec ancho" id="b-unir">Unirme</button>
        <a class="m-volver" href="./">CineMood</a>
      </div>`;
    const inp = document.getElementById('b-codigo');
    const unir = () => { const c = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length < 4) { inp.focus(); return; } history.replaceState(null, '', '?sala=' + c); jugar(c, false); };
    document.getElementById('b-unir').onclick = unir;
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') unir(); });
    document.getElementById('b-crear').onclick = () => {
      const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c = ''; for (let i = 0; i < 4; i++) c += L[Math.floor(Math.random() * L.length)];
      history.replaceState(null, '', '?sala=' + c + '&anfitrion=1');
      jugar(c, true);
    };
  }

  // ══════════════════════ PARTIDA (anfitrión y jugadores) ══════════════════════
  function jugar(codigo, anfitrion) {
    if (!anfitrion && new URLSearchParams(location.search).get('anfitrion') === '1' && ls.get('bingo:anfitrion', '') === codigo) anfitrion = true;
    if (anfitrion) ls.set('bingo:anfitrion', codigo);
    let id = ls.get('bingo:id', '');
    if (!id) { id = 'j' + Math.random().toString(36).slice(2, 10); ls.set('bingo:id', id); }
    const yo = { id, n: ls.get('bingo:nombre', ''), c: ls.get('bingo:color', uno(COLORES)) };
    const enlace = location.origin + location.pathname + '?sala=' + codigo;
    let canal = null, E = null, dentro = false, hayAnfitrion = anfitrion, seqVisto = 0;
    let abierta = null, enviada = null, tachada = null, giroFin = 0, giroTimer = null, relojFin = 0, relojTimer = null, montado = '', cache = {}, claveRonda = '', sonando = '', avisoBingo = '';
    const M = anfitrion ? motor() : null;

    // ─── conexión ───
    function unirse() {
      app.className = 'movil';
      app.innerHTML = `
        <div class="m-unirse">
          <h1 class="marca">Bingo<b>Mood</b></h1>
          <div class="m-sala">${esc(codigo)}</div>
          <input id="b-nombre" class="m-input" maxlength="14" autocomplete="nickname" enterkeyhint="go" placeholder="Tu nombre" value="${esc(yo.n)}">
          <div class="m-colores">${COLORES.map((c) => `<button type="button" class="${c === yo.c ? 'on' : ''}" style="--c:${c}" data-c="${c}" aria-label="Color"></button>`).join('')}</div>
          <button type="button" class="m-entrar" id="b-entrar">Entrar</button>
          <div class="m-aviso" id="b-aviso"></div>
        </div>`;
      const inp = document.getElementById('b-nombre');
      app.querySelectorAll('[data-c]').forEach((b) => b.onclick = () => { yo.c = b.dataset.c; app.querySelectorAll('[data-c]').forEach((x) => x.classList.toggle('on', x === b)); });
      const ir = () => { desbloquearAudio(); const n = inp.value.trim().replace(/\s+/g, ' '); if (!n) { inp.focus(); return; } yo.n = n.slice(0, 14); ls.set('bingo:nombre', yo.n); ls.set('bingo:color', yo.c); conectar(); };
      document.getElementById('b-entrar').onclick = ir;
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') ir(); });
      if (!yo.n) setTimeout(() => inp.focus(), 200);
    }
    function conectar() {
      dentro = true; despierto(); ls.set('bingo:ultima', codigo); app.className = 'movil';
      if (canal) { canal.track({ n: yo.n, c: yo.c, h: anfitrion ? 1 : 0 }); pintar(); return; }
      canal = sb.channel('bingo-' + codigo, { config: { broadcast: { self: false }, presence: { key: id } } });
      canal.on('presence', { event: 'sync' }, () => {
        const est = canal.presenceState();
        hayAnfitrion = anfitrion || Object.values(est).some((l) => l.some((p) => p.h));
        if (M) M.presencia(est);
        pintar();
      });
      if (M) {
        canal.on('broadcast', { event: 'hola' }, () => M.enviar(true))
          .on('broadcast', { event: 'resp' }, ({ payload }) => payload && M.responder(payload.id, payload))
          .on('broadcast', { event: 'tacha' }, ({ payload }) => payload && M.tachar(payload.id, payload.cell));
      } else {
        canal.on('broadcast', { event: 'estado' }, ({ payload }) => { if (!payload || payload.seq < seqVisto - 50) return; seqVisto = payload.seq; recibir(payload); });
      }
      canal.subscribe((s) => {
        if (s === 'SUBSCRIBED') { canal.track({ n: yo.n, c: yo.c, h: anfitrion ? 1 : 0 }); if (!M) canal.send({ type: 'broadcast', event: 'hola', payload: { id } }); else M.unirLocal(yo); }
      });
      pintar();
      setTimeout(() => { if (!E) { const a = document.getElementById('b-espera'); if (a) a.textContent = 'No encuentro la sala ' + codigo; } }, 7000);
    }
    const mandar = (event, payload) => canal && canal.send({ type: 'broadcast', event, payload: { id, ...payload } });

    function recibir(e) {
      const clave = e.fase + '|' + e.ronda;
      if (clave !== claveRonda) {
        claveRonda = clave;
        if (e.fase === 'ronda') {
          abierta = null; enviada = null; tachada = null; giroFin = Date.now() + (e.giro || 0);
          clearTimeout(giroTimer); giroTimer = setTimeout(() => { if (navigator.vibrate) navigator.vibrate(25); pintar(); }, (e.giro || 0) + 30);
        }
        if (e.fase === 'revela') abierta = null;
      }
      if (e.fase === 'ronda' && e.quedan != null) relojFin = Date.now() + e.quedan;
      if (e.fase === 'revela' && e.res) {
        const nuevos = [...(e.lin || []), ...(e.bin || [])].join(',');
        if (nuevos && nuevos !== avisoBingo && ((e.res.lineaNueva || []).length || (e.res.bingoNuevo || []).length)) { avisoBingo = nuevos; if (navigator.vibrate) navigator.vibrate([80, 60, 160]); }
      }
      E = e; sonido(); pintar();
    }
    function sonido() {
      const p = E && (E.fase === 'ronda' || E.fase === 'revela') && E.pista;
      const url = p && p.au;
      if (!url) { if (sonando) audio.pause(); sonando = ''; return; }
      const k = p.id;
      if (sonando !== k) { sonando = k; audio.src = url; try { audio.currentTime = 0; } catch (e) {} audio.play().catch(() => {}); }
      else if (audio.paused && E.fase === 'ronda') audio.play().catch(() => {});
    }
    const yoEn = () => (E && E.js || []).find((j) => j.id === id);

    // ─── pantallas ───
    function seccion(nombre, html) { const el = document.getElementById(nombre); if (!el) return null; if (cache[nombre] !== html) { cache[nombre] = html; el.innerHTML = html; return el; } return null; }
    function montar(tipo, html) { if (montado !== tipo) { montado = tipo; cache = {}; app.innerHTML = html; } }
    function pintar() {
      if (!dentro) return;
      if (!E) {
        montar('espera', `<div class="m-centro"><div class="giro"></div><div class="m-sub" id="b-espera">${hayAnfitrion ? '' : 'Buscando la sala…'}</div></div>`);
        return;
      }
      const yoJ = yoEn();
      if (!yoJ) {
        montar('fuera', `<div class="m-centro"><div class="m-tit">${(E.js || []).length >= MAX_JUGADORES ? 'Sala llena' : 'Entrando…'}</div><div class="m-sub">${esc(codigo)}</div></div>`);
        return;
      }
      if (!hayAnfitrion && !M) { montar('sin', `<div class="m-centro"><div class="giro"></div><div class="m-sub">Esperando al anfitrión…</div></div>`); return; }
      if (E.fase === 'sala' || E.fase === 'cargando') return pintarSala(yoJ);
      if (E.fase === 'fin') return pintarFin(yoJ);
      pintarRonda(yoJ);
    }

    function pintarSala(yoJ) {
      const A = E.aj, cats = CATS[A.modo];
      if (!M) {
        montar('sala', `<header class="m-top" id="s-top"></header><div class="b-espera" id="s-cuerpo"></div>`);
        seccion('s-top', barraHtml(yoJ));
        seccion('s-cuerpo', `<div class="m-tit">Esperando a que empiece</div>
          <div class="b-ajustes-ver"><span>${esc(MODOS.find((m) => m.k === A.modo).n)}</span><span>${A.dif === 'facil' ? 'Fácil' : 'Difícil'}</span><span>${A.tam}×${A.tam}</span></div>
          <div class="m-jugs">${E.js.map((j) => `<span class="jug">${ava(j)}<span class="nom">${esc(j.n)}</span></span>`).join('')}</div>`);
        return;
      }
      montar('sala-h', `<header class="m-top" id="s-top"></header><div class="m-crear" id="s-cuerpo"></div><div class="m-pie" id="s-pie"></div>`);
      seccion('s-top', barraHtml(yoJ));
      const el = seccion('s-cuerpo', `
        <div class="m-invita"><div class="qr">${fiestaQR(enlace)}</div><div class="m-invita-d"><div class="m-codigo">${esc(codigo)}</div><button type="button" class="m-sec" id="b-invitar">Invitar</button></div></div>
        <div class="m-jugs">${E.js.map((j) => `<span class="jug">${ava(j)}<span class="nom">${esc(j.n)}</span></span>`).join('')}<span class="m-cuenta">${E.js.length}/${MAX_JUGADORES}</span></div>
        <div class="seg">${MODOS.map((m) => `<button type="button" class="${A.modo === m.k ? 'on' : ''}" data-modo="${m.k}">${m.n}</button>`).join('')}</div>
        <div class="seg">${[['facil', 'Fácil'], ['dificil', 'Difícil']].map(([k, n]) => `<button type="button" class="${A.dif === k ? 'on' : ''}" data-dif="${k}">${n}</button>`).join('')}</div>
        <div class="b-tit">Cartón</div>
        <div class="seg">${[4, 5, 6, 7, 8].map((n) => `<button type="button" class="${A.tam === n ? 'on' : ''}" data-tam="${n}">${n}×${n}</button>`).join('')}</div>
        ${PISTAS[A.modo].length ? `<div class="b-tit">Pistas</div><div class="m-cats">${PISTAS[A.modo].map(([k, n]) => `<button type="button" class="chip ${A.pistas.includes(k) ? 'on' : ''}" data-pista="${k}">${n}</button>`).join('')}</div>` : ''}
        <div class="b-tit">Casillas <span>${A.cats.length}/${cats.length}</span></div>
        <div class="m-cats">${cats.map(([k, n], i) => `<button type="button" class="chip b-chip ${A.cats.includes(k) ? 'on' : ''}" style="--t:${TONOS[i % TONOS.length]}" data-cat="${k}">${n}</button>`).join('')}</div>`);
      if (el) {
        el.querySelectorAll('[data-modo]').forEach((b) => b.onclick = () => M.ajustar({ modo: b.dataset.modo }));
        el.querySelectorAll('[data-dif]').forEach((b) => b.onclick = () => M.ajustar({ dif: b.dataset.dif }));
        el.querySelectorAll('[data-tam]').forEach((b) => b.onclick = () => M.ajustar({ tam: +b.dataset.tam }));
        el.querySelectorAll('[data-pista]').forEach((b) => b.onclick = () => M.alternar('pistas', b.dataset.pista));
        el.querySelectorAll('[data-cat]').forEach((b) => b.onclick = () => M.alternar('cats', b.dataset.cat));
        document.getElementById('b-invitar').onclick = async (ev) => {
          try { if (navigator.share) { await navigator.share({ title: 'BingoMood', url: enlace }); return; } } catch (e) { return; }
          try { await navigator.clipboard.writeText(enlace); ev.target.textContent = 'Enlace copiado'; } catch (e) {}
        };
      }
      const listo = A.cats.length && (!PISTAS[A.modo].length || A.pistas.length);
      const pie = seccion('s-pie', `<button type="button" class="m-entrar" id="b-empezar" ${E.fase === 'cargando' || !listo ? 'disabled' : ''}>${E.fase === 'cargando' ? 'Preparando…' : 'Empezar'}</button>`);
      if (pie) document.getElementById('b-empezar').onclick = () => { desbloquearAudio(); M.empezar(); };
    }

    function barraHtml(yoJ, extra = '') {
      const marcadas = yoJ.ma ? [...yoJ.ma].filter((x) => x === '1').length : 0;
      const total = (E.aj ? E.aj.tam : 4) ** 2;
      return `${ava(yoJ)}<span class="nom">${esc(yoJ.n)}</span>${E.fase !== 'sala' && E.fase !== 'cargando' ? `<span class="b-cuenta">${marcadas}/${total}</span>` : ''}${extra}`;
    }

    function pistaHtml(p, rev) {
      if (!p) return '';
      if (p.yt) return `<div class="m-video" data-id="${esc(p.id)}"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(p.yt)}?autoplay=1&controls=0&modestbranding=1&rel=0&playsinline=1&iv_load_policy=3&fs=0&disablekb=1&start=${p.desde}&end=${p.hasta}" allow="autoplay; encrypted-media"></iframe><i class="tapa arriba"></i><i class="tapa abajo"></i></div>`;
      if (p.au) return `<div class="b-musica"><div class="h-musica ${rev ? 'parada' : ''}">${Array.from({ length: 18 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div></div>`;
      if (p.img) return `<img class="b-foto" src="${esc(p.img)}" alt="">`;
      if (p.fr) return `<blockquote class="m-texto ${p.fr.length > 140 ? 'largo' : ''}">${esc(p.fr)}</blockquote>`;
      return '';
    }

    const tonoDe = (k) => TONOS[CATS[E.aj.modo].findIndex((c) => c[0] === k) % TONOS.length];
    const nombreDe = (k) => (CATS[E.aj.modo].find((c) => c[0] === k) || [])[1] || '';
    const girando = () => E && E.fase === 'ronda' && Date.now() < giroFin;
    function puedoTachar() {
      const mio = E.fase === 'revela' && E.res && E.res.r[id];
      return !!(mio && mio.ok && mio.tacha == null && tachada == null);
    }
    function cartonHtml(yoJ) {
      const n = E.aj.tam, cats = E.cats;
      const cat = E.cat && !girando() ? E.cat : null;
      const mio = E.fase === 'revela' && E.res && E.res.r[id];
      const tacha = puedoTachar();
      return `<div class="b-carton t${n}" style="--n:${n};--yo:${yoJ.c}">${yoJ.ca.map((ci, i) => {
        const k = cats[ci];
        const [, , corto] = CATS[E.aj.modo].find((c) => c[0] === k) || ['', '', '?'];
        const marcada = yoJ.ma[i] === '1';
        const sale = cat && k === cat && !marcada;
        const puede = tacha && sale;
        const cls = [marcada ? 'marcada' : '', sale ? 'sale' : '', cat && !sale && !marcada ? 'no' : '', puede ? 'puede' : '', (mio && mio.tacha === i) || tachada === i ? 'acierto' : ''].join(' ');
        return `<button type="button" class="b-celda ${cls}" style="--t:${tonoDe(k)}" data-i="${i}" ${puede ? '' : 'tabindex="-1"'}><span>${esc(corto)}</span></button>`;
      }).join('')}</div>`;
    }

    function ruletaHtml() {
      const cats = E.cats, n = cats.length, seg = 360 / n, idx = Math.max(0, cats.indexOf(E.cat));
      const grad = cats.map((k, i) => `${tonoDe(k)} ${i * seg}deg ${(i + 1) * seg}deg`).join(',');
      const vueltas = 5 + (E.ronda % 3);
      const fin = vueltas * 360 + (360 - (idx + 0.5) * seg) + (Math.random() - 0.5) * seg * 0.6;
      return `<div class="b-ruleta" data-r="${E.ronda}"><div class="b-rueda" style="background:conic-gradient(${grad});--fin:${fin}deg;--giro:${Math.max(400, giroFin - Date.now())}ms"></div><i class="b-flecha"></i><div class="b-centro"></div></div>`;
    }

    function pintarRonda(yoJ) {
      montar('ronda', `<header class="m-top" id="s-top"></header><div class="m-reloj" id="s-reloj"><i></i></div><div class="b-pista" id="s-pista"></div><div class="b-info" id="s-info"></div><div class="b-zona" id="s-carton"></div><div id="s-hoja"></div>`);
      const ronda = E.fase === 'ronda', gira = girando();
      const fuera = M ? `<button type="button" class="b-salir" id="b-terminar" aria-label="Terminar">✕</button>` : '';
      const top = seccion('s-top', barraHtml(yoJ, `<span class="b-ronda">${E.ronda}</span>${fuera}`));
      if (top && M) document.getElementById('b-terminar').onclick = () => { if (confirm('¿Terminar la partida?')) M.terminar(); };
      // la pista (se conserva el vídeo mientras sea la misma)
      const vid = app.querySelector('#s-pista .m-video');
      const pel = seccion('s-pista', pistaHtml(E.pista, !ronda));
      if (pel && vid) { const nuevo = pel.querySelector('.m-video'); if (nuevo && nuevo.dataset.id === vid.dataset.id) nuevo.replaceWith(vid); }
      // ruleta, categoría o solución
      let info = '';
      const tieneCat = E.cat && yoJ.ca.some((ci, i) => E.cats[ci] === E.cat && yoJ.ma[i] !== '1');
      if (ronda && gira) {
        const r = app.querySelector('#s-info .b-ruleta');
        if (r && r.dataset.r === String(E.ronda)) info = cache['s-info'];
        else info = ruletaHtml();
      } else if (ronda) {
        const hechos = E.js.filter((j) => j.h).length, eleg = E.js.filter((j) => j.e).length;
        info = `<div class="b-cat" style="--t:${tonoDe(E.cat)}"><b>${esc(nombreDe(E.cat))}</b><span>${enviada || yoJ.h ? 'Respondido' : tieneCat ? '' : 'No la tienes'}</span><em>${hechos}/${eleg}</em></div>`;
      } else if (E.res) {
        const r = E.res, mio = r.r[id];
        const nl = (r.lineaNueva || []).map((x) => E.js.find((j) => j.id === x)).filter(Boolean), nb = (r.bingoNuevo || []).map((x) => E.js.find((j) => j.id === x)).filter(Boolean);
        info = `<div class="b-sol">
          ${r.item.img ? `<img src="${esc(r.item.img)}" alt="">` : ''}
          <div class="b-sol-d"><div class="b-sol-t">${esc(r.item.t)}</div><div class="b-sol-s">${esc(r.item.sub)}</div>
          <div class="b-sol-c" style="--t:${tonoDe(E.cat)}">${esc(nombreDe(E.cat))} · ${esc(r.sol)}</div>
          ${mio ? `<div class="b-mio ${mio.ok ? 'ok' : 'mal'}">${mio.ok ? (puedoTachar() ? '✓ Tacha una casilla' : '✓ Acierto') : '✕ Fallo'}</div>` : ''}</div>
        </div>
        ${nb.length ? `<div class="b-canto bingo">¡BINGO! ${nb.map((j) => esc(j.n)).join(' · ')}</div>` : nl.length ? `<div class="b-canto">¡LÍNEA! ${nl.map((j) => esc(j.n)).join(' · ')}</div>` : ''}`;
      }
      const inf = seccion('s-info', info);
      if (inf) { const rd = inf.querySelector('.b-rueda'); if (rd) requestAnimationFrame(() => requestAnimationFrame(() => rd.classList.add('gira'))); }
      const car = seccion('s-carton', cartonHtml(yoJ));
      if (car) car.querySelectorAll('.b-celda.puede').forEach((b) => b.onclick = () => {
        const i = +b.dataset.i; tachada = i; if (navigator.vibrate) navigator.vibrate([20, 30, 40]);
        if (M) M.tachar(id, i); else mandar('tacha', { cell: i });
        cache['s-carton'] = null; cache['s-info'] = null; pintar();
      });
      if (ronda && !gira && tieneCat && !enviada && !yoJ.h) abierta = 1; else abierta = null;
      pintarHoja(yoJ);
      relojes();
    }

    function pintarHoja(yoJ) {
      const ronda = E && E.fase === 'ronda';
      if (!ronda || abierta == null || enviada || (yoJ && yoJ.h)) { seccion('s-hoja', ''); return; }
      const k = E.cat, q = E.qs && E.qs[k];
      if (!q) { abierta = null; seccion('s-hoja', ''); return; }
      const nombre = nombreDe(k);
      let cuerpo = '';
      if (q.t === 'op') cuerpo = `<div class="b-ops n${q.o.length}">${q.o.map((t, i) => `<button type="button" class="m-op" style="--c:${OPS[i % OPS.length]}" data-v="${i}"><span>${esc(t)}</span></button>`).join('')}</div>`;
      else if (q.t === 'anio') cuerpo = `<div class="b-anio"><div class="m-anio-n" id="b-anio-n">2000</div><input type="range" id="b-anio-r" min="${ANIO_MIN}" max="${ANIO_MAX}" value="2000"><div class="m-anio-b"><button type="button" data-d="-10">−10</button><button type="button" data-d="-1">−1</button><button type="button" data-d="1">+1</button><button type="button" data-d="10">+10</button></div><button type="button" class="m-entrar" id="b-enviar">Responder</button></div>`;
      else cuerpo = `<div class="b-texto"><input id="b-txt" class="m-input" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send" placeholder="Escribe la respuesta"><button type="button" class="m-entrar" id="b-enviar">Responder</button></div>`;
      const el = seccion('s-hoja', `<div class="b-hoja"><div class="b-hoja-c"><span class="b-hoja-cat" style="--t:${tonoDe(k)}">${esc(nombre)}</span></div><div class="b-hoja-p">${esc(q.p)}</div>${cuerpo}</div>`);
      if (!el) return;
      const enviar = (v) => {
        if (enviada) return;
        enviada = { v }; if (navigator.vibrate) navigator.vibrate(30);
        if (M) M.responder(id, { v }); else mandar('resp', { v });
        abierta = null; seccion('s-hoja', ''); cache['s-carton'] = null; pintar();
      };
      el.querySelectorAll('.m-op').forEach((b) => b.onclick = () => enviar(+b.dataset.v));
      if (q.t === 'anio') {
        const r = document.getElementById('b-anio-r'), nEl = document.getElementById('b-anio-n');
        const poner = (v) => { v = Math.max(ANIO_MIN, Math.min(ANIO_MAX, v)); r.value = v; nEl.textContent = v; };
        r.oninput = () => poner(+r.value);
        el.querySelectorAll('[data-d]').forEach((b) => b.onclick = () => poner(+r.value + +b.dataset.d));
        document.getElementById('b-enviar').onclick = () => enviar(+r.value);
      }
      if (q.t === 'texto') {
        const t = document.getElementById('b-txt');
        const ir = () => { const v = t.value.trim(); if (v.length < 2) { t.focus(); return; } enviar(v); };
        document.getElementById('b-enviar').onclick = ir;
        t.addEventListener('keydown', (e) => { if (e.key === 'Enter') ir(); });
        setTimeout(() => t.focus(), 50);
      }
    }

    function relojes() {
      clearInterval(relojTimer);
      const b = document.querySelector('#s-reloj i'); if (!b) return;
      const tick = () => {
        if (!E || E.fase !== 'ronda') { b.style.transform = 'scaleX(0)'; return; }
        if (girando()) { b.style.transform = 'scaleX(1)'; b.parentNode.classList.remove('poco'); return; }
        const t = Math.max(0, relojFin - Date.now());
        b.style.transform = `scaleX(${E.dura ? t / E.dura : 0})`;
        b.parentNode.classList.toggle('poco', t < 6000);
      };
      tick(); relojTimer = setInterval(tick, 200);
    }

    function pintarFin(yoJ) {
      montar('fin', `<header class="m-top" id="s-top"></header><div class="b-fin" id="s-cuerpo"></div><div class="m-pie" id="s-pie"></div>`);
      seccion('s-top', barraHtml(yoJ));
      const total = E.aj.tam ** 2;
      const orden = E.js.slice().sort((a, b) => (b.bi ? 1 : 0) - (a.bi ? 1 : 0) || (b.li ? 1 : 0) - (a.li ? 1 : 0) || cuenta(b) - cuenta(a));
      const gan = orden.filter((j) => j.bi);
      seccion('s-cuerpo', `
        ${gan.length ? `<div class="b-gana">${gan.map((j) => ava(j, 'enorme')).join('')}<div class="b-canto bingo">¡BINGO!</div><div class="m-tit grande">${gan.map((j) => esc(j.n)).join(' · ')}</div></div>` : '<div class="m-tit grande">Fin de la partida</div>'}
        <ol class="b-tabla">${orden.map((j, i) => `<li class="${j.id === id ? 'yo' : ''}"><b>${i + 1}</b>${ava(j)}<span class="nom">${esc(j.n)}</span>${j.li ? '<em>Línea</em>' : ''}<span class="pts">${cuenta(j)}/${total}</span></li>`).join('')}</ol>`);
      const pie = seccion('s-pie', M ? `<button type="button" class="m-entrar" id="b-otra">Otra partida</button>` : '');
      if (pie && M) document.getElementById('b-otra').onclick = () => M.otra();
    }
    const cuenta = (j) => j.ma ? [...j.ma].filter((x) => x === '1').length : 0;

    window.addEventListener('beforeunload', () => { try { canal && canal.untrack(); } catch (e) {} });

    // ══════════════════════ MOTOR (solo el anfitrión) ══════════════════════
    function motor() {
      const guardado = ls.get('bingo:ajustes', null);
      const G = {
        fase: 'sala', ronda: 0, seq: 0,
        aj: Object.assign({ modo: 'peliculas', dif: 'facil', tam: 4, cats: POR_DEFECTO.peliculas.slice(), pistas: ['trailer', 'bso', 'fotograma', 'frase'] }, guardado || {}),
        jug: new Map(), datos: {}, pool: [], usados: new Set(ls.get('bingo:usados', [])),
        item: null, pista: null, qs: {}, sol: {}, cat: null, giroFin: 0, eleg: new Set(), auto: false, resp: new Map(), fin: 0, lin: [], bin: [], res: null, cats: []
      };
      let ultimo = 0, pendiente = null;
      function estado() {
        const e = { v: 1, seq: ++G.seq, fase: G.fase, ronda: G.ronda, aj: G.aj, cats: G.cats, lin: G.lin, bin: G.bin };
        e.js = [...G.jug.values()].map((j) => ({ id: j.id, n: j.n, c: j.c, ca: j.ca, ma: j.ma ? j.ma.join('') : '', li: j.li ? 1 : 0, bi: j.bi ? 1 : 0, h: G.fase === 'ronda' && G.resp.has(j.id) ? 1 : 0, e: G.fase === 'ronda' && G.eleg.has(j.id) ? 1 : 0 }));
        if (G.fase === 'ronda' || G.fase === 'revela') { e.pista = G.pista; e.cat = G.cat; }
        if (G.fase === 'ronda') { e.qs = { [G.cat]: G.qs[G.cat] }; e.giro = Math.max(0, G.giroFin - Date.now()); e.quedan = Math.max(0, G.fin - Date.now()); e.dura = G.dura; }
        if (G.fase === 'revela') e.res = G.res;
        return e;
      }
      function enviar(ya) {
        const ahora = Date.now();
        if (!ya && ahora - ultimo < 200) { if (!pendiente) pendiente = setTimeout(() => { pendiente = null; enviar(true); }, 200 - (ahora - ultimo)); return; }
        ultimo = ahora;
        const e = estado();
        try { canal && canal.send({ type: 'broadcast', event: 'estado', payload: e }); } catch (er) {}
        recibir(e);
      }
      function presencia(est) {
        for (const [k, l] of Object.entries(est)) {
          const p = l[0]; if (!p || !p.n) continue;
          let j = G.jug.get(k);
          if (!j) {
            if (G.jug.size >= MAX_JUGADORES) continue;
            j = { id: k, n: p.n, c: p.c }; G.jug.set(k, j);
            if (G.fase !== 'sala' && G.fase !== 'cargando') repartir(j);
          } else { j.n = p.n; j.c = p.c; }
        }
        if (G.fase === 'sala') for (const k of [...G.jug.keys()]) if (!est[k] && k !== id) G.jug.delete(k);
        enviar();
      }
      function unirLocal(j) { if (!G.jug.has(j.id)) G.jug.set(j.id, { id: j.id, n: j.n, c: j.c }); enviar(true); }
      function ajustar(c) {
        if (G.fase !== 'sala') return;
        if (c.modo && c.modo !== G.aj.modo) { G.aj.modo = c.modo; G.aj.cats = POR_DEFECTO[c.modo].slice(); G.aj.pistas = PISTAS[c.modo].map((p) => p[0]); }
        if (c.dif) G.aj.dif = c.dif;
        if (c.tam) G.aj.tam = c.tam;
        ls.set('bingo:ajustes', G.aj); enviar();
      }
      function alternar(campo, k) {
        if (G.fase !== 'sala') return;
        const l = G.aj[campo]; const i = l.indexOf(k);
        if (i >= 0) l.splice(i, 1); else l.push(k);
        ls.set('bingo:ajustes', G.aj); enviar();
      }
      function repartir(j) {
        const n = G.aj.tam * G.aj.tam, k = G.cats.length, l = [];
        for (let i = 0; i < n; i++) l.push(i % k);
        j.ca = azar(l); j.ma = Array(n).fill(0); j.li = false; j.bi = false;
      }
      async function empezar() {
        if (G.fase !== 'sala') return;
        G.fase = 'cargando'; enviar(true);
        try {
          const m = G.aj.modo;
          if (!G.datos[m]) { const r = await fetch(`bingo/${m}.json?v=${encodeURIComponent(document.documentElement.dataset.v || '1')}`); if (!r.ok) throw new Error(r.status); G.datos[m] = await r.json(); }
          const todos = G.datos[m];
          const famosos = G.aj.dif === 'facil' ? (m === 'peliculas' ? 600 : m === 'series' ? 300 : Infinity) : Infinity;
          G.pool = todos.slice(0, famosos).filter((x) => m !== 'musica' || G.aj.dif === 'dificil' || x.o < 5);
          G.todos = todos;
        } catch (e) { G.fase = 'sala'; enviar(true); alert('No se han podido cargar los datos. Prueba otra vez.'); return; }
        G.cats = CATS[G.aj.modo].map((c) => c[0]).filter((k) => G.aj.cats.includes(k));
        for (const j of G.jug.values()) repartir(j);
        G.ronda = 0; G.lin = []; G.bin = []; G.res = null;
        siguiente();
      }
      function pistaDe(it) {
        const m = G.aj.modo, ids = `${it.i || it.t}-${G.ronda}`;
        if (m === 'musica') return { id: ids, au: it.au };
        const tipos = G.aj.pistas.filter((k) => (k === 'trailer' && it.v) || (k === 'bso' && it.au) || (k === 'fotograma' && it.f && it.f.length) || (k === 'frase' && it.fr));
        if (!tipos.length) return null;
        // la banda sonora y la frase son raras: que salgan cuando la película las tiene
        const t = tipos.includes('bso') && Math.random() < 0.55 ? 'bso' : tipos.includes('frase') && Math.random() < 0.45 ? 'frase' : uno(tipos);
        if (t === 'trailer') { const d = 8 + Math.floor(Math.random() * 22); return { id: ids, yt: it.v, desde: d, hasta: d + 45 }; }
        if (t === 'bso') return { id: ids, au: it.au };
        if (t === 'fotograma') return { id: ids, img: IMG + 'w780' + uno(it.f) };
        return { id: ids, fr: it.fr };
      }
      const libres = (j, k) => j.ca ? j.ca.map((ci, i) => (G.cats[ci] === k && !j.ma[i] ? i : -1)).filter((i) => i >= 0) : [];
      function siguiente() {
        // categorías que aún le quedan a alguien
        const vivas = G.cats.filter((k) => [...G.jug.values()].some((j) => libres(j, k).length));
        if (!vivas.length) return terminar();
        const cands = azar(G.pool.filter((x) => !G.usados.has(clave(x)))).slice(0, 80);
        let it = null, p = null, r = null, cat = null;
        for (const x of cands) {
          const px = pistaDe(x); if (!px) continue;
          const rx = preguntas(x); const ok = vivas.filter((k) => rx.qs[k]);
          if (!ok.length) continue;
          it = x; p = px; r = rx; cat = uno(ok); break;
        }
        if (!it) { if (G.usados.size) { G.usados.clear(); return siguiente(); } return terminar(); }
        G.usados.add(clave(it)); ls.set('bingo:usados', [...G.usados].slice(-3000));
        G.ronda++; G.item = it; G.pista = p; G.qs = r.qs; G.sol = r.sol; G.cat = cat;
        G.eleg = new Set([...G.jug.values()].filter((j) => libres(j, cat).length).map((j) => j.id));
        G.resp = new Map(); G.auto = false;
        G.dura = (G.aj.dif === 'facil' ? 30000 : 22000) + (p.yt ? 8000 : 0);
        G.giroFin = Date.now() + GIRO;
        G.fin = G.giroFin + G.dura; G.fase = 'ronda';
        enviar(true);
      }
      const clave = (x) => G.aj.modo[0] + (x.i || (x.a + '|' + x.t));
      function responder(jid, r) {
        if (G.fase !== 'ronda' || G.resp.has(jid) || !G.eleg.has(jid)) return;
        const s = G.sol[G.cat]; if (!s) return;
        let ok = false;
        if (s.t === 'op') ok = +r.v === s.c;
        else if (s.t === 'anio') ok = Math.abs(+r.v - s.y) <= s.tol;
        else ok = typeof r.v === 'string' && s.alias.some((a) => parecido(r.v, a, s.persona));
        G.resp.set(jid, { ok, v: r.v });
        enviar();
        if ([...G.eleg].every((x) => G.resp.has(x))) G.fin = Math.min(G.fin, Date.now() + 1200);
      }
      function lineas(j) {
        const n = G.aj.tam, m = j.ma, l = [];
        for (let r = 0; r < n; r++) l.push([...Array(n)].every((_, c) => m[r * n + c]));
        for (let c = 0; c < n; c++) l.push([...Array(n)].every((_, r) => m[r * n + c]));
        l.push([...Array(n)].every((_, i) => m[i * n + i])); l.push([...Array(n)].every((_, i) => m[i * n + (n - 1 - i)]));
        return l.some(Boolean);
      }
      function cantar() {
        let nuevo = false;
        for (const j of G.jug.values()) {
          if (!j.ma) continue;
          if (!j.li && lineas(j)) { j.li = true; if (!G.lin.length || G.res.lineaNueva.length) { G.res.lineaNueva.push(j.id); G.lin.push(j.id); nuevo = true; } }
          if (!j.bi && j.ma.every(Boolean)) { j.bi = true; G.res.bingoNuevo.push(j.id); G.bin.push(j.id); nuevo = true; }
        }
        if (nuevo) G.fin = Math.max(G.fin, Date.now() + 3500);
      }
      function revelar() {
        const it = G.item, m = G.aj.modo, r = {};
        for (const j of G.jug.values()) {
          const x = G.resp.get(j.id); if (!x) continue;
          r[j.id] = { ok: x.ok, tacha: null };
        }
        const img = m === 'musica' ? (it.po || '').replace('100x100', '300x300') : it.po ? IMG + 'w342' + it.po : '';
        const sub = m === 'musica' ? `${it.a} · ${it.y}` : `${it.y}${it.d && it.d[0] ? ' · ' + it.d[0] : ''}`;
        G.res = { item: { t: it.t, sub, img }, sol: G.sol[G.cat].txt, r, lineaNueva: [], bingoNuevo: [] };
        const aciertan = Object.values(r).some((x) => x.ok);
        G.fase = 'revela'; G.fin = Date.now() + (aciertan ? REVELA : 5000);
        enviar(true);
      }
      function tachar(jid, cell) {
        if (G.fase !== 'revela') return;
        const x = G.res.r[jid], j = G.jug.get(jid);
        if (!x || !x.ok || x.tacha != null || !j) return;
        cell = +cell; if (!libres(j, G.cat).includes(cell)) return;
        j.ma[cell] = 1; x.tacha = cell;
        cantar();
        if (Object.values(G.res.r).every((y) => !y.ok || y.tacha != null)) G.fin = Math.min(G.fin, Date.now() + (G.res.lineaNueva.length || G.res.bingoNuevo.length ? 3500 : 1800));
        enviar(true);
      }
      // quien acierta y no elige: se tacha la que más acerque a línea
      function tacharSolo() {
        let alguno = false;
        for (const [jid, x] of Object.entries(G.res.r)) {
          const j = G.jug.get(jid); if (!x.ok || x.tacha != null || !j) continue;
          const l = libres(j, G.cat); if (!l.length) continue;
          const n = G.aj.tam, peso = (i) => { const f = Math.floor(i / n), c = i % n; let p = 0; for (let k = 0; k < n; k++) p += j.ma[f * n + k] + j.ma[k * n + c]; return p; };
          const mejor = l.sort((a, b) => peso(b) - peso(a))[0];
          j.ma[mejor] = 1; x.tacha = mejor; alguno = true;
        }
        if (alguno) { const antes = G.res.lineaNueva.length + G.res.bingoNuevo.length; cantar(); return G.res.lineaNueva.length + G.res.bingoNuevo.length > antes; }
        return false;
      }
      function terminar() { G.fase = 'fin'; enviar(true); }
      function otra() { G.fase = 'sala'; G.ronda = 0; G.lin = []; G.bin = []; G.res = null; for (const j of G.jug.values()) { delete j.ca; delete j.ma; j.li = j.bi = false; } enviar(true); }
      setInterval(() => {
        if (G.fase === 'ronda' && Date.now() >= G.fin) revelar();
        else if (G.fase === 'revela' && Date.now() >= G.fin) {
          if (!G.auto) { G.auto = true; if (tacharSolo()) { G.fin = Date.now() + 3500; enviar(true); return; } }
          if (G.bin.length) terminar(); else siguiente();
        }
      }, 250);
      setInterval(() => { if (G.fase !== 'sala') enviar(true); }, 3000);

      // ─── preguntas ───
      function vecinos(it, f, n = 40) {
        const y = it.y, todos = G.aj.dif === 'facil' ? G.pool : G.todos;
        const l = azar(todos.filter((x) => x !== it && Math.abs(x.y - y) <= 12)).slice(0, n * 3);
        const v = []; for (const x of l) { const r = f(x); if (r) v.push(r); if (v.length >= n) break; }
        return v;
      }
      function opc(p, correcta, cands, n = 4) {
        const ya = new Set([norm(correcta)]), d = [];
        for (const c of azar(cands)) { const k = norm(c); if (!k || ya.has(k)) continue; ya.add(k); d.push(c); if (d.length >= n - 1) break; }
        if (d.length < n - 1) return null;
        const o = azar([correcta, ...d]);
        return { q: { p, t: 'op', o }, s: { t: 'op', c: o.indexOf(correcta), txt: correcta } };
      }
      const dos = (p, a, b, esA) => ({ q: { p, t: 'op', o: [a, b] }, s: { t: 'op', c: esA ? 0 : 1, txt: esA ? a : b } });
      const siNo = (p, si) => dos(p, 'Sí', 'No', si);
      const anio = (p, y, tol) => y ? { q: { p, t: 'anio' }, s: { t: 'anio', y, tol, txt: String(y) } } : null;
      const dificil = () => G.aj.dif === 'dificil';
      function nombre(p, correcta, cands, persona, alias = []) {
        if (!correcta) return null;
        if (dificil()) return { q: { p, t: 'texto' }, s: { t: 'texto', alias: [correcta, ...alias], persona, txt: correcta } };
        return opc(p, correcta, cands);
      }
      function decadaQ(y) {
        const d = decada(y), ini = Math.max(1950, Math.min(decada(ANIO_MAX) - 30, d - 10 * Math.floor(Math.random() * 4)));
        const o = [0, 1, 2, 3].map((i) => nomDecada(ini + i * 10));
        if (!o.includes(nomDecada(d))) return null;
        return { q: { p: '¿De qué década es?', t: 'op', o }, s: { t: 'op', c: o.indexOf(nomDecada(d)), txt: nomDecada(d) } };
      }
      const exacto = () => dificil() ? 0 : 1;
      const prota = (it) => it.r && it.r[0] && it.r[0][0];
      const persBueno = (c, actor) => c && c.length <= 32 && !/(himself|herself|themselves|self|voice|narrator|narrador|\bvoz\b|uncredited)/i.test(c) && norm(c) !== norm(actor);
      const comunes = {
        titulo: (it, que) => nombre(que, it.t, vecinos(it, (x) => x.g && it.g && x.g.some((g) => it.g.includes(g)) ? x.t : null).concat(vecinos(it, (x) => x.t, 10)), false),
        anio: (it) => anio(G.aj.modo === 'series' ? '¿En qué año se estrenó?' : G.aj.modo === 'musica' ? '¿En qué año salió?' : '¿En qué año se estrenó?', it.y, exacto()),
        anio3: (it) => anio('¿En qué año? Vale si te quedas a 3 años', it.y, 3),
        anio5: (it) => anio('¿En qué año? Vale si te quedas a 5 años', it.y, 5),
        decada: (it) => decadaQ(it.y),
        siglo: (it) => dos('¿Es de antes o de después del 2000?', 'Antes del 2000', 'Del 2000 en adelante', it.y < 2000),
        protagonista: (it, que) => nombre(que, prota(it), vecinos(it, (x) => !it.r.some((a) => a[0] === prota(x)) ? prota(x) : null), true),
        personaje: (it) => { const a = it.r && it.r[0]; if (!a || !persBueno(a[1], a[0])) return null; return nombre(`¿Cómo se llama el personaje de ${a[0]}?`, a[1], vecinos(it, (x) => x.r && x.r[0] && persBueno(x.r[0][1], x.r[0][0]) ? x.r[0][1] : null), 'personaje'); },
        reparto: (it) => { const l = (it.r || []).slice(1, 5); if (!l.length) return null; const a = uno(l)[0]; const fuera = new Set(it.r.map((x) => x[0])); return opc('¿Quién sale en el reparto?', a, vecinos(it, (x) => { const c = x.r && x.r.slice(0, 3).map((y) => y[0]).find((n) => !fuera.has(n)); return c; })); },
        genero: (it) => { const g = (it.g || []).find((x) => GEN[x] && x !== 16); if (!g) return null; const otros = Object.keys(GEN).map(Number).filter((x) => !(it.g || []).includes(x) && x !== 16 && (G.aj.modo === 'series' ? [10759, 35, 80, 18, 10751, 9648, 10765, 10766, 10768, 37, 10762].includes(x) : x < 10759)).map((x) => GEN[x]); return opc('¿De qué género es?', GEN[g], otros); },
        animacion: (it) => dos('¿Es de animación o de imagen real?', 'Animación', 'Imagen real', (it.g || []).includes(16)),
        idioma: (it) => { const l = IDIOMA[it.l]; if (!l) return null; return opc('¿En qué idioma se rodó?', l, ['Inglés', 'Español', 'Francés', 'Italiano', 'Japonés', 'Coreano', 'Alemán', 'Sueco', 'Danés', 'Portugués']); },
        nota: (it) => it.n && Math.abs(it.n - 7) >= 0.15 ? siNo('¿Tiene una nota de 7 o más en TMDB?', it.n >= 7) : null
      };
      const PREG = {
        peliculas: {
          ...comunes,
          titulo: (it) => comunes.titulo(it, '¿Qué película es?'),
          protagonista: (it) => comunes.protagonista(it, '¿Quién la protagoniza?'),
          director: (it) => nombre('¿Quién la dirigió?', it.d[0], vecinos(it, (x) => x.d && x.d[0] && !it.d.includes(x.d[0]) ? x.d[0] : null), true),
          oscar: (it) => siNo('¿Ganó algún Óscar?', (it.os || 0) > 0),
          duracion: (it) => it.m && Math.abs(it.m - 120) >= 6 ? siNo('¿Dura más de 2 horas?', it.m > 120) : null,
          taquilla: (it) => it.rv && Math.abs(it.rv - 500) >= 40 ? siNo('¿Recaudó más de 500 millones de dólares?', it.rv > 500) : null,
          presupuesto: (it) => it.bu && it.bu >= 5 && Math.abs(it.bu - 100) >= 10 ? siNo('¿Costó más de 100 millones de dólares?', it.bu > 100) : null,
          saga: (it) => siNo('¿Forma parte de una saga?', !!it.s),
          sagan: (it) => { if (!it.s) return null; const [, pos, tot] = it.s; const ini = Math.max(1, Math.min(pos - Math.floor(Math.random() * 4), Math.max(1, tot - 3))); const o = [0, 1, 2, 3].map((i) => `${ini + i}ª`); return { q: { p: '¿Qué número es dentro de su saga?', t: 'op', o }, s: { t: 'op', c: o.indexOf(`${pos}ª`), txt: `La ${pos}ª de ${tot}` } }; }
        },
        series: {
          ...comunes,
          titulo: (it) => comunes.titulo(it, '¿Qué serie es?'),
          protagonista: (it) => comunes.protagonista(it, '¿Quién la protagoniza?'),
          creador: (it) => it.d && it.d[0] ? nombre('¿Quién la creó?', it.d[0], vecinos(it, (x) => x.d && x.d[0] && !it.d.includes(x.d[0]) ? x.d[0] : null), true) : null,
          emision: (it) => siNo('¿Sigue en emisión?', !!it.e),
          temporadas: (it) => { if (!it.tp) return null; const ini = Math.max(1, it.tp - Math.floor(Math.random() * 4)); const o = [0, 1, 2, 3].map((i) => String(ini + i)); return { q: { p: '¿Cuántas temporadas tiene?', t: 'op', o }, s: { t: 'op', c: o.indexOf(String(it.tp)), txt: `${it.tp} temporadas` } }; },
          tempo3: (it) => it.tp ? siNo('¿Tiene más de 3 temporadas?', it.tp > 3) : null,
          episodios: (it) => it.ep && Math.abs(it.ep - 50) >= 5 ? siNo('¿Tiene más de 50 episodios?', it.ep > 50) : null,
          cadena: (it) => it.k ? opc('¿En qué cadena o plataforma se estrenó?', it.k, vecinos(it, (x) => x.k, 60)) : null,
          final: (it) => !it.e && it.fi && it.fi > it.y ? anio('¿En qué año terminó?', it.fi, exacto()) : null
        },
        musica: {
          siglo: comunes.siglo, decada: comunes.decada, anio: comunes.anio, anio3: comunes.anio3, anio5: comunes.anio5,
          grupo: (it) => dos('¿Es un grupo o un solista?', 'Grupo', 'Solista', it.f === 'g'),
          titulo: (it) => nombre('¿Cómo se llama la canción?', it.t, G.todos.filter((x) => x.a === it.a && x !== it).map((x) => x.t).concat(vecinos(it, (x) => x.g === it.g && x.l === it.l ? x.t : null, 20)), false),
          artista: (it) => nombre('¿Quién la canta?', it.a, vecinos(it, (x) => x.l === it.l && x.a !== it.a ? x.a : null, 40).concat(vecinos(it, (x) => x.a !== it.a ? x.a : null, 20)), true)
        }
      };
      function preguntas(it) {
        const qs = {}, sol = {}, P = PREG[G.aj.modo];
        for (const k of G.cats) { let r = null; try { r = P[k] && P[k](it); } catch (e) { r = null; } if (r && (r.s.t !== 'op' || r.s.c >= 0)) { qs[k] = r.q; sol[k] = r.s; } }
        return { qs, sol };
      }
      if (location.hash === '#prueba') window.__bingo = G;
      return { G, enviar, presencia, unirLocal, ajustar, alternar, empezar, responder, tachar, terminar, otra };
    }

    if (yo.n && ls.get('bingo:ultima', '') === codigo) conectar(); else unirse();
  }
})();
