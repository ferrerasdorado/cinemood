// CineMood · service worker
// 1) La app se guarda en el móvil y se abre al instante, también sin cobertura.
//    Cada vez que se abre, se mira en segundo plano si index.html ha cambiado; si sí, se descarga la versión nueva
//    entera (todos sus js/css) y la app ofrece «Actualizar».
// 2) Avisos (notificaciones push).
// Cada js/css lleva ?v=<huella> en index.html (herramientas/versionar.py), y los datos grandes (datos/, bingo/, fiesta/)
// la llevan en la dirección con la que se piden: con la misma dirección, el contenido es siempre el mismo, así que se
// sirve de la caché sin volver a descargarlo.
const CACHE = 'cinemood-v4'; // se mantiene el nombre: así no se pierde lo que cada móvil ya tiene guardado
const BASICOS = ['manifest.json', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'icon.svg'];
const INDEX = () => new URL('index.html', self.registration.scope).href;
// Tipos de letra: se guardan para que la app abra igual sin cobertura (los cuatro sitios permiten guardarlos: CORS)
const FUENTES = new Set(['api.fontshare.com', 'cdn.fontshare.com', 'fonts.googleapis.com', 'fonts.gstatic.com']);

// Los js/css (con su ?v=) que pide un index.html
function recursosDe(html) {
  const r = new Set(), re = /(?:src|href)="((?:js|css)\/[\w.-]+\.(?:js|css)\?v=[0-9a-f]+)"/g;
  let m; while ((m = re.exec(html))) r.add(new URL(m[1], self.registration.scope).href);
  return [...r];
}
const esCodigo = (u) => /\/(?:js|css)\/[^/]+\.(?:js|css)$/.test(new URL(u).pathname);

// Guarda un index.html con todo lo que necesita; si falta algo, no se guarda (así nunca se mezclan versiones).
// Descarga de 6 en 6: con 90 archivos, uno a uno tardaba mucho en el móvil.
async function guardarVersion(cache, resp) {
  const html = await resp.clone().text(), recursos = recursosDe(html);
  const faltan = [];
  for (const u of recursos) if (!(await cache.match(u))) faltan.push(u);
  let i = 0;
  const trabajador = async () => {
    while (i < faltan.length) {
      const u = faltan[i++];
      const r = await fetch(u); // la dirección lleva la huella: si el navegador ya la tiene, vale
      if (!r.ok) throw new Error('falta ' + u);
      await cache.put(u, r);
    }
  };
  await Promise.all(Array.from({ length: 6 }, trabajador));
  await cache.put(INDEX(), resp);
  // Fuera los js/css de versiones anteriores. Los datos (datos/, bingo/, fiesta/) no se tocan aquí: no salen en
  // index.html, los pide cada pantalla, y cada uno se renueva solo cuando cambia su huella (ver quitarAnteriores).
  const vale = new Set(recursos);
  for (const req of await cache.keys()) if (/[?&]v=/.test(req.url) && esCodigo(req.url) && !vale.has(req.url)) await cache.delete(req);
}

// Al guardar un archivo con huella, fuera las copias del mismo archivo con otra huella
async function quitarAnteriores(cache, url) {
  const p = new URL(url).pathname;
  for (const req of await cache.keys()) {
    const u = new URL(req.url);
    if (u.pathname === p && u.href !== url) await cache.delete(req);
  }
}

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(BASICOS).catch(() => {});
    const r = await fetch(INDEX(), { cache: 'no-store' }).catch(() => null);
    if (r && r.ok) await guardarVersion(cache, r).catch(() => {});
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const ks = await caches.keys();
    await Promise.all(ks.filter(k => k !== CACHE && k !== 'libromood-epl-v2').map(k => caches.delete(k)));
    // Limpieza única: las preguntas de Fiesta y los datos del Bingo se guardaban sin huella y se acumulaban
    const cache = await caches.open(CACHE);
    for (const req of await cache.keys()) {
      const u = new URL(req.url);
      if (/\/(?:fiesta|bingo)\/[^/]+\.json$/.test(u.pathname) && !u.searchParams.has('v')) await cache.delete(req);
    }
    await self.clients.claim();
  })());
});

async function avisarNuevaVersion() {
  const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  ventanas.forEach(v => v.postMessage({ tipo: 'nueva-version' }));
}

// Página mínima para la primera vez que se abre sin conexión (antes de tener nada guardado)
const SIN_CONEXION = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#09090B"><title>CineMood</title>
<style>html,body{height:100%;margin:0;background:#09090B;color:#f5f3ef;font:16px/1.5 -apple-system,system-ui,sans-serif}main{min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center}h1{font-size:22px;margin:0}p{margin:0;color:#b8b4ac;max-width:30ch}button{margin-top:8px;font:600 16px system-ui;color:#fff;background:#b52c29;border:0;border-radius:999px;padding:12px 26px}</style></head>
<body><main><h1>Sin conexión</h1><p>CineMood necesita conexión la primera vez que se abre. Cuando tengas red, vuelve a intentarlo.</p><button type="button" onclick="location.reload()">Reintentar</button></main></body></html>`;

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  // Tipos de letra: de la caché al instante y se renuevan por detrás
  if (FUENTES.has(url.hostname)) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE), g = await cache.match(req.url);
      const red = fetch(req).then(r => { if (r && r.ok && (r.type === 'cors' || r.type === 'basic')) cache.put(req.url, r.clone()); return r; }).catch(() => null);
      if (g) { e.waitUntil(red); return g; }
      return (await red) || Response.error();
    })());
    return;
  }
  if (url.origin !== self.location.origin) return; // TMDB, Supabase, imágenes… van directas
  if (url.pathname.endsWith('.html') && !url.pathname.endsWith('/index.html')) return; // privacidad, aviso legal, bingo, fiesta: siempre de la red
  const esPagina = url.pathname.endsWith('/index.html') || url.pathname === new URL('./', self.registration.scope).pathname;
  // Con huella (js, css y datos): de la caché sin más; si no está, de la red, se guarda y se quitan sus versiones viejas
  if (!esPagina && url.searchParams.has('v')) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE), g = await cache.match(req.url);
      if (g) return g;
      const r = await fetch(req);
      if (r && r.ok && r.type === 'basic') e.waitUntil(cache.put(req.url, r.clone()).then(() => quitarAnteriores(cache, req.url)));
      return r;
    })());
    return;
  }
  const clave = esPagina ? INDEX() : req.url;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), guardada = await cache.match(clave);
    const textoGuardado = esPagina && guardada ? guardada.clone().text() : null; // se lee antes de entregarla a la pantalla
    // (una petición de navegación no se puede reutilizar con opciones: se pide por su dirección)
    const red = fetch(req.url, { cache: 'no-store', credentials: 'same-origin' }).then(async r => {
      if (r && r.ok && r.type === 'basic') {
        if (esPagina) {
          const [nuevo, viejo] = await Promise.all([r.clone().text(), textoGuardado]);
          if (nuevo !== viejo) {
            try { await guardarVersion(cache, r.clone()); if (guardada) avisarNuevaVersion(); } catch (_) {}
          }
        } else await cache.put(clave, r.clone());
      }
      return r;
    }).catch(() => null);
    if (guardada) { e.waitUntil(red); return guardada; }
    const r = await red;
    if (r) return r;
    if (req.mode === 'navigate' || esPagina) return new Response(SIN_CONEXION, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    return new Response('Sin conexión', { status: 503 });
  })());
});

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { title: 'CineMood', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'CineMood', {
    body: d.body || '', icon: 'icon-192.png', badge: 'icon-192.png', tag: d.tag || undefined, data: { url: d.url || './' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  // Solo direcciones de la propia app: un aviso nunca abre otra web
  let url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope);
  if (url.origin !== self.location.origin) url = new URL('./', self.registration.scope);
  url = url.href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ventanas => {
    for (const v of ventanas) { if ('focus' in v) { if ('navigate' in v) v.navigate(url).catch(() => {}); return v.focus(); } }
    return self.clients.openWindow(url);
  }));
});
// El navegador ha renovado la suscripción a los avisos (caduca o la cambia él): se pide una nueva con la misma clave
// y se avisa a la app para que la suba a la cuenta (si no hay ninguna abierta, la sube al abrirse: _avisosSincronizar)
self.addEventListener('pushsubscriptionchange', e => {
  e.waitUntil((async () => {
    try {
      const clave = e.oldSubscription && e.oldSubscription.options && e.oldSubscription.options.applicationServerKey;
      if (!e.newSubscription && clave) await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: clave });
    } catch (_) {}
    const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    ventanas.forEach(v => v.postMessage({ tipo: 'suscripcion-cambiada' }));
  })());
});
