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
//  · Datos en bingo/peliculas.json, bingo/series.json y bingo/musica.json. Si un título trae `to` (título
//    original) o `al` (lista de títulos alternativos), también valen como respuesta.
//  · El anfitrión firma cada estado con una ficha de sesión (tk) que también publica en su presencia; los móviles
//    solo hacen caso a esa ficha. La partida del anfitrión se guarda en este aparato (bingo:partida:CODIGO, 6 h)
//    para seguir si recarga, y solo ese aparato puede volver a ser anfitrión de esa sala.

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
  const ESP = { ardebogota: 'Arde Bogotá', ninapolaca: 'Niña Polaca' };
  const esMus = (m) => m === 'musica' || !!ESP[m];
  const nomModo = (k) => (MODOS.find((m) => m.k === k) || {}).n || ESP[k] || '';
  CATS.especial = [['titulo', 'Título', 'Título'], ['anio', 'Año exacto', 'Año'], ['anio3', 'Año ±3', '±3'], ['disco', 'Disco', 'Disco'], ['pista', 'Nº de pista', 'Nº pista']];
  for (const k of Object.keys(ESP)) CATS[k] = CATS.especial;
  const POR_DEFECTO = {
    peliculas: ['titulo', 'anio5', 'decada', 'siglo', 'director', 'protagonista', 'reparto', 'genero', 'oscar', 'saga'],
    series: ['titulo', 'anio5', 'decada', 'siglo', 'protagonista', 'reparto', 'genero', 'emision', 'cadena', 'tempo3'],
    musica: CATS.musica.map((c) => c[0]),
    ardebogota: CATS.especial.map((c) => c[0]), ninapolaca: CATS.especial.map((c) => c[0])
  };
  const PISTAS = {
    peliculas: [['cartel', 'Cartel'], ['bso', 'Banda sonora'], ['trailer', 'Tráiler'], ['fotograma', 'Fotograma'], ['frase', 'Frase']],
    series: [['cartel', 'Cartel'], ['trailer', 'Tráiler'], ['fotograma', 'Fotograma']],
    musica: [], ardebogota: [], ninapolaca: []
  };
  const GEN = { 28: 'Acción', 12: 'Aventura', 16: 'Animación', 35: 'Comedia', 80: 'Crimen', 18: 'Drama', 10751: 'Familia', 14: 'Fantasía', 36: 'Historia', 27: 'Terror', 10402: 'Musical', 9648: 'Misterio', 10749: 'Romance', 878: 'Ciencia ficción', 53: 'Suspense', 10752: 'Bélica', 37: 'Western', 10759: 'Acción y aventura', 10762: 'Infantil', 10765: 'Ciencia ficción y fantasía', 10766: 'Telenovela', 10768: 'Guerra y política' };
  const IDIOMA = { en: 'Inglés', es: 'Español', fr: 'Francés', it: 'Italiano', ja: 'Japonés', ko: 'Coreano', de: 'Alemán', zh: 'Chino', cn: 'Chino', hi: 'Hindi', pt: 'Portugués', ru: 'Ruso', sv: 'Sueco', da: 'Danés', no: 'Noruego', nl: 'Neerlandés', pl: 'Polaco', tr: 'Turco', ca: 'Catalán', th: 'Tailandés', fi: 'Finés', el: 'Griego' };
  const TONOS = ['#E5484D', '#3E8EF7', '#F5B83D', '#3ECF8E', '#A66BFF', '#FF7AB6', '#2CD4D9', '#FF9F43', '#9BE15D', '#E0B0FF', '#F28C8C', '#7FB3FF', '#FFD27F', '#6EE7B7', '#C4A1FF', '#FFA8D2', '#76E4E8', '#FFC08A', '#C7F09B', '#D9C3A5'];
  const OPS = ['#E5484D', '#3E8EF7', '#F5B83D', '#3ECF8E', '#A66BFF', '#FF9F43'];
  const COLORES = ['#E5484D', '#3E8EF7', '#F5B83D', '#3ECF8E', '#A66BFF', '#FF7AB6', '#2CD4D9', '#FF9F43'];
  const IC = {
    claqueta: '<rect x="3.5" y="10" width="17" height="10.5" rx="1.5"/><path d="M3.5 10l1-4.6a1 1 0 0 1 1.2-.8l13.6 2.9-.6 2.5"/><path d="M8.3 5.3l2.2 4.7M13.3 6.4l2.2 4.6M3.5 14h17"/>',
    nota: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8 14.5h2M12 14.5h2M8 17.5h2"/>',
    calmas: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M9 15.5h6M12 12.8v5.4"/>',
    vinilo: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.2"/><path d="M12 6a6 6 0 0 0-6 6M18 12a6 6 0 0 1-6 6"/>',
    reloj: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>',
    megafono: '<path d="M4 10v4a1 1 0 0 0 1 1h2l7 4V5L7 9H5a1 1 0 0 0-1 1z"/><path d="M17.5 9a4 4 0 0 1 0 6M8 15l1 5"/>',
    pluma: '<path d="M19.5 4.5c-6 0-11 4.5-12.5 12l-1.5 3 3-1.5c7.5-1.5 12-6.5 11-13.5z"/><path d="M6.5 17.5l6-6"/>',
    estrella: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z"/>',
    mascara: '<path d="M4 5c5 1.5 11 1.5 16 0v6a8 8 0 0 1-16 0z"/><path d="M8 10.5c.8-.6 1.8-.6 2.5 0M13.5 10.5c.8-.6 1.8-.6 2.5 0M9 15c1.8 1.4 4.2 1.4 6 0"/>',
    gente: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19.5c.6-3.4 3-5.5 6-5.5s5.4 2.1 6 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14c2.4 0 4 1.7 4.5 4.5"/>',
    etiqueta: '<path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1 1 0 0 1 0 1.4l-7.3 7.3a1 1 0 0 1-1.4 0z"/><circle cx="8" cy="8" r="1.5"/>',
    pincel: '<path d="M20 4L10.5 13.5"/><path d="M10.5 13.5c-2.5-.8-5 .7-5 3.5 0 1.5-.8 2.5-2 3 3.5 1 7.8.3 8.5-3.5z"/>',
    bocadillo: '<path d="M4 5.5h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-9l-5 4v-4H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z"/><path d="M8 10h8M8 13h5"/>',
    trofeo: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4.5a3.5 3.5 0 0 0 3.8 4.4M16 6h3.5a3.5 3.5 0 0 1-3.8 4.4M12 13v4M8.5 20.5h7M10 17h4l.5 3.5h-5z"/>',
    crono: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 2M10 2.5h4M18.5 6l1.5-1.5"/>',
    entrada: '<path d="M3.5 7.5a1 1 0 0 1 1-1h15a1 1 0 0 1 1 1v2.5a2 2 0 0 0 0 4v2.5a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V14a2 2 0 0 0 0-4z"/><path d="M14.5 6.5v11" stroke-dasharray="1.6 1.8"/>',
    saco: '<path d="M9 3.5h6l-1.5 3h-3zM10.5 6.5C5.5 9 4 13 4 16a4.5 4.5 0 0 0 4.5 4.5h7A4.5 4.5 0 0 0 20 16c0-3-1.5-7-6.5-9.5"/><path d="M12 10.5v7M14 11.8c-.5-.6-1.2-.8-2-.8-1.2 0-2 .6-2 1.5 0 2 4 1.2 4 3.2 0 .9-.9 1.5-2 1.5-.9 0-1.7-.3-2.2-.9"/>',
    cadena: '<path d="M10 14a4 4 0 0 0 5.6 0l3-3a4 4 0 0 0-5.6-5.6l-1 1"/><path d="M14 10a4 4 0 0 0-5.6 0l-3 3a4 4 0 0 0 5.6 5.6l1-1"/>',
    almohadilla: '<path d="M9.5 3.5l-2 17M16.5 3.5l-2 17M4.5 8.5h16M3.5 15.5h16"/>',
    antena: '<circle cx="12" cy="12" r="1.8"/><path d="M8.2 8.2a5.4 5.4 0 0 0 0 7.6M15.8 8.2a5.4 5.4 0 0 1 0 7.6M5.3 5.3a9.5 9.5 0 0 0 0 13.4M18.7 5.3a9.5 9.5 0 0 1 0 13.4"/>',
    capas: '<path d="M12 3.5l9 4.5-9 4.5L3 8z"/><path d="M3 12l9 4.5 9-4.5M3 16l9 4.5 9-4.5"/>',
    capasmas: '<path d="M11 3.5l8 4-8 4-8-4z"/><path d="M3 11.5l8 4 4-2M3 15.5l8 4 3-1.5"/><path d="M19 13v6M16 16h6"/>',
    lista: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M7.5 9h9M7.5 12h9M7.5 15h5"/>',
    tele: '<rect x="3" y="6.5" width="18" height="12" rx="2"/><path d="M8.5 3l3.5 3.5L15.5 3M8 21.5h8"/>',
    bandera: '<path d="M5 21V4M5 4.5c5-2.5 9 2.5 14 0v8c-5 2.5-9-2.5-14 0"/>',
    micro: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
    diana: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>'
  };
  const ICONO = {
    titulo: 'claqueta', anio: 'diana', anio3: 'calmas', anio5: 'cal', decada: 'vinilo', siglo: 'reloj', director: 'megafono', creador: 'pluma',
    protagonista: 'estrella', personaje: 'mascara', reparto: 'gente', genero: 'etiqueta', animacion: 'pincel', idioma: 'bocadillo', oscar: 'trofeo',
    nota: 'estrella', duracion: 'crono', taquilla: 'entrada', presupuesto: 'saco', saga: 'cadena', sagan: 'almohadilla', emision: 'antena',
    temporadas: 'capas', tempo3: 'capasmas', episodios: 'lista', cadena: 'tele', final: 'bandera', grupo: 'gente', artista: 'micro'
  };
  const icoDe = (modo, k) => IC[esMus(modo) && k === 'titulo' ? 'nota' : k === 'disco' ? 'vinilo' : k === 'pista' ? 'almohadilla' : esMus(modo) && k === 'decada' ? 'vinilo' : (ICONO[k] || 'estrella')];
  const svgIco = (modo, k, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${icoDe(modo, k)}</svg>`;
  const ANIO_MIN = 1930, ANIO_MAX = new Date().getFullYear();

  const app = document.getElementById('app');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const azar = (l) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const uno = (l) => l[Math.floor(Math.random() * l.length)];
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const despierto = () => { try { navigator.wakeLock && navigator.wakeLock.request('screen').catch(() => {}); } catch (e) {} };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') despierto(); });
  const inicial = (n) => esc((n || '?').trim().charAt(0).toUpperCase());
  // lo que llega de otro aparato no se pinta tal cual: colores solo #RRGGBB, ids con forma fija, nombres sin raros
  const COLOR_RE = /^#[0-9a-f]{6}$/i, ID_RE = /^j[a-z0-9]{1,16}$/;
  const hashTxt = (s) => { let h = 0; for (const ch of String(s || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  const colorDe = (c, k) => typeof c === 'string' && COLOR_RE.test(c) ? c : COLORES[hashTxt(k) % COLORES.length];
  const limpiaNombre = (n) => (typeof n === 'string' ? n : '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14);
  const ava = (j, cls = '') => `<span class="ava ${cls}" style="--c:${colorDe(j.c, j.id)}">${inicial(j.n)}</span>`;
  // ─── comparar respuestas (inicio) · pruebas: se extrae este bloque tal cual ───
  const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' y ').replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const base = (s) => norm(s).replace(/^(el|la|los|las|lo|the|a|an|un|una|il|le|les) /, '');
  // distancia de edición contando un cambio de orden («padirno») como un solo error
  // (tope: en cuanto se pasa de ahí deja de contar y devuelve tope + 1)
  function lev(a, b, tope = Infinity) {
    if (a === b) return 0; const m = a.length, n = b.length; if (!m || !n) return m || n;
    if (Math.abs(m - n) > tope) return tope + 1;
    let pp = null, p = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) {
      const q = [i]; let menor = i;
      for (let j = 1; j <= n; j++) {
        q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (pp && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) q[j] = Math.min(q[j], pp[j - 2] + 1);
        if (q[j] < menor) menor = q[j];
      }
      if (menor > tope) return tope + 1;
      pp = p; p = q;
    }
    return p[n];
  }
  const margen = (n) => n <= 4 ? 0 : n <= 8 ? 1 : n <= 14 ? 2 : Math.floor(n * 0.18);
  // los números (2, 3… y II–X sueltos) van aparte: tienen que coincidir y la errata nunca se gasta en ellos
  const ROMANOS = { ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10 };
  const esNum = (w) => /^\d+$/.test(w) || Object.prototype.hasOwnProperty.call(ROMANOS, w);
  function partes(s) {
    const t = [], n = [];
    for (const w of s ? s.split(' ') : []) if (esNum(w)) n.push(String(/^\d+$/.test(w) ? +w : ROMANOS[w])); else t.push(w);
    return { t: t.join(' '), n: n.sort().join(',') };
  }
  const parecidas = (X, Y) => { if (X.n !== Y.n) return false; const k = margen(Y.t.length); return Math.abs(X.t.length - Y.t.length) <= k && lev(X.t, Y.t, k) <= k; };
  const titulosDe = (it) => [it.t, it.to, ...(Array.isArray(it.al) ? it.al : [])].filter((s) => typeof s === 'string' && s.trim());
  // lo de antes de «:» o « - »: «Toy Story 2» en «Toy Story 2: Los juguetes vuelven a la carga»
  const cabeza = (s) => { const c = String(s).split(/\s*:\s+|\s+[-–—]\s+/)[0]; return c && c !== s ? base(c) : ''; };
  // índice del catálogo (una vez por carga): títulos completos, títulos sin números y trozos seguidos de palabras
  function indice(lista) {
    const ix = { completos: new Set(), porTexto: new Map(), gramas: new Map() }, vistos = new Set();
    (lista || []).forEach((it) => {
      for (const s of titulosDe(it)) {
        const B = base(s); if (!B) continue;
        ix.completos.add(B);
        const P = partes(B); if (!ix.porTexto.has(P.t)) ix.porTexto.set(P.t, new Set()); ix.porTexto.get(P.t).add(B);
        const w = B.split(' ');
        for (let i = 0; i < w.length; i++) for (let j = i + 1; j <= w.length && j - i <= 8; j++) {
          const g = w.slice(i, j).join(' '), k = B + '|' + g; if (vistos.has(k)) continue; vistos.add(k);
          const Q = partes(g), c = (j - i) + '|' + Q.t.length;   // por nº de palabras y largo: se mira solo lo que puede encajar
          if (!ix.gramas.has(c)) ix.gramas.set(c, []);
          ix.gramas.get(c).push({ t: Q.t, n: Q.n, f: B });
        }
      }
    });
    return ix;
  }
  // ¿ese trozo también encaja en otro título del catálogo? («harry potter», «spider man»)
  function ambiguo(X, nw, propios, ix) {
    const L = X.t.length;
    for (let l = Math.max(0, Math.floor(L / 1.25) - 1); l <= Math.ceil(L * 1.25) + 1; l++) {
      for (const e of ix.gramas.get(nw + '|' + l) || []) if (!propios.has(e.f) && parecidas(X, e)) return true;
    }
    return false;
  }
  // v: lo escrito · a: la respuesta · persona: nombre de persona · suelto: fácil y normal
  // ix: índice del catálogo (solo títulos; sin él, nada de trozos) · propios: títulos de la misma obra (alias)
  function parecido(v, a, persona, suelto, ix, propios) {
    const V = base(v), A = base(a); if (!V || !A) return false;
    if (V.length < 2 && V !== A) return false;
    if (V === A) return true;
    const PV = partes(V), PA = partes(A), tit = !persona && ix;
    propios = propios || new Set([A]);
    if (tit && ix.completos.has(V) && !propios.has(V)) return false;   // es otro título («Toy Story» no es «Toy Story 2»)
    if (parecidas(PV, PA)) return true;
    const casi = PA.t.length >= 2 && Math.abs(PV.t.length - PA.t.length) <= margen(PA.t.length) && lev(PV.t, PA.t) <= margen(PA.t.length);
    // sin el número solo vale si ningún otro título se llama igual («John Wick» no vale por «John Wick 4»)
    if (casi && !PV.n && PA.n && (persona || (tit && (ix.porTexto.get(PA.t) || new Set()).size === 1))) return true;
    if (casi && PV.n === '1' && !PA.n) return true;   // «Toy Story 1» por «Toy Story»
    if (tit) {
      const C = cabeza(a), PC = C && partes(C);
      if (C && C.length >= 2 && parecidas(PV, PC) && !ambiguo(PC, C.split(' ').length, propios, ix)) return true;
    }
    // fácil y normal: vale un trozo seguido del título que lo identifique («suena abba», «todos mis amigos», «mufasa»)
    if (suelto && tit) {
      const VAC = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'lo', 'y', 'e', 'o', 'a', 'en', 'con', 'por', 'para', 'un', 'una', 'al', 'que', 'se', 'mi', 'tu', 'su', 'the', 'of', 'and', 'to', 'in', 'on', 'my', 'is', 'it', 'you', 'me']);
      const vw = V.split(' '), aw = A.split(' ');
      const llenas = (ws) => ws.filter((w) => w.length >= 4 && !VAC.has(w));
      if (vw.length < aw.length && llenas(vw).length) {
        const fuertes = llenas(aw);
        const vale = vw.length >= 2 ? V.length >= 6 : (V.length >= 5 && fuertes.length <= 2);
        if (vale && !ambiguo(PV, vw.length, propios, ix)) for (let k = 0; k + vw.length <= aw.length; k++) {
          if (parecidas(PV, partes(aw.slice(k, k + vw.length).join(' ')))) return true;
        }
      }
    }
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
  // ─── comparar respuestas (fin) ───
  const decada = (y) => Math.floor(y / 10) * 10;
  const nomDecada = (d) => d < 2000 ? `Años ${String(d).slice(2)}` : `Años ${d}`;
  const audio = new Audio(); audio.preload = 'auto'; audio.loop = true;
  let audioOk = false, botonSonido = null, alActivarSonido = null;
  function desbloquearAudio() {
    if (audioOk) return; audioOk = true;
    try { audio.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; audio.play().catch(() => {}); } catch (e) {}
  }
  // en iPhone, sin un toque no suena (p. ej. al volver a entrar solo): si el navegador lo bloquea, se pide un toque
  function sonar() {
    let p; try { p = audio.play(); } catch (e) { return; }
    if (p && p.catch) p.catch((er) => { if (er && er.name === 'NotAllowedError') pedirSonido(); });
  }
  function quitarSonido() { if (botonSonido) { botonSonido.remove(); botonSonido = null; } }
  function pedirSonido() {
    if (botonSonido) return;
    const b = botonSonido = document.createElement('button');
    b.type = 'button'; b.className = 'b-sonido';
    b.innerHTML = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>Toca para activar el sonido';
    b.onclick = () => { quitarSonido(); audioOk = true; if (alActivarSonido) alActivarSonido(); else sonar(); };
    document.body.appendChild(b);
  }
  audio.addEventListener('playing', quitarSonido);
  // iPhone no arranca un vídeo de YouTube con sonido sin un toque: ahí (o si aún no se ha tocado nada) va en silencio
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const ytMudo = () => IOS || !!(navigator.userActivation && !navigator.userActivation.hasBeenActive);

  // ─── salas: códigos, partida guardada del anfitrión ───
  const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', PARTIDA_TTL = 6 * 3600 * 1000;
  const codigoAzar = () => { let c = ''; for (let i = 0; i < 4; i++) c += LETRAS[Math.floor(Math.random() * LETRAS.length)]; return c; };
  const partidaGuardada = (c) => { const p = c && ls.get('bingo:partida:' + c, null); return p && p.codigo === c && Date.now() - (p.t || 0) < PARTIDA_TTL ? p : null; };
  try { for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k && k.startsWith('bingo:partida:') && !partidaGuardada(k.slice(14))) localStorage.removeItem(k); } } catch (e) {}
  // ¿hay ya un anfitrión en esa sala? (espera corta; si no se puede saber, se da por libre)
  function hayAnfitrionEn(c) {
    return new Promise((listo) => {
      let hecho = false, ch = null;
      const fin = (v) => { if (hecho) return; hecho = true; clearTimeout(t); Promise.resolve(ch && sb.removeChannel(ch)).catch(() => {}).then(() => listo(v)); };
      const t = setTimeout(() => fin(false), 1500);
      try {
        ch = sb.channel('bingo-' + c, { config: { broadcast: { self: false }, presence: { key: 'v' + Math.random().toString(36).slice(2, 10) } } });
        ch.on('presence', { event: 'sync' }, () => fin(Object.values(ch.presenceState()).some((l) => l.some((p) => p && p.h))));
        ch.subscribe((s) => { if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') fin(false); });
      } catch (e) { fin(false); }
    });
  }
  async function codigoLibre() {
    let c = codigoAzar();
    for (let i = 0; i < 3 && await hayAnfitrionEn(c); i++) c = codigoAzar();
    return c;
  }

  const sala = (new URLSearchParams(location.search).get('sala') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  document.documentElement.classList.add('es-movil');
  const TELE = new URLSearchParams(location.search).get('tele') === '1';
  if (TELE) {
    // la tele solo vuelve a una sala si es la suya (tiene la partida guardada); si no, sala nueva
    const arrancar = (c) => { history.replaceState(null, '', '?tele=1&sala=' + c); jugar(c, true, true); };
    if (sala && partidaGuardada(sala)) arrancar(sala);
    else { document.documentElement.classList.add('es-tele'); app.className = 'tele'; app.innerHTML = '<div class="h-cargando"><div class="giro"></div></div>'; codigoLibre().then(arrancar); }
  } else if (sala) jugar(sala, false); else inicio();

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
        <div class="b-tmdb">Datos e imágenes: TMDB</div>
      </div>`;
    const inp = document.getElementById('b-codigo');
    const unir = () => { const c = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length < 4) { inp.focus(); return; } history.replaceState(null, '', '?sala=' + c); jugar(c, false); };
    document.getElementById('b-unir').onclick = unir;
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') unir(); });
    document.getElementById('b-crear').onclick = async (ev) => {
      const b = ev.currentTarget; if (b.disabled) return;
      b.disabled = true; b.textContent = 'Creando sala…';
      const c = await codigoLibre();
      history.replaceState(null, '', '?sala=' + c + '&anfitrion=1');
      jugar(c, true);
    };
  }

  // ══════════════════════ PARTIDA (anfitrión y jugadores) ══════════════════════
  function jugar(codigo, anfitrion, tele = false) {
    if (!anfitrion && new URLSearchParams(location.search).get('anfitrion') === '1' && ls.get('bingo:anfitrion', '') === codigo) anfitrion = true;
    if (anfitrion) ls.set('bingo:anfitrion', codigo);
    let id = ls.get('bingo:id', '');
    if (typeof id !== 'string' || !ID_RE.test(id)) { id = 'j' + Math.random().toString(36).slice(2, 10); ls.set('bingo:id', id); }
    const colorGuardado = ls.get('bingo:color', '');
    const yo = { id, n: limpiaNombre(ls.get('bingo:nombre', '')), c: typeof colorGuardado === 'string' && COLOR_RE.test(colorGuardado) ? colorGuardado : uno(COLORES) };
    const enlace = location.origin + location.pathname + '?sala=' + codigo;
    let canal = null, E = null, dentro = false, hayAnfitrion = anfitrion, seqVisto = 0;
    let abierta = null, enviada = null, tachada = null, giroFin = 0, giroTimer = null, relojFin = 0, relojTimer = null, montado = '', cache = {}, claveRonda = '', sonando = '', avisoBingo = '';
    // tkSala: ficha del anfitrión al que hace caso este móvil · sinConexion: el canal ha fallado
    let tkSala = '', pendienteE = null, sinConexion = false, noEncuentro = false, holaTimer = null;
    const tksVistos = new Set();
    const M = anfitrion ? motor() : null;
    if (M && tele) M.G.tv = true;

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
      const ir = () => { desbloquearAudio(); const n = limpiaNombre(inp.value); if (!n) { inp.focus(); return; } yo.n = n; ls.set('bingo:nombre', yo.n); ls.set('bingo:color', yo.c); conectar(); };
      document.getElementById('b-entrar').onclick = ir;
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') ir(); });
      if (!yo.n) setTimeout(() => inp.focus(), 200);
    }
    function conectar() {
      dentro = true; despierto(); if (!tele) ls.set('bingo:ultima', codigo); app.className = tele ? 'tele' : 'movil';
      const marca = () => tele ? { h: 1, tv: 1, tk: M.tk } : { n: yo.n, c: yo.c, h: anfitrion ? 1 : 0, ...(M ? { tk: M.tk } : {}) };
      if (canal) { canal.track(marca()); pintar(); return; }
      const ch = canal = sb.channel('bingo-' + codigo, { config: { broadcast: { self: false }, presence: { key: id } } });
      ch.on('presence', { event: 'sync' }, () => {
        if (canal !== ch) return;
        const est = ch.presenceState();
        hayAnfitrion = anfitrion || Object.values(est).some((l) => l.some((p) => p && p.h));
        if (M) M.presencia(est); else vigilarAnfitrion(est);
        pintar();
      });
      const suId = (p) => p && typeof p.id === 'string' && ID_RE.test(p.id);
      if (M) {
        ch.on('broadcast', { event: 'hola' }, () => M.enviar())
          .on('broadcast', { event: 'resp' }, ({ payload }) => suId(payload) && M.responder(payload.id, payload))
          .on('broadcast', { event: 'tacha' }, ({ payload }) => suId(payload) && M.tachar(payload.id, payload.cell));
      } else {
        ch.on('broadcast', { event: 'estado' }, ({ payload }) => llegaEstado(payload));
      }
      ch.subscribe((s) => {
        if (canal !== ch) return;   // canal viejo (tras «Reintentar»)
        if (s === 'SUBSCRIBED') {
          // también al volver a suscribirse solo tras un corte: se vuelve a saludar para recibir el estado
          if (sinConexion) { sinConexion = false; pintar(); }
          ch.track(marca()); if (!M) saludar(); else if (!tele) M.unirLocal(yo); else M.enviar(true);
        } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') { sinConexion = true; pintar(); }
      });
      pintar();
      noEncuentro = false;
      setTimeout(() => { if (!E) { noEncuentro = true; pintar(); } }, 7000);
    }
    async function reconectar() {
      const ch = canal; canal = null; sinConexion = false; noEncuentro = false; montado = '';
      if (ch) { try { await sb.removeChannel(ch); } catch (e) {} }
      conectar();
    }
    const mandar = (event, payload) => canal && canal.send({ type: 'broadcast', event, payload: { id, ...payload } });
    // pide el estado al anfitrión; repite cada 3 s mientras no llegue nada
    function saludar() {
      clearTimeout(holaTimer);
      if (!canal || M) return;
      try { mandar('hola', {}); } catch (e) {}
      holaTimer = setTimeout(() => { if (!E && canal) saludar(); }, 3000);
    }
    if (!anfitrion) document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && canal) saludar(); });
    // el móvil se engancha a la primera ficha de anfitrión que ve en la presencia; si esa ficha desaparece y
    // aparece otra (el anfitrión ha recargado o iOS le cerró la pestaña), pasa a la nueva y empieza la cuenta de cero
    // (al cambiar solo vale una ficha que no se hubiera visto antes: un «anfitrión» que ya estaba no se cuela)
    function vigilarAnfitrion(est) {
      const tks = [];
      for (const l of Object.values(est)) for (const p of l) if (p && p.h && typeof p.tk === 'string' && p.tk && !tks.includes(p.tk)) tks.push(p.tk);
      const nuevos = tkSala ? tks.filter((t) => !tksVistos.has(t)) : tks;
      tks.forEach((t) => tksVistos.add(t));
      if (!tks.length || tks.includes(tkSala) || !nuevos.length) return;
      const cambio = !!tkSala;
      tkSala = nuevos[0]; seqVisto = 0;
      if (!cambio && pendienteE && pendienteE.tk === tkSala) { const e = pendienteE; pendienteE = null; llegaEstado(e); }
      else saludar();
      pendienteE = null;
    }
    function llegaEstado(payload) {
      const e = sanear(payload); if (!e) return;
      if (!tkSala) { pendienteE = e; return; }   // aún no sé quién es el anfitrión: se guarda hasta ver su presencia
      if (e.tk !== tkSala || e.seq < seqVisto) return;
      seqVisto = e.seq; recibir(e);
    }

    // ─── estado que llega por el canal: se comprueba campo a campo antes de pintarlo ───
    function sanear(e) {
      const FASES = ['sala', 'cargando', 'ronda', 'revela', 'fin'];
      if (!e || typeof e !== 'object' || !FASES.includes(e.fase)) return null;
      const num = (x, d = 0) => typeof x === 'number' && Number.isFinite(x) ? x : d;
      const txt = (x, max = 200) => typeof x === 'string' ? x.slice(0, max) : '';
      const url = (x) => typeof x === 'string' && x.length < 800 && /^https:\/\/[^\s"'<>\\]+$/.test(x) ? x : '';
      const ids = (l) => Array.isArray(l) ? l.filter((x) => typeof x === 'string' && ID_RE.test(x)).slice(0, 16) : [];
      const a = e.aj && typeof e.aj === 'object' ? e.aj : {};
      const modo = typeof a.modo === 'string' && a.modo !== 'especial' && Object.prototype.hasOwnProperty.call(CATS, a.modo) ? a.modo : '';
      const tam = num(a.tam, 4);
      if (!modo || ![4, 5, 6, 7, 8].includes(tam)) return null;
      const claves = CATS[modo].map((c) => c[0]), n2 = tam * tam;
      const cats = Array.isArray(e.cats) ? e.cats.filter((k) => claves.includes(k)) : [];
      const js = (Array.isArray(e.js) ? e.js : []).filter((j) => j && typeof j.id === 'string' && ID_RE.test(j.id)).slice(0, MAX_JUGADORES).map((j) => ({
        id: j.id, n: limpiaNombre(j.n) || '?', c: colorDe(j.c, j.id),
        ca: Array.isArray(j.ca) && j.ca.length === n2 && j.ca.every((x) => Number.isInteger(x) && x >= 0 && x < cats.length) ? j.ca : [],
        ma: typeof j.ma === 'string' && j.ma.length === n2 && /^[01]+$/.test(j.ma) ? j.ma : '',
        li: j.li ? 1 : 0, bi: j.bi ? 1 : 0, h: j.h ? 1 : 0, e: j.e ? 1 : 0
      }));
      const o = {
        v: 1, seq: num(e.seq), tk: txt(e.tk, 40), fase: e.fase, ronda: Math.max(0, Math.floor(num(e.ronda))), tv: e.tv ? 1 : 0,
        aj: {
          modo, tam, dif: ['facil', 'normal', 'dificil'].includes(a.dif) ? a.dif : 'facil', gana: a.gana === 'bingo' ? 'bingo' : 'linea', intro: !!a.intro,
          cats: Array.isArray(a.cats) ? a.cats.filter((k) => claves.includes(k)) : [],
          pistas: Array.isArray(a.pistas) ? a.pistas.filter((k) => PISTAS[modo].some((p) => p[0] === k)) : []
        },
        cats, lin: ids(e.lin), bin: ids(e.bin), js
      };
      if (o.fase === 'ronda' || o.fase === 'revela') {
        if (!cats.includes(e.cat)) return null;
        o.cat = e.cat;
        const p = e.pista && typeof e.pista === 'object' ? e.pista : null;
        if (p) {
          o.pista = { id: txt(p.id, 40) };
          if (url(p.au)) o.pista.au = p.au;
          if (typeof p.yt === 'string' && /^[\w-]{6,20}$/.test(p.yt)) { const d = Math.max(0, Math.floor(num(p.desde))); o.pista.yt = p.yt; o.pista.desde = d; o.pista.hasta = Math.max(d + 1, Math.floor(num(p.hasta, d + 45))); }
          if (url(p.img)) { o.pista.img = p.img; o.pista.vertical = p.vertical ? 1 : 0; }
          if (typeof p.fr === 'string') o.pista.fr = p.fr.slice(0, 600);
          if (p.cartel && typeof p.cartel === 'object' && url(p.cartel.img)) o.pista.cartel = { img: p.cartel.img, t: txt(p.cartel.t) };
        }
      }
      if (o.fase === 'ronda') {
        const q = e.qs && typeof e.qs === 'object' && Object.prototype.hasOwnProperty.call(e.qs, o.cat) ? e.qs[o.cat] : null;
        o.qs = {};
        if (q && typeof q === 'object' && ['op', 'anio', 'texto'].includes(q.t)) {
          const op = q.t === 'op' && Array.isArray(q.o) ? q.o.slice(0, 6).map((x) => typeof x === 'string' || typeof x === 'number' ? String(x).slice(0, 120) : '') : null;
          if (q.t !== 'op' || (op && op.length >= 2)) o.qs[o.cat] = { p: txt(q.p, 300), t: q.t, ...(op ? { o: op } : {}) };
        }
        o.giro = Math.min(Math.max(0, num(e.giro)), 20000); o.quedan = Math.min(Math.max(0, num(e.quedan)), 600000); o.dura = Math.min(Math.max(1, num(e.dura, 30000)), 600000);
      }
      if (o.fase === 'revela' && e.res && typeof e.res === 'object') {
        const r = e.res, it = r.item && typeof r.item === 'object' ? r.item : {}, rr = {};
        if (r.r && typeof r.r === 'object') for (const [k, x] of Object.entries(r.r)) {
          if (ID_RE.test(k) && x && typeof x === 'object') rr[k] = { ok: !!x.ok, x2: !!x.x2, q: Math.min(2, Math.max(0, Math.floor(num(x.q)))), t: Array.isArray(x.t) ? x.t.filter((i) => Number.isInteger(i) && i >= 0 && i < n2) : [] };
        }
        o.res = { item: { t: txt(it.t), sub: txt(it.sub), img: url(it.img) }, sol: txt(r.sol), r: rr, lineaNueva: ids(r.lineaNueva), bingoNuevo: ids(r.bingoNuevo) };
      }
      return o;
    }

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
    // intro: 1 s, 3 s, 5 s, 10 s y entera, con silencios entre medias (segundos desde que para la ruleta)
    const TROZOS = [[0, 1], [3, 3], [8, 5], [15, 10], [27, 999]];
    const etapa = (t) => { let e = 0; TROZOS.forEach(([a], i) => { if (t >= a) e = i; }); return e; };
    let introTimer = null, introVa = -1;
    const hayIntro = () => E && E.aj && E.aj.intro && esMus(E.aj.modo) && E.fase === 'ronda';
    function introTick() {
      if (!hayIntro()) { clearInterval(introTimer); introTimer = null; return; }
      const t = (Date.now() - giroFin) / 1000;
      if (t < 0) { if (!audio.paused) audio.pause(); pintarIntro(-1); return; }
      const e = etapa(t), [a, d] = TROZOS[e], dentro = t - a < d;
      pintarIntro(e);
      // cada trozo arranca una sola vez desde el principio; nada de saltos mientras suena
      if (dentro && introVa !== e) { introVa = e; try { audio.currentTime = 0; } catch (er) {} sonar(); }
      else if (!dentro && !audio.paused) audio.pause();
    }
    function pintarIntro(e) {
      const el = document.getElementById('b-intro'); if (!el) return;
      el.querySelectorAll('i').forEach((x, i) => x.classList.toggle('on', i <= e));
    }
    function sonido() {
      const p = E && (E.fase === 'ronda' || E.fase === 'revela') && !(E.tv && !tele) && E.pista;
      const url = p && p.au;
      if (!url) { if (sonando) audio.pause(); sonando = ''; quitarSonido(); return; }
      const k = p.id;
      if (hayIntro()) {
        if (sonando !== k) { sonando = k; introVa = -1; audio.pause(); audio.src = url; }
        if (!introTimer) introTimer = setInterval(introTick, 100);
        introTick(); return;
      }
      if (sonando !== k) { sonando = k; audio.src = url; try { audio.currentTime = 0; } catch (e) {} sonar(); }
      else if (audio.paused && (E.fase === 'ronda' || E.fase === 'revela')) sonar();
    }
    // el toque en «Toca para activar el sonido» desbloquea el audio y sigue donde iba (en la intro, con su trozo)
    alActivarSonido = () => {
      if (!sonando) { audioOk = false; desbloquearAudio(); return; }
      introVa = -1; sonar(); if (hayIntro()) introTick();
    };
    const yoEn = () => (E && E.js || []).find((j) => j.id === id);

    // ─── pantallas ───
    function seccion(nombre, html) { const el = document.getElementById(nombre); if (!el) return null; if (cache[nombre] !== html) { cache[nombre] = html; el.innerHTML = html; return el; } return null; }
    function montar(tipo, html) { if (montado !== tipo) { montado = tipo; cache = {}; app.innerHTML = html; } }
    const cabeceraSalir = () => `<header class="m-top"><span class="nom"></span><button type="button" class="b-salir" data-salir aria-label="Salir">✕</button></header>`;
    function pintar() {
      if (!dentro) return;
      if (sinConexion) {
        montar(tele ? 't-sinred' : 'sinred', `${tele ? '' : cabeceraSalir()}<div class="m-centro b-sinred"><div class="m-tit">Sin conexión con la sala</div><div class="m-sub">Revisa el wifi o los datos y vuelve a intentarlo.</div><button type="button" class="${tele ? 'h-empezar' : 'm-entrar'}" id="b-reintentar">Reintentar</button></div>`);
        const b = document.getElementById('b-reintentar');
        if (b) { b.onclick = reconectar; if (tele && document.activeElement !== b) b.focus({ preventScroll: true }); }
        return;
      }
      if (tele) { if (E) pintarTele(); else montar('espera', `<div class="h-cargando"><div class="giro"></div></div>`); return; }
      if (!E) {
        montar('espera', `${cabeceraSalir()}<div class="m-centro"><div class="giro"></div><div class="m-sub" id="b-espera"></div></div>`);
        seccion('b-espera', noEncuentro ? 'No encuentro la sala ' + esc(codigo) : hayAnfitrion ? '' : 'Buscando la sala…');
        return;
      }
      const yoJ = yoEn();
      if (!yoJ) {
        montar('fuera', `${cabeceraSalir()}<div class="m-centro"><div class="m-tit" id="b-fuera"></div><div class="m-sub">${esc(codigo)}</div></div>`);
        seccion('b-fuera', (E.js || []).length >= MAX_JUGADORES ? 'Sala llena' : 'Entrando…');
        return;
      }
      if (!hayAnfitrion && !M) { montar('sin', `${cabeceraSalir()}<div class="m-centro"><div class="giro"></div><div class="m-sub">Esperando al anfitrión…</div></div>`); return; }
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
          <div class="b-ajustes-ver"><span>${esc(nomModo(A.modo))}</span><span>${({ facil: 'Fácil', normal: 'Normal', dificil: 'Difícil' })[A.dif] || 'Fácil'}</span><span>${A.tam}×${A.tam}</span><span>${(A.gana || 'linea') === 'linea' ? 'Línea' : 'Cartón lleno'}</span>${A.intro && esMus(A.modo) ? '<span>Intro</span>' : ''}</div>
          <div class="m-jugs">${E.js.map((j) => `<span class="jug">${ava(j)}<span class="nom">${esc(j.n)}</span></span>`).join('')}</div>
          ${esMus(A.modo) ? '' : '<div class="b-tmdb">Datos e imágenes: TMDB</div>'}`);
        return;
      }
      montar('sala-h', `<header class="m-top" id="s-top"></header><div class="m-crear" id="s-cuerpo"></div><div class="m-pie" id="s-pie"></div>`);
      seccion('s-top', barraHtml(yoJ));
      const el = seccion('s-cuerpo', `
        <div class="m-invita"><div class="qr">${fiestaQR(enlace)}</div><div class="m-invita-d"><div class="m-codigo">${esc(codigo)}</div><button type="button" class="m-sec" id="b-invitar">Invitar</button></div></div>
        <div class="m-jugs">${E.js.map((j) => `<span class="jug">${ava(j)}<span class="nom">${esc(j.n)}</span></span>`).join('')}<span class="m-cuenta">${E.js.length}/${MAX_JUGADORES}</span></div>
        <div class="seg">${MODOS.map((m) => `<button type="button" class="${A.modo === m.k ? 'on' : ''}" data-modo="${m.k}">${m.n}</button>`).join('')}</div>
        ${HAY_MUSICA ? `<div class="b-esp">${Object.entries(ESP).map(([k, n]) => `<button type="button" class="b-esp-b ${A.modo === k ? 'on' : ''}" data-modo="${k}"><svg class="ico" viewBox="0 0 24 24">${IC.estrella}</svg>${n}</button>`).join('')}</div>` : ''}
        <div class="seg">${[['facil', 'Fácil'], ['normal', 'Normal'], ['dificil', 'Difícil']].map(([k, n]) => `<button type="button" class="${A.dif === k ? 'on' : ''}" data-dif="${k}">${n}</button>`).join('')}</div>
        <div class="b-tit">Gana</div>
        <div class="seg">${[['linea', 'Línea'], ['bingo', 'Cartón lleno']].map(([k, n]) => `<button type="button" class="${(A.gana || 'linea') === k ? 'on' : ''}" data-gana="${k}">${n}</button>`).join('')}</div>
        <div class="b-tit">Cartón</div>
        <div class="seg">${[4, 5, 6, 7, 8].map((n) => `<button type="button" class="${A.tam === n ? 'on' : ''}" data-tam="${n}">${n}×${n}</button>`).join('')}</div>
        ${esMus(A.modo) ? `<div class="b-tit">Canción</div><div class="m-cats"><button type="button" class="chip ${A.intro ? '' : 'on'}" data-intro="0">Entera</button><button type="button" class="chip ${A.intro ? 'on' : ''}" data-intro="1">Intro</button></div>` : ''}
        ${PISTAS[A.modo].length ? `<div class="b-tit">Pistas</div><div class="m-cats">${PISTAS[A.modo].map(([k, n]) => `<button type="button" class="chip ${A.pistas.includes(k) ? 'on' : ''}" data-pista="${k}">${n}</button>`).join('')}</div>` : ''}
        <div class="b-tit">Casillas <span class="b-tit-d"><button type="button" class="b-azar" id="b-azar"><svg class="ico" viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>Al azar</button>${A.cats.length}/${cats.length}</span></div>
        <div class="m-cats">${cats.map(([k, n], i) => `<button type="button" class="chip b-chip ${A.cats.includes(k) ? 'on' : ''}" style="--t:${TONOS[i % TONOS.length]}" data-cat="${k}">${svgIco(A.modo, k)}<span>${n}</span></button>`).join('')}</div>
        ${esMus(A.modo) ? '' : '<div class="b-tmdb">Datos e imágenes: TMDB</div>'}`);
      if (el) {
        el.querySelectorAll('[data-modo]').forEach((b) => b.onclick = () => M.ajustar({ modo: b.dataset.modo }));
        el.querySelectorAll('[data-dif]').forEach((b) => b.onclick = () => M.ajustar({ dif: b.dataset.dif }));
        el.querySelectorAll('[data-tam]').forEach((b) => b.onclick = () => M.ajustar({ tam: +b.dataset.tam }));
        el.querySelectorAll('[data-intro]').forEach((b) => b.onclick = () => M.ajustar({ intro: b.dataset.intro === '1' }));
        el.querySelectorAll('[data-gana]').forEach((b) => b.onclick = () => M.ajustar({ gana: b.dataset.gana }));
        el.querySelectorAll('[data-pista]').forEach((b) => b.onclick = () => M.alternar('pistas', b.dataset.pista));
        el.querySelectorAll('[data-cat]').forEach((b) => b.onclick = () => M.alternar('cats', b.dataset.cat));
        document.getElementById('b-azar').onclick = () => M.azarCats();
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
      return `${ava(yoJ)}<span class="nom">${esc(yoJ.n)}</span>${E.fase !== 'sala' && E.fase !== 'cargando' ? `<span class="b-cuenta">${marcadas}/${total}</span>` : ''}${extra}<button type="button" class="b-salir" data-salir aria-label="Salir">✕</button>`;
    }
    function irse() {
      try { audio.pause(); } catch (e) {}
      try { canal && canal.untrack(); } catch (e) {}
      ls.set('bingo:ultima', ''); if (M) { ls.set('bingo:anfitrion', ''); M.olvidar(); }
      location.href = location.pathname;
    }
    function salir() {
      const jugando = E && (E.fase === 'ronda' || E.fase === 'revela');
      if (M && jugando) return preguntar('¿Terminar la partida?', 'Terminar', () => M.terminar());
      if (!M && (!E || !yoEn() || sinConexion)) return irse();   // aún fuera de la sala: sin preguntar
      preguntar(M ? '¿Cerrar la sala?' : '¿Salir de la sala?', M ? 'Cerrar' : 'Salir', irse);
    }
    app.addEventListener('click', (e) => { if (e.target.closest('[data-salir]')) salir(); });
    // confirmaciones y avisos dentro de la página (nada de confirm/alert del navegador)
    const cerrarPregunta = () => { const d = document.getElementById('b-dialogo'); if (d) d.remove(); };
    function preguntar(texto, si, accion) {
      cerrarPregunta();
      const d = document.createElement('div');
      d.id = 'b-dialogo'; d.className = 'b-dialogo' + (tele ? ' tele' : '');
      d.innerHTML = `<div class="b-dialogo-c" role="dialog" aria-modal="true" aria-label="${esc(texto)}"><div class="b-dialogo-t">${esc(texto)}</div><div class="b-dialogo-b"><button type="button" class="${tele ? 'h-sec' : 'm-sec'}" data-no>Cancelar</button><button type="button" class="${tele ? 'h-empezar' : 'm-entrar'}" data-si>${esc(si)}</button></div></div>`;
      d.addEventListener('click', (e) => {
        if (e.target === d || e.target.closest('[data-no]')) cerrarPregunta();
        else if (e.target.closest('[data-si]')) { cerrarPregunta(); accion(); }
      });
      document.body.appendChild(d);
      d.querySelector('[data-si]').focus({ preventScroll: true });
    }
    function avisar(texto) {
      const v = document.getElementById('b-toast'); if (v) v.remove();
      const t = document.createElement('div'); t.id = 'b-toast'; t.className = 'b-toast'; t.setAttribute('role', 'status'); t.textContent = texto;
      document.body.appendChild(t); setTimeout(() => t.remove(), 4500);
    }

    const girando = () => E && E.fase === 'ronda' && Date.now() < giroFin;
    function pistaHtml(p, rev) {
      if (!p) return '';
      const barras = (cls = '') => `<div class="h-musica ${cls} ${rev ? 'parada' : ''}">${Array.from({ length: 18 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>`;
      const video = p.yt ? `<div class="m-video" data-id="${esc(p.id)}"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(p.yt)}?autoplay=1${ytMudo() ? '&mute=1' : ''}&controls=0&modestbranding=1&rel=0&playsinline=1&iv_load_policy=3&fs=0&disablekb=1&start=${Math.floor(+p.desde) || 0}&end=${Math.floor(+p.hasta) || 60}" allow="autoplay; encrypted-media"></iframe><i class="tapa arriba"></i><i class="tapa abajo"></i></div>` : '';
      // fuera de «Título», en cuanto para la ruleta se ve de qué película o serie va
      if (p.cartel && !girando()) {
        const c = p.cartel;
        if (p.yt) return `${video}<div class="b-cartel"><img src="${esc(c.img)}" alt=""><b>${esc(c.t)}</b></div>`;
        return `<div class="b-cartel grande"><img src="${esc(c.img)}" alt=""><div class="b-cartel-d"><b>${esc(c.t)}</b>${p.au ? barras('mini') : ''}</div></div>`;
      }
      if (p.yt) return video;
      if (p.au) return `<div class="b-musica">${barras()}${E.aj && E.aj.intro && esMus(E.aj.modo) && !rev ? `<div class="b-intro" id="b-intro">${['1 s', '3 s', '5 s', '10 s', '∞'].map((t) => `<i>${t}</i>`).join('')}</div>` : ''}</div>`;
      if (p.img) return p.vertical ? `<div class="b-poster"><img src="${esc(p.img)}" alt=""></div>` : `<img class="b-foto" src="${esc(p.img)}" alt="">`;
      if (p.fr) return `<blockquote class="m-texto ${p.fr.length > 140 ? 'largo' : ''}">${esc(p.fr)}</blockquote>`;
      return '';
    }

    const tonoDe = (k) => TONOS[CATS[E.aj.modo].findIndex((c) => c[0] === k) % TONOS.length];
    const nombreDe = (k) => (CATS[E.aj.modo].find((c) => c[0] === k) || [])[1] || '';
    function puedoTachar() {
      const mio = E.fase === 'revela' && E.res && E.res.r[id];
      return !!(mio && mio.ok && mio.q > 0 && tachada !== mio.q);
    }
    function cartonHtml(yoJ) {
      const n = E.aj.tam, cats = E.cats;
      const cat = E.cat && !girando() ? E.cat : null;
      const mio = E.fase === 'revela' && E.res && E.res.r[id];
      const tacha = puedoTachar();
      return `<div class="b-carton t${n}" style="--n:${+n};--yo:${colorDe(yoJ.c, yoJ.id)}">${yoJ.ca.map((ci, i) => {
        const k = cats[ci];
        const [, , corto] = CATS[E.aj.modo].find((c) => c[0] === k) || ['', '', '?'];
        const marcada = yoJ.ma[i] === '1';
        const sale = cat && k === cat && !marcada;
        const puede = tacha && sale;
        const cls = [marcada ? 'marcada' : '', sale ? 'sale' : '', cat && !sale && !marcada ? 'no' : '', puede ? 'puede' : '', mio && (mio.t || []).includes(i) ? 'acierto' : ''].join(' ');
        return `<button type="button" class="b-celda ${cls}" style="--t:${tonoDe(k)}" data-i="${i}" ${puede ? '' : 'tabindex="-1"'}>${svgIco(E.aj.modo, k)}<span>${esc(corto)}</span></button>`;
      }).join('')}</div>`;
    }

    function ruletaHtml() {
      const cats = E.cats, n = cats.length, seg = 360 / n, idx = Math.max(0, cats.indexOf(E.cat)), modo = E.aj.modo;
      const R = 100, rad = (a) => (a - 90) * Math.PI / 180, pt = (a, r) => `${(R + r * Math.cos(rad(a))).toFixed(2)} ${(R + r * Math.sin(rad(a))).toFixed(2)}`;
      const icoTam = Math.max(17, Math.min(36, 220 / n));
      const trozos = cats.map((k, i) => {
        const a0 = i * seg, a1 = (i + 1) * seg, am = a0 + seg / 2;
        const d = n === 1 ? `M${R} ${R - 92}A92 92 0 1 1 ${R - .01} ${R - 92}Z` : `M${R} ${R}L${pt(a0, 92)}A92 92 0 ${seg > 180 ? 1 : 0} 1 ${pt(a1, 92)}Z`;
        const [x, y] = pt(am, n > 14 ? 70 : 64).split(' ').map(Number);
        return `<path d="${d}" fill="${tonoDe(k)}"/><g transform="translate(${x} ${y}) rotate(${am}) translate(${-icoTam / 2} ${-icoTam / 2})"><svg width="${icoTam}" height="${icoTam}" viewBox="0 0 24 24" class="b-r-ico">${icoDe(modo, k)}</svg></g>`;
      }).join('');
      const rayas = n > 1 ? cats.map((_, i) => `<path d="M${R} ${R}L${pt(i * seg, 92)}"/>`).join('') : '';
      const luces = Array.from({ length: 24 }, (_, i) => { const [x, y] = pt(i * 15, 97).split(' '); return `<circle cx="${x}" cy="${y}" r="2.1" class="${i % 2 ? 'b' : 'a'}"/>`; }).join('');
      const vueltas = 5 + (E.ronda % 3);
      const fin = vueltas * 360 - (idx + 0.5) * seg + (Math.random() - 0.5) * seg * 0.5;
      const dura = Math.max(400, giroFin - Date.now() - 500);
      return `<div class="b-ruleta" data-r="${E.ronda}" style="--sale:${tonoDe(E.cat)}">
        <div class="b-halo"></div>
        <svg class="b-aro" viewBox="0 0 200 200"><circle cx="100" cy="100" r="99" class="b-aro-f"/><g class="b-luces">${luces}</g></svg>
        <svg class="b-rueda" viewBox="0 0 200 200" style="--fin:${fin.toFixed(1)}deg;--giro:${dura}ms"><defs><radialGradient id="b-sombra"><stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".38"/></radialGradient><linearGradient id="b-brillo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>${trozos}<g class="b-rayas">${rayas}</g><circle cx="100" cy="100" r="92" fill="url(#b-sombra)"/><circle cx="100" cy="100" r="92" fill="url(#b-brillo)"/></svg>
        <div class="b-buje"><span>B</span></div>
        <svg class="b-flecha" viewBox="0 0 40 46"><path d="M20 44L4 10a16 16 0 1 1 32 0z"/><circle cx="20" cy="15" r="5.5"/></svg>
      </div>`;
    }

    function pintarRonda(yoJ) {
      montar('ronda', `<header class="m-top" id="s-top"></header><div class="m-reloj" id="s-reloj"><i></i></div><div class="b-pista" id="s-pista"></div><div class="b-info" id="s-info"></div><div class="b-zona" id="s-carton"></div><div id="s-hoja"></div>`);
      const ronda = E.fase === 'ronda', gira = girando();

      seccion('s-top', barraHtml(yoJ, `<span class="b-ronda">${E.ronda}</span>`));
      // la pista (se conserva el vídeo mientras sea la misma)
      const vid = app.querySelector('#s-pista .m-video');
      const pel = seccion('s-pista', E.tv ? '' : pistaHtml(E.pista, !ronda));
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
        info = `<div class="b-cat" style="--t:${tonoDe(E.cat)}"><i class="b-cat-i">${svgIco(E.aj.modo, E.cat)}</i><div class="b-cat-d"><b>${esc(nombreDe(E.cat))}</b><span>${enviada || yoJ.h ? 'Respondido' : tieneCat ? 'Te toca' : 'No la tienes'}</span></div><em>${hechos}/${eleg}</em></div>`;
      } else if (E.res) {
        const r = E.res, mio = r.r[id];
        const nl = (r.lineaNueva || []).map((x) => E.js.find((j) => j.id === x)).filter(Boolean), nb = (r.bingoNuevo || []).map((x) => E.js.find((j) => j.id === x)).filter(Boolean);
        info = `<div class="b-sol">
          ${r.item.img ? `<img src="${esc(r.item.img)}" alt="">` : ''}
          <div class="b-sol-d"><div class="b-sol-t">${esc(r.item.t)}</div><div class="b-sol-s">${esc(r.item.sub)}</div>
          <div class="b-sol-c" style="--t:${tonoDe(E.cat)}">${svgIco(E.aj.modo, E.cat)}<span>${esc(nombreDe(E.cat))} · ${esc(r.sol)}</span></div>
          ${mio ? `<div class="b-mio ${mio.ok ? 'ok' : 'mal'}">${mio.ok ? (puedoTachar() ? (mio.q > 1 ? '✓ ¡Intro! Tacha 2 casillas' : '✓ Tacha una casilla') : mio.x2 ? '✓ ¡Intro!' : '✓ Acierto') : '✕ Fallo'}</div>` : ''}</div>
        </div>
        ${nb.length ? `<div class="b-canto bingo">${grito()} ${nb.map((j) => esc(j.n)).join(' · ')}</div>` : nl.length ? `<div class="b-canto">¡LÍNEA! ${nl.map((j) => esc(j.n)).join(' · ')}</div>` : ''}`;
      }
      const inf = seccion('s-info', info);
      if (inf) { const rd = inf.querySelector('.b-rueda'); if (rd) requestAnimationFrame(() => requestAnimationFrame(() => rd.classList.add('gira'))); }
      const car = seccion('s-carton', cartonHtml(yoJ));
      if (car) car.querySelectorAll('.b-celda.puede').forEach((b) => b.onclick = () => {
        const i = +b.dataset.i; tachada = (E.res.r[id] || {}).q; if (navigator.vibrate) navigator.vibrate([20, 30, 40]);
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
      else cuerpo = `<div class="b-texto" style="--t:${tonoDe(k)}"><label class="b-tablero"><input id="b-txt" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" enterkeyhint="send" maxlength="40" aria-label="Respuesta"><span class="b-tablero-v" id="b-txt-v"></span></label><button type="button" class="m-entrar" id="b-enviar">Responder</button></div>`;
      const el = seccion('s-hoja', `<div class="b-hoja"><div class="b-hoja-c"><span class="b-hoja-cat" style="--t:${tonoDe(k)}">${svgIco(E.aj.modo, k)}${esc(nombre)}</span></div><div class="b-hoja-p">${esc(q.p)}</div>${cuerpo}</div>`);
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
        const t = document.getElementById('b-txt'), vis = document.getElementById('b-txt-v');
        const ver = () => { vis.textContent = t.value.toUpperCase(); vis.classList.toggle('vacio', !t.value); vis.classList.toggle('largo', t.value.length > 16); };
        t.addEventListener('input', ver); ver();
        const ir = () => { const v = t.value.trim(); if (!v) { t.focus(); return; } enviar(v); };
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
        ${gan.length ? `<div class="b-gana">${gan.map((j) => ava(j, 'enorme')).join('')}<div class="b-canto bingo">${grito()}</div><div class="m-tit grande">${gan.map((j) => esc(j.n)).join(' · ')}</div></div>` : '<div class="m-tit grande">Fin de la partida</div>'}
        <ol class="b-tabla">${orden.map((j, i) => `<li class="${j.id === id ? 'yo' : ''}"><b>${i + 1}</b>${ava(j)}<span class="nom">${esc(j.n)}</span>${j.li ? '<em>Línea</em>' : ''}<span class="pts">${cuenta(j)}/${total}</span></li>`).join('')}</ol>`);
      const pie = seccion('s-pie', `<div class="b-fin-acc"><button type="button" class="m-sec" data-salir>Salir</button>${M ? `<button type="button" class="m-entrar" id="b-otra">Otra partida</button>` : ''}</div>`);
      if (pie && M) document.getElementById('b-otra').onclick = () => M.otra();
    }
    const grito = () => E && E.aj && E.aj.gana === 'linea' ? '¡LÍNEA!' : '¡BINGO!';
    const cuenta = (j) => j.ma ? [...j.ma].filter((x) => x === '1').length : 0;

    if (window.visualViewport) {
      const vv = window.visualViewport;
      const kb = () => {
        const tapa = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
        document.documentElement.style.setProperty('--kb', tapa + 'px');
        document.documentElement.style.setProperty('--vvh', vv.height + 'px');
        const f = document.activeElement;
        if (f && f.id === 'b-txt' && tapa > 0) { const h = document.querySelector('.b-hoja'); if (h) h.scrollTop = h.scrollHeight; }
      };
      vv.addEventListener('resize', kb); vv.addEventListener('scroll', kb); kb();
    }

    // ══════════════════════ TELE (presenta; los móviles juegan) ══════════════════════
    function secT(nombre, html) {
      const f = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.foco : null;
      const el = seccion(nombre, html);
      if (el && f) { const n = el.querySelector(`[data-foco="${f}"]`); if (n) n.focus({ preventScroll: true }); }
      return el;
    }
    function jugsT(conPuntos) {
      const total = E.aj ? E.aj.tam ** 2 : 16;
      return E.js.map((j) => `<span class="bt-jug ${conPuntos && E.fase === 'ronda' && j.h ? 'hecho' : ''} ${j.bi ? 'bingo' : j.li ? 'linea' : ''}">${ava(j)}<span class="nom">${esc(j.n)}</span>${conPuntos ? `<b>${cuenta(j)}<small>/${total}</small></b>` : ''}${j.li && conPuntos ? '<em>L</em>' : ''}</span>`).join('') || '<span class="h-vacio">—</span>';
    }
    function pintarTele() {
      if (E.fase === 'sala' || E.fase === 'cargando') return teleSala();
      if (E.fase === 'fin') return teleFin();
      teleRonda();
    }
    function teleSala() {
      const A = E.aj, cats = CATS[A.modo];
      montar('t-sala', `<div class="h-sala bt-sala"><div class="h-ajustes" id="t-aj"></div><div class="h-entrar" id="t-qr"></div></div>`);
      const el = secT('t-aj', `
        <h1 class="marca">Bingo<b>Mood</b></h1>
        <div class="bt-fila"><div class="seg">${MODOS.map((m) => `<button type="button" class="${A.modo === m.k ? 'on' : ''}" data-modo="${m.k}" data-foco="m-${m.k}">${m.n}</button>`).join('')}</div>
        ${HAY_MUSICA ? `<div class="b-esp">${Object.entries(ESP).map(([k, n]) => `<button type="button" class="b-esp-b ${A.modo === k ? 'on' : ''}" data-modo="${k}" data-foco="m-${k}"><svg class="ico" viewBox="0 0 24 24">${IC.estrella}</svg>${n}</button>`).join('')}</div>` : ''}</div>
        <div class="bt-fila">
          <div class="seg">${[['facil', 'Fácil'], ['normal', 'Normal'], ['dificil', 'Difícil']].map(([k, n]) => `<button type="button" class="${A.dif === k ? 'on' : ''}" data-dif="${k}" data-foco="d-${k}">${n}</button>`).join('')}</div>
          <div class="seg">${[4, 5, 6, 7, 8].map((n) => `<button type="button" class="${A.tam === n ? 'on' : ''}" data-tam="${n}" data-foco="t-${n}">${n}×${n}</button>`).join('')}</div>
          <div class="seg">${[['linea', 'Línea'], ['bingo', 'Cartón lleno']].map(([k, n]) => `<button type="button" class="${(A.gana || 'linea') === k ? 'on' : ''}" data-gana="${k}" data-foco="g-${k}">${n}</button>`).join('')}</div>
        </div>
        ${esMus(A.modo) ? `<div class="bt-chips"><button type="button" class="chip ${A.intro ? '' : 'on'}" data-intro="0" data-foco="i-0">Canción entera</button><button type="button" class="chip ${A.intro ? 'on' : ''}" data-intro="1" data-foco="i-1">Intro</button></div>` : ''}
        ${PISTAS[A.modo].length ? `<div class="bt-chips">${PISTAS[A.modo].map(([k, n]) => `<button type="button" class="chip ${A.pistas.includes(k) ? 'on' : ''}" data-pista="${k}" data-foco="p-${k}">${n}</button>`).join('')}</div>` : ''}
        <div class="bt-tit"><span>Casillas · ${A.cats.length}/${cats.length}</span><button type="button" class="b-azar" id="t-azar" data-foco="azar"><svg class="ico" viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>Al azar</button></div>
        <div class="h-cats bt-cats">${cats.map(([k, n], i) => `<button type="button" class="chip b-chip ${A.cats.includes(k) ? 'on' : ''}" style="--t:${TONOS[i % TONOS.length]}" data-cat="${k}" data-foco="c-${k}">${svgIco(A.modo, k)}<span>${n}</span></button>`).join('')}</div>
        <div class="h-pie"><a class="h-sec" href="./" data-foco="salir">Salir</a><button type="button" class="h-empezar bt-empezar" id="t-empezar" data-foco="empezar" ${E.js.length && A.cats.length && E.fase === 'sala' ? '' : 'disabled'}>${E.fase === 'cargando' ? '…' : 'Empezar'}</button></div>`);
      if (el) {
        el.querySelectorAll('[data-modo]').forEach((b) => b.onclick = () => M.ajustar({ modo: b.dataset.modo }));
        el.querySelectorAll('[data-dif]').forEach((b) => b.onclick = () => M.ajustar({ dif: b.dataset.dif }));
        el.querySelectorAll('[data-tam]').forEach((b) => b.onclick = () => M.ajustar({ tam: +b.dataset.tam }));
        el.querySelectorAll('[data-intro]').forEach((b) => b.onclick = () => M.ajustar({ intro: b.dataset.intro === '1' }));
        el.querySelectorAll('[data-gana]').forEach((b) => b.onclick = () => M.ajustar({ gana: b.dataset.gana }));
        el.querySelectorAll('[data-pista]').forEach((b) => b.onclick = () => M.alternar('pistas', b.dataset.pista));
        el.querySelectorAll('[data-cat]').forEach((b) => b.onclick = () => M.alternar('cats', b.dataset.cat));
        document.getElementById('t-azar').onclick = () => M.azarCats();
        document.getElementById('t-empezar').onclick = () => { desbloquearAudio(); M.empezar(); };
        if (!document.activeElement || document.activeElement === document.body) { const b = document.getElementById('t-empezar'); (b.disabled ? el.querySelector('.seg button.on') : b).focus({ preventScroll: true }); }
      }
      secT('t-qr', `<div class="qr">${fiestaQR(enlace)}</div><div class="h-codigo">${esc(codigo)}</div><div class="h-url">${esc(location.host + location.pathname.replace(/\/$/, ''))}</div><div class="h-jugs">${jugsT(false)}</div><div class="h-resumen">${E.js.length}/${MAX_JUGADORES}</div>${esMus(A.modo) ? '' : '<div class="b-tmdb">Datos e imágenes: TMDB</div>'}`);
    }
    function teleRonda() {
      montar('t-ronda', `<div class="bt-ronda"><header class="bt-top" id="t-top"></header><div class="m-reloj bt-reloj" id="s-reloj"><i></i></div><div class="bt-main"><div class="bt-pista" id="t-pista"></div><div class="bt-lado" id="t-lado"></div></div><footer class="bt-jugs" id="t-jugs"></footer></div>`);
      const ronda = E.fase === 'ronda', gira = girando();
      seccion('t-top', `<h1 class="marca">Bingo<b>Mood</b></h1><span class="bt-n">${E.ronda}</span><span class="bt-cod">${esc(codigo)}</span>`);
      const vid = app.querySelector('#t-pista .m-video');
      let pista = pistaHtml(E.pista, !ronda);
      if (!ronda && E.res) { const it = E.res.item; pista = `<div class="bt-sol">${it.img ? `<img src="${esc(it.img)}" alt="">` : ''}<div><div class="bt-sol-t">${esc(it.t)}</div><div class="bt-sol-s">${esc(it.sub)}</div></div></div>`; }
      const pel = seccion('t-pista', pista);
      if (pel && vid) { const nuevo = pel.querySelector('.m-video'); if (nuevo && nuevo.dataset.id === vid.dataset.id) nuevo.replaceWith(vid); }
      let lado = '';
      if (ronda && gira) {
        const r = app.querySelector('#t-lado .b-ruleta');
        lado = r && r.dataset.r === String(E.ronda) ? cache['t-lado'] : ruletaHtml();
      } else if (ronda) {
        const q = E.qs && E.qs[E.cat], eleg = E.js.filter((j) => j.e), hechos = eleg.filter((j) => j.h).length;
        lado = `<div class="b-cat bt-cat" style="--t:${tonoDe(E.cat)}"><i class="b-cat-i">${svgIco(E.aj.modo, E.cat)}</i><div class="b-cat-d"><b>${esc(nombreDe(E.cat))}</b></div><em>${hechos}/${eleg.length}</em></div>
          ${q ? `<div class="bt-preg">${esc(q.p)}</div>${q.t === 'op' ? `<div class="bt-ops">${q.o.map((t, i) => `<span style="--c:${OPS[i % OPS.length]}">${esc(t)}</span>`).join('')}</div>` : ''}` : ''}
          <div class="bt-eleg">${eleg.map((j) => `<span class="${j.h ? 'on' : ''}">${ava(j)}</span>`).join('')}</div>`;
      } else if (E.res) {
        const r = E.res;
        const nl = (r.lineaNueva || []).map((x) => E.js.find((j) => j.id === x)).filter(Boolean), nb = (r.bingoNuevo || []).map((x) => E.js.find((j) => j.id === x)).filter(Boolean);
        lado = `<div class="b-cat bt-cat" style="--t:${tonoDe(E.cat)}"><i class="b-cat-i">${svgIco(E.aj.modo, E.cat)}</i><div class="b-cat-d"><b>${esc(nombreDe(E.cat))}</b><span>${esc(r.sol)}</span></div></div>
          <div class="bt-res">${Object.entries(r.r).map(([jid, x]) => { const j = E.js.find((y) => y.id === jid); return j ? `<span class="${x.ok ? 'ok' : 'mal'}">${ava(j)}<span class="nom">${esc(j.n)}</span><b>${x.ok ? (x.x2 ? '✓ ×2' : '✓') : '✕'}</b></span>` : ''; }).join('') || '<span class="h-vacio">—</span>'}</div>
          ${nb.length ? `<div class="b-canto bingo bt-canto">${grito()} ${nb.map((j) => esc(j.n)).join(' · ')}</div>` : nl.length ? `<div class="b-canto bt-canto">¡LÍNEA! ${nl.map((j) => esc(j.n)).join(' · ')}</div>` : ''}`;
      }
      const ld = seccion('t-lado', lado);
      if (ld) { const rd = ld.querySelector('.b-rueda'); if (rd) requestAnimationFrame(() => requestAnimationFrame(() => rd.classList.add('gira'))); }
      seccion('t-jugs', jugsT(true));
      relojes();
    }
    function teleFin() {
      montar('t-fin', `<div class="bt-fin" id="t-fin"></div>`);
      const total = E.aj.tam ** 2;
      const orden = E.js.slice().sort((a, b) => (b.bi ? 1 : 0) - (a.bi ? 1 : 0) || (b.li ? 1 : 0) - (a.li ? 1 : 0) || cuenta(b) - cuenta(a));
      const gan = orden.filter((j) => j.bi);
      const el = secT('t-fin', `
        ${gan.length ? `<div class="b-gana">${gan.map((j) => ava(j, 'enorme')).join('')}<div class="b-canto bingo bt-canto">${grito()}</div><div class="bt-gan">${gan.map((j) => esc(j.n)).join(' · ')}</div></div>` : '<div class="bt-gan">Fin de la partida</div>'}
        <ol class="b-tabla bt-tabla">${orden.map((j, i) => `<li><b>${i + 1}</b>${ava(j)}<span class="nom">${esc(j.n)}</span>${j.li ? '<em>Línea</em>' : ''}<span class="pts">${cuenta(j)}/${total}</span></li>`).join('')}</ol>
        <div class="bt-acc"><a class="h-sec" href="./" data-foco="salir">Salir</a><button type="button" class="h-empezar" id="t-otra" data-foco="otra">Otra partida</button></div>`);
      if (el) { document.getElementById('t-otra').onclick = () => M.otra(); document.getElementById('t-otra').focus({ preventScroll: true }); }
    }
    if (tele) document.addEventListener('keydown', (e) => {
      const dir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
      if (dir) {
        const els = [...(document.getElementById('b-dialogo') || app).querySelectorAll('button:not([disabled]), a[href]')]; if (!els.length) return;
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
        if (mejor) { mejor.focus(); mejor.scrollIntoView({ block: 'nearest' }); e.preventDefault(); }
        return;
      }
      if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'GoBack' || e.key === 'BrowserBack') {
        if (document.getElementById('b-dialogo')) cerrarPregunta();
        else if (!E || E.fase === 'sala') { M.olvidar(); location.href = './'; }
        else if (E.fase === 'fin') M.otra();
        else if (E.fase !== 'cargando') preguntar('¿Terminar la partida?', 'Terminar', () => M.terminar());
        e.preventDefault();
      }
    });
    // «Salir» de la tele: la sala se cierra de verdad (no se recupera al volver)
    if (tele) app.addEventListener('click', (e) => { if (e.target.closest('a[data-foco="salir"]')) M.olvidar(); });
    window.addEventListener('beforeunload', () => { try { canal && canal.untrack(); } catch (e) {} });

    // ══════════════════════ MOTOR (solo el anfitrión) ══════════════════════
    function motor() {
      const guardado = ls.get('bingo:ajustes', null);
      const G = {
        fase: 'sala', ronda: 0, seq: 0,
        aj: Object.assign({ modo: 'peliculas', dif: 'facil', tam: 4, gana: 'linea', cats: POR_DEFECTO.peliculas.slice(), pistas: ['cartel', 'bso', 'trailer', 'fotograma', 'frase'] }, guardado || {}),
        jug: new Map(), datos: {}, idx: {}, pool: [], usados: new Set(ls.get('bingo:usados', [])),
        item: null, pista: null, qs: {}, sol: {}, cat: null, giroFin: 0, eleg: new Set(), auto: false, resp: new Map(), fin: 0, lin: [], bin: [], res: null, cats: []
      };
      if (!G.aj.v2) { G.aj.v2 = 1; if (!esMus(G.aj.modo) && !G.aj.pistas.includes('cartel')) G.aj.pistas.unshift('cartel'); }
      let ultimo = 0, pendiente = null, guardarT = null, cerrada = false, latido = 0;
      // ficha de esta sesión del anfitrión: va en su presencia y en cada estado
      const tk = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 8);

      // ─── partida guardada en este aparato: si el anfitrión recarga (o iOS cierra la pestaña) se sigue donde iba ───
      const juega = () => G.fase === 'ronda' || G.fase === 'revela';
      function guardarYa() {
        clearTimeout(guardarT); guardarT = null;
        if (cerrada) return;
        ls.set('bingo:partida:' + codigo, {
          t: Date.now(), codigo, tv: G.tv ? 1 : 0, fase: G.fase === 'cargando' ? 'sala' : G.fase, ronda: G.ronda, seq: G.seq, aj: G.aj, cats: G.cats, lin: G.lin, bin: G.bin,
          jug: [...G.jug.values()].map((j) => ({ id: j.id, n: j.n, c: j.c, ca: j.ca, ma: j.ma, li: !!j.li, bi: !!j.bi })),
          ...(juega() ? { item: G.item, pista: G.pista, qs: G.qs, sol: G.sol, cat: G.cat, giroFin: G.giroFin, fin: G.fin, dura: G.dura, eleg: [...G.eleg], resp: [...G.resp], res: G.res, auto: G.auto } : {})
        });
      }
      const guardar = () => { if (!guardarT && !cerrada) guardarT = setTimeout(guardarYa, 1000); };
      window.addEventListener('pagehide', guardarYa);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') guardarYa(); });
      function olvidar() { cerrada = true; clearTimeout(guardarT); try { localStorage.removeItem('bingo:partida:' + codigo); } catch (e) {} }
      function restaurar(p) {
        const A = p.aj && typeof p.aj === 'object' ? p.aj : {};
        if (!CATS[A.modo] || A.modo === 'especial') return;
        Object.assign(G.aj, A);
        G.tv = !!p.tv; G.seq = +p.seq || 0; G.ronda = +p.ronda || 0;
        G.cats = Array.isArray(p.cats) ? p.cats : []; G.lin = Array.isArray(p.lin) ? p.lin : []; G.bin = Array.isArray(p.bin) ? p.bin : [];
        G.jug = new Map((Array.isArray(p.jug) ? p.jug : []).filter((j) => j && ID_RE.test(String(j.id))).map((j) => [j.id, j]));
        G.fase = ['sala', 'ronda', 'revela', 'fin'].includes(p.fase) ? p.fase : 'sala';
        if (juega()) {
          if (!p.item || !p.sol || !p.sol[p.cat] || !G.cats.includes(p.cat)) { G.fase = 'fin'; return; }
          Object.assign(G, { item: p.item, pista: p.pista, qs: p.qs || {}, sol: p.sol, cat: p.cat, giroFin: +p.giroFin || 0, fin: +p.fin || 0, dura: +p.dura || 30000, res: p.res || null, auto: !!p.auto });
          G.eleg = new Set(p.eleg || []); G.resp = new Map(p.resp || []);
          if (G.fase === 'revela' && !G.res) G.fase = 'fin';
        }
        // para seguir con más rondas hace falta el catálogo: mientras llega, el reloj de la partida espera
        if (G.fase !== 'sala') { G.preparando = true; cargarDatos(G.aj.modo).then(() => { G.preparando = false; }, () => { G.preparando = false; terminar(); }); }
      }
      async function cargarDatos(m) {
        if (!G.datos[m]) { const r = await fetch(`bingo/${m}.json?v=${encodeURIComponent(document.documentElement.dataset.v || '1')}`); if (!r.ok) throw new Error(r.status); G.datos[m] = await r.json(); }
        const todos = G.datos[m];
        const famosos = G.aj.dif === 'facil' ? (m === 'peliculas' ? 600 : m === 'series' ? 300 : Infinity) : G.aj.dif === 'normal' ? (m === 'peliculas' ? 1400 : m === 'series' ? 650 : Infinity) : Infinity;
        G.pool = todos.slice(0, famosos).filter((x) => m !== 'musica' || G.aj.dif === 'dificil' || x.o < (G.aj.dif === 'normal' ? 8 : 5));
        G.todos = todos;
        if (!G.idx[m]) G.idx[m] = indice(todos);
      }
      const previa = partidaGuardada(codigo);
      if (previa) { try { restaurar(previa); } catch (e) { G.fase = 'sala'; } }

      function estado() {
        const e = { v: 1, tk, seq: ++G.seq, fase: G.fase, ronda: G.ronda, aj: G.aj, cats: G.cats, lin: G.lin, bin: G.bin, tv: G.tv ? 1 : 0 };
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
        guardar();
      }
      function presencia(est) {
        for (const [k, l] of Object.entries(est)) {
          if (!ID_RE.test(k)) continue;
          const p = l[0], n = p && limpiaNombre(p.n); if (!n) continue;
          const c = colorDe(p.c, k);
          let j = G.jug.get(k);
          if (!j) {
            if (G.jug.size >= MAX_JUGADORES) continue;
            j = { id: k, n, c }; G.jug.set(k, j);
            if (G.fase !== 'sala' && G.fase !== 'cargando') repartir(j);
          } else { j.n = n; j.c = c; }
        }
        if (G.fase === 'sala') for (const k of [...G.jug.keys()]) if (!est[k] && k !== id) G.jug.delete(k);
        enviar();
      }
      function unirLocal(j) { if (!G.jug.has(j.id)) G.jug.set(j.id, { id: j.id, n: limpiaNombre(j.n) || '?', c: colorDe(j.c, j.id) }); enviar(true); }
      function ajustar(c) {
        if (G.fase !== 'sala') return;
        if (c.modo && c.modo !== G.aj.modo) { G.aj.modo = c.modo; G.aj.cats = POR_DEFECTO[c.modo].slice(); G.aj.pistas = PISTAS[c.modo].map((p) => p[0]); }
        if (c.dif) G.aj.dif = c.dif;
        if (c.tam) G.aj.tam = c.tam;
        if ('intro' in c) G.aj.intro = !!c.intro;
        if (c.gana) G.aj.gana = c.gana;
        ls.set('bingo:ajustes', G.aj); enviar();
      }
      function alternar(campo, k) {
        if (G.fase !== 'sala') return;
        const l = G.aj[campo]; const i = l.indexOf(k);
        if (i >= 0) l.splice(i, 1); else l.push(k);
        ls.set('bingo:ajustes', G.aj); enviar();
      }
      function azarCats() {
        if (G.fase !== 'sala') return;
        const todas = CATS[G.aj.modo].map((c) => c[0]);
        const n = todas.length > 8 ? 6 + Math.floor(Math.random() * 7) : 4 + Math.floor(Math.random() * (todas.length - 3));
        G.aj.cats = azar(todas).slice(0, n);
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
        try { await cargarDatos(G.aj.modo); } catch (e) { G.fase = 'sala'; enviar(true); avisar('No se han podido cargar los datos. Prueba otra vez.'); return; }
        G.cats = CATS[G.aj.modo].map((c) => c[0]).filter((k) => G.aj.cats.includes(k));
        for (const j of G.jug.values()) repartir(j);
        G.ronda = 0; G.lin = []; G.bin = []; G.res = null;
        siguiente();
      }
      function pistaDe(it) {
        // id opaco y nuevo en cada ronda: nada del título (ni el id de TMDB) viaja antes de enseñar la solución
        const m = G.aj.modo, ids = Math.random().toString(36).slice(2, 10);
        if (esMus(m)) return { id: ids, au: it.au };
        const tipos = G.aj.pistas.filter((k) => (k === 'cartel' && it.pl) || (k === 'trailer' && it.v) || (k === 'bso' && it.au) || (k === 'fotograma' && it.f && it.f.length) || (k === 'frase' && it.fr));
        if (!tipos.length) return null;
        // el cartel sin título es la pista principal; la banda sonora y la frase, cuando la película las tiene
        const otros = tipos.filter((k) => k !== 'cartel');
        const t = tipos.includes('bso') && Math.random() < 0.4 ? 'bso' : tipos.includes('cartel') && (!otros.length || Math.random() < 0.6) ? 'cartel' : tipos.includes('frase') && Math.random() < 0.4 ? 'frase' : uno(otros.length ? otros : tipos);
        if (t === 'cartel') return { id: ids, img: IMG + 'w500' + it.pl, vertical: 1 };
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
          it = x; p = px; r = rx; cat = uno(ok);
          if (!esMus(G.aj.modo) && cat !== 'titulo' && x.po) p.cartel = { img: IMG + 'w342' + (x.pl || x.po), t: x.t };
          break;
        }
        if (!it) { if (G.usados.size) { G.usados.clear(); return siguiente(); } return terminar(); }
        G.usados.add(clave(it)); ls.set('bingo:usados', [...G.usados].slice(-3000));
        G.ronda++; G.item = it; G.pista = p; G.qs = r.qs; G.sol = r.sol; G.cat = cat;
        G.eleg = new Set([...G.jug.values()].filter((j) => libres(j, cat).length).map((j) => j.id));
        G.resp = new Map(); G.auto = false;
        G.dura = (G.aj.dif === 'facil' ? 30000 : G.aj.dif === 'normal' ? 30000 : 24000) + (p.yt ? 8000 : 0);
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
        else if (typeof r.v === 'string' && r.v.length <= 80) {
          // títulos: con el índice del catálogo (números exactos, trozos que no valgan para otro título)
          const ix = s.persona ? null : G.idx[G.aj.modo] || null, propios = new Set(s.alias.map(base));
          ok = s.alias.some((a) => parecido(r.v, a, s.persona, G.aj.dif !== 'dificil', ix, propios));
        }
        G.resp.set(jid, { ok, v: r.v, x2: !!(ok && G.aj.intro && esMus(G.aj.modo) && Date.now() - G.giroFin < 3000) });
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
          if (!j.bi && j.li && G.aj.gana === 'linea' && G.lin.includes(j.id)) { j.bi = true; G.res.bingoNuevo.push(j.id); G.bin.push(j.id); nuevo = true; }
          if (!j.bi && j.ma.every(Boolean)) { j.bi = true; G.res.bingoNuevo.push(j.id); G.bin.push(j.id); nuevo = true; }
        }
        if (nuevo) G.fin = Math.max(G.fin, Date.now() + 3500);
      }
      function revelar() {
        const it = G.item, m = G.aj.modo, r = {};
        for (const j of G.jug.values()) {
          const x = G.resp.get(j.id); if (!x) continue;
          const huecos = libres(j, G.cat).length;
          r[j.id] = { ok: x.ok, x2: x.x2, q: x.ok ? Math.min(x.x2 ? 2 : 1, huecos) : 0, t: [] };
        }
        const img = esMus(m) ? (it.po || '').replace('100x100', '300x300') : it.po ? IMG + 'w342' + it.po : '';
        const sub = ESP[m] ? `${it.d}${it.n ? ' · pista ' + it.n : ''} · ${it.y}` : m === 'musica' ? `${it.a} · ${it.y}` : `${it.y}${it.d && it.d[0] ? ' · ' + it.d[0] : ''}`;
        G.res = { item: { t: it.t, sub, img }, sol: G.sol[G.cat].txt, r, lineaNueva: [], bingoNuevo: [] };
        const aciertan = Object.values(r).some((x) => x.ok);
        G.fase = 'revela'; G.fin = Date.now() + (aciertan ? REVELA : 5000);
        enviar(true);
      }
      function tachar(jid, cell) {
        if (G.fase !== 'revela') return;
        const x = G.res.r[jid], j = G.jug.get(jid);
        if (!x || !x.ok || !(x.q > 0) || !j) return;
        cell = +cell; if (!libres(j, G.cat).includes(cell)) return;
        j.ma[cell] = 1; x.t.push(cell); x.q--;
        cantar();
        if (Object.values(G.res.r).every((y) => !y.ok || !(y.q > 0))) G.fin = Math.min(G.fin, Date.now() + (G.res.lineaNueva.length || G.res.bingoNuevo.length ? 3500 : 1800));
        enviar(true);
      }
      // quien acierta y no elige: se tacha la que más acerque a línea
      function tacharSolo() {
        let alguno = false;
        for (const [jid, x] of Object.entries(G.res.r)) {
          const j = G.jug.get(jid); if (!x.ok || !(x.q > 0) || !j) continue;
          while (x.q > 0) {
            const l = libres(j, G.cat); if (!l.length) { x.q = 0; break; }
            const n = G.aj.tam, peso = (i) => { const f = Math.floor(i / n), c = i % n; let p = 0; for (let k = 0; k < n; k++) p += j.ma[f * n + k] + j.ma[k * n + c]; return p; };
            const mejor = l.sort((a, b) => peso(b) - peso(a))[0];
            j.ma[mejor] = 1; x.t.push(mejor); x.q--; alguno = true;
          }
        }
        if (alguno) { const antes = G.res.lineaNueva.length + G.res.bingoNuevo.length; cantar(); return G.res.lineaNueva.length + G.res.bingoNuevo.length > antes; }
        return false;
      }
      function terminar() { G.fase = 'fin'; enviar(true); }
      function otra() { G.fase = 'sala'; G.ronda = 0; G.lin = []; G.bin = []; G.res = null; for (const j of G.jug.values()) { delete j.ca; delete j.ma; j.li = j.bi = false; } enviar(true); }
      setInterval(() => {
        if (G.preparando) return;
        if (G.fase === 'ronda' && Date.now() >= G.fin) revelar();
        else if (G.fase === 'revela' && Date.now() >= G.fin) {
          if (!G.auto) { G.auto = true; if (tacharSolo()) { G.fin = Date.now() + 3500; enviar(true); return; } }
          if (G.bin.length) terminar(); else siguiente();
        }
      }, 250);
      // latido: en partida cada 3 s; en la sala cada 6 s (así quien entra tarde o tras una recarga recibe el estado)
      setInterval(() => { latido++; if (G.fase !== 'sala' || latido % 2 === 0) enviar(true); }, 3000);

      // ─── preguntas ───
      function vecinos(it, f, n = 40) {
        const y = it.y, todos = G.aj.dif === 'dificil' ? G.todos : G.pool;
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
        if (G.aj.dif !== 'facil' || esMus(G.aj.modo)) return { q: { p, t: 'texto' }, s: { t: 'texto', alias: [correcta, ...alias], persona, txt: correcta } };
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
        titulo: (it, que) => nombre(que, it.t, vecinos(it, (x) => x.g && it.g && x.g.some((g) => it.g.includes(g)) ? x.t : null).concat(vecinos(it, (x) => x.t, 10)), false, titulosDe(it).slice(1)),
        anio: (it) => anio(G.aj.modo === 'series' ? '¿En qué año se estrenó?' : esMus(G.aj.modo) ? '¿En qué año salió?' : '¿En qué año se estrenó?', it.y, exacto()),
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
          titulo: (it) => nombre('¿Cómo se llama la canción?', it.t, G.todos.filter((x) => x.a === it.a && x !== it).map((x) => x.t).concat(vecinos(it, (x) => x.g === it.g && x.l === it.l ? x.t : null, 20)), false, titulosDe(it).slice(1)),
          artista: (it) => nombre('¿Quién la canta?', it.a, vecinos(it, (x) => x.l === it.l && x.a !== it.a ? x.a : null, 40).concat(vecinos(it, (x) => x.a !== it.a ? x.a : null, 20)), true)
        }
      };
      PREG.especial = {
        anio: (it) => anio('¿En qué año salió?', it.y, exacto()),
        anio3: (it) => anio('¿En qué año salió? Vale si te quedas a 3 años', it.y, 3),
        titulo: (it) => nombre('¿Cómo se llama la canción?', it.t, G.todos.filter((x) => x !== it).map((x) => x.t), false, titulosDe(it).slice(1)),
        disco: (it) => opc('¿En qué disco sale?', it.d, [...new Set(G.todos.map((x) => x.d))].filter((d) => d !== it.d)),
        pista: (it) => { if (!it.n) return null; const ini = Math.max(1, it.n - Math.floor(Math.random() * 4)); const o = [0, 1, 2, 3].map((i) => String(ini + i)); return { q: { p: `¿Qué número de pista es en «${it.d}»?`, t: 'op', o }, s: { t: 'op', c: o.indexOf(String(it.n)), txt: `Pista ${it.n}` } }; }
      };
      for (const k of Object.keys(ESP)) PREG[k] = PREG.especial;
      function preguntas(it) {
        const qs = {}, sol = {}, P = PREG[G.aj.modo];
        for (const k of G.cats) { let r = null; try { r = P[k] && P[k](it); } catch (e) { r = null; } if (r && (r.s.t !== 'op' || r.s.c >= 0)) { qs[k] = r.q; sol[k] = r.s; } }
        return { qs, sol };
      }
      if (location.hash === '#prueba') window.__bingo = G;
      return { G, tk, enviar, presencia, unirLocal, ajustar, alternar, empezar, responder, tachar, azarCats, terminar, otra, olvidar };
    }

    if (tele) { document.documentElement.classList.add('es-tele'); app.className = 'tele'; dentro = true; conectar(); app.className = 'tele'; }
    else if (yo.n && ls.get('bingo:ultima', '') === codigo) conectar(); else unirse();
  }
})();
