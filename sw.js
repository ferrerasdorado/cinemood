// CineMood · service worker
// 1) La app se guarda en el móvil y se abre al instante, también sin cobertura.
//    Cada vez que se abre, se mira en segundo plano si index.html ha cambiado; si sí, se descarga la versión nueva
//    entera (todos sus js/css) y la app ofrece «Actualizar».
// 2) Avisos (notificaciones push).
// Cada js/css lleva ?v=<huella> en index.html (herramientas/versionar.py): con la misma dirección, el contenido
// es siempre el mismo, así que se sirve de la caché sin volver a descargarlo.
const CACHE = 'cinemood-v4'; // v4: guarda la versión entera de una vez y borra los archivos de versiones viejas
const BASICOS = ['manifest.json', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'icon.svg'];
const INDEX = () => new URL('index.html', self.registration.scope).href;

// Los js/css (con su ?v=) que pide un index.html
function recursosDe(html) {
  const r = new Set(), re = /(?:src|href)="((?:js|css)\/[\w.-]+\.(?:js|css)\?v=[0-9a-f]+)"/g;
  let m; while ((m = re.exec(html))) r.add(new URL(m[1], self.registration.scope).href);
  return [...r];
}
// Guarda un index.html con todo lo que necesita; si falta algo, no se guarda (así nunca se mezclan versiones)
async function guardarVersion(cache, resp) {
  const html = await resp.clone().text(), recursos = recursosDe(html);
  for (const u of recursos) {
    if (await cache.match(u)) continue;
    const r = await fetch(u, { cache: 'no-store' });
    if (!r.ok) throw new Error('falta ' + u);
    await cache.put(u, r);
  }
  await cache.put(INDEX(), resp);
  // fuera los archivos de versiones anteriores
  const vale = new Set(recursos);
  for (const req of await cache.keys()) if (/[?&]v=/.test(req.url) && !vale.has(req.url)) await cache.delete(req);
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
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'libromood-epl-v2').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function avisarNuevaVersion() {
  const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  ventanas.forEach(v => v.postMessage({ tipo: 'nueva-version' }));
}
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return; // TMDB, Supabase, imágenes… van directas
  if (url.pathname.endsWith('.html') && !url.pathname.endsWith('/index.html')) return; // privacidad, aviso legal…: siempre de la red, nunca de la caché
  const esPagina = url.pathname.endsWith('/index.html') || url.pathname === new URL('./', self.registration.scope).pathname;
  // js/css con huella: de la caché sin más; si no está, de la red y se guarda
  if (!esPagina && url.searchParams.has('v')) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE), g = await cache.match(req.url);
      if (g) return g;
      const r = await fetch(req);
      if (r && r.ok && r.type === 'basic') cache.put(req.url, r.clone());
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
    return (await red) || new Response('Sin conexión', { status: 503 });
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
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ventanas => {
    for (const v of ventanas) { if ('focus' in v) { if ('navigate' in v) v.navigate(url).catch(() => {}); return v.focus(); } }
    return self.clients.openWindow(url);
  }));
});
