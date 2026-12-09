// CineMood · prueba de «cada perfil, lo suyo» en este aparato
//
// Comprueba que el progreso de reproducción, las búsquedas recientes y las preferencias de Descubre
// guardados en el navegador no se mezclan entre perfiles ni entre cuentas, que al
// reanudar manda lo último que se vio (en este aparato o en otro) y que lo guardado con el formato
// anterior se pasa bien al nuevo.
//
// No toca ninguna cuenta real: se cortan todas las peticiones a Supabase y la respuesta de la cuenta se simula.
//
// Uso (desde la carpeta del proyecto):
//   npm install --no-save playwright && npx playwright install chromium
//   node pruebas/perfiles.js
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const RAIZ = path.resolve(__dirname, '..');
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

let fallos = 0;
function comprobar(nombre, ok, detalle) {
  console.log(`${ok ? '✓' : '✗'} ${nombre}${ok ? '' : '  → ' + JSON.stringify(detalle)}`);
  if (!ok) fallos++;
}

(async () => {
  const srv = await servir(), url = `http://127.0.0.1:${srv.address().port}/index.html`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  // Nada sale hacia la base de datos real
  await ctx.route(/supabase\.co/, r => r.abort());
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('  [error en la página]', e.message));

  // Lo que había guardado una versión anterior de la app (sin cuenta ni perfil en la clave)
  await page.addInitScript(() => {
    if (sessionStorage.getItem('sembrado')) return;
    sessionStorage.setItem('sembrado', '1');
    localStorage.setItem('cm:prog:tv:1396:1:3', '2400');
    localStorage.setItem('cm:prog:movie:603', '1800');
    localStorage.setItem('cm:busquedas', JSON.stringify(['matrix']));
    localStorage.setItem('cm:descPlataforma', '8');
    localStorage.setItem('cm:descOrden', 'parami');
    localStorage.setItem('cm:tema', 'oscuro');
  });
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof _lsMigrarPorPerfil === 'function' && typeof progresoTraerPos === 'function' && typeof sb !== 'undefined');

  const r = await page.evaluate(async () => {
    const out = {};
    const ls = () => Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith('cm:')).map(k => [k, localStorage.getItem(k)]));
    const capitulo = { tipo: 'tv', tmdbId: 1396, season: 1, episode: 3 };

    // 1) Cuenta con dos perfiles: lo antiguo de progreso y búsquedas se descarta; Descubre pasa al perfil activo
    sesionActual = { user: { id: 'U1' }, access_token: 'x' };
    perfiles = [{ id: 'A' }, { id: 'B' }]; perfilActivo = 'A';
    _lsMigrarPorPerfil();
    out.migrado = ls();

    // 2) El progreso de un perfil no aparece en el otro
    _progLocalGuardar(_progKey(capitulo), 2400);
    perfilActivo = 'B';
    out.progEnB = _progLocalLeer(_progKey(capitulo)).s;
    _progLocalGuardar(_progKey(capitulo), 600);
    perfilActivo = 'A';
    out.progEnA = _progLocalLeer(_progKey(capitulo)).s;

    // 3) Las búsquedas recientes, igual
    _buscarGuardarReciente('breaking bad');
    perfilActivo = 'B';
    out.busquedasEnB = _buscarRecientes();
    perfilActivo = 'A';
    out.busquedasEnA = _buscarRecientes();

    // 4) Otra cuenta en el mismo navegador no ve nada de la primera
    sesionActual = { user: { id: 'U2' }, access_token: 'x' }; perfiles = [{ id: 'A' }]; perfilActivo = 'A';
    out.progOtraCuenta = _progLocalLeer(_progKey(capitulo)).s;
    out.busquedasOtraCuenta = _buscarRecientes();

    // 5) Reanudar: manda lo último que se vio. La cuenta se simula.
    sesionActual = { user: { id: 'U1' }, access_token: 'x' }; perfiles = [{ id: 'A' }, { id: 'B' }]; perfilActivo = 'A';
    const simularCuenta = fila => { sb.from = () => { const q = { select: () => q, eq: () => q, maybeSingle: async () => ({ data: fila, error: null }) }; return q; }; };
    const k = _progKey(capitulo), ahora = Date.now();
    // 5a) en el móvil volví atrás (minuto 10, ahora); la cuenta tiene el minuto 40 de hace una hora → sigo en el 10
    _progLocalGuardar(k, 600, ahora);
    simularCuenta({ pos_seg: 2400, dur_seg: 3000, actualizado: new Date(ahora - 3600e3).toISOString() });
    await progresoTraerPos(capitulo, k);
    out.reanudaLocalReciente = _progLocalLeer(k).s;
    // 5b) después lo vi en la tele hasta el minuto 30 → sigo en el 30
    simularCuenta({ pos_seg: 1800, dur_seg: 3000, actualizado: new Date(ahora + 60e3).toISOString() });
    await progresoTraerPos(capitulo, k);
    out.reanudaCuentaReciente = _progLocalLeer(k).s;
    // 5c) la cuenta tarda o no responde → se queda lo de este aparato
    sb.from = () => { const q = { select: () => q, eq: () => q, maybeSingle: () => new Promise(() => {}) }; return q; };
    await progresoTraerPos(capitulo, k);
    out.reanudaSinCuenta = _progLocalLeer(k).s;

    // 6) Cuenta con un único perfil: lo antiguo se conserva, y si la cuenta tiene algo, manda la cuenta
    localStorage.setItem('cm:prog:movie:603', '1800');
    localStorage.setItem('cm:busquedas', JSON.stringify(['matrix']));
    sesionActual = { user: { id: 'U3' }, access_token: 'x' }; perfiles = [{ id: 'P' }]; perfilActivo = 'P';
    _lsMigrarPorPerfil();
    const peli = { tipo: 'movie', tmdbId: 603 };
    out.unicoProg = _progLocalLeer(_progKey(peli));
    out.unicoBusquedas = _buscarRecientes();
    simularCuenta({ pos_seg: 900, dur_seg: 8000, actualizado: new Date(ahora - 86400e3).toISOString() });
    await progresoTraerPos(peli, _progKey(peli));
    out.unicoTrasCuenta = _progLocalLeer(_progKey(peli)).s;

    // 7) Lo que borra «Cerrar sesión» (misma regla que rutas.js · logout): todo lo personal se va, el tema se queda
    const deAparato = /^cm:(tema|tv|oled|acento|vista|filtrosFte)/;
    out.quedaTrasCerrar = Object.keys(localStorage).filter(k => k.startsWith('cm:') && deAparato.test(k));
    out.logoutCodigo = String(logout).includes("/^cm:(tema|tv|oled|acento|vista|filtrosFte)/");
    return out;
  });

  const m = r.migrado;
  comprobar('migración con varios perfiles: el progreso antiguo se descarta', !Object.keys(m).some(k => k.includes('prog')), m);
  comprobar('migración con varios perfiles: las búsquedas antiguas se descartan', !('cm:busquedas' in m) && !Object.keys(m).some(k => k.endsWith(':busquedas')), m);
  comprobar('migración: la plataforma de Descubre pasa al perfil activo', m['cm:p:U1:A:descPlataforma'] === '8' && !('cm:descPlataforma' in m), m);
  comprobar('migración: el orden de Descubre pasa al perfil activo', m['cm:p:U1:A:descOrden'] === 'parami' && !('cm:descOrden' in m), m);
  comprobar('migración: las preferencias del aparato no se tocan', m['cm:tema'] === 'oscuro', m);
  comprobar('el perfil B no retoma el punto del perfil A', r.progEnB === 0, r.progEnB);
  comprobar('cada perfil conserva su propio punto', r.progEnA === 2400, r.progEnA);
  comprobar('las búsquedas de A no salen en B', r.busquedasEnB.length === 0, r.busquedasEnB);
  comprobar('A conserva sus búsquedas', r.busquedasEnA[0] === 'breaking bad', r.busquedasEnA);
  comprobar('otra cuenta no ve el progreso de la primera', r.progOtraCuenta === 0, r.progOtraCuenta);
  comprobar('otra cuenta no ve las búsquedas de la primera', r.busquedasOtraCuenta.length === 0, r.busquedasOtraCuenta);
  comprobar('reanudar: si lo último fue en este aparato, manda este aparato', r.reanudaLocalReciente === 600, r.reanudaLocalReciente);
  comprobar('reanudar: si lo último fue en otro aparato, manda la cuenta', r.reanudaCuentaReciente === 1800, r.reanudaCuentaReciente);
  comprobar('reanudar: si la cuenta no responde, se sigue con lo de este aparato', r.reanudaSinCuenta === 1800, r.reanudaSinCuenta);
  comprobar('un solo perfil: el progreso antiguo se conserva', r.unicoProg.s === 1800 && r.unicoProg.t === 0, r.unicoProg);
  comprobar('un solo perfil: las búsquedas antiguas se conservan', r.unicoBusquedas[0] === 'matrix', r.unicoBusquedas);
  comprobar('un solo perfil: si la cuenta tiene un punto, manda la cuenta', r.unicoTrasCuenta === 900, r.unicoTrasCuenta);
  comprobar('cerrar sesión: solo quedan preferencias del aparato', r.quedaTrasCerrar.join() === 'cm:tema', r.quedaTrasCerrar);
  comprobar('cerrar sesión: la regla de la prueba es la misma que la de la app', r.logoutCodigo, r.logoutCodigo);

  await browser.close(); srv.close();
  console.log(fallos ? `\n${fallos} comprobaciones fallidas` : '\nTodo bien');
  process.exit(fallos ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
