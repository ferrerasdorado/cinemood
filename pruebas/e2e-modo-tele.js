// CineMood · prueba de extremo a extremo del «Modo tele» (js/modo-tele.js)
//
// Como un iPhone en horizontal (o un ordenador): entrar con 📺, portada y filas, ficha, «Ver» que elige sola
// la fuente que se ve en este navegador (y no la MKV), «Fuentes» por encima, atrás, series, girar el móvil,
// que se recuerde al recargar y volver al modo normal.
//
// No toca ninguna cuenta real: sesión, base de datos, TMDB y el addon son de mentira.
//
// Uso (desde la carpeta del proyecto):
//   npm install --no-save playwright && npx playwright install chromium
//   node pruebas/e2e-modo-tele.js                      # iPhone 13 en horizontal
//   DISP="Desktop Chrome" node pruebas/e2e-modo-tele.js
const { chromium, devices } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const RAIZ = path.resolve(__dirname, '..'), DISP = process.env.DISP || 'iPhone 13 landscape';
const S = process.env.CAPTURAS || fs.mkdtempSync(path.join(os.tmpdir(), 'cinemood-tele-'));
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
function servir() {
  return new Promise(ok => {
    const srv = http.createServer((req, res) => {
      const ruta = path.join(RAIZ, decodeURIComponent(new URL(req.url, 'http://x').pathname));
      if (!ruta.startsWith(RAIZ) || !fs.existsSync(ruta) || fs.statSync(ruta).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'content-type': TIPOS[path.extname(ruta)] || 'application/octet-stream' });
      fs.createReadStream(ruta).pipe(res);
    }).listen(0, '127.0.0.1', () => ok(srv));
  });
}
async function videoDePrueba(browser) {
  const p = await browser.newPage();
  const datos = await p.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 320; c.height = 180; const x = c.getContext('2d');
    const rec = new MediaRecorder(c.captureStream(25), { mimeType: 'video/webm;codecs=vp8' }), partes = [];
    rec.ondataavailable = e => partes.push(e.data); rec.start(); let i = 0;
    const t = setInterval(() => { x.fillStyle = `hsl(${i * 7},70%,50%)`; x.fillRect(0, 0, 320, 180); i++; }, 40);
    await new Promise(r => setTimeout(r, 3000)); clearInterval(t); rec.stop(); await new Promise(r => rec.onstop = r);
    return Array.from(new Uint8Array(await new Blob(partes).arrayBuffer()));
  });
  await p.close();
  return Buffer.from(datos);
}
const resultados = []; let fallos = 0;
const ok = (cond, txt) => { resultados.push((cond ? '✅ ' : '❌ ') + txt); if (!cond) fallos++; };

// Sesión y base de datos de mentira: todas las tablas vacías (lo que se guarda queda en window.__escrito)
function instalarSesionFalsa() {
  window.__escrito = [];
  sb.from = tabla => {
    const st = { op: 'select', uno: false };
    const run = () => {
      if (st.op !== 'select') { window.__escrito.push({ tabla, op: st.op, filas: st.filas }); return { data: null, error: null }; }
      if (tabla === 'mis_addons') return { data: st.uno ? null : [], error: null };
      return { data: st.uno ? null : [], error: null };
    };
    const api = new Proxy({}, { get(_, k) {
      if (k === 'then') return (res, rej) => Promise.resolve().then(run).then(res, rej);
      if (k === 'insert' || k === 'upsert') return filas => { st.op = k; st.filas = filas; return api; };
      if (k === 'delete' || k === 'update') return () => { st.op = k; return api; };
      if (k === 'maybeSingle' || k === 'single') return () => { st.uno = true; return api; };
      return () => api;
    } });
    return api;
  };
  sesionActual = { user: { id: 'usuario-de-prueba', email: 'prueba@ejemplo.test' } };
  sb.auth.getSession = async () => ({ data: { session: { access_token: 'token-de-prueba', user: sesionActual.user } }, error: null });
  _cmPermitidoCache.set('usuario-de-prueba', true);
  document.body.classList.remove('sin-sesion');
  document.getElementById('gate').style.display = 'none';
  localStorage.setItem('cm:addons', JSON.stringify([{ nombre: 'Addon de prueba', url: 'https://addon.prueba.test/manifest.json',
    resources: [{ name: 'stream', types: ['movie', 'series'], idPrefixes: ['tt'] }] }]));
}

(async () => {
  const srv = await servir(), BASE = `http://127.0.0.1:${srv.address().port}`, URL_APP = BASE + '/index.html';
  const browser = await chromium.launch();
  const video = await videoDePrueba(browser);
  const ctx = await browser.newContext({ ...devices[DISP], serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errores = [];
  page.on('pageerror', e => errores.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|supabase|ERR_|youtube/i.test(m.text())) errores.push('console: ' + m.text().slice(0, 200)); });
  // Vídeo que sí se ve (se anuncia como .mp4) y una MKV con audio DTS que en el navegador no se vería
  await page.route('**/_prueba.mp4', r => r.fulfill({ status: 200, contentType: 'video/webm', body: video }));
  await page.route('**/addon.prueba.test/**', r => {
    const u = r.request().url();
    const streams = [
      { name: 'AD+ 4K', title: 'Matrix.1999.2160p.REMUX.DTS-HD.mkv\n👤 80 💾 60 GB', url: 'https://cdn.prueba.test/matrix-remux.mkv' },
      { name: 'Torrent', title: 'Matrix 1999 1080p\n👤 900', infoHash: 'a'.repeat(40) },
      { name: 'AD+ 1080p', title: 'Matrix 1999 1080p WEB Castellano\n👤 40 💾 2 GB', url: BASE + '/_prueba.mp4' + (/series/.test(u) ? '?ep=' + encodeURIComponent(u.split('/').pop()) : '') },
    ];
    r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ streams }) });
  });
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkqF9fDwAEBQGA0k2lLwAAAABJRU5ErkJggg==', 'base64');
  await page.route('**/image.tmdb.org/**', r => r.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
  await page.route(/youtube/, r => r.fulfill({ status: 200, contentType: 'text/html', body: '<html></html>' }));
  // TMDB de mentira: listas con Matrix y Breaking Bad delante
  const EPS = { 1: 7, 2: 13 };
  const lista = n => Array.from({ length: n }, (_, i) => i === 0 ? { id: 603, media_type: 'movie', title: 'Matrix', release_date: '1999-03-30', poster_path: '/m.jpg', backdrop_path: '/mb.jpg', vote_average: 8.2, genre_ids: [28, 878], overview: 'Neo descubre la verdad.' }
    : i === 1 ? { id: 1396, media_type: 'tv', name: 'Breaking Bad', first_air_date: '2008-01-20', poster_path: '/b.jpg', backdrop_path: '/bb.jpg', vote_average: 8.9, genre_ids: [18], overview: 'Un profesor de química.' }
    : { id: 5000 + i, media_type: i % 2 ? 'tv' : 'movie', title: 'Título ' + i, name: 'Título ' + i, release_date: '2020-01-01', first_air_date: '2020-01-01', poster_path: '/p' + i + '.jpg', backdrop_path: '/f' + i + '.jpg', vote_average: 7, genre_ids: [18] });
  await page.route('**/functions/v1/tmdb-proxy**', route => {
    const ruta = new URL(route.request().url()).searchParams.get('path') || '';
    let d = { results: lista(14) };
    if (/^\/movie\/603\/external_ids/.test(ruta)) d = { imdb_id: 'tt0133093' };
    else if (/^\/tv\/1396\/external_ids/.test(ruta)) d = { imdb_id: 'tt0903747' };
    else if (/\/images/.test(ruta)) d = { logos: [] };
    else if (/\/videos/.test(ruta)) d = { results: [] };
    else if (/^\/tv\/1396\/season\/(\d+)/.test(ruta)) { const n = +ruta.match(/season\/(\d+)/)[1]; d = { episodes: Array.from({ length: EPS[n] || 0 }, (_, i) => ({ episode_number: i + 1, name: 'Capítulo ' + (i + 1), air_date: '2010-01-01', runtime: 47, still_path: '/s.jpg' })) }; }
    else if (/^\/tv\/1396(&|$)/.test(ruta)) d = { id: 1396, name: 'Breaking Bad', first_air_date: '2008-01-20', number_of_seasons: 2, status: 'Ended', vote_average: 8.9, genres: [{ id: 18, name: 'Drama' }], backdrop_path: '/bb.jpg', poster_path: '/b.jpg', overview: 'Un profesor de química.', created_by: [{ name: 'Vince Gilligan' }], credits: { cast: [{ name: 'Bryan Cranston', character: 'Walter White', profile_path: '/c.jpg' }], crew: [] }, recommendations: { results: [] }, seasons: [{ season_number: 0, episode_count: 3 }, { season_number: 1, episode_count: 7 }, { season_number: 2, episode_count: 13 }] };
    else if (/^\/movie\/603(&|$)/.test(ruta)) d = { id: 603, title: 'Matrix', release_date: '1999-03-30', runtime: 136, vote_average: 8.2, tagline: 'Bienvenido al mundo real.', genres: [{ id: 28, name: 'Acción' }], backdrop_path: '/mb.jpg', poster_path: '/m.jpg', overview: 'Neo descubre la verdad.', credits: { cast: [{ name: 'Keanu Reeves', character: 'Neo', profile_path: '/k.jpg' }], crew: [{ job: 'Director', name: 'Lana Wachowski' }] }, recommendations: { results: lista(6).slice(2) }, release_dates: { results: [{ iso_3166_1: 'ES', release_dates: [{ certification: '18' }] }] } };
    route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
  });
  const foto = n => page.screenshot({ path: `${S}/tele-${DISP.replace(/ /g, '_')}-${n}.png` });
  const esperar = ms => page.waitForTimeout(ms);
  const movil = DISP !== 'Desktop Chrome';

  await page.goto(URL_APP, { waitUntil: 'load' });
  await esperar(2500);
  await page.evaluate(instalarSesionFalsa);

  // 0) Una cuenta que no es la administradora no ve nada del NAS
  await esperar(1500);
  ok(await page.evaluate(() => !document.documentElement.classList.contains('con-nas') && getComputedStyle(document.getElementById('btn-descargar-nas')).display === 'none' && [...document.querySelectorAll('.tu-btn')].every(b => !/Mis descargas/.test(b.textContent) || getComputedStyle(b).display === 'none')),
    'Una cuenta normal no ve el botón «NAS» ni «Mis descargas»');

  // 1) Entrar con 📺
  const boton = movil ? '.inicio-mis-acciones .btn-modo-tele' : '.pc-nav button:has-text("Modo tele")';
  ok(await page.isVisible(boton), 'Botón 📺 «Modo tele» a la vista ' + (movil ? 'en la cabecera del móvil' : 'en la barra de arriba'));
  await page.click(boton); await esperar(1500);
  ok(await page.evaluate(() => !document.getElementById('mt').hidden && document.documentElement.classList.contains('mt-on')), 'Al pulsarlo se abre el modo tele');
  ok(await page.evaluate(() => localStorage.getItem('cm:modoTele') === '1'), 'Se recuerda que está puesto');
  ok(await page.isVisible('.mt-hero .mt-hero-titulo:has-text("Matrix")'), 'Portada grande con el Nº 1 de la semana');
  ok(await page.isVisible('.mt-hero .mt-tag:has-text("Nº 1 esta semana")'), 'Etiqueta «Nº 1 esta semana»');
  const filas = await page.$$eval('#mt-vista .mt-fila-tit', h => h.map(x => x.textContent));
  ok(filas.includes('Top 10 de hoy') && filas.includes('Tendencias en películas') && filas.includes('¿Cómo te sientes hoy?'), 'Filas de la portada: ' + filas.join(' · '));
  ok(await page.$$eval('.mt-top .mt-num', n => n.length) === 10, 'Top 10 con los números grandes');
  ok(await page.isVisible('.mt-tarjeta .mt-cinta:has-text("SERIE")'), 'Las series llevan su cinta «SERIE»');
  const sale = await page.evaluate(() => document.getElementById('mt').scrollWidth - document.getElementById('mt').clientWidth);
  ok(sale <= 0, 'Nada se sale por los lados' + (sale > 0 ? ` (${sale}px)` : ''));
  await foto('1-portada');

  // 2) Ficha desde la portada
  await page.click('.mt-hero .mt-btn:has-text("Más info")'); await esperar(1500);
  ok(await page.isVisible('#mt-ficha .mt-f-titulo:has-text("Matrix")'), 'Se abre la ficha de Matrix');
  ok(await page.isVisible('#mt-ficha .mt-btn-ver:has-text("Ver")') && await page.isVisible('#mt-ficha .mt-btn:has-text("Fuentes")') && await page.isVisible('#mt-ficha .mt-btn:has-text("Mi lista")'),
    'Botones de la ficha: ▶ Ver, ☰ Fuentes y ＋ Mi lista');
  ok(await page.isVisible('#mt-ficha .mt-f-frase:has-text("Bienvenido al mundo real")') && await page.isVisible('#mt-ficha .mt-f-edad:has-text("18+")') && await page.isVisible('text=2 h 16 min'),
    'Frase, edad y duración como en la tele');
  ok(await page.isVisible('#mt-ficha .mt-persona:has-text("Keanu Reeves")'), 'Reparto en la ficha');
  await foto('2-ficha');

  // 3) «Ver»: elige sola la fuente que se ve en este navegador (la MKV con DTS y el torrent no)
  await page.click('#mt-ficha .mt-btn-ver');
  await esperar(300);
  ok(await page.isVisible('#mt-cargando'), 'Mientras busca, dice «Buscando la mejor fuente…»');
  await page.waitForSelector('#visor.activo', { timeout: 25000 }).catch(() => {});
  const src = await page.evaluate(() => document.getElementById('visor-video').currentSrc || document.getElementById('visor-video').src);
  ok(/_prueba\.mp4/.test(src), 'Empieza solo con la fuente que se puede ver aquí (no la MKV 4K): ' + src.split('/').pop());
  ok(await page.isHidden('#mt-cargando'), 'El aviso de «buscando» se quita al empezar');
  const encima = await page.evaluate(() => { const r = document.getElementById('visor').getBoundingClientRect(); const el = document.elementFromPoint(r.width / 2, r.height / 2); return !!(el && el.closest('#visor')); });
  ok(encima, 'El reproductor se ve por encima del modo tele');
  await foto('3-reproduciendo');
  await page.evaluate(() => cerrarVisor()); await esperar(1200);
  ok(await page.isVisible('#mt-ficha .mt-f-titulo'), 'Al cerrar el reproductor vuelves a la ficha');

  // 4) «Fuentes» abre la lista de siempre, por encima
  await page.click('#mt-ficha .mt-btn:has-text("Fuentes")'); await esperar(2500);
  const fuentesEncima = await page.evaluate(() => { const m = document.getElementById('fuentes-modal'); if (!m.classList.contains('activo')) return false; const s = m.querySelector('.fte-sheet').getBoundingClientRect(); const el = document.elementFromPoint(s.left + s.width / 2, s.top + 40); return !!(el && el.closest('#fuentes-modal')); });
  ok(fuentesEncima, '«Fuentes» abre la lista de fuentes por encima del modo tele');
  ok(await page.isVisible('.fte-tag.vlc:has-text("Mejor en VLC")'), 'En la lista, la MKV sale como «Mejor en VLC»');
  await foto('4-fuentes');
  await page.evaluate(() => cerrarFuentes()); await esperar(400);

  // 5) Atrás (botón del móvil) cierra la ficha y no sale del modo tele
  await page.goBack(); await esperar(800);
  ok(await page.evaluate(() => document.getElementById('mt-ficha').hidden && !document.getElementById('mt').hidden), '«Atrás» cierra la ficha y sigues en el modo tele');

  // 6) Serie: «Ver T1 · E1», temporadas y capítulos; tocar un capítulo empieza ese capítulo
  await page.click('.mt-tarjeta[data-k="1396-tv"] >> nth=0'); await esperar(1800);
  ok(await page.isVisible('#mt-ficha .mt-btn-ver:has-text("Ver T1 · E1")'), 'En una serie, el botón dice «Ver T1 · E1»');
  ok(await page.isVisible('#mt-ficha .mt-f-estado:has-text("Finalizada")') && await page.isVisible('text=2 temporadas'), 'Temporadas y «Finalizada»');
  ok(await page.$$eval('#mt-ficha .mt-eps .mt-ancha', e => e.length) === 7, 'Capítulos de la temporada 1 (7)');
  await page.click('#mt-ficha .mt-chip:has-text("Temporada 2")'); await esperar(800);
  ok(await page.$$eval('#mt-ficha .mt-eps .mt-ancha', e => e.length) === 13, 'Al cambiar a la temporada 2 salen sus 13 capítulos');
  await foto('5-serie');
  await page.click('#mt-ficha .mt-eps .mt-ancha >> nth=2');
  await page.waitForSelector('#visor.activo', { timeout: 25000 }).catch(() => {});
  const srcEp = await page.evaluate(() => document.getElementById('visor-video').src);
  const epPedido = decodeURIComponent(decodeURIComponent(srcEp.split('ep=')[1] || ''));
  ok(epPedido.startsWith('tt0903747:2:3') && await page.isVisible('#visor-sub:has-text("T2 · E3")'), 'Tocar el capítulo 3 de la temporada 2 empieza justo ese capítulo (' + epPedido + ')');
  await page.evaluate(() => cerrarVisor()); await esperar(800);
  await page.evaluate(() => mtCerrarFicha());

  // 7) Pestañas
  for (const [v, txt] of [['tv', 'Tendencias en series'], ['movie', 'En cines ahora'], ['descubre', 'Lo más visto en Netflix']]) {
    await page.click(`.mt-nav-b[data-v="${v}"]`); await esperar(1200);
    ok(await page.isVisible(`#mt-vista .mt-fila-tit:has-text("${txt}")`), `Pestaña ${v}: «${txt}»`);
  }
  await page.click('.mt-nav-b[data-v="buscar"]'); await esperar(600);
  await page.fill('.mt-buscar-in', 'matrix'); await esperar(1400);
  ok(await page.isVisible('#mt-vista .mt-fila-tit:has-text("Resultados para «matrix»")') && await page.$$eval('#mt-vista .mt-rejilla .mt-tarjeta', e => e.length) > 3, 'El buscador muestra resultados');
  await page.click('.mt-nav-b[data-v="lista"]'); await esperar(900);
  ok(await page.isVisible('#mt-vista .mt-h1:has-text("Mi lista")') && await page.isVisible('text=sincronizada'), 'Mi lista (vacía en la cuenta de prueba)');
  await page.goBack(); await esperar(600);
  ok(await page.evaluate(() => document.querySelector('.mt-nav-b.on')?.dataset.v === 'inicio'), '«Atrás» desde otra pestaña vuelve a Inicio');

  // 8) En vertical pide girar el móvil (y se puede seguir así)
  if (movil) {
    ok(await page.evaluate(() => !!document.fullscreenElement), 'En el móvil (Android) se pone a pantalla completa');
    await page.evaluate(() => document.fullscreenElement && document.exitFullscreen()); await esperar(500);
    const tam = page.viewportSize();
    await page.setViewportSize({ width: tam.height, height: tam.width }); await esperar(400);
    ok(await page.isVisible('.mt-girar:has-text("Gira el móvil")'), 'En vertical pide girar el móvil');
    await foto('6-girar');
    await page.click('.mt-girar button:has-text("Seguir en vertical")'); await esperar(300);
    ok(await page.isHidden('.mt-girar'), '«Seguir en vertical» lo deja usar en vertical');
    const saleV = await page.evaluate(() => document.getElementById('mt').scrollWidth - document.getElementById('mt').clientWidth);
    ok(saleV <= 0, 'En vertical tampoco se sale nada por los lados');
    await foto('7-vertical');
    await page.setViewportSize(tam); await esperar(300);
  }

  // 9) Al recargar vuelve a entrar solo; «Modo normal» lo quita
  await page.reload({ waitUntil: 'load' }); await esperar(2000);
  await page.evaluate(instalarSesionFalsa); await esperar(1500);
  ok(await page.evaluate(() => !document.getElementById('mt').hidden), 'Al volver a abrir la app sigue en el modo tele');
  await page.click('.mt-salir'); await esperar(500);
  ok(await page.evaluate(() => document.getElementById('mt').hidden && !document.documentElement.classList.contains('mt-on') && !localStorage.getItem('cm:modoTele')), '«Modo normal» vuelve a la app de siempre');
  ok(await page.evaluate(() => getComputedStyle(document.body).overflow !== 'hidden'), 'La app normal se puede desplazar otra vez');
  ok(!(await page.evaluate(() => window.__escrito.filter(x => x.tabla === 'mi_progreso').length)), 'Probar 2 s de vídeo no guarda nada en «Seguir viendo»');

  console.log(`\n=== Modo tele · ${DISP} ===\n` + resultados.join('\n'));
  console.log('Errores de JavaScript en la página:', errores.length ? '\n  ' + errores.join('\n  ') : 'ninguno');
  if (errores.length) fallos++;
  console.log(fallos ? `\n${fallos} fallos` : '\nTodo correcto');
  console.log('Capturas en:', S);
  await browser.close(); srv.close();
  process.exit(fallos ? 1 : 0);
})().catch(e => { console.log(resultados.join('\n')); console.error('PRUEBA ROTA:', e.message); process.exit(1); });
